import { pool } from "../../config/database.js";

try {
    const result = await pool.query(`
        INSERT INTO teacher_assignments
            (teacher_id, class_subject_id, academic_year_id, assigned_by, status)
        VALUES
            (3, 21, 1, 1, 'active'),
            (3, 1, 1, 1, 'active')
        ON CONFLICT (teacher_id, class_subject_id, academic_year_id)
        DO UPDATE SET
            status = 'active',
            assigned_by = 1
        RETURNING *
    `);

    console.table(result.rows);
    console.log("JHS 1 assignments successfully added or activated.");

} catch (error) {
    console.error(error);
} finally {
    await pool.end();
}
