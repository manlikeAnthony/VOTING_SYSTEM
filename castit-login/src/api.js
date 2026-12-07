// One place that talks to the Django backend.
// Set VITE_API_URL in .env if the backend isn't at http://localhost:8000/api/v1
const BASE = (import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1").replace(/\/$/, "");
const SESSION_KEY = "castit_session";

/* ---------- session (token + user) ---------- */
export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}
export function saveSession(session) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    /* storage blocked: the user will just have to sign in again */
  }
}
export function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}
export const homeFor = (user) => (user?.role === "ADMIN" ? "/admin" : "/voter");

/* ---------- requests ---------- */
export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Turns {"newPassword": ["Ensure this field has at least 8 characters."]} into a readable line
function validationMessage(details, fallback) {
  if (details && typeof details === "object") {
    const first = Object.values(details).flat()[0];
    if (typeof first === "string") return first;
  }
  return fallback;
}

export async function api(path, { method = "GET", body, form } = {}) {
  const token = getSession()?.token;
  const headers = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) {
    payload = form; // the browser sets the multipart Content-Type itself
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: payload });
  } catch {
    throw new ApiError(0, "NETWORK", "Can't reach the server. Is the backend running?");
  }
  if (res.status === 204) return null;

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) {
      // Token expired or account disabled: back to the login page
      clearSession();
      window.location.assign("/");
    }
    const err = json?.error;
    const msg =
      err?.code === "VALIDATION_ERROR"
        ? validationMessage(err.details, err.message)
        : err?.message || "Something went wrong. Please try again.";
    throw new ApiError(res.status, err?.code || "ERROR", msg);
  }
  return json?.data ?? null;
}

/* ---------- sign in ---------- */
function startSession(data) {
  saveSession({ token: data.accessToken, user: data.user });
  return homeFor(data.user); // where to navigate next
}

export async function loginWithPassword(email, password) {
  clearSession();
  const data = await api("/auth/login", { method: "POST", body: { email, password } });
  return startSession(data);
}

export async function loginWithGoogle() {
  const accessToken = await googleAccessToken();
  clearSession();
  const data = await api("/auth/google", { method: "POST", body: { accessToken } });
  return startSession(data);
}

export function logout() {
  clearSession();
}

/* ---------- Google (loads Google's script on demand: nothing to npm install) ---------- */
let gsiPromise;
export function preloadGoogle() {
  if (!gsiPromise) {
    gsiPromise = new Promise((resolve, reject) => {
      if (window.google?.accounts?.oauth2) return resolve();
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        gsiPromise = undefined;
        reject(new ApiError(0, "GOOGLE_UNAVAILABLE", "Couldn't load Google sign-in. Check your connection."));
      };
      document.head.appendChild(s);
    });
  }
  return gsiPromise;
}

async function googleAccessToken() {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw new ApiError(0, "GOOGLE_NOT_CONFIGURED", "Google sign-in isn't set up yet (VITE_GOOGLE_CLIENT_ID is missing).");
  }
  await preloadGoogle();
  const cancelled = () => new ApiError(0, "GOOGLE_CANCELLED", "Google sign-in was cancelled.");
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: "openid email profile",
      callback: (resp) => (resp.error || !resp.access_token ? reject(cancelled()) : resolve(resp.access_token)),
      error_callback: () => reject(cancelled()),
    });
    client.requestAccessToken({ prompt: "select_account" });
  });
}
