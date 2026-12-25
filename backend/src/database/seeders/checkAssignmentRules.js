import { pool } from "../../config/database.js";

const result = await pool.query(`
    SELECT
        conname,
        pg_get_constraintdef(oid) AS definition
    FROM pg_constraint
    WHERE conrelid = 'teacher_assignments'::regclass
`);

console.table(result.rows);

await pool.end();
