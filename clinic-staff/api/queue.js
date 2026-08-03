import { apiRequest } from "./client";

export function fetchQueue() {
  return apiRequest("/api/queue");
}

export function fetchQueueHistory() {
  return apiRequest("/api/queue/history");
}

export function addToQueueApi(payload) {
  return apiRequest("/api/queue", { method: "POST", body: payload });
}

export function startVitalsApi(id) {
  return apiRequest(`/api/queue/${id}/start-vitals`, { method: "PATCH" });
}

export function saveVitalsApi(id, vitals) {
  return apiRequest(`/api/queue/${id}/vitals`, { method: "PATCH", body: vitals });
}

export function sendToDoctorApi(id) {
  return apiRequest(`/api/queue/${id}/send-to-doctor`, { method: "PATCH" });
}

export function completeConsultationApi(id) {
  return apiRequest(`/api/queue/${id}/complete`, { method: "PATCH" });
}

export function confirmUrgencyApi(id) {
  return apiRequest(`/api/queue/${id}/confirm-urgency`, { method: "PATCH" });
}

export function dismissUrgencyApi(id) {
  return apiRequest(`/api/queue/${id}/dismiss-urgency`, { method: "PATCH" });
}
