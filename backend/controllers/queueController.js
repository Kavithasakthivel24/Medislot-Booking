import QueueEntry from "../models/QueueEntry.js";
import Appointment from "../models/Appointment.js";
import { parseQueueTimeToday } from "../utils/queueTime.js";

// "waiting"/"vitals" entries whose scheduled time is this far in the past
// (minutes) are treated as no-shows and swept out of the live queue.
const NO_SHOW_GRACE_MINUTES = 20;
// "completed" entries stay visible for this long (minutes) after their last
// update so the row doesn't vanish the instant a doctor finishes up.
const COMPLETED_CLEAR_MINUTES = 5;

// @route  GET /api/queue
// @access Private (nurse, doctor)
export async function getQueue(req, res, next) {
  try {
    const all = await QueueEntry.find().populate("doctor").sort({ createdAt: 1 });

    const now = Date.now();
    const noShowCutoffMs = NO_SHOW_GRACE_MINUTES * 60 * 1000;
    const completedCutoffMs = COMPLETED_CLEAR_MINUTES * 60 * 1000;

    // Sweep: "ready"/"with-doctor" never auto-expire here — the patient is
    // physically present, so those only change via explicit staff action.
    //
    // The grace window starts from whichever is later: the scheduled slot
    // time, or when the entry was actually created. Walk-ins and on-time
    // bookings behave as before (grace counts down from the slot time).
    // But a same-day online booking made for a slot that's already passed
    // (e.g. booked at 2:56pm for an 11am opening) still gets a full grace
    // window to be checked in, instead of being swept the instant it's
    // created — the front desk never even got a chance to see it.
    const expiredIds = [];
    for (const entry of all) {
      if (entry.status === "waiting" || entry.status === "vitals") {
        const scheduled = parseQueueTimeToday(entry.time);
        const createdAt = entry.createdAt ? entry.createdAt.getTime() : scheduled.getTime();
        const cutoffFrom = Math.max(scheduled.getTime(), createdAt);
        if (now - cutoffFrom > noShowCutoffMs) {
          entry.status = "no-show";
          expiredIds.push(entry._id);
        }
      }
    }
    if (expiredIds.length > 0) {
      await QueueEntry.updateMany({ _id: { $in: expiredIds } }, { status: "no-show" });
    }

    const queue = all.filter((entry) => {
      if (entry.status === "no-show") return false;
      if (entry.status === "completed") {
        const updatedAt = entry.updatedAt ? entry.updatedAt.getTime() : 0;
        if (now - updatedAt > completedCutoffMs) return false;
      }
      return true;
    });

    res.json(queue);
  } catch (err) {
    next(err);
  }
}

// @route  GET /api/queue/history
// Entries the sweep above has cleared out of the live queue (no-shows) or
// completed consultations — an audit trail instead of just vanishing data.
// @access Private (nurse, doctor, receptionist, admin)
export async function getQueueHistory(req, res, next) {
  try {
    const history = await QueueEntry.find({ status: { $in: ["no-show", "completed"] } })
      .populate("doctor")
      .sort({ updatedAt: -1 })
      .limit(50);
    res.json(history);
  } catch (err) {
    next(err);
  }
}

// @route  POST /api/queue
// Two ways in:
//  1) appointmentId supplied — checking in a patient who already has a
//     booking. The appointment record (already trusted server-side data) is
//     the source of truth for patient/doctor/time, rather than whatever the
//     client happens to resend, and the entry is linked back to it.
//  2) no appointmentId — a walk-in patient with no prior booking, entered
//     directly by the front desk.
// @access Private (nurse, receptionist, admin)
export async function addToQueue(req, res, next) {
  try {
    const { appointmentId, patient, age, doctorId, time, urgent } = req.body;

    if (appointmentId) {
      const appointment = await Appointment.findById(appointmentId);
      if (!appointment) {
        return res.status(404).json({ message: "Appointment not found" });
      }

      const alreadyCheckedIn = await QueueEntry.findOne({
        appointment: appointment._id,
        status: { $nin: ["completed", "no-show"] },
      });
      if (alreadyCheckedIn) {
        return res.status(409).json({ message: "This patient is already checked in." });
      }

      const entry = await QueueEntry.create({
        appointment: appointment._id,
        patient: appointment.patientName,
        age: age || "—",
        doctor: appointment.doctor,
        time: appointment.time,
        urgent: !!appointment.urgent,
      });
      const populated = await entry.populate("doctor");
      return res.status(201).json(populated);
    }

    if (!patient || !doctorId || !time) {
      return res.status(400).json({ message: "patient, doctorId and time are required" });
    }
    const entry = await QueueEntry.create({
      patient,
      age: age || "—",
      doctor: doctorId,
      time,
      urgent: !!urgent,
    });
    const populated = await entry.populate("doctor");
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
}

async function setStatus(req, res, next, updates) {
  try {
    const entry = await QueueEntry.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).populate("doctor");
    if (!entry) return res.status(404).json({ message: "Queue entry not found" });
    res.json(entry);
  } catch (err) {
    next(err);
  }
}

// @route  PATCH /api/queue/:id/start-vitals
// @access Private (nurse)
export function startVitals(req, res, next) {
  return setStatus(req, res, next, { status: "vitals" });
}

// @route  PATCH /api/queue/:id/vitals   body: { bp, temp, pulse, weight }
// @access Private (nurse)
export function saveVitals(req, res, next) {
  const { bp, temp, pulse, weight } = req.body;
  return setStatus(req, res, next, { status: "ready", vitals: { bp, temp, pulse, weight } });
}

// @route  PATCH /api/queue/:id/send-to-doctor
// @access Private (nurse)
export function sendToDoctor(req, res, next) {
  return setStatus(req, res, next, { status: "with-doctor" });
}

// @route  PATCH /api/queue/:id/complete
// Marks the consultation done. If this queue entry was checked in from an
// existing booking (its `appointment` field is set), that booking's status
// is synced to "completed" too — otherwise the appointments list keeps
// showing "upcoming" forever even though the visit already happened, since
// the queue entry and the appointment are separate records.
// @access Private (doctor)
export async function completeConsultation(req, res, next) {
  try {
    const entry = await QueueEntry.findByIdAndUpdate(
      req.params.id,
      { status: "completed" },
      { new: true, runValidators: true },
    ).populate("doctor");
    if (!entry) return res.status(404).json({ message: "Queue entry not found" });

    if (entry.appointment) {
      // Only flip it if it's still "upcoming" — don't stomp over a
      // cancelled/rescheduled appointment that happens to share this id.
      await Appointment.findOneAndUpdate(
        { _id: entry.appointment, status: "upcoming" },
        { status: "completed" },
      );
    }

    res.json(entry);
  } catch (err) {
    next(err);
  }
}

// @route  PATCH /api/queue/:id/confirm-urgency
// @access Private (nurse)
export function confirmUrgency(req, res, next) {
  return setStatus(req, res, next, { urgentConfirmed: true });
}

// @route  PATCH /api/queue/:id/dismiss-urgency
// @access Private (nurse)
export function dismissUrgency(req, res, next) {
  return setStatus(req, res, next, { urgent: false, urgentConfirmed: false });
}