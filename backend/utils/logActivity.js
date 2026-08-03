import ActivityLog from "../models/ActivityLog.js";

// Fire-and-forget activity logging. Never throws — a logging failure should
// never take down the request that triggered it.
export async function logActivity(type, message, userId) {
  try {
    await ActivityLog.create({ type, message, user: userId || undefined });
  } catch (err) {
    console.error("Failed to write activity log:", err.message);
  }
}
