import bcrypt from "bcryptjs";
import { pool } from "../../config/database.js";

const hash = await bcrypt.hash("Admin12345", 10);
const { rows } = await pool.query(
  "UPDATE users SET password_hash = $1, account_status = 'active' WHERE role = 'admin' RETURNING phone_number",
  [hash]
);
console.log(rows);
await pool.end();
