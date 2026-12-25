import { pool } from "../../config/database.js";

const result = await pool.query(`
    SELECT
        id,
        teacher_id,
        class_subject_id,
        academic_year_id,
        assigned_by,
        status
    FROM teacher_assignments
    WHERE teacher_id = 3
    ORDER BY id
`);

console.table(result.rows);

await pool.end();
