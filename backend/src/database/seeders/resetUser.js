import bcrypt from "bcryptjs";
import { pool } from "../../config/database.js";

const [phone, password] = process.argv.slice(2);
const result = await pool.query(
  "UPDATE users SET password_hash = $1 WHERE phone_number = $2",
  [await bcrypt.hash(password, 10), phone]
);
console.log(result.rowCount ? "Password changed" : "No user with that phone");
await pool.end();
