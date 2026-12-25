import { pool } from "../../config/database.js";

const result = await pool.query(
  "UPDATE classes SET name = $1, school_level = $2 WHERE id = $3",
  ["JHS 1", "jhs", 1]
);

console.log(result.rowCount ? "Class updated successfully" : "Class not found");

await pool.end();
