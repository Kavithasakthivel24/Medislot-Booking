import mongoose from "mongoose";
import { dayRange } from "../utils/dayRange.js";

const appointmentSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true }, // e.g. MC-1234, shown on the ticket
    // Optional link to a real account; booking works for guests too (name/phone only).
    patientUser: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    patientName: { type: String, required: true },
    patientPhone: { type: String, required: true },
    patientEmail: { type: String },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true },
    date: { type: Date, required: true },
    time: { type: String, required: true }, // e.g. '09:00 AM'
    reason: { type: String, default: "" },
    urgent: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["upcoming", "completed", "cancelled", "rescheduled"],
      default: "upcoming",
    },
    // Paper trail between an appointment and whatever it was rescheduled
    // from/to — set on opposite ends of the same reschedule action, so
    // either record can be queried from either direction.
    rescheduledFrom: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment" },
    rescheduledTo: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment" },
  },
  { timestamps: true }
);

// Normalize to the start of the day before every save. `date` only ever
// carries day-level meaning (the exact slot lives in `time`), so collapsing
// the time-of-day component here guarantees two requests for the same
// calendar day always compare equal — which the uniqueness guard below
// depends on, and which also keeps day-range queries elsewhere in the app
// (dayRange() in appointmentController.js, getStats() in adminController.js)
// working against a consistent value regardless of what the client sent.
appointmentSchema.pre("validate", function normalizeDate(next) {
  if (this.date) {
    // .start is UTC midnight of this.date's calendar day — see dayRange.js
    // for why this must be UTC-based rather than local setHours(0,0,0,0).
    this.date = dayRange(this.date).start;
  }
  next();
});

// Enforces "one upcoming appointment per doctor/date/time" at the database
// level. The application-level check in appointmentController.js (find a
// clashing appointment, then create) has a race window between two
// concurrent requests for the same slot — this index is what actually
// closes it. Partial so that cancelled/completed/rescheduled rows (which no
// longer occupy the slot) never collide with a new booking made into it.
appointmentSchema.index(
  { doctor: 1, date: 1, time: 1 },
  { unique: true, partialFilterExpression: { status: "upcoming" } }
);

export default mongoose.model("Appointment", appointmentSchema);
