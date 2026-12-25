import { pool } from "../../config/database.js";

const result = await pool.query(`
    SELECT
        ta.id AS assignment_id,
        ta.teacher_id,
        ta.status AS assignment_status,
        ta.academic_year_id,
        c.id AS class_id,
        c.name AS class_name,
        s.id AS subject_id,
        s.name AS subject_name
    FROM teacher_assignments ta
    JOIN class_subjects cs
        ON cs.id = ta.class_subject_id
    JOIN classes c
        ON c.id = cs.class_id
    JOIN subjects s
        ON s.id = cs.subject_id
    WHERE ta.teacher_id = $1
    ORDER BY s.name, c.name
`, [3]);

console.table(result.rows);

await pool.end();
