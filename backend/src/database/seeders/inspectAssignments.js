import { pool } from "../../config/database.js";

const tables = ["teacher_assignments", "assignment_requests", "class_subjects"];

for (const table of tables) {
    const result = await pool.query(`
        SELECT column_name, data_type
        FROM information_schema.columns
        WHERE table_name = $1
        ORDER BY ordinal_position
    `, [table]);

    console.log(`\n--- ${table} ---`);
    console.table(result.rows);
}

await pool.end();
