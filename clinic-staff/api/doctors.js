import { apiRequest } from "./client";

export function fetchDoctors({ department, search } = {}) {
  const params = new URLSearchParams();
  if (department) params.set("department", department);
  if (search) params.set("search", search);
  const qs = params.toString();
  return apiRequest(`/api/doctors${qs ? `?${qs}` : ""}`, { auth: false });
}

export function fetchDoctorById(id) {
  return apiRequest(`/api/doctors/${id}`, { auth: false });
}

// A doctor can only update their own profile (enforced by the backend); admin can
// update any doctor's profile through the same endpoint.
export function updateDoctor(id, payload) {
  return apiRequest(`/api/doctors/${id}`, { method: "PUT", body: payload });
}

// Admin-only: create a bare Doctor profile without a login account attached.
// Normally you'd create a full doctor account instead via api/staff.js, which
// creates both the login and the profile together.
export function createDoctor(payload) {
  return apiRequest("/api/doctors", { method: "POST", body: payload });
}
