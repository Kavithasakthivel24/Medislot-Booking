import mongoose from "mongoose";

// Short-lived codes used to prove control of a phone number before a guest
// can view someone's appointments by phone lookup (see
// appointmentController.js: requestLookupOtp / verifyLookupOtp).
// Booking-code lookup doesn't need this — a code is effectively a ticket the
// clinic already handed that specific patient — but a bare phone number is
// guessable, so phone-based lookup is gated behind proving the requester
// actually holds that phone.
const otpCodeSchema = new mongoose.Schema(
  {
    phone: { type: String, required: true, trim: true },
    purpose: {
      type: String,
      required: true,
      enum: ["guest_lookup"],
      default: "guest_lookup",
    },
    salt: { type: String, required: true },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    consumedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

otpCodeSchema.index({ phone: 1, purpose: 1, createdAt: -1 });

// TTL backstop: Mongo sweeps these out 10 minutes after creation regardless
// of the app-level expiry check in verifyLookupOtp (default 5 min, see
// OTP_EXPIRY_MINUTES) — so stale codes and rate-limit history never
// accumulate forever even if that check is ever changed or bypassed.
otpCodeSchema.index({ createdAt: 1 }, { expireAfterSeconds: 600 });

export default mongoose.model("OtpCode", otpCodeSchema);
