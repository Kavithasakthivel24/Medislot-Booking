import User from "../models/User.js";
import Doctor from "../models/Doctor.js";
import { logActivity } from "../utils/logActivity.js";

const STAFF_ROLES = ["doctor", "nurse", "receptionist", "admin"];

// @route  GET /api/staff
// @query  ?role=doctor (optional filter)
// @access Private (admin)
export async function listStaff(req, res, next) {
  try {
    const { role } = req.query;
    const filter = { role: { $in: STAFF_ROLES } };
    if (role && STAFF_ROLES.includes(role)) {
      filter.role = role;
    }
    const staff = await User.find(filter).populate("doctorProfile").sort({ name: 1 });
    res.json(staff.map((u) => u.toSafeObject()));
  } catch (err) {
    next(err);
  }
}

// @route  POST /api/staff
// body: { name, email, phone, password, role, department?, qualification?, experience?, fee?, bio?, photo? }
// @access Private (admin)
// Creates a login account for a doctor/nurse/receptionist/admin. If role is
// "doctor", also creates the linked public Doctor profile so they immediately
// show up on the patient site.
export async function createStaff(req, res, next) {
  try {
    const {
      name,
      email,
      phone,
      password,
      role,
      department,
      qualification,
      experience,
      fee,
      bio,
      photo,
    } = req.body;

    if (!name || !password || (!email && !phone) || !role) {
      return res.status(400).json({ message: "Name, password, role, and an email or phone are required" });
    }

    if (!STAFF_ROLES.includes(role)) {
      return res.status(400).json({ message: `Role must be one of: ${STAFF_ROLES.join(", ")}` });
    }

    if (role === "doctor" && (!department || !qualification || experience === undefined || fee === undefined || !bio)) {
      return res.status(400).json({
        message: "Department, qualification, experience, consultation fee, and a description are required for a doctor account",
      });
    }

    const orClauses = [];
    if (email) orClauses.push({ email });
    if (phone) orClauses.push({ phone });

    const existing = await User.findOne({ $or: orClauses });
    if (existing) {
      return res.status(400).json({ message: "An account with that email or phone already exists" });
    }

    const user = await User.create({ name, email, phone, password, role });

    if (role === "doctor") {
      const initials = name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

      const doctorProfile = await Doctor.create({
        name,
        department,
        qualification,
        experience,
        fee,
        bio: bio || "",
        photo: photo || "",
        initials,
        available: [
          "09:00 AM",
          "09:30 AM",
          "10:30 AM",
          "11:00 AM",
          "02:00 PM",
          "02:30 PM",
          "04:00 PM",
          "04:30 PM",
        ],
      });

      user.doctorProfile = doctorProfile._id;
      await user.save();
    }

    const populated = await user.populate("doctorProfile");
    logActivity("staff_created", `${user.name} (${role}) account created`, req.user._id);
    res.status(201).json({ user: populated.toSafeObject() });
  } catch (err) {
    next(err);
  }
}

// @route  PATCH /api/staff/:id
// body: { name?, email?, phone?, password?, department?, qualification?, experience?, fee?, bio? }
// @access Private (admin)
// Edits an existing staff account. Role is intentionally not editable here — switching
// a login between roles (e.g. doctor -> nurse) would leave an orphaned Doctor profile
// and is safer to do by deleting and re-creating the account.
export async function updateStaff(req, res, next) {
  try {
    const {
      name,
      email,
      phone,
      password,
      department,
      qualification,
      experience,
      fee,
      bio,
    } = req.body;

    const user = await User.findOne({ _id: req.params.id, role: { $in: STAFF_ROLES } }).populate("doctorProfile");
    if (!user) return res.status(404).json({ message: "Staff account not found" });

    if (!name && email === undefined && phone === undefined && !password && department === undefined && qualification === undefined && experience === undefined && fee === undefined && bio === undefined) {
      return res.status(400).json({ message: "Nothing to update" });
    }

    if (email || phone) {
      const orClauses = [];
      if (email) orClauses.push({ email });
      if (phone) orClauses.push({ phone });
      const existing = await User.findOne({ $or: orClauses, _id: { $ne: user._id } });
      if (existing) {
        return res.status(400).json({ message: "An account with that email or phone already exists" });
      }
    }

    if (name) user.name = name;
    if (email !== undefined) user.email = email || undefined;
    if (phone !== undefined) user.phone = phone || undefined;
    if (password) user.password = password; // pre-save hook re-hashes this
    await user.save();

    if (user.role === "doctor" && user.doctorProfile) {
      const doctorUpdates = {};
      if (name) doctorUpdates.name = name;
      if (department !== undefined) doctorUpdates.department = department;
      if (qualification !== undefined) doctorUpdates.qualification = qualification;
      if (experience !== undefined) doctorUpdates.experience = Number(experience);
      if (fee !== undefined) doctorUpdates.fee = Number(fee);
      if (bio !== undefined) doctorUpdates.bio = bio;
      if (Object.keys(doctorUpdates).length > 0) {
        await Doctor.findByIdAndUpdate(user.doctorProfile._id || user.doctorProfile, doctorUpdates);
      }
    }

    const populated = await User.findById(user._id).populate("doctorProfile");
    res.json(populated.toSafeObject());
  } catch (err) {
    next(err);
  }
}

// @route  DELETE /api/staff/:id
// @access Private (admin)
// Permanently removes a staff account (and its linked Doctor profile, if any).
// Deactivating instead is usually the safer choice for someone who might come back.
export async function deleteStaff(req, res, next) {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: "You can't delete your own account" });
    }
    const user = await User.findOne({ _id: req.params.id, role: { $in: STAFF_ROLES } });
    if (!user) return res.status(404).json({ message: "Staff account not found" });

    if (user.role === "doctor" && user.doctorProfile) {
      await Doctor.findByIdAndDelete(user.doctorProfile);
    }
    await user.deleteOne();
    res.json({ message: "Staff account deleted" });
  } catch (err) {
    next(err);
  }
}

// @route  PATCH /api/staff/:id/deactivate
// @access Private (admin)
export async function deactivateStaff(req, res, next) {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: "You can't deactivate your own account" });
    }
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: { $in: STAFF_ROLES } },
      { isActive: false },
      { new: true }
    ).populate("doctorProfile");
    if (!user) return res.status(404).json({ message: "Staff account not found" });
    logActivity("staff_deactivated", `${user.name} was deactivated`, req.user._id);
    res.json(user.toSafeObject());
  } catch (err) {
    next(err);
  }
}

// @route  PATCH /api/staff/:id/activate
// @access Private (admin)
export async function activateStaff(req, res, next) {
  try {
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: { $in: STAFF_ROLES } },
      { isActive: true },
      { new: true }
    ).populate("doctorProfile");
    if (!user) return res.status(404).json({ message: "Staff account not found" });
    logActivity("staff_activated", `${user.name} was reactivated`, req.user._id);
    res.json(user.toSafeObject());
  } catch (err) {
    next(err);
  }
}
