const BASE = import.meta.env.VITE_BACKEND_URL || "http://localhost:5001"

async function request(path, options = {}) {
    const res = await fetch(`${BASE}${path}`, {
        headers: { "Content-Type": "application/json" },
        ...options,
    })
    const data = await res.json().catch(() => null)
    if (!res.ok) throw new Error(data?.message || `Request failed (${res.status})`)
    return data
}

export const api = {
    get: (path) => request(path),
    post: (path, body) => request(path, { method: "POST", body: JSON.stringify(body) }),
    put: (path, body) => request(path, { method: "PUT", body: JSON.stringify(body) }),
    del: (path) => request(path, { method: "DELETE" }),
}
