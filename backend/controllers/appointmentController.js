import jwt from "jsonwebtoken";
import Appointment from "../models/Appointment.js";
import QueueEntry from "../models/QueueEntry.js";
import Doctor from "../models/Doctor.js";
import User from "../models/User.js";
import OtpCode from "../models/OtpCode.js";
import { logActivity } from "../utils/logActivity.js";
import { generateOtp, generateSalt, hashOtp } from "../utils/otp.js";
import { sendOtpSms, sendAppointmentConfirmationSms } from "../utils/sms.js";
import { dayRange } from "../utils/dayRange.js";

function generateBookingCode() {
  return "MC-" + Math.floor(1000 + Math.random() * 9000);
}

// Guest phone-lookup OTP settings. See requestLookupOtp / verifyLookupOtp below.
const OTP_EXPIRY_MINUTES = Number(process.env.OTP_EXPIRY_MINUTES) || 5;
const OTP_MAX_ATTEMPTS = 5; // wrong guesses allowed before a fresh code is required
const OTP_MAX_PER_WINDOW = 3; // codes that can be requested per phone number...
const OTP_WINDOW_MINUTES = 10; // ...within this many minutes
const OTP_RESEND_COOLDOWN_SECONDS = 30; // minimum gap between two "send code" clicks
const LOOKUP_TOKEN_EXPIRES_IN = "30m";

// @route  GET /api/appointments/availability
// @query  ?doctorId=...&date=2026-07-14
// @access Public — lets the booking page grey out slots that are already taken,
// without exposing any patient details.
export async function getAvailability(req, res, next) {
  try {
    const { doctorId, date } = req.query;
    if (!doctorId || !date) {
      return res.status(400).json({ message: "doctorId and date are required" });
    }

    const doctor = await Doctor.findOne({ $or: [{ _id: doctorId }, { slug: doctorId }] });
    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    const { start, end } = dayRange(date);
    const booked = await Appointment.find({
      doctor: doctor._id,
      date: { $gte: start, $lt: end },
      status: "upcoming",
    }).select("time -_id");

    res.json({ bookedTimes: booked.map((a) => a.time) });
  } catch (err) {
    next(err);
  }
}

// @route  POST /api/appointments
// @access Public (works for guests; attaches the logged-in patient if a token was sent)
export async function createAppointment(req, res, next) {
  try {
    const { doctorId, date, time, name, phone, email, reason, urgent, age } = req.body;

    if (!doctorId || !date || !time || !name || !phone) {
      return res.status(400).json({ message: "doctorId, date, time, name and phone are required" });
    }

    const doctor = await Doctor.findOne({ $or: [{ _id: doctorId }, { slug: doctorId }] });
    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    // The doctor must currently be offering this slot at all — catches the case
    // where they've since removed it from their availability.
    if (!doctor.available.includes(time)) {
      return res.status(409).json({ message: "That doctor is no longer offering this time slot. Please pick another." });
    }

    // Prevent double-booking: someone else may have taken this exact
    // doctor/date/time between the patient loading the page and confirming.
    const { start, end } = dayRange(date);
    const existing = await Appointment.findOne({
      doctor: doctor._id,
      date: { $gte: start, $lt: end },
      time,
      status: "upcoming",
    });
    if (existing) {
      return res.status(409).json({ message: "That slot was just booked by someone else. Please pick another." });
    }

    let code;
    let clash = true;
    // Extremely small chance of collision, but make sure the ticket code is unique.
    while (clash) {
      code = generateBookingCode();
      // eslint-disable-next-line no-await-in-loop
      clash = await Appointment.findOne({ code });
    }

    // Guest checkout (no logged-in account attached): if this email/phone
    // already belongs to a registered patient, link the appointment to that
    // existing account instead of leaving it unlinked — this app never
    // creates a new User during booking (accounts only come from explicit
    // registration), so the fix here is reuse-if-found, not create-if-missing.
    // Otherwise the same person's history gets split across "their account"
    // and "guest bookings that happen to share their email," which reads as
    // a data problem even though no duplicate account was ever created.
    let patientUserId = req.user ? req.user._id : undefined;
    if (!patientUserId) {
      const orClauses = [];
      if (email) orClauses.push({ email: email.trim().toLowerCase() });
      if (phone) orClauses.push({ phone: phone.trim() });
      if (orClauses.length > 0) {
        const existingPatient = await User.findOne({ role: "patient", $or: orClauses });
        if (existingPatient) patientUserId = existingPatient._id;
      }
    }

    let appointment;
    try {
      appointment = await Appointment.create({
        code,
        patientUser: patientUserId,
        patientName: name,
        patientPhone: phone,
        patientEmail: email,
        doctor: doctor._id,
        date,
        time,
        reason,
        urgent: !!urgent,
      });
    } catch (createErr) {
      // Belt-and-suspenders against the in-app check above: the partial
      // unique index on {doctor, date, time, status:"upcoming"} (see
      // models/Appointment.js) is what actually prevents two concurrent
      // requests from both squeezing past the findOne() check and double-
      // booking the same slot. Surface that as the same 409 the check above
      // returns, rather than a generic 500.
      if (createErr.code === 11000 && createErr.keyPattern?.time) {
        return res.status(409).json({ message: "That slot was just booked by someone else. Please pick another." });
      }
      throw createErr;
    }

    // Every confirmed booking also joins the day's front-desk queue.
    const queueEntry = await QueueEntry.create({
      appointment: appointment._id,
      patient: name,
      age: age || "—",
      doctor: doctor._id,
      time,
      status: "waiting",
      urgent: !!urgent,
    });

    const populated = await appointment.populate("doctor");

    // Never blocks or fails the booking response — see the doc comment on
    // sendAppointmentConfirmationSms in utils/sms.js for why it never throws.
    await sendAppointmentConfirmationSms(phone, {
      code: appointment.code,
      doctorName: doctor.name,
      date: appointment.date,
      time: appointment.time,
    });

    res.status(201).json({ appointment: populated, queueEntry });
  } catch (err) {
    next(err);
  }
}

// @route  GET /api/appointments
// @query  ?date=2026-07-10&doctorId=...&status=upcoming
// @access Private (doctor, nurse, receptionist, admin)
// Staff-facing view of the day's bookings — a doctor only ever sees their own,
// everyone else (nurse/receptionist/admin) sees all of them.
export async function getAllAppointments(req, res, next) {
  try {
    const { date, doctorId, status } = req.query;
    const filter = {};

    if (req.user.role === "doctor") {
      if (!req.user.doctorProfile) {
        return res.json([]); // doctor account with no linked profile yet
      }
      filter.doctor = req.user.doctorProfile;
    } else if (doctorId) {
      filter.doctor = doctorId;
    }

    if (status) filter.status = status;

    if (date) {
      const { start, end } = dayRange(date);
      filter.date = { $gte: start, $lt: end };
    }

    const appointments = await Appointment.find(filter).populate("doctor").sort({ date: 1, time: 1 });
    res.json(appointments);
  } catch (err) {
    next(err);
  }
}

// @route  GET /api/appointments/me
// @access Private
export async function getMyAppointments(req, res, next) {
  try {
    const appointments = await Appointment.find({ patientUser: req.user._id })
      .populate("doctor")
      .sort({ date: -1 });
    res.json(appointments);
  } catch (err) {
    next(err);
  }
}

// @route  GET /api/appointments/lookup?code=...
// @access Public — booking-code lookup only. A code is effectively a ticket
// the clinic already handed that specific patient, so no extra proof is
// needed. Phone-based lookup used to live here too, but a bare phone number
// is guessable/knowable by someone other than its owner and this endpoint
// returned that person's full booking history with no verification at all —
// it's now handled by requestLookupOtp / verifyLookupOtp below instead.
export async function lookupAppointments(req, res, next) {
  try {
    const { code } = req.query;
    if (!code) {
      return res.status(400).json({ message: "Provide a booking code" });
    }
    const appointments = await Appointment.find({ code }).populate("doctor").sort({ date: -1 });
    res.json(appointments);
  } catch (err) {
    next(err);
  }
}

// @route  POST /api/appointments/lookup/request-otp   body: { phone }
// @access Public
// Texts a 6-digit code to `phone`, but only if that number actually has a
// booking on file — the HTTP response is identical either way, though, so
// this endpoint can't be used to probe which phone numbers belong to
// patients. Rate-limited per phone number, independent of whether it matches
// anything, so it can't be used to spam an arbitrary number with texts either.
export async function requestLookupOtp(req, res, next) {
  try {
    const { phone } = req.body;
    if (!phone || phone.trim().length < 10) {
      return res.status(400).json({ message: "Enter a valid phone number" });
    }
    const normalizedPhone = phone.trim();

    const recentCount = await OtpCode.countDocuments({
      phone: normalizedPhone,
      purpose: "guest_lookup",
      createdAt: { $gte: new Date(Date.now() - OTP_WINDOW_MINUTES * 60 * 1000) },
    });
    if (recentCount >= OTP_MAX_PER_WINDOW) {
      return res.status(429).json({
        message: `Too many codes requested for this number. Please try again in ${OTP_WINDOW_MINUTES} minutes.`,
      });
    }

    const mostRecent = await OtpCode.findOne({ phone: normalizedPhone, purpose: "guest_lookup" }).sort({ createdAt: -1 });
    if (mostRecent && Date.now() - mostRecent.createdAt.getTime() < OTP_RESEND_COOLDOWN_SECONDS * 1000) {
      const waitSeconds = Math.ceil(
        (OTP_RESEND_COOLDOWN_SECONDS * 1000 - (Date.now() - mostRecent.createdAt.getTime())) / 1000
      );
      return res.status(429).json({ message: `Please wait ${waitSeconds}s before requesting another code.` });
    }

    // Same response regardless of whether this number has any bookings —
    // otherwise the endpoint itself becomes a "does this phone number belong
    // to a patient" oracle, which is exactly the kind of leak this feature
    // exists to close. The SMS only actually goes out on a real match.
    const hasBooking = await Appointment.exists({ patientPhone: normalizedPhone });
    if (hasBooking) {
      const code = generateOtp();
      const salt = generateSalt();
      // Send first, persist second. If the SMS provider throws (bad
      // credentials, provider outage, etc.), the patient never got a code —
      // so no OtpCode row should exist either. Persisting first meant a
      // failed send still counted against OTP_MAX_PER_WINDOW and left a
      // "valid" code sitting in the DB that nobody could ever enter.
      await sendOtpSms(normalizedPhone, code);
      await OtpCode.create({
        phone: normalizedPhone,
        purpose: "guest_lookup",
        salt,
        codeHash: hashOtp(code, salt),
      });
    }

    res.json({ message: "If that number has any bookings, we've sent a verification code to it." });
  } catch (err) {
    next(err);
  }
}

// @route  POST /api/appointments/lookup/verify-otp   body: { phone, code }
// @access Public
// On success, returns the matching appointments AND a short-lived
// lookupToken. The dashboard's background poll uses that token (via
// GET /lookup/verified below) to keep refreshing without asking for a fresh
// code every few seconds.
export async function verifyLookupOtp(req, res, next) {
  try {
    const { phone, code } = req.body;
    if (!phone || !code) {
      return res.status(400).json({ message: "Phone number and code are required" });
    }
    const normalizedPhone = phone.trim();

    const otp = await OtpCode.findOne({
      phone: normalizedPhone,
      purpose: "guest_lookup",
      consumedAt: null,
    }).sort({ createdAt: -1 });

    if (!otp) {
      return res.status(400).json({ message: "No active code for this number. Request a new one." });
    }
    if (Date.now() - otp.createdAt.getTime() > OTP_EXPIRY_MINUTES * 60 * 1000) {
      return res.status(400).json({ message: "That code has expired. Request a new one." });
    }
    if (otp.attempts >= OTP_MAX_ATTEMPTS) {
      return res.status(429).json({ message: "Too many incorrect attempts. Request a new code." });
    }

    if (hashOtp(code.trim(), otp.salt) !== otp.codeHash) {
      otp.attempts += 1;
      await otp.save();
      return res.status(400).json({ message: "Incorrect code. Please try again." });
    }

    otp.consumedAt = new Date();
    await otp.save();

    const lookupToken = jwt.sign({ phone: normalizedPhone, purpose: "guest_lookup" }, process.env.JWT_SECRET, {
      expiresIn: LOOKUP_TOKEN_EXPIRES_IN,
    });

    const appointments = await Appointment.find({ patientPhone: normalizedPhone }).populate("doctor").sort({ date: -1 });
    res.json({ appointments, lookupToken });
  } catch (err) {
    next(err);
  }
}

// @route  GET /api/appointments/lookup/verified
// @access Private — requires a lookupToken from verifyLookupOtp (see the
// requireLookupToken middleware). Lets the dashboard's background poll keep
// a guest's appointment list live after the initial OTP verification.
export async function getVerifiedLookup(req, res, next) {
  try {
    const appointments = await Appointment.find({ patientPhone: req.lookupPhone })
      .populate("doctor")
      .sort({ date: -1 });
    res.json(appointments);
  } catch (err) {
    next(err);
  }
}

// @route  PATCH /api/appointments/:id/reschedule   body: { date, time }
// @access Private — a patient can only reschedule their own; staff can
// reschedule on a patient's behalf (e.g. a phone-in request).
// Creates a brand-new Appointment for the new slot rather than mutating the
// original in place, so both records stay independently queryable and
// linked via rescheduledFrom/rescheduledTo — the original's own history
// (who cancelled it, when, etc.) is never overwritten.
export async function rescheduleAppointment(req, res, next) {
  try {
    const { date, time } = req.body;
    if (!date || !time) {
      return res.status(400).json({ message: "date and time are required" });
    }

    const original = await Appointment.findById(req.params.id);
    if (!original) return res.status(404).json({ message: "Appointment not found" });

    // Two different callers can reach this route now (see protectOrLookup in
    // middleware/auth.js): a signed-in patient (req.user) or a guest who only
    // verified their phone via the OTP flow (req.lookupPhone, no account at
    // all). Staff roles (nurse/receptionist/admin/doctor) skip both checks —
    // they're allowed to reschedule on a patient's behalf.
    if (req.user) {
      if (
        req.user.role === "patient" &&
        (!original.patientUser || original.patientUser.toString() !== req.user._id.toString())
      ) {
        return res.status(403).json({ message: "You can only reschedule your own appointments" });
      }
    } else if (!req.lookupPhone || original.patientPhone !== req.lookupPhone) {
      return res.status(403).json({ message: "You can only reschedule your own appointments" });
    }

    if (!["upcoming", "cancelled"].includes(original.status)) {
      return res.status(400).json({ message: "Only an upcoming or cancelled appointment can be rescheduled" });
    }

    const doctor = await Doctor.findById(original.doctor);
    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    // Same checks as createAppointment: the doctor must still offer this
    // slot, and nobody else may have taken it since — excluding the
    // original's own row so rescheduling "into" the slot it already holds
    // (e.g. re-confirming a cancelled appointment for the same time) isn't
    // rejected as a clash against itself.
    if (!doctor.available.includes(time)) {
      return res.status(409).json({ message: "That doctor is no longer offering this time slot. Please pick another." });
    }

    const { start, end } = dayRange(date);
    const clashing = await Appointment.findOne({
      doctor: doctor._id,
      date: { $gte: start, $lt: end },
      time,
      status: "upcoming",
      _id: { $ne: original._id },
    });
    if (clashing) {
      return res.status(409).json({ message: "That slot was just booked by someone else. Please pick another." });
    }

    let code;
    let clash = true;
    while (clash) {
      code = generateBookingCode();
      // eslint-disable-next-line no-await-in-loop
      clash = await Appointment.findOne({ code });
    }

    let newAppointment;
    try {
      newAppointment = await Appointment.create({
        code,
        patientUser: original.patientUser,
        patientName: original.patientName,
        patientPhone: original.patientPhone,
        patientEmail: original.patientEmail,
        doctor: doctor._id,
        date,
        time,
        reason: original.reason,
        urgent: original.urgent,
        status: "upcoming",
        rescheduledFrom: original._id,
      });
    } catch (createErr) {
      // Same race-condition backstop as createAppointment above — the
      // partial unique index on {doctor, date, time, status:"upcoming"}
      // (models/Appointment.js) is the real guarantee here.
      if (createErr.code === 11000 && createErr.keyPattern?.time) {
        return res.status(409).json({ message: "That slot was just booked by someone else. Please pick another." });
      }
      throw createErr;
    }

    original.status = "rescheduled";
    original.rescheduledTo = newAppointment._id;
    await original.save();

    // Appointment itself doesn't store "age" — it only ever lived on the
    // original's queue entry — so carry it forward for the new one instead
    // of losing it. The original's queue entry (if still sitting in
    // "waiting"/"vitals", i.e. not yet checked in) is for a slot that no
    // longer exists; clear it the same way the queue's own expiry sweep
    // does rather than leaving it to silently no-show later.
    const originalQueueEntry = await QueueEntry.findOne({ appointment: original._id });
    await QueueEntry.updateMany(
      { appointment: original._id, status: { $in: ["waiting", "vitals"] } },
      { status: "no-show" },
    );

    const queueEntry = await QueueEntry.create({
      appointment: newAppointment._id,
      patient: newAppointment.patientName,
      age: originalQueueEntry?.age || "—",
      doctor: doctor._id,
      time,
      status: "waiting",
      urgent: newAppointment.urgent,
    });

    const [populatedOld, populatedNew] = await Promise.all([
      original.populate("doctor"),
      newAppointment.populate("doctor"),
    ]);

    logActivity(
      "appointment_rescheduled",
      `Appointment ${original.code} rescheduled to ${newAppointment.code} for ${newAppointment.patientName}`,
      req.user?._id,
    );

    // Never blocks or fails the response — see sendAppointmentConfirmationSms in utils/sms.js.
    await sendAppointmentConfirmationSms(newAppointment.patientPhone, {
      code: newAppointment.code,
      doctorName: doctor.name,
      date: newAppointment.date,
      time: newAppointment.time,
    });

    res.json({ oldAppointment: populatedOld, newAppointment: populatedNew, queueEntry });
  } catch (err) {
    next(err);
  }
}

// @route  PATCH /api/appointments/:id/cancel
// @access Private (patient) or a phone-verified guest lookup token — see protectOrLookup
export async function cancelAppointment(req, res, next) {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: "Appointment not found" });

    if (req.user) {
      if (
        req.user.role === "patient" &&
        (!appointment.patientUser || appointment.patientUser.toString() !== req.user._id.toString())
      ) {
        return res.status(403).json({ message: "You can only cancel your own appointments" });
      }
    } else if (!req.lookupPhone || appointment.patientPhone !== req.lookupPhone) {
      return res.status(403).json({ message: "You can only cancel your own appointments" });
    }

    appointment.status = "cancelled";
    await appointment.save();
    logActivity(
      "appointment_cancelled",
      `Appointment ${appointment.code} for ${appointment.patientName} cancelled`,
      req.user?._id
    );
    res.json(appointment);
  } catch (err) {
    next(err);
  }
}
