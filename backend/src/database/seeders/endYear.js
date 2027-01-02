import { pool } from "../../config/database.js";

const result = await pool.query(
  "UPDATE academic_years SET end_date = CURRENT_DATE - 1 WHERE status = 'active' RETURNING name, end_date"
);
console.table(result.rows);
await pool.end();
