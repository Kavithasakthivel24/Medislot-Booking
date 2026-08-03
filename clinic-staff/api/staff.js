import { apiRequest } from "./client";

export function fetchStaff({ role } = {}) {
  const qs = role ? `?role=${role}` : "";
  return apiRequest(`/api/staff${qs}`);
}

// role: "doctor" | "nurse" | "receptionist" | "admin"
// department/qualification/experience/fee/bio/photo only required when role === "doctor"
export function createStaff(payload) {
  return apiRequest("/api/staff", { method: "POST", body: payload });
}

// Edits an existing staff account. Role is not editable — see backend note.
export function updateStaff(id, payload) {
  return apiRequest(`/api/staff/${id}`, { method: "PATCH", body: payload });
}

// Permanently deletes a staff account (and its linked doctor profile, if any).
export function deleteStaff(id) {
  return apiRequest(`/api/staff/${id}`, { method: "DELETE" });
}

export function deactivateStaff(id) {
  return apiRequest(`/api/staff/${id}/deactivate`, { method: "PATCH" });
}

export function activateStaff(id) {
  return apiRequest(`/api/staff/${id}/activate`, { method: "PATCH" });
}
