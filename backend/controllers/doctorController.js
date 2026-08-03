import Doctor from "../models/Doctor.js";

// @route  GET /api/doctors
// @query  ?department=Cardiology&search=anjali
// @access Public
export async function getDoctors(req, res, next) {
  try {
    const { department, search } = req.query;
    const filter = {};

    if (department && department !== "All") {
      filter.department = department;
    }
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { department: { $regex: search, $options: "i" } },
      ];
    }

    const doctors = await Doctor.find(filter).sort({ name: 1 });
    res.json(doctors);
  } catch (err) {
    next(err);
  }
}

// @route  GET /api/doctors/:id
// @access Public
export async function getDoctorById(req, res, next) {
  try {
    const { id } = req.params;
    // Support lookup by either the friendly slug (d1, d2...) or the Mongo _id
    const doctor = await Doctor.findOne(
      id.match(/^[0-9a-fA-F]{24}$/) ? { $or: [{ _id: id }, { slug: id }] } : { slug: id }
    );

    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }
    res.json(doctor);
  } catch (err) {
    next(err);
  }
}

// @route  POST /api/doctors
// @access Private (admin only) — normally a doctor account + profile are created
// together via POST /api/staff; this exists for admins adding a bare profile.
export async function createDoctor(req, res, next) {
  try {
    const doctor = await Doctor.create(req.body);
    res.status(201).json(doctor);
  } catch (err) {
    next(err);
  }
}

// @route  PUT /api/doctors/:id
// @access Private (admin can edit any doctor; a doctor can only edit their own profile)
// Fields a doctor/admin is allowed to change via this endpoint. Deliberately
// excludes slug (public URL identity — collision with another doctor's slug
// would silently hijack their page) and rating (meant to reflect real
// patient feedback, not something the profile owner sets directly).
const DOCTOR_EDITABLE_FIELDS = [
  "photo",
  "name",
  "department",
  "qualification",
  "experience",
  "fee",
  "bio",
  "initials",
  "available",
];

export async function updateDoctor(req, res, next) {
  try {
    const doctor = await Doctor.findOne({
      $or: [{ _id: req.params.id }, { slug: req.params.id }],
    });
    if (!doctor) return res.status(404).json({ message: "Doctor not found" });

    const isOwnProfile =
      req.user.role === "doctor" &&
      req.user.doctorProfile &&
      req.user.doctorProfile.toString() === doctor._id.toString();

    if (req.user.role !== "admin" && !isOwnProfile) {
      return res.status(403).json({ message: "You can only edit your own doctor profile" });
    }

    for (const field of DOCTOR_EDITABLE_FIELDS) {
      if (field in req.body) doctor[field] = req.body[field];
    }
    await doctor.save();
    res.json(doctor);
  } catch (err) {
    next(err);
  }
}
