import { pool } from "../../config/database.js";

const students = [
    ["Daniel Mensah", "Male"],
    ["Abigail Owusu", "Female"],
    ["Samuel Boateng", "Male"],
    ["Grace Asare", "Female"],
    ["Michael Ofori", "Male"],
    ["Esther Antwi", "Female"],
    ["Emmanuel Addo", "Male"],
    ["Deborah Frimpong", "Female"],
    ["Joseph Appiah", "Male"],
    ["Ruth Acheampong", "Female"]
];

const classId = 9;
const academicYearId = 1;

const client = await pool.connect();

try {
    await client.query("BEGIN");

    for (const [fullName, gender] of students) {
        const result = await client.query(`
            INSERT INTO students (full_name, gender)
            VALUES ($1, $2)
            RETURNING id, full_name
        `, [fullName, gender]);

        const student = result.rows[0];

        await client.query(`
            INSERT INTO student_enrollments
                (student_id, class_id, academic_year_id)
            VALUES ($1, $2, $3)
        `, [student.id, classId, academicYearId]);

        console.log(`Added: ${student.full_name} (ID: ${student.id})`);
    }

    await client.query("COMMIT");
    console.log("\nSuccessfully added and enrolled all 10 students in JHS 2.");

} catch (error) {
    await client.query("ROLLBACK");
    console.error("Error:", error.message);
} finally {
    client.release();
    await pool.end();
}
