import { pool } from "../../config/database.js";

const result = await pool.query(`
    SELECT DISTINCT
        c.id,
        c.name
    FROM teacher_subjects AS ts
    JOIN classes AS c
        ON c.id = ts.class_id
    WHERE ts.teacher_id = $1
`, [3]);

console.table(result.rows);

await pool.end();
