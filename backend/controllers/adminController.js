import User from "../models/User.js";
import Appointment from "../models/Appointment.js";
import ActivityLog from "../models/ActivityLog.js";
import Permission from "../models/Permission.js";

// Staff headcounts only — "patient" used to be counted here too, but an
// all-time total of registered patients read as a confusing, stale-looking
// number next to the day-scoped Appointments table below it. Patient
// activity is now surfaced as newPatientsThisWeek instead (see getStats).
const STAFF_ROLES = ["doctor", "nurse", "receptionist", "admin"];
const PERMISSION_ROLES = ["doctor", "nurse", "receptionist"];
const PERMISSION_RESOURCES = [
  "patients",
  "appointments",
  "doctors",
  "queue",
  "reports",
];
const PERMISSION_LEVELS = ["none", "view", "edit"];

// @route  GET /api/admin/stats
// @access Private (admin)
export async function getStats(req, res, next) {
  try {
    const usersByRole = {};
    await Promise.all(
      STAFF_ROLES.map(async (role) => {
        usersByRole[role] = await User.countDocuments({
          role,
          isActive: { $ne: false },
        });
      }),
    );
    usersByRole.doctorsWithProfile = await User.countDocuments({
      role: "doctor",
      doctorProfile: { $ne: null },
    });

    const dayParam = req.query.date
      ? new Date(`${req.query.date}T00:00:00`)
      : new Date();
    const dayStart = new Date(dayParam);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayParam);
    dayEnd.setHours(23, 59, 59, 999);

    const [totalAppointments, dayAppointments, dayCancelled, dayRescheduled] =
      await Promise.all([
        Appointment.countDocuments(),
        Appointment.countDocuments({ date: { $gte: dayStart, $lte: dayEnd } }),
        Appointment.countDocuments({
          date: { $gte: dayStart, $lte: dayEnd },
          status: "cancelled",
        }),
        Appointment.countDocuments({
          date: { $gte: dayStart, $lte: dayEnd },
          status: "rescheduled",
        }),
      ]);

    const since7dStart = new Date();
    since7dStart.setDate(since7dStart.getDate() - 7);
    since7dStart.setHours(0, 0, 0, 0);
    const distinctPhonesThisWeek = await Appointment.distinct("patientPhone", {
      createdAt: { $gte: since7dStart },
    });
    const newPatientsThisWeek = distinctPhonesThisWeek.length;

    const distinctPhonesAllTime = await Appointment.distinct("patientPhone", {});
    const totalUniquePatients = distinctPhonesAllTime.length;

    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [failedLogins, serverErrors, recentActivity] = await Promise.all([
      ActivityLog.countDocuments({
        type: "login_failed",
        createdAt: { $gte: since24h },
      }),
      ActivityLog.countDocuments({
        type: "server_error",
        createdAt: { $gte: since24h },
      }),
      ActivityLog.find({ createdAt: { $gte: since7d } })
        .sort({ createdAt: -1 })
        .limit(10)
        .populate("user", "name role"),
    ]);

    res.json({
      usersByRole,
      newPatientsThisWeek,
      totalUniquePatients,
      appointments: {
        total: totalAppointments,
        forDay: dayAppointments,
        cancelledForDay: dayCancelled,
        rescheduledForDay: dayRescheduled,
        day: `${dayStart.getFullYear()}-${String(dayStart.getMonth() + 1).padStart(2, "0")}-${String(dayStart.getDate()).padStart(2, "0")}`,
      },
      last24h: { failedLogins, serverErrors },
      recentActivity,
    });
  } catch (err) {
    next(err);
  }
}

// @route  GET /api/admin/patients
// @query  ?scope=week|all — backs the "Show" list under New patients this
// week / Total patients seen (all time) on the Patients & appointments tab.
// Same distinct-phone definition of "patient" as getStats, just resolved
// into actual rows instead of a count.
// @access Private (admin)
export async function getPatientsList(req, res, next) {
  try {
    const { scope } = req.query;
    const match = {};
    if (scope === "week") {
      const since7dStart = new Date();
      since7dStart.setDate(since7dStart.getDate() - 7);
      since7dStart.setHours(0, 0, 0, 0);
      match.createdAt = { $gte: since7dStart };
    }

    const patients = await Appointment.aggregate([
      { $match: match },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: "$patientPhone",
          name: { $first: "$patientName" },
          phone: { $first: "$patientPhone" },
          lastVisit: { $first: "$date" },
          appointmentsCount: { $sum: 1 },
        },
      },
      { $sort: { lastVisit: -1 } },
    ]);

    res.json({ patients });
  } catch (err) {
    next(err);
  }
}

// @route  GET /api/admin/logs
// @query  ?type=login_failed&page=1&limit=25
// @access Private (admin)
export async function getLogs(req, res, next) {
  try {
    const { type } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 25),
    );

    const filter = {};
    if (type) filter.type = type;

    const [logs, total] = await Promise.all([
      ActivityLog.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("user", "name role"),
      ActivityLog.countDocuments(filter),
    ]);

    res.json({
      logs,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      total,
    });
  } catch (err) {
    next(err);
  }
}

// @route  GET /api/admin/permissions
// @access Private (admin)
export async function getPermissions(req, res, next) {
  try {
    const permissions = await Permission.find({});
    res.json(permissions);
  } catch (err) {
    next(err);
  }
}

// @route  PUT /api/admin/permissions
// body: { updates: [{ role, resource, level }, ...] }
// @access Private (admin)
export async function updatePermissions(req, res, next) {
  try {
    const { updates } = req.body;
    if (!Array.isArray(updates) || updates.length === 0) {
      return res
        .status(400)
        .json({ message: "updates must be a non-empty array" });
    }

    for (const u of updates) {
      if (
        !PERMISSION_ROLES.includes(u.role) ||
        !PERMISSION_RESOURCES.includes(u.resource) ||
        !PERMISSION_LEVELS.includes(u.level)
      ) {
        return res
          .status(400)
          .json({ message: `Invalid permission entry: ${JSON.stringify(u)}` });
      }
    }

    await Promise.all(
      updates.map((u) =>
        Permission.findOneAndUpdate(
          { role: u.role, resource: u.resource },
          { level: u.level },
          { upsert: true, new: true, setDefaultsOnInsert: true },
        ),
      ),
    );

    const permissions = await Permission.find({});
    res.json(permissions);
  } catch (err) {
    next(err);
  }
}