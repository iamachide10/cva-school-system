import { pool } from "../../config/database.js";

for (const table of ["students", "student_enrollments"]) {
    const result = await pool.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE table_name = $1
        ORDER BY ordinal_position
    `, [table]);

    console.log(`\n--- ${table} ---`);
    console.table(result.rows);
}

await pool.end();
