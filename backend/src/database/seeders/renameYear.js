import { pool } from "../../config/database.js";

const result = await pool.query(
  "UPDATE academic_years SET name = $1 WHERE name = $2",
  ["2026/2027", "John Kyei Okyere"]
);
console.log(`Renamed ${result.rowCount} year`);
await pool.end();
