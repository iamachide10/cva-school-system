import pool from "../config/db.js"

export async function getStats() {
    const { rows } = await pool.query(`
        SELECT
            (SELECT COUNT(*)::int FROM books) AS total_titles,
            (SELECT COALESCE(SUM(total_copies), 0)::int FROM books) AS total_copies,
            (SELECT COALESCE(SUM(available_copies), 0)::int FROM books) AS available_copies,
            (SELECT COUNT(*)::int FROM patrons) AS total_patrons,
            (SELECT COUNT(*)::int FROM loans WHERE status = 'active') AS active_loans,
            (SELECT COUNT(*)::int FROM loans WHERE status = 'active' AND due_date < now()) AS overdue_loans
    `)
    return rows[0]
}

export async function getAvailability() {
    const { rows } = await pool.query(`
        SELECT id, title, author, subject, total_copies, available_copies
        FROM books
        ORDER BY title ASC
    `)
    return rows
}

export async function getActivity(limit = 20) {
    const { rows } = await pool.query(
        "SELECT * FROM activity_log ORDER BY created_at DESC, id DESC LIMIT $1",
        [limit]
    )
    return rows
}

export async function logActivity(action, details) {
    await pool.query(
        "INSERT INTO activity_log (action, details) VALUES ($1, $2)",
        [action, details]
    )
}
