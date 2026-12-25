import jwt from "jsonwebtoken";
import { env } from "../config/environment.js";
import { pool } from "../config/database.js";

export async function authenticate(req, res, next) {
  let id;
  try {
    const token = req.headers.authorization?.split(" ")[1];
    ({ id } = jwt.verify(token, env.jwtSecret));
  } catch {
    return res.status(401).json({ message: "Please log in" });
  }
  const { rows } = await pool.query(
    "SELECT id, full_name, role FROM users WHERE id = $1 AND account_status = 'active'",
    [id]
  );
  if (!rows[0]) return res.status(401).json({ message: "Account not active" });
  req.user = rows[0];
  next();
}