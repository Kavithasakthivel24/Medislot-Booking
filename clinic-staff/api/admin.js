import { apiRequest } from "./client";

export function fetchStats(date) {
  const params = date ? `?date=${encodeURIComponent(date)}` : "";
  return apiRequest(`/api/admin/stats${params}`);
}

export function fetchPatientsList(scope) {
  return apiRequest(`/api/admin/patients?scope=${encodeURIComponent(scope)}`);
}

export function fetchLogs({ type, page = 1, limit = 25 } = {}) {
  const params = new URLSearchParams();
  if (type) params.set("type", type);
  params.set("page", page);
  params.set("limit", limit);
  return apiRequest(`/api/admin/logs?${params.toString()}`);
}

export function fetchPermissions() {
  return apiRequest("/api/admin/permissions");
}

// updates: [{ role, resource, level }, ...]
export function updatePermissions(updates) {
  return apiRequest("/api/admin/permissions", {
    method: "PUT",
    body: { updates },
  });
}
