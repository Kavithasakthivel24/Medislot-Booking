import mongoose from "mongoose";

const vitalsSchema = new mongoose.Schema(
  {
    bp: String,
    temp: String,
    pulse: String,
    weight: String,
  },
  { _id: false }
);

const queueEntrySchema = new mongoose.Schema(
  {
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment" },
    patient: { type: String, required: true },
    age: { type: mongoose.Schema.Types.Mixed, default: "—" }, // number or '—'
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true },
    time: { type: String, required: true },
    status: {
      type: String,
      enum: ["waiting", "vitals", "ready", "with-doctor", "completed", "no-show"],
      default: "waiting",
    },
    vitals: { type: vitalsSchema, default: null },
    urgent: { type: Boolean, default: false },
    urgentConfirmed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("QueueEntry", queueEntrySchema);
