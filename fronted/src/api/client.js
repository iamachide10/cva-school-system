const BASE_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5001/api";

export async function apiGet(path) {

  const res = await fetch(`${BASE_URL}${path}`);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}