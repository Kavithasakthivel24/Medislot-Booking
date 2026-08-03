import { apiRequest } from "./client";

export function sendContactMessage(payload) {
  return apiRequest("/api/contact", { method: "POST", body: payload, auth: false });
}
