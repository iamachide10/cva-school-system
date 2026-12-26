import { pool } from "./src/config/database.js";

try {
  const result = await pool.query(
    "SELECT id, name, school_level FROM classes ORDER BY id"
  );

  console.table(result.rows);
} catch (error) {
  console.error(error);
} finally {
  await pool.end();
}
