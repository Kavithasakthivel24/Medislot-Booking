import { apiRequest } from "./client";

// Staff-facing view of bookings. A doctor account automatically only sees
// their own (enforced server-side); nurse/receptionist/admin see everyone's.
export function fetchAllAppointments({ date, doctorId, status } = {}) {
  const params = new URLSearchParams();
  if (date) params.set("date", date);
  if (doctorId) params.set("doctorId", doctorId);
  if (status) params.set("status", status);
  const qs = params.toString();
  return apiRequest(`/api/appointments${qs ? `?${qs}` : ""}`);
}

export function cancelAppointment(id) {
  return apiRequest(`/api/appointments/${id}/cancel`, { method: "PATCH" });
}

export function rescheduleAppointment(id, { date, time }) {
  return apiRequest(`/api/appointments/${id}/reschedule`, { method: "PATCH", body: { date, time } });
}

// Returns { bookedTimes: string[] } for a doctor/date — used to grey out
// already-taken slots when staff reschedule a booking on a patient's behalf.
export function fetchAvailability(doctorId, date) {
  const params = new URLSearchParams({ doctorId, date: date.toISOString().slice(0, 10) });
  return apiRequest(`/api/appointments/availability?${params.toString()}`, { auth: false });
}
