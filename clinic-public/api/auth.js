import { apiRequest } from "./client";

export function registerUser({ name, email, phone, password, role, department, qualification, experience, fee, bio, photo }) {
  return apiRequest("/api/auth/register", {
    method: "POST",
    body: { name, email, phone, password, role, department, qualification, experience, fee, bio, photo },
    auth: false,
  });
}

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
