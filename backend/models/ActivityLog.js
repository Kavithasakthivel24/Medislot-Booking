import mongoose from "mongoose";

// Powers the admin "Activity & errors" tab and the Overview "Last 24 hours" /
// "Recent activity" widgets. Each entry is a single event worth an admin
// knowing about — kept intentionally small and append-only.
const activityLogSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: [
        "login_success",
        "login_failed",
        "staff_created",
        "staff_deactivated",
        "staff_activated",
        "appointment_cancelled",
        "appointment_rescheduled",
        "server_error",
      ],
    },
    message: { type: String, required: true },
    // Who performed/triggered the action, when known (e.g. the admin who
    // deactivated someone, or the user who logged in). Optional — a failed
    // login with an unrecognized email/phone has no matching user.
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

activityLogSchema.index({ type: 1, createdAt: -1 });

// TTL index: MongoDB's background task sweeps and deletes any document whose
// createdAt is older than this many seconds — no cron job needed, the
// "Recent activity" list just naturally stops showing anything past this age.
// 30 days by default; change RETENTION_DAYS below if you want a longer/shorter window.
const RETENTION_DAYS = 30;
activityLogSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: RETENTION_DAYS * 24 * 60 * 60 },
);

export default mongoose.model("ActivityLog", activityLogSchema);
