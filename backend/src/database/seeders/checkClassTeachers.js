import { pool } from "../../config/database.js";

const result = await pool.query(`
  SELECT
    ct.teacher_id,
    ct.class_id,
    c.name AS class_name,
    y.status AS academic_year_status
  FROM class_teachers ct
  JOIN classes c ON c.id = ct.class_id
  JOIN academic_years y ON y.id = ct.academic_year_id
  ORDER BY c.name
`);

console.table(result.rows);

await pool.end();
