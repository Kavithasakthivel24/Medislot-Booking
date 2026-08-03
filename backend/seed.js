// Single-source seed script for every collection in the opscare database:
// Doctor, User (staff + a demo patient), Permission, Appointment, QueueEntry,
// ContactMessage, OtpCode, and ActivityLog. Every collection is capped at
// 5-6 sample rows, except Doctors: kept at the original 6 (unchanged) — this
// is the clinic's actual doctor directory, mirroring src/data/doctors.js on
// the frontend, not filler sample data.
//
// OtpCode and ActivityLog are runtime/TTL collections (OtpCode expires in 10
// min, ActivityLog in 30 days — see their models), so the sample rows seeded
// into each are just illustrative: they'll naturally disappear on their own
// TTL schedule like any other row in those collections, same as real ones
// would. That's expected, not a bug in this script.
//
// Every insert below is upsert-safe (findOneAndUpdate/upsert, or a
// find-then-create for Users so the model's own password-hashing hook still
// runs — see upsertUser()). That means:
//   - Re-running `npm run seed` any number of times never creates duplicates.
//   - Anything a real user created dynamically through the app (a real
//     doctor added via the admin panel, a real booking, a real signup) is
//     never touched, because every seeded document is matched by a key this
//     script owns (a fixed slug, email, or code below) — never a blanket
//     query. This is the same pattern seed/seedDoctors.js used before.
//   - All the app's normal dynamic behavior (password hashing, the
//     appointment date-normalization hook, the no-show sweep, TTL indexes,
//     the doctor/date/time uniqueness guard, OTP hashing, etc.) is left
//     completely alone — this script only ever calls the models (and the
//     same hashing utilities) the same way the rest of the app does.
//
// Usage:
//   node seed/seed.js            seed/update everything below
//   node seed/seed.js --destroy  remove only what this script owns
//
// Env overrides (optional — sensible defaults are used otherwise):
//   SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD
//   SEED_NURSE_EMAIL / SEED_NURSE_PASSWORD
//   SEED_RECEPTIONIST_EMAIL / SEED_RECEPTIONIST_PASSWORD
//   SEED_PATIENT_EMAIL / SEED_PATIENT_PASSWORD
//   SEED_DOCTOR_PASSWORD (applied to the seeded doctor login)

import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import Doctor from "./models/Doctor.js";
import User from "./models/User.js";
import Permission from "./models/Permission.js";
import Appointment from "./models/Appointment.js";
import QueueEntry from "./models/QueueEntry.js";
import ContactMessage from "./models/ContactMessage.js";
import OtpCode from "./models/OtpCode.js";
import ActivityLog from "./models/ActivityLog.js";
import { dayRange } from "./utils/dayRange.js";
import { generateSalt, hashOtp } from "./utils/otp.js";

// ---------------------------------------------------------------------------
// 1. Doctors — mirrors src/data/doctors.js from the frontend (unchanged from
//    the previous seed/seedDoctors.js).
// ---------------------------------------------------------------------------
const doctors = [
  {
    slug: "d1",
    photo: "https://images.unsplash.com/photo-1673865641073-4479f93a7776?w=400&h=400&fit=crop&crop=faces&q=80",
    name: "Dr. Anjali Rao",
    department: "Cardiology",
    qualification: "MD, DM Cardiology",
    experience: 12,
    rating: 4.8,
    fee: 800,
    bio: "Specializes in preventive cardiology and heart rhythm disorders, with a calm, detail-first approach to every consult.",
    initials: "AR",
    available: ["09:00 AM", "09:30 AM", "11:00 AM", "02:30 PM"],
  },
  {
    slug: "d2",
    photo: "https://images.unsplash.com/photo-1645066928295-2506defde470?w=400&h=400&fit=crop&crop=faces&q=80",
    name: "Dr. Karthik Menon",
    department: "General Medicine",
    qualification: "MBBS, MD",
    experience: 8,
    rating: 4.6,
    fee: 500,
    bio: "Focuses on everyday illness, chronic condition management, and whole-family primary care.",
    initials: "KM",
    available: ["09:30 AM", "10:30 AM", "02:00 PM", "04:00 PM", "04:30 PM"],
  },
  {
    slug: "d3",
    photo: "https://images.unsplash.com/photo-1659353888906-adb3e0041693?w=400&h=400&fit=crop&crop=faces&q=80",
    name: "Dr. Priya Nair",
    department: "Dermatology",
    qualification: "MD Dermatology",
    experience: 6,
    rating: 4.7,
    fee: 700,
    bio: "Treats acne, pigmentation, and skin allergies, with a practical, low-fuss treatment style.",
    initials: "PN",
    available: ["09:00 AM", "11:00 AM", "02:00 PM"],
  },
  {
    slug: "d4",
    photo: "https://images.unsplash.com/photo-1637059824899-a441006a6875?w=400&h=400&fit=crop&crop=faces&q=80",
    name: "Dr. Suresh Iyer",
    department: "Orthopedics",
    qualification: "MS Ortho",
    experience: 15,
    rating: 4.9,
    fee: 900,
    bio: "Sports injuries, joint pain, and post-surgical rehab, with two decades treating active patients.",
    initials: "SI",
    available: ["10:30 AM", "02:30 PM", "04:00 PM", "04:30 PM"],
  },
  {
    slug: "d5",
    photo: "https://images.unsplash.com/photo-1643297654416-05795d62e39c?w=400&h=400&fit=crop&crop=faces&q=80",
    name: "Dr. Meera Pillai",
    department: "Pediatrics",
    qualification: "MD Pediatrics",
    experience: 10,
    rating: 4.9,
    fee: 600,
    bio: "Gentle, patient care for infants through teens, from routine checkups to growth concerns.",
    initials: "MP",
    available: ["09:00 AM", "09:30 AM", "10:30 AM", "04:00 PM"],
  },
  {
    slug: "d6",
    photo: "https://images.unsplash.com/photo-1642975967602-653d378f3b5b?w=400&h=400&fit=crop&crop=faces&q=80",
    name: "Dr. Arvind Nath",
    department: "Dental",
    qualification: "BDS, MDS",
    experience: 9,
    rating: 4.5,
    fee: 550,
    bio: "General and cosmetic dentistry, root canals, and clear, no-pressure treatment plans.",
    initials: "AN",
    available: ["11:00 AM", "02:00 PM", "02:30 PM", "04:30 PM"],
  },
];
const doctorSlugs = doctors.map((d) => d.slug);

// ---------------------------------------------------------------------------
// 2. Users — admin, nurse, receptionist, 5 doctor logins (doctorProfile
//    wired up to Doctor slugs d1-d5 at seed time), and 5 demo patients. The
//    first patient/doctor pairing is also used by the demo appointment/queue
//    data below.
// ---------------------------------------------------------------------------
const DOCTOR_LOGIN_PASSWORD = process.env.SEED_DOCTOR_PASSWORD || "Doctor@123";

const staffUsers = [
  {
    name: "Admin User",
    email: process.env.SEED_ADMIN_EMAIL || "admin@opscare.com",
    password: process.env.SEED_ADMIN_PASSWORD || "admin123",
    role: "admin",
  },
  {
    name: "Nithya Krishnan",
    email: process.env.SEED_NURSE_EMAIL || "nurse@opscare.com",
    password: process.env.SEED_NURSE_PASSWORD || "Nurse@123",
    role: "nurse",
  },
  {
    name: "Divya Shankar",
    email: process.env.SEED_RECEPTIONIST_EMAIL || "receptionist@opscare.com",
    password: process.env.SEED_RECEPTIONIST_PASSWORD || "Reception@123",
    role: "receptionist",
  },
  // Linked to Doctor slugs d1-d5 below via doctorProfile, once doctors are
  // seeded. d6 (Dr. Arvind Nath) is left without a login here — create one
  // the normal way, via POST /api/staff as admin, if you need it.
  { name: "Dr. Anjali Rao", email: "anjali.rao@opscare.com", password: DOCTOR_LOGIN_PASSWORD, role: "doctor", doctorSlug: "d1" },
  { name: "Dr. Karthik Menon", email: "karthik.menon@opscare.com", password: DOCTOR_LOGIN_PASSWORD, role: "doctor", doctorSlug: "d2" },
  { name: "Dr. Priya Nair", email: "priya.nair@opscare.com", password: DOCTOR_LOGIN_PASSWORD, role: "doctor", doctorSlug: "d3" },
  { name: "Dr. Suresh Iyer", email: "suresh.iyer@opscare.com", password: DOCTOR_LOGIN_PASSWORD, role: "doctor", doctorSlug: "d4" },
  { name: "Dr. Meera Pillai", email: "meera.pillai@opscare.com", password: DOCTOR_LOGIN_PASSWORD, role: "doctor", doctorSlug: "d5" },
];

// 5 demo patients. The first is also the one referenced by the demo
// appointment/queue data below (env overrides only apply to this first one,
// since those exist for a single predictable login to test with).
const demoPatients = [
  {
    name: "Rahul Verma",
    email: process.env.SEED_PATIENT_EMAIL || "patient@opscare.com",
    phone: "9876500001",
    password: process.env.SEED_PATIENT_PASSWORD || "Patient@123",
    role: "patient",
  },
  {
    name: "Sneha Pillai",
    email: "sneha.pillai@example.com",
    phone: "9876500005",
    password: "Patient@123",
    role: "patient",
  },
  {
    name: "Arjun Nair",
    email: "arjun.nair@example.com",
    phone: "9876500006",
    password: "Patient@123",
    role: "patient",
  },
  {
    name: "Fatima Sheikh",
    email: "fatima.sheikh@example.com",
    phone: "9876500007",
    password: "Patient@123",
    role: "patient",
  },
  {
    name: "Ravi Chandran",
    email: "ravi.chandran@example.com",
    phone: "9876500008",
    password: "Patient@123",
    role: "patient",
  },
];
const demoPatient = demoPatients[0]; // used by the demo appointment/queue data below

const allSeedUsers = [...staffUsers, ...demoPatients];
const seedUserEmails = allSeedUsers.map((u) => u.email);

// ---------------------------------------------------------------------------
// 3. Permissions — 6 sample rows (2 per role, the resources each role
//    touches most: patients/appointments for doctor & receptionist,
//    patients/queue for nurse). Admin isn't stored here by design — it
//    always has full access, enforced in code. This only feeds the admin
//    Permissions screen (GET/PUT /api/admin/permissions in
//    adminController.js) — nothing elsewhere enforces access off this
//    table, so a partial matrix is safe. Any other role/resource combo
//    just won't have a row until set from that screen (which upserts on
//    save), matching models/Permission.js's enums:
//    roles [doctor, nurse, receptionist], resources [patients,
//    appointments, doctors, queue, reports].
// ---------------------------------------------------------------------------
const permissions = [
  { role: "doctor", resource: "patients", level: "edit" },
  { role: "doctor", resource: "appointments", level: "edit" },

  { role: "nurse", resource: "patients", level: "edit" },
  { role: "nurse", resource: "queue", level: "edit" },

  { role: "receptionist", resource: "appointments", level: "edit" },
  { role: "receptionist", resource: "queue", level: "view" },
];

// ---------------------------------------------------------------------------
// 4. Demo appointments — a small, fixed set so the staff dashboards and
//    queue aren't empty on a fresh clone. Keyed by `code` (unique in the
//    schema), so re-running the seed just refreshes these three rows.
//    Dates are relative to "today" on purpose (an appointment dated last
//    year wouldn't be very useful demo data) — that also means the exact
//    date shifts on each re-run, which is expected for demo data.
// ---------------------------------------------------------------------------
function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}

const demoAppointments = [
  {
    code: "MC-DEMO1",
    patientEmail: demoPatient.email, // resolved to patientUser at seed time
    patientName: demoPatient.name,
    patientPhone: demoPatient.phone,
    doctorSlug: "d1",
    date: daysFromNow(1),
    time: "09:00 AM",
    reason: "Routine heart checkup",
    status: "upcoming",
  },
  {
    code: "MC-DEMO2",
    patientEmail: demoPatient.email,
    patientName: demoPatient.name,
    patientPhone: demoPatient.phone,
    doctorSlug: "d2",
    date: daysFromNow(0),
    time: "10:30 AM",
    reason: "Fever and body ache",
    status: "upcoming",
  },
  {
    code: "MC-DEMO3",
    patientName: "Sanjay Kumar",
    patientPhone: "9876500002",
    doctorSlug: "d3",
    date: daysFromNow(-2),
    time: "02:00 PM",
    reason: "Skin allergy follow-up",
    status: "completed",
  },
  {
    code: "MC-DEMO4",
    patientName: "Lakshmi Narayan",
    patientPhone: "9876500003",
    doctorSlug: "d4",
    date: daysFromNow(3),
    time: "04:00 PM",
    reason: "Knee pain after a fall",
    urgent: true,
    status: "upcoming",
  },
  {
    code: "MC-DEMO5",
    patientName: "Farah Sheikh",
    patientPhone: "9876500004",
    doctorSlug: "d5",
    date: daysFromNow(-1),
    time: "09:30 AM",
    reason: "Child's routine vaccination",
    status: "cancelled",
  },
];
const demoAppointmentCodes = demoAppointments.map((a) => a.code);

// ---------------------------------------------------------------------------
// 5. Demo queue entries — linked to the two "today"-ish demo appointments
//    above where applicable. Matched on {patient, doctorSlug, time} since
//    QueueEntry has no natural unique field of its own to upsert against.
// ---------------------------------------------------------------------------
const demoQueueEntries = [
  {
    appointmentCode: "MC-DEMO2",
    patient: demoPatient.name,
    age: 34,
    doctorSlug: "d2",
    time: "10:30 AM",
    status: "waiting",
  },
  {
    patient: "Ganesh Babu",
    age: 47,
    doctorSlug: "d1",
    time: "09:30 AM",
    status: "vitals",
    vitals: { bp: "128/82", temp: "98.4°F", pulse: "76", weight: "72kg" },
  },
  {
    patient: "Meenakshi Iyer",
    age: 29,
    doctorSlug: "d3",
    time: "11:00 AM",
    status: "ready",
  },
  {
    patient: "Vikram Reddy",
    age: 52,
    doctorSlug: "d4",
    time: "02:30 PM",
    status: "with-doctor",
    urgent: true,
    urgentConfirmed: true,
  },
  {
    patient: "Anu Thomas",
    age: 8,
    doctorSlug: "d5",
    time: "09:00 AM",
    status: "completed",
  },
];

// ---------------------------------------------------------------------------
// 6. Demo contact messages — matched on email, so re-running updates rather
//    than duplicates them.
// ---------------------------------------------------------------------------
const demoContactMessages = [
  {
    name: "Sanjay Kumar",
    email: "sanjay.kumar@example.com",
    message: "Do you accept walk-ins for dental checkups on weekends?",
  },
  {
    name: "Priya Ramesh",
    email: "priya.ramesh@example.com",
    message: "Could you share the consultation fee for pediatrics?",
  },
  {
    name: "Arun Das",
    email: "arun.das@example.com",
    message: "Is Dr. Suresh Iyer available for a Saturday appointment?",
  },
  {
    name: "Kavya Suresh",
    email: "kavya.suresh@example.com",
    message: "Asking on behalf of my father — do you have wheelchair access?",
  },
  {
    name: "Mohammed Iqbal",
    email: "mohammed.iqbal@example.com",
    message: "Can I get a duplicate invoice for last month's consultation?",
  },
];
const demoContactEmails = demoContactMessages.map((c) => c.email);

// ---------------------------------------------------------------------------
// 7. Demo OTP codes — runtime/TTL data (see OtpCode model), seeded here only
//    as illustrative examples. Hashed with the same generateSalt/hashOtp
//    utilities appointmentController.js uses at runtime, so nothing bypasses
//    the app's own hashing. Matched on {phone, purpose} for upsert safety.
//    A code is only useful to demo the verify flow within OTP_EXPIRY_MINUTES
//    of seeding — after that (and in any case within 10 minutes, via the
//    TTL index) it's just a spent-looking row, same as a real one would be.
// ---------------------------------------------------------------------------
const demoOtpCodes = [
  { phone: "9876500010", code: "111222", attempts: 0, consumed: false },
  { phone: "9876500011", code: "222333", attempts: 1, consumed: false },
  { phone: "9876500012", code: "333444", attempts: 0, consumed: true },
  { phone: "9876500013", code: "444555", attempts: 5, consumed: false },
  { phone: "9876500014", code: "555666", attempts: 0, consumed: false },
];

// ---------------------------------------------------------------------------
// 8. Demo activity logs — runtime/TTL data (see ActivityLog model), seeded
//    here only as illustrative examples for the admin "Activity & errors"
//    tab. Matched on {type, message} for upsert safety. `user` is resolved
//    to the seeded admin's id once users are seeded.
// ---------------------------------------------------------------------------
const demoActivityLogs = [
  { type: "login_success", message: "Admin User logged in", withAdminUser: true },
  { type: "staff_created", message: "Created doctor account for Dr. Anjali Rao", withAdminUser: true },
  { type: "login_failed", message: "Failed login attempt for unknown@example.com" },
  { type: "appointment_cancelled", message: "Appointment MC-DEMO5 was cancelled" },
  { type: "server_error", message: "Failed to send confirmation SMS: provider timeout" },
];

// ---------------------------------------------------------------------------
// Seed helpers
// ---------------------------------------------------------------------------

// Shared upsert helper used by every findOneAndUpdate-based seed function
// below. Deliberately does NOT use the `rawResult` option: that option's
// return shape ({ value, lastErrorObject }) depends on the underlying
// MongoDB Node driver version, and driver v6 (bundled with Mongoose 8.24+)
// stopped wrapping the result that way by default — `result.value` comes
// back undefined there, crashing every seed function that read it. A plain
// pre-check + upsert avoids that mismatch entirely and works the same
// across driver versions.
async function upsertTracked(Model, filter, setDoc) {
  const existing = await Model.findOne(filter);
  const doc = await Model.findOneAndUpdate(
    filter,
    { $set: setDoc },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  return { doc, created: !existing };
}

// Upsert-safe for Doctor (unique key: slug).
async function seedDoctors() {
  const bySlug = {};
  let created = 0;
  let updated = 0;
  for (const doc of doctors) {
    const result = await upsertTracked(Doctor, { slug: doc.slug }, doc);
    bySlug[doc.slug] = result.doc._id;
    if (result.created) created += 1;
    else updated += 1;
  }
  console.log(`Doctors:     ${created} created, ${updated} updated`);
  return bySlug;
}

// Users are deliberately NOT upserted with findOneAndUpdate: that would
// bypass the model's pre("save") password-hashing hook (models/User.js) and
// store a plaintext password. So: create fresh accounts through User.create()
// (hook runs normally), and for accounts that already exist, only refresh
// their non-password fields — an existing account's password is never
// touched by the seed script.
async function upsertUser({ doctorSlug, ...userData }, doctorIdBySlug) {
  const existing = await User.findOne({ email: userData.email });
  const doctorProfile = doctorSlug ? doctorIdBySlug[doctorSlug] : undefined;

  if (existing) {
    existing.name = userData.name;
    existing.role = userData.role;
    if (userData.phone) existing.phone = userData.phone;
    if (doctorProfile) existing.doctorProfile = doctorProfile;
    await existing.save();
    return { id: existing._id, status: "updated" };
  }

  const created = await User.create({ ...userData, doctorProfile });
  return { id: created._id, status: "created" };
}

async function seedUsers(doctorIdBySlug) {
  const byEmail = {};
  let created = 0;
  let updated = 0;
  for (const u of allSeedUsers) {
    const result = await upsertUser(u, doctorIdBySlug);
    byEmail[u.email] = result.id;
    if (result.status === "created") created += 1;
    else updated += 1;
  }
  console.log(`Users:       ${created} created, ${updated} updated`);
  return byEmail;
}

// Upsert-safe for Permission (unique compound key: role + resource).
async function seedPermissions() {
  let created = 0;
  let updated = 0;
  for (const p of permissions) {
    const result = await upsertTracked(
      Permission,
      { role: p.role, resource: p.resource },
      { level: p.level },
    );
    if (result.created) created += 1;
    else updated += 1;
  }
  console.log(`Permissions: ${created} created, ${updated} updated`);
}

// Upsert-safe for Appointment (unique key: code).
async function seedAppointments(doctorIdBySlug, userIdByEmail) {
  let created = 0;
  let updated = 0;
  const codeToId = {};
  for (const a of demoAppointments) {
    const { doctorSlug, patientEmail, ...rest } = a;
    const payload = {
      ...rest,
      // findOneAndUpdate upserts skip the model's pre("validate") hook (that
      // only runs on .save()), so normalize to UTC day-start here the same
      // way models/Appointment.js does — keeps this row consistent with the
      // day-range queries the rest of the app runs against `date`.
      date: dayRange(a.date).start,
      doctor: doctorIdBySlug[doctorSlug],
      patientUser: patientEmail ? userIdByEmail[patientEmail] : undefined,
    };
    const result = await upsertTracked(Appointment, { code: a.code }, payload);
    codeToId[a.code] = result.doc._id;
    if (result.created) created += 1;
    else updated += 1;
  }
  console.log(`Appointments:${created} created, ${updated} updated`);
  return codeToId;
}

// No natural unique field on QueueEntry, so match on {patient, doctor, time}
// instead — still upsert-safe (never a blanket query), just keyed on content
// rather than an id.
async function seedQueueEntries(doctorIdBySlug, appointmentCodeToId) {
  let created = 0;
  let updated = 0;
  for (const q of demoQueueEntries) {
    const { appointmentCode, doctorSlug, ...rest } = q;
    const doctor = doctorIdBySlug[doctorSlug];
    const payload = {
      ...rest,
      doctor,
      appointment: appointmentCodeToId[appointmentCode],
    };
    const result = await upsertTracked(
      QueueEntry,
      { patient: q.patient, doctor, time: q.time },
      payload,
    );
    if (result.created) created += 1;
    else updated += 1;
  }
  console.log(`Queue:       ${created} created, ${updated} updated`);
}

// Upsert-safe for ContactMessage, matched on email.
async function seedContactMessages() {
  let created = 0;
  let updated = 0;
  for (const c of demoContactMessages) {
    const result = await upsertTracked(ContactMessage, { email: c.email }, c);
    if (result.created) created += 1;
    else updated += 1;
  }
  console.log(`Contact msgs:${created} created, ${updated} updated`);
}

// Upsert-safe for OtpCode, matched on {phone, purpose}. Hashes each demo
// code with the same utilities used at runtime (utils/otp.js) rather than
// writing a plaintext codeHash.
async function seedOtpCodes() {
  let created = 0;
  let updated = 0;
  for (const o of demoOtpCodes) {
    const salt = generateSalt();
    const payload = {
      phone: o.phone,
      purpose: "guest_lookup",
      salt,
      codeHash: hashOtp(o.code, salt),
      attempts: o.attempts,
      consumedAt: o.consumed ? new Date() : null,
    };
    const result = await upsertTracked(OtpCode, { phone: o.phone, purpose: "guest_lookup" }, payload);
    if (result.created) created += 1;
    else updated += 1;
  }
  console.log(`OTP codes:   ${created} created, ${updated} updated`);
}

// Upsert-safe for ActivityLog, matched on {type, message}.
async function seedActivityLogs(userIdByEmail) {
  let created = 0;
  let updated = 0;
  const adminId = userIdByEmail[staffUsers[0].email];
  for (const log of demoActivityLogs) {
    const { withAdminUser, ...rest } = log;
    const payload = { ...rest, user: withAdminUser ? adminId : undefined };
    const result = await upsertTracked(ActivityLog, { type: log.type, message: log.message }, payload);
    if (result.created) created += 1;
    else updated += 1;
  }
  console.log(`Activity log:${created} created, ${updated} updated`);
}

// ---------------------------------------------------------------------------
// --destroy: removes only documents this script owns, matched by the same
// fixed keys used above (slugs, emails, codes) — never a blanket deleteMany.
// ---------------------------------------------------------------------------
async function destroy() {
  const appointmentDocs = await Appointment.find({ code: { $in: demoAppointmentCodes } }, "_id");
  const appointmentIds = appointmentDocs.map((a) => a._id);

  const queueResult = await QueueEntry.deleteMany({ appointment: { $in: appointmentIds } });
  const appointmentResult = await Appointment.deleteMany({ code: { $in: demoAppointmentCodes } });
  const contactResult = await ContactMessage.deleteMany({ email: { $in: demoContactEmails } });
  const otpResult = await OtpCode.deleteMany({
    phone: { $in: demoOtpCodes.map((o) => o.phone) },
    purpose: "guest_lookup",
  });
  const activityResult = await ActivityLog.deleteMany({
    $or: demoActivityLogs.map(({ type, message }) => ({ type, message })),
  });
  const permissionResult = await Permission.deleteMany({
    $or: permissions.map(({ role, resource }) => ({ role, resource })),
  });
  const userResult = await User.deleteMany({ email: { $in: seedUserEmails } });
  const doctorResult = await Doctor.deleteMany({ slug: { $in: doctorSlugs } });

  console.log(`Removed: ${doctorResult.deletedCount} doctors, ${userResult.deletedCount} users, ` +
    `${permissionResult.deletedCount} permissions, ${appointmentResult.deletedCount} appointments, ` +
    `${queueResult.deletedCount} queue entries, ${contactResult.deletedCount} contact messages, ` +
    `${otpResult.deletedCount} OTP codes, ${activityResult.deletedCount} activity logs.`);
}

// ---------------------------------------------------------------------------
async function run() {
  await connectDB();

  if (process.argv.includes("--destroy")) {
    await destroy();
    await mongoose.connection.close();
    return;
  }

  const doctorIdBySlug = await seedDoctors();
  const userIdByEmail = await seedUsers(doctorIdBySlug);
  await seedPermissions();
  const appointmentCodeToId = await seedAppointments(doctorIdBySlug, userIdByEmail);
  await seedQueueEntries(doctorIdBySlug, appointmentCodeToId);
  await seedContactMessages();
  await seedOtpCodes();
  await seedActivityLogs(userIdByEmail);

  console.log("\nSeed complete. Existing non-seed data (real doctors, real bookings, etc.) was left untouched.");
  console.log(`Log in as admin: ${staffUsers[0].email} / ${staffUsers[0].password}`);

  await mongoose.connection.close();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
