import { createContext, useContext, useEffect, useState } from "react"
import { api, clearSession } from "../api/client"

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("user"))
        } catch {
            return null
        }
    })

    useEffect(() => {
        const onLogout = () => setUser(null)
        window.addEventListener("auth:logout", onLogout)
        return () => window.removeEventListener("auth:logout", onLogout)
    }, [])

    function saveSession({ token, user }) {
        localStorage.setItem("token", token)
        localStorage.setItem("user", JSON.stringify(user))
        setUser(user)
        return user
    }

    const login = async (email, password) =>
        saveSession(await api.post("/api/auth/login", { email, password }))

    const register = async (data) =>
        saveSession(await api.post("/api/auth/register", data))

    const logout = () => {
        clearSession()
        setUser(null)
    }

    return (
        <AuthContext.Provider value={{ user, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => useContext(AuthContext)
