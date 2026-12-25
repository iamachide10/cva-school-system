import { pool } from "../../config/database.js";

const show = async (title, sql) => {
  console.log(title);
  console.table((await pool.query(sql)).rows);
};

await show("Open term", `SELECT t.name, y.name AS year FROM academic_terms t
  JOIN academic_years y ON y.id = t.academic_year_id
  WHERE t.status = 'open' AND y.status = 'active'`);
await show("Teacher subjects", `SELECT u.full_name, u.phone_number, c.name AS class, s.name AS subject
  FROM users u
  LEFT JOIN teacher_assignments a ON a.teacher_id = u.id AND a.status = 'active'
  LEFT JOIN class_subjects cs ON cs.id = a.class_subject_id
  LEFT JOIN classes c ON c.id = cs.class_id
  LEFT JOIN subjects s ON s.id = cs.subject_id
  WHERE u.role = 'teacher' ORDER BY u.full_name, c.name`);
await show("Students per class", `SELECT c.name, COUNT(*) AS students FROM student_enrollments e
  JOIN classes c ON c.id = e.class_id
  JOIN academic_years y ON y.id = e.academic_year_id AND y.status = 'active'
  GROUP BY c.name ORDER BY c.name`);
await pool.end();
