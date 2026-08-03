import crypto from "crypto";

// 6-digit numeric OTP. Uses crypto.randomInt (CSPRNG), not Math.random —
// this code gates access to someone else's appointment history, so it needs
// to be unguessable, not just "random-looking".
export function generateOtp() {
  return crypto.randomInt(100000, 1000000).toString();
}

export function generateSalt() {
  return crypto.randomBytes(16).toString("hex");
}

// Never store the plaintext code (same reasoning as User.password hashing in
// models/User.js) — just a faster keyed hash rather than bcrypt, since this
// is a short-lived, single-use, attempt-limited 6-digit code rather than a
// long-lived credential.
export function hashOtp(code, salt) {
  return crypto.createHmac("sha256", salt).update(code).digest("hex");
}
