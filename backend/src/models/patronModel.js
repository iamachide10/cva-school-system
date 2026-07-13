import pool from "../config/db.js"

export async function getAllPatrons({ search }) {
    const values = []
    let where = ""
    if (search) {
        values.push(`%${search}%`)
        where = `WHERE p.name ILIKE $1 OR p.email ILIKE $1 OR p.id::text = $2`
        values.push(search)
    }
    const { rows } = await pool.query(
        `SELECT p.*,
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
    const { rows } = await pool.query("SELECT * FROM patrons WHERE id = $1", [id])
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

export async function createPatron({ name, email, phone, patron_type, status, join_date }) {
    const { rows } = await pool.query(
        `INSERT INTO patrons (name, email, phone, patron_type, status, join_date)
         VALUES ($1,$2,$3,$4,$5, COALESCE($6, CURRENT_DATE)) RETURNING *`,
        [name, email, phone || null, patron_type || "Adult", status || "Active", join_date || null]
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
         WHERE id = $1 RETURNING *`,
        [id, name, email, phone, patron_type, status]
    )
    return rows[0]
}

export async function deletePatron(id) {
    const { rows } = await pool.query("DELETE FROM patrons WHERE id = $1 RETURNING *", [id])
    return rows[0]
}
