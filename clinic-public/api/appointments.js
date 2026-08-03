import { apiRequest } from "./client";

export function createAppointment(payload) {
  // Works for both guests and logged-in patients — the server attaches the
  // logged-in user automatically if a token is present.
  return apiRequest("/api/appointments", { method: "POST", body: payload });
}

// Returns { bookedTimes: string[] } — the slots already taken for this doctor
// on this date, so the picker can grey them out before the patient even tries.
export function fetchAvailability(doctorId, date) {
  const params = new URLSearchParams({ doctorId, date: date.toISOString().slice(0, 10) });
  return apiRequest(`/api/appointments/availability?${params.toString()}`, { auth: false });
}

export function fetchMyAppointments() {
  return apiRequest("/api/appointments/me");
}

// Booking-code lookup — works immediately, no verification needed (the code
// itself acts as a ticket). Phone-based lookup needs the OTP pair below.
export function lookupByCode(code) {
  const params = new URLSearchParams({ code });
  return apiRequest(`/api/appointments/lookup?${params.toString()}`, { auth: false });
}

// Texts a 6-digit code to `phone`, if that number has a booking. Response is
// a generic { message } either way — see requestLookupOtp on the backend.
export function requestLookupOtp(phone) {
  return apiRequest("/api/appointments/lookup/request-otp", { method: "POST", body: { phone }, auth: false });
}

// Returns { appointments, lookupToken } — the token lets the dashboard keep
// polling for updates afterward without asking for a fresh code each time.
export function verifyLookupOtp({ phone, code }) {
  return apiRequest("/api/appointments/lookup/verify-otp", { method: "POST", body: { phone, code }, auth: false });
}

export function fetchVerifiedLookup(lookupToken) {
  return apiRequest("/api/appointments/lookup/verified", { auth: false, token: lookupToken });
}

// `lookupToken` lets a phone-verified guest (no real account) cancel their
// own appointment — the backend's protectOrLookup middleware accepts either
// a signed-in patient's normal token or this one. Omit it for a signed-in
// patient, who already has their own token attached automatically.
export function cancelAppointment(id, lookupToken) {
  return apiRequest(`/api/appointments/${id}/cancel`, {
    method: "PATCH",
    ...(lookupToken ? { auth: false, token: lookupToken } : {}),
  });
}

export function rescheduleAppointment(id, { date, time }, lookupToken) {
  return apiRequest(`/api/appointments/${id}/reschedule`, {
    method: "PATCH",
    body: { date, time },
    ...(lookupToken ? { auth: false, token: lookupToken } : {}),
  });
}
