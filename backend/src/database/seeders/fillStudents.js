import { pool } from "../../config/database.js";

const result = await pool.query(`
WITH y AS (SELECT id FROM academic_years WHERE status = 'active'),
need AS (
  SELECT c.id AS class_id, (20 - COUNT(s.id))::int AS missing,
    COALESCE((SELECT MAX(split_part(student_number, '-', 3)::int) FROM students
              WHERE student_number LIKE 'TEST-' || c.id || '-%'), 0) AS last_no
  FROM classes c CROSS JOIN y
  LEFT JOIN student_enrollments e ON e.class_id = c.id AND e.academic_year_id = y.id
  LEFT JOIN students s ON s.id = e.student_id AND s.status = 'active'
  GROUP BY c.id
),
added AS (
  INSERT INTO students (student_number, full_name, gender)
  SELECT 'TEST-' || class_id || '-' || (last_no + n),
    (ARRAY['Mensah','Owusu','Asante','Boateng','Appiah','Addo','Ofori','Darko','Ansah','Frimpong'])
      [((class_id * 3 + last_no + n) % 10)::int + 1] || ' ' ||
    CASE WHEN n % 2 = 0
      THEN (ARRAY['Kofi','Kwame','Yaw','Kwesi','Kojo','Fiifi','Ebo','Nana','Kweku','Paa'])[((n / 2) % 10) + 1]
      ELSE (ARRAY['Ama','Akosua','Abena','Adwoa','Efua','Esi','Afia','Akua','Yaa','Araba'])[((n / 2) % 10) + 1]
    END,
    CASE WHEN n % 2 = 0 THEN 'male' ELSE 'female' END
  FROM need, generate_series(1, missing) AS n
  RETURNING id, student_number
)
INSERT INTO student_enrollments (student_id, class_id, academic_year_id)
SELECT added.id, split_part(added.student_number, '-', 2)::bigint, y.id
FROM added, y
`);
console.log(`Added ${result.rowCount} students`);
await pool.end();
