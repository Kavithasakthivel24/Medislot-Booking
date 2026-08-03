// Thin fetch wrapper shared by every api/*.js module.
//
// In dev, next.config.js rewrites '/api/*' to the Express server, so this can just
// call relative paths. In production, set NEXT_PUBLIC_API_URL to the deployed API's
// base URL (e.g. https://api.yourclinic.com) in .env.local.
const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "";

const TOKEN_KEY = "opscare_token";

export function getToken() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (typeof window === "undefined") return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest(path, { method = "GET", body, auth = true, token } = {}) {
  const headers = { "Content-Type": "application/json" };

  // `token` lets a caller pass an explicit bearer token instead of the
  // signed-in user's token from localStorage — used for the short-lived
  // guest lookupToken from verifyLookupOtp (see api/appointments.js).
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else if (auth) {
    const stored = getToken();
    if (stored) headers.Authorization = `Bearer ${stored}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const isJson = res.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await res.json() : null;

  if (!res.ok) {
    const message = (data && data.message) || res.statusText || "Request failed";
    throw new Error(message);
  }

  return data;
}
