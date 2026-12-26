import { pool } from "./src/config/database.js";

try {
  console.log("\n--- AVAILABLE SUBJECTS ---");
  const subjects = await pool.query(
    "SELECT id, name FROM subjects ORDER BY name"
  );
  console.table(subjects.rows);

  console.log("\n--- SUBJECTS ALREADY LINKED TO CLASSES ---");
  const links = await pool.query(`
    SELECT
      c.id AS class_id,
      c.name AS class_name,
      s.id AS subject_id,
      s.name AS subject_name
    FROM class_subjects cs
    JOIN classes c ON c.id = cs.class_id
    JOIN subjects s ON s.id = cs.subject_id
    ORDER BY c.id, s.name
  `);
  console.table(links.rows);

} catch (error) {
  console.error(error);
} finally {
  await pool.end();
}
