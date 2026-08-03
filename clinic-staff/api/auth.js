import { apiRequest } from "./client";

// Note: there is no registerUser() here on purpose. Staff accounts are never
// self-registered — they're created by an admin via api/staff.js (POST /api/staff),
// which requires an authenticated admin token.

export function loginUser({ identifier, password }) {
  return apiRequest("/api/auth/login", {
    method: "POST",
    body: { identifier, password },
    auth: false,
  });
}

export function fetchMe() {
  return apiRequest("/api/auth/me");
}
