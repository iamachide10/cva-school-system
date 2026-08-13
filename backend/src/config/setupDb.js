import bcrypt from "bcryptjs"
import pool from "./db.js"

const schema = `
CREATE TABLE IF NOT EXISTS public.books (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    author VARCHAR(255) NOT NULL,
    isbn VARCHAR(20) UNIQUE,
    subject VARCHAR(100),
    published_year INTEGER,
    total_copies INTEGER NOT NULL DEFAULT 1 CHECK (total_copies >= 0),
    available_copies INTEGER NOT NULL DEFAULT 1 CHECK (available_copies >= 0),
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.patrons (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(30),
    patron_type VARCHAR(20) NOT NULL DEFAULT 'Adult'
        CHECK (patron_type IN ('Adult', 'Student', 'Senior', 'Child', 'Staff')),
    status VARCHAR(20) NOT NULL DEFAULT 'Active'
        CHECK (status IN ('Active', 'Suspended', 'Expired')),
    join_date DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS public.loans (
    id SERIAL PRIMARY KEY,
    book_id INTEGER NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
    patron_id INTEGER NOT NULL REFERENCES public.patrons(id) ON DELETE CASCADE,
    checkout_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    due_date TIMESTAMPTZ NOT NULL,
    return_date TIMESTAMPTZ,
    renewals_count INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'returned'))
);

CREATE TABLE IF NOT EXISTS public.activity_log (
    id SERIAL PRIMARY KEY,
    action VARCHAR(30) NOT NULL,
    details TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.patrons ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE public.patrons ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'patron';

ALTER TABLE public.books ADD COLUMN IF NOT EXISTS format VARCHAR(20) NOT NULL DEFAULT 'Physical';
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS shelf_location VARCHAR(60);
`

// Shelf layout: subject sections mapped to aisles, shelves lettered top-down.
//   Aisle 1 Fiction · Aisle 2 Children · Aisle 3 Science · Aisle 4 Technology
//   Aisle 5 History · Aisle 6 Philosophy & Psychology
// Electronic titles have no shelf location — they are borrowed online.
const seedBooks = [
    // [title, author, isbn, subject, year, total, available, format, shelf_location]
    ["The Great Gatsby", "F. Scott Fitzgerald", "9780743273565", "Fiction", 1925, 4, 4, "Physical", "Aisle 1 · Shelf A"],
    ["To Kill a Mockingbird", "Harper Lee", "9780061120084", "Fiction", 1960, 3, 3, "Physical", "Aisle 1 · Shelf A"],
    ["1984", "George Orwell", "9780451524935", "Fiction", 1949, 5, 5, "Physical", "Aisle 1 · Shelf B"],
    ["A Brief History of Time", "Stephen Hawking", "9780553380163", "Science", 1988, 2, 2, "Electronic", null],
    ["The Selfish Gene", "Richard Dawkins", "9780198788607", "Science", 1976, 2, 2, "Physical", "Aisle 3 · Shelf A"],
    ["Sapiens", "Yuval Noah Harari", "9780062316097", "History", 2011, 4, 4, "Electronic", null],
    ["Guns, Germs, and Steel", "Jared Diamond", "9780393317558", "History", 1997, 2, 2, "Physical", "Aisle 5 · Shelf A"],
    ["Clean Code", "Robert C. Martin", "9780132350884", "Technology", 2008, 3, 3, "Electronic", null],
    ["The Pragmatic Programmer", "Andrew Hunt", "9780201616224", "Technology", 1999, 2, 2, "Electronic", null],
    ["Introduction to Algorithms", "Thomas H. Cormen", "9780262033848", "Technology", 2009, 2, 2, "Physical", "Aisle 4 · Shelf A"],
    ["Pride and Prejudice", "Jane Austen", "9780141439518", "Fiction", 1813, 3, 3, "Physical", "Aisle 1 · Shelf B"],
    ["The Art of War", "Sun Tzu", "9781590302255", "Philosophy", -500, 2, 2, "Physical", "Aisle 6 · Shelf A"],
    ["Meditations", "Marcus Aurelius", "9780812968255", "Philosophy", 180, 2, 2, "Physical", "Aisle 6 · Shelf A"],
    ["Thinking, Fast and Slow", "Daniel Kahneman", "9780374533557", "Psychology", 2011, 3, 3, "Physical", "Aisle 6 · Shelf B"],
    ["The Very Hungry Caterpillar", "Eric Carle", "9780399226908", "Children", 1969, 5, 5, "Physical", "Aisle 2 · Shelf A"],
]


const seedPatrons = [
    ["Alice Mensah", "alice.mensah@example.com", "+233201234567", "Adult", "Active"],
    ["Kwame Boateng", "kwame.boateng@example.com", "+233209876543", "Student", "Active"],
    ["Grace Owusu", "grace.owusu@example.com", "+233244555666", "Senior", "Active"],
    ["Yaw Darko", "yaw.darko@example.com", "+233277111222", "Child", "Active"],
    ["Efua Asante", "efua.asante@example.com", "+233266333444", "Staff", "Active"],
    ["Kojo Antwi", "kojo.antwi@example.com", "+233255777888", "Adult", "Suspended"],
]
async function backfillBookDetails() {
    // Assign format + shelf location to already-seeded books that don't have one yet
    for (const [title, , , , , , , format, shelf] of seedBooks) {
        await pool.query(
            `UPDATE books SET format = $2, shelf_location = $3
             WHERE title = $1 AND shelf_location IS NULL AND format = 'Physical'`,
            [title, format, shelf]
        )
    }
    console.log("Book formats and shelf locations set.")
}

async function seedAuth() {
    // Librarian staff account (idempotent — kept in sync with the librarian role)
    const librarianHash = await bcrypt.hash("admin123", 10)
    await pool.query(
        `INSERT INTO patrons (name, email, phone, patron_type, status, role, password_hash)
         VALUES ('Head Librarian', 'librarian@library.com', NULL, 'Staff', 'Active', 'librarian', $1)
         ON CONFLICT (email) DO UPDATE SET role = 'librarian'`,
        [librarianHash]
    )
    // Give any patron without a password the default demo password
    const patronHash = await bcrypt.hash("patron123", 10)
    await pool.query(
        "UPDATE patrons SET password_hash = $1 WHERE password_hash IS NULL",
        [patronHash]
    )
    console.log("Auth accounts ready (librarian@library.com / admin123, patrons default: patron123).")
}

async function setup() {
    try {
        await pool.query(schema)
        console.log("Tables created.")

        const { rows } = await pool.query("SELECT COUNT(*)::int AS count FROM books")
        if (rows[0].count > 0) {
            await seedAuth()
            await backfillBookDetails()
            console.log("Database already seeded, skipping.")
            return
        }

        for (const b of seedBooks) {
            await pool.query(
                `INSERT INTO books (title, author, isbn, subject, published_year, total_copies, available_copies, format, shelf_location)
                 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
                b
            )
        }
        for (const p of seedPatrons) {
            await pool.query(
                `INSERT INTO patrons (name, email, phone, patron_type, status)
                 VALUES ($1,$2,$3,$4,$5)`,
                p
            )
        }
        await pool.query(
            "INSERT INTO activity_log (action, details) VALUES ($1, $2)",
            ["system", "Library database initialised with starter collection"]
        )
        await seedAuth()
        console.log("Seed data inserted.")
    } catch (error) {
        console.error("Setup failed:", error)
        process.exitCode = 1
    } finally {
        await pool.end()
    }
}

setup()
