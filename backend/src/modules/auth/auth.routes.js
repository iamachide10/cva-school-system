import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../../config/database.js";
import { env } from "../../config/environment.js";

export const authRoutes = Router();

authRoutes.get("/options", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT DISTINCT c.school_level AS level, s.id, s.name FROM class_subjects cs
     JOIN classes c ON c.id = cs.class_id JOIN subjects s ON s.id = cs.subject_id
     ORDER BY s.name`
  );
  res.json(rows);
});
authRoutes.post("/register", async (req, res) => {
  const phone = String(req.body?.phone ?? "").trim();
 const { fullName, password, level, subjectIds = [] } = req.body ?? {};

  if (!fullName?.trim() || !/^0\d{9}$/.test(phone) || !(password?.length >= 4) || !["primary", "jhs"].includes(level) || !subjectIds.length
) {
    return res.status(400).json({ message: "Enter your name, 10-digit phone, 8+ character password and subjects" });
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const user = await client.query(
      "INSERT INTO users (full_name, phone_number, password_hash) VALUES ($1, $2, $3) RETURNING id",
      [fullName.trim(), phone, await bcrypt.hash(password, 10)]
    );
    const request = await client.query(
      "INSERT INTO registration_requests (user_id) VALUES ($1) RETURNING id",
      [user.rows[0].id]
    );
   await client.query(
  `INSERT INTO assignment_requests (registration_request_id, class_subject_id)
   SELECT $1, cs.id FROM class_subjects cs
   JOIN classes c ON c.id = cs.class_id
   WHERE c.school_level = $2 AND cs.subject_id = ANY($3::bigint[])`,
  [request.rows[0].id, level, subjectIds]
);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    if (error.code === "23505") return res.status(409).json({ message: "Phone already registered" });
    throw error;
  } finally {
    client.release();
  }
  res.status(201).json({ message: "Registered. Wait for admin approval." });
});


authRoutes.post("/login", async (req, res) => {
   const phone = String(req.body?.phone ?? "").trim();
  const password = String(req.body?.password ?? "");
  
  const { rows } = await pool.query("SELECT * FROM users WHERE phone_number = $1", [phone]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password ?? "", user.password_hash))) {
    return res.status(401).json({ message: "Wrong phone or password" });
  }
  if (user.account_status !== "active") {
    return res.status(403).json({ message: "Account not approved or suspended" });
  }
  const token = jwt.sign({ id: user.id }, env.jwtSecret, { expiresIn: "30d" });
  res.json({ token, user: { id: user.id, fullName: user.full_name, role: user.role } });
});



authRoutes.post("/forgot-password", async (req, res) => {
  const phone = String(req.body?.phone ?? "").trim();
  const newPassword = String(req.body?.newPassword ?? "");

  // Validate phone number and password
  if (!/^0\d{9}$/.test(phone) || newPassword.length < 4) {
    return res.status(400).json({
      message: "Enter a valid phone number and password of at least 8 characters."
    });
  }

  try {
    // Check whether the phone number is registered
    const { rows } = await pool.query(
      "SELECT id FROM users WHERE phone_number = $1",
      [phone]
    );

    if (!rows.length) {
      return res.status(404).json({
        message: "No account found with this phone number."
      });
    }

    // Hash the new password using the existing bcrypt method
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update the user's password
    await pool.query(
      "UPDATE users SET password_hash = $1 WHERE phone_number = $2",
      [hashedPassword, phone]
    );

    return res.json({
      message: "Password changed successfully. You can now sign in."
    });

  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      message: "Something went wrong. Please try again."
    });
  }
});
