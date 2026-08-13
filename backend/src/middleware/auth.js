import jwt from "jsonwebtoken"

const TOKEN_TTL = "7d"

const secret = () => process.env.JWT_SECRET || "meridian-dev-secret-change-me"

export function signToken(user) {
    return jwt.sign(
        { id: user.id, name: user.name, email: user.email, role: user.role },
        secret(),
        { expiresIn: TOKEN_TTL }
    )
}

export function requireAuth(req, res, next) {
    const header = req.headers.authorization || ""
    const token = header.startsWith("Bearer ") ? header.slice(7) : null
    if (!token) return res.status(401).json({ message: "You must be logged in" })
    try {
        req.user = jwt.verify(token, secret())
        next()
    } catch {
        return res.status(401).json({ message: "Session expired — please log in again" })
    }
}

export function requireLibrarian(req, res, next) {
    if (req.user?.role !== "librarian")
        return res.status(403).json({ message: "Librarian access required" })
    next()
}
