import pool from "../config/db.js"

export async function getAllBooks({ search, subject }) {
    const conditions = []
    const values = []

    if (search) {
        values.push(`%${search}%`)
        conditions.push(`(title ILIKE $${values.length} OR author ILIKE $${values.length} OR isbn ILIKE $${values.length} OR subject ILIKE $${values.length})`)
    }
    if (subject) {
        values.push(subject)
        conditions.push(`subject = $${values.length}`)
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""
    const { rows } = await pool.query(
        `SELECT * FROM books ${where} ORDER BY title ASC`,
        values
    )
    return rows
}

export async function getBookById(id) {
    const { rows } = await pool.query("SELECT * FROM books WHERE id = $1", [id])
    return rows[0]
}

export async function getSubjects() {
    const { rows } = await pool.query(
        "SELECT DISTINCT subject FROM books WHERE subject IS NOT NULL ORDER BY subject"
    )
    return rows.map(r => r.subject)
}

export async function createBook({ title, author, isbn, subject, published_year, total_copies, format, shelf_location }) {
    const copies = total_copies ?? 1
    const bookFormat = format === "Electronic" ? "Electronic" : "Physical"
    const { rows } = await pool.query(
        `INSERT INTO books (title, author, isbn, subject, published_year, total_copies, available_copies, format, shelf_location)
         VALUES ($1,$2,$3,$4,$5,$6,$6,$7,$8) RETURNING *`,
        [
            title, author, isbn || null, subject || null, published_year || null, copies,
            bookFormat,
            bookFormat === "Electronic" ? null : shelf_location || null,
        ]
    )
    return rows[0]
}

export async function updateBook(id, { title, author, isbn, subject, published_year, total_copies, format, shelf_location }) {
    // Adjust available copies by the same delta as total copies, floored at 0.
    // Electronic books never keep a shelf location.
    const { rows } = await pool.query(
        `UPDATE books SET
            title = COALESCE($2, title),
            author = COALESCE($3, author),
            isbn = COALESCE($4, isbn),
            subject = COALESCE($5, subject),
            published_year = COALESCE($6, published_year),
            available_copies = CASE
                WHEN $7::int IS NULL THEN available_copies
                ELSE GREATEST(available_copies + ($7::int - total_copies), 0)
            END,
            total_copies = COALESCE($7, total_copies),
            format = COALESCE($8, format),
            shelf_location = CASE
                WHEN COALESCE($8, format) = 'Electronic' THEN NULL
                ELSE COALESCE($9, shelf_location)
            END
         WHERE id = $1 RETURNING *`,
        [id, title, author, isbn, subject, published_year, total_copies, format, shelf_location]
    )
    return rows[0]
}

export async function deleteBook(id) {
    const { rows } = await pool.query("DELETE FROM books WHERE id = $1 RETURNING *", [id])
    return rows[0]
}
