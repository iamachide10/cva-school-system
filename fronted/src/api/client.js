const BASE = import.meta.env.VITE_BACKEND_URL || "http://localhost:5001"

export function getToken() {
    return localStorage.getItem("token")
}

export function clearSession() {
    localStorage.removeItem("token")
    localStorage.removeItem("user")
}

async function request(path, options = {}) {
    const token = getToken()
    const res = await fetch(`${BASE}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers,
        },
    })
    const data = await res.json().catch(() => null)
    if (res.status === 401 && !path.startsWith("/api/auth/")) {
        // Expired/invalid session — clear it so the app redirects to login
        clearSession()
        window.dispatchEvent(new Event("auth:logout"))
    }
    if (!res.ok) throw new Error(data?.message || `Request failed (${res.status})`)
    return data
}

export const api = {
    get: (path) => request(path),
    post: (path, body) => request(path, { method: "POST", body: JSON.stringify(body) }),
    put: (path, body) => request(path, { method: "PUT", body: JSON.stringify(body) }),
    del: (path) => request(path, { method: "DELETE" }),
}
