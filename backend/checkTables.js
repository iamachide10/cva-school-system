import { pool } from "./src/config/database.js";

try {
  const result = await pool.query(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
    ORDER BY table_name
  `);

  console.log("Tables in Neon:");
  console.table(result.rows);
  console.log("Total tables:", result.rowCount);
} catch (error) {
  console.error(error.message);
} finally {
  await pool.end();
}
