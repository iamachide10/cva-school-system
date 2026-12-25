import bcrypt from "bcryptjs";
import { pool } from "../../config/database.js";

const [name, phone, password] = process.argv.slice(2);
if (!name || !phone || !(password?.length >= 8)) {
  console.log('Usage: node src/database/seeders/createAdmin.js "Name" 0240000000 password123');
} else {
  await pool.query(
    `INSERT INTO users (full_name, phone_number, password_hash, role, account_status)
     VALUES ($1, $2, $3, 'admin', 'active')`,
    [name, phone, await bcrypt.hash(password, 10)]
  );
  console.log("Admin created");
}
await pool.end();