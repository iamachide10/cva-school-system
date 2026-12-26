const BASE = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

let pending = 0;
const listeners = new Set();
const notify = (change) => { pending += change; listeners.forEach((fn) => fn()); };
export const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const isBusy = () => pending > 0;

export async function api(path, method = "GET", body) {
  const token = localStorage.getItem("token");
  const quiet = path.startsWith("/reports/jobs/"); // the progress bar handles these
  if (!quiet) notify(1);
  try {
    const res = await fetch(`${BASE}/api${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    });
    if (res.status === 401 && token && !path.startsWith("/auth/")) {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      window.location.assign("/login");
    }
    const data = await res.json().catch(() => ({ message: "Server is not ready. Try again." }));
    if (!res.ok) throw new Error(data.message);
    return data;
  } finally {
    if (!quiet) notify(-1);
  }
}