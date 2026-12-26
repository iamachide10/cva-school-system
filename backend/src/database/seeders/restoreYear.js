import { pool } from "../../config/database.js";

const client = await pool.connect();
try {
  await client.query("BEGIN");
  const old = (await client.query(
    `SELECT y.id, y.name, COUNT(e.id) AS students FROM academic_years y
     LEFT JOIN student_enrollments e ON e.academic_year_id = y.id
     WHERE y.status = 'completed'
     GROUP BY y.id ORDER BY COUNT(e.id) DESC, y.id DESC LIMIT 1`
  )).rows[0];
  if (!old) throw new Error("No previous year found");

  await client.query("UPDATE academic_terms SET status = 'closed' WHERE status = 'open'");
  await client.query("UPDATE academic_years SET status = 'planned' WHERE status = 'active'");
  await client.query("UPDATE academic_years SET status = 'active' WHERE id = $1", [old.id]);
  await client.query(
    `UPDATE academic_terms SET status = 'open' WHERE id = (
       SELECT id FROM academic_terms WHERE academic_year_id = $1
       ORDER BY opened_at DESC NULLS LAST, term_number LIMIT 1)`,
    [old.id]
  );
  const sheets = await client.query("SELECT COUNT(*) FROM mark_sheets WHERE academic_year_id = $1", [old.id]);
  await client.query("COMMIT");
  console.log(`Restored ${old.name}: ${old.students} students, ${sheets.rows[0].count} mark sheets`);
} catch (error) {
  await client.query("ROLLBACK");
  console.error(error.message);
} finally {
  client.release();
  await pool.end();
}
