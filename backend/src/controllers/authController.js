import bcrypt from "bcryptjs"
import pool from "../config/db.js"
import { signToken } from "../middleware/auth.js"

const PUBLIC_COLS = "id, name, email, phone, patron_type, status, join_date, role"

function publicUser(row) {
    const { password_hash, ...user } = row
    return user
}

export async function register(req, res, next) {
    try {
        const { name, email, password, phone, patron_type } = req.body
        if (!name || !email || !password)
            return res.status(400).json({ message: "Name, email and password are required" })
        if (password.length < 6)
            return res.status(400).json({ message: "Password must be at least 6 characters" })

        const password_hash = await bcrypt.hash(password, 10)
        const { rows } = await pool.query(
            `INSERT INTO patrons (name, email, phone, patron_type, role, password_hash)
             VALUES ($1, $2, $3, $4, 'patron', $5)
             RETURNING ${PUBLIC_COLS}`,
            [name, email, phone || null, patron_type || "Adult", password_hash]
        )
        const user = rows[0]
        await pool.query(
            "INSERT INTO activity_log (action, details) VALUES ($1, $2)",
            ["registration", `New patron registered: ${user.name}`]
        )
        res.status(201).json({ token: signToken(user), user })
    } catch (error) {
        if (error.code === "23505")
            return res.status(400).json({ message: "An account with that email already exists" })
        next(error)
    }
}

export async function login(req, res, next) {
    try {
        const { email, password } = req.body
        if (!email || !password)
            return res.status(400).json({ message: "Email and password are required" })

        const { rows } = await pool.query("SELECT * FROM patrons WHERE email = $1", [email])
        const account = rows[0]
        if (!account || !account.password_hash)
            return res.status(401).json({ message: "Invalid email or password" })

        const valid = await bcrypt.compare(password, account.password_hash)
        if (!valid) return res.status(401).json({ message: "Invalid email or password" })
        if (account.status !== "Active")
            return res.status(403).json({ message: `Your account is ${account.status.toLowerCase()} — contact the library` })

        res.json({ token: signToken(account), user: publicUser(account) })
    } catch (error) {
        next(error)
    }
}

export async function me(req, res, next) {
    try {
        const { rows } = await pool.query(
            `SELECT ${PUBLIC_COLS} FROM patrons WHERE id = $1`,
            [req.user.id]
        )
        if (!rows[0]) return res.status(404).json({ message: "Account not found" })
        res.json(rows[0])
    } catch (error) {
        next(error)
    }
}
