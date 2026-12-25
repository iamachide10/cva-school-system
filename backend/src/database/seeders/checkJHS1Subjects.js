import { pool } from "../../config/database.js";

const result = await pool.query(`
    SELECT
        cs.id AS class_subject_id,
        c.name AS class_name,
        s.name AS subject_name
    FROM class_subjects cs
    JOIN classes c ON c.id = cs.class_id
    JOIN subjects s ON s.id = cs.subject_id
    WHERE c.id = 1
    ORDER BY s.name
`);

console.table(result.rows);

await pool.end();
