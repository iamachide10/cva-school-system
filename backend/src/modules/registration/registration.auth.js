import { Router } from "express";
import { pool } from "../../config/database.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";

export const registrationRoutes = Router();
registrationRoutes.use(authenticate, authorize("admin"));

registrationRoutes.get("/", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT r.id, u.full_name, u.phone_number, r.created_at
     FROM registration_requests r JOIN users u ON u.id = r.user_id
     WHERE r.status = 'pending' ORDER BY r.created_at`
  );
  res.json(rows);
});

registrationRoutes.patch("/:id", async (req, res) => {
  const { status } = req.body ?? {};
  if (!["approved", "rejected"].includes(status)) {
    return res.status(400).json({ message: "Status must be approved or rejected" });
  }
  const { rows } = await pool.query(
    `WITH reviewed AS (
       UPDATE registration_requests SET status = $1, reviewed_by = $2, reviewed_at = NOW()
       WHERE id = $3 AND status = 'pending' RETURNING user_id
     ), activated AS (
       UPDATE users SET account_status = 'active'
       WHERE $1 = 'approved' AND id IN (SELECT user_id FROM reviewed)
     )
     SELECT user_id FROM reviewed`,
    [status, req.user.id, req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ message: "No pending request found" });
  res.json({ message: `Request ${status}` });
});