import { pool } from "../../config/database.js";

const surnames = ["Mensah", "Owusu", "Asante", "Boateng", "Appiah", "Addo", "Ofori", "Darko", "Ansah", "Frimpong"];
const boys = ["Kofi", "Kwame", "Yaw", "Kwesi", "Kojo"];
const girls = ["Ama", "Akosua", "Abena", "Adwoa", "Efua"];

const result = await pool.query(
  `WITH y AS (SELECT id FROM academic_years WHERE status = 'active'),
   s AS (
     INSERT INTO students (student_number, full_name, gender)
     SELECT 'TEST-' || c.id || '-' || i,
       ($1::text[])[((c.id + i) % 10)::int + 1] || ' ' ||
         CASE WHEN i <= 5 THEN ($2::text[])[i] ELSE ($3::text[])[i - 5] END,
       CASE WHEN i <= 5 THEN 'male' ELSE 'female' END
     FROM classes c, generate_series(1, 10) i, y
     ON CONFLICT (student_number) DO NOTHING
     RETURNING id, student_number
   )
   INSERT INTO student_enrollments (student_id, class_id, academic_year_id)
   SELECT s.id, split_part(s.student_number, '-', 2)::bigint, y.id FROM s, y`,
  [surnames, boys, girls]
);
console.log(`Added ${result.rowCount} students`);
await pool.end();
