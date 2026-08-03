// Thin fetch wrapper shared by every api/*.js module.
//
// In dev, next.config.js rewrites '/api/*' to the Express server, so this can just
// call relative paths. In production, set NEXT_PUBLIC_API_URL to the deployed API's
// base URL (e.g. https://api.yourclinic.com) in .env.local.
const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "";

// Separate storage key from clinic-public — the two apps run on different
// origins anyway (localStorage is per-origin) but this also keeps devtools
// unambiguous if you ever open both in the same browser profile.
//
// Deliberately sessionStorage, not localStorage: this app runs on shared
// clinic terminals (reception desk, nurse station), and localStorage
// persists across browser restarts and every tab on that machine. That
// meant whoever opened the staff site next silently inherited the last
// person's session — including an admin's — instead of seeing the login
// page. sessionStorage is scoped to one tab and clears the moment that tab
// or the browser closes, so each fresh open of the site requires signing in
// again, while a reload/navigation within the same open tab still works
// exactly as before.
const TOKEN_KEY = "opscare_staff_token";

export function getToken() {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (typeof window === "undefined") return;
  if (token) window.sessionStorage.setItem(TOKEN_KEY, token);
  else window.sessionStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest(path, { method = "GET", body, auth = true } = {}) {
  const headers = { "Content-Type": "application/json" };

  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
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
