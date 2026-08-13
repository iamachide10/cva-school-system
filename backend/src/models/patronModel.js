import bcrypt from "bcryptjs"
import pool from "../config/db.js"

// Never expose password_hash outside the auth layer
const PATRON_COLS = "id, name, email, phone, patron_type, status, join_date, role"

export async function getAllPatrons({ search }) {
    const values = []
    let where = ""
    if (search) {
        values.push(`%${search}%`)
        where = `WHERE p.name ILIKE $1 OR p.email ILIKE $1 OR p.id::text = $2`
        values.push(search)
    }
    const { rows } = await pool.query(
        `SELECT p.id, p.name, p.email, p.phone, p.patron_type, p.status, p.join_date, p.role,
                COUNT(l.id) FILTER (WHERE l.status = 'active')::int AS active_loans
         FROM patrons p
         LEFT JOIN loans l ON l.patron_id = p.id
         ${where}
         GROUP BY p.id
         ORDER BY p.name ASC`,
        values
    )
    return rows
}

export async function getPatronById(id) {
    const { rows } = await pool.query(
        `SELECT ${PATRON_COLS} FROM patrons WHERE id = $1`,
        [id]
    )
    return rows[0]
}

export async function getPatronLoans(id) {
    const { rows } = await pool.query(
        `SELECT l.*, b.title AS book_title, b.author AS book_author,
                (l.status = 'active' AND l.due_date < now()) AS is_overdue
         FROM loans l
         JOIN books b ON b.id = l.book_id
         WHERE l.patron_id = $1
         ORDER BY l.checkout_date DESC`,
        [id]
    )
    return rows
}

export async function createPatron({ name, email, phone, patron_type, status, join_date, password }) {
    // Librarian-created patrons get the default demo password unless one is provided
    const password_hash = await bcrypt.hash(password || "patron123", 10)
    const { rows } = await pool.query(
        `INSERT INTO patrons (name, email, phone, patron_type, status, join_date, role, password_hash)
         VALUES ($1,$2,$3,$4,$5, COALESCE($6, CURRENT_DATE), 'patron', $7)
         RETURNING ${PATRON_COLS}`,
        [name, email, phone || null, patron_type || "Adult", status || "Active", join_date || null, password_hash]
    )
    return rows[0]
}

export async function updatePatron(id, { name, email, phone, patron_type, status }) {
    const { rows } = await pool.query(
        `UPDATE patrons SET
            name = COALESCE($2, name),
            email = COALESCE($3, email),
            phone = COALESCE($4, phone),
            patron_type = COALESCE($5, patron_type),
            status = COALESCE($6, status)
         WHERE id = $1 RETURNING ${PATRON_COLS}`,
        [id, name, email, phone, patron_type, status]
    )
    return rows[0]
}

export async function deletePatron(id) {
    const { rows } = await pool.query(
        `DELETE FROM patrons WHERE id = $1 RETURNING ${PATRON_COLS}`,
        [id]
    )
    return rows[0]
}
