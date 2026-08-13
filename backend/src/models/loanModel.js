import pool from "../config/db.js"

const LOAN_PERIOD_DAYS = parseInt(process.env.LOAN_PERIOD_DAYS || "14", 10)

const LOAN_SELECT = `
    SELECT l.*, b.title AS book_title, b.author AS book_author,
           b.format AS format, b.shelf_location AS shelf_location,
           p.name AS patron_name, p.email AS patron_email,
           (l.status = 'active' AND l.due_date < now()) AS is_overdue
    FROM loans l
    JOIN books b ON b.id = l.book_id
    JOIN patrons p ON p.id = l.patron_id
`

export async function getAllLoans({ status }) {
    let where = ""
    if (status === "active") where = "WHERE l.status = 'active'"
    else if (status === "overdue") where = "WHERE l.status = 'active' AND l.due_date < now()"
    else if (status === "returned") where = "WHERE l.status = 'returned'"

    const { rows } = await pool.query(
        `${LOAN_SELECT} ${where} ORDER BY l.checkout_date DESC`
    )
    return rows
}

export async function getLoansForPatron(patron_id) {
    const { rows } = await pool.query(
        `${LOAN_SELECT} WHERE l.patron_id = $1 ORDER BY l.checkout_date DESC`,
        [patron_id]
    )
    
    return rows
}

export async function getLoanById(id) {
    const { rows } = await pool.query(`${LOAN_SELECT} WHERE l.id = $1`, [id])
    return rows[0]
}

export async function checkoutBook({ book_id, patron_id }) {
    const client = await pool.connect()
    try {
        await client.query("BEGIN")

        const bookRes = await client.query(
            "SELECT * FROM books WHERE id = $1 FOR UPDATE",
            [book_id]
        )
        const book = bookRes.rows[0]
        if (!book) throw Object.assign(new Error("Book not found"), { status: 404 })
        if (book.available_copies < 1)
            throw Object.assign(new Error("No copies of this book are currently available"), { status: 400 })

        const patronRes = await client.query("SELECT * FROM patrons WHERE id = $1", [patron_id])
        const patron = patronRes.rows[0]
        if (!patron) throw Object.assign(new Error("Patron not found"), { status: 404 })
        if (patron.status !== "Active")
            throw Object.assign(new Error(`Patron account is ${patron.status.toLowerCase()} and cannot borrow`), { status: 400 })

        const loanRes = await client.query(
            `INSERT INTO loans (book_id, patron_id, due_date)
             VALUES ($1, $2, now() + make_interval(days => $3)) RETURNING *`,
            [book_id, patron_id, LOAN_PERIOD_DAYS]
        )
        await client.query(
            "UPDATE books SET available_copies = available_copies - 1 WHERE id = $1",
            [book_id]
        )
        await client.query(
            "INSERT INTO activity_log (action, details) VALUES ($1, $2)",
            ["checkout", `"${book.title}" checked out to ${patron.name}`]
        )

        await client.query("COMMIT")
        return getLoanById(loanRes.rows[0].id)
    } catch (error) {
        await client.query("ROLLBACK")
        throw error
    } finally {
        client.release()
    }
}

export async function returnBook(loan_id) {
    const client = await pool.connect()
    try {
        await client.query("BEGIN")

        const loanRes = await client.query(
            `SELECT l.*, b.title AS book_title, p.name AS patron_name
             FROM loans l
             JOIN books b ON b.id = l.book_id
             JOIN patrons p ON p.id = l.patron_id
             WHERE l.id = $1 FOR UPDATE OF l`,
            [loan_id]
        )
        const loan = loanRes.rows[0]
        if (!loan) throw Object.assign(new Error("Loan not found"), { status: 404 })
        if (loan.status === "returned")
            throw Object.assign(new Error("This loan has already been returned"), { status: 400 })

        await client.query(
            "UPDATE loans SET status = 'returned', return_date = now() WHERE id = $1",
            [loan_id]
        )
        await client.query(
            `UPDATE books SET available_copies = LEAST(available_copies + 1, total_copies)
             WHERE id = $1`,
            [loan.book_id]
        )
        await client.query(
            "INSERT INTO activity_log (action, details) VALUES ($1, $2)",
            ["return", `"${loan.book_title}" returned by ${loan.patron_name}`]
        )

        await client.query("COMMIT")
        return getLoanById(loan_id)
    } catch (error) {
        await client.query("ROLLBACK")
        throw error
    } finally {
        client.release()
    }
}

export async function renewLoan(loan_id) {
    const client = await pool.connect()
    try {
        await client.query("BEGIN")

        const loanRes = await client.query(
            `SELECT l.*, b.title AS book_title, p.name AS patron_name
             FROM loans l
             JOIN books b ON b.id = l.book_id
             JOIN patrons p ON p.id = l.patron_id
             WHERE l.id = $1 FOR UPDATE OF l`,
            [loan_id]
        )
        const loan = loanRes.rows[0]
        if (!loan) throw Object.assign(new Error("Loan not found"), { status: 404 })
        if (loan.status === "returned")
            throw Object.assign(new Error("Cannot renew a returned loan"), { status: 400 })

        await client.query(
            `UPDATE loans SET due_date = now() + make_interval(days => $2),
                              renewals_count = renewals_count + 1
             WHERE id = $1`,
            [loan_id, LOAN_PERIOD_DAYS]
        )
        await client.query(
            "INSERT INTO activity_log (action, details) VALUES ($1, $2)",
            ["renewal", `"${loan.book_title}" renewed for ${loan.patron_name}`]
        )

        await client.query("COMMIT")
        return getLoanById(loan_id)
    } catch (error) {
        await client.query("ROLLBACK")
        throw error
    } finally {
        client.release()
    }
}
