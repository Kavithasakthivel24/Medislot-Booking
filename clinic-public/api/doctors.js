import { apiRequest } from "./client";

export function fetchDoctors({ department, search } = {}) {
  const params = new URLSearchParams();
  if (department && department !== "All") params.set("department", department);
  if (search) params.set("search", search);
  const qs = params.toString();
  return apiRequest(`/api/doctors${qs ? `?${qs}` : ""}`, { auth: false });
}

export function fetchDoctorById(id) {
  return apiRequest(`/api/doctors/${id}`, { auth: false });
}
