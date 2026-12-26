import { pool } from "./src/config/database.js";

try {
  const result = await pool.query(
    "SELECT name FROM schema_migrations ORDER BY name"
  );

  console.log("Recorded migrations:");
  console.table(result.rows);
  console.log("Total:", result.rowCount);
} catch (error) {
  console.error(error.message);
} finally {
  await pool.end();
}
