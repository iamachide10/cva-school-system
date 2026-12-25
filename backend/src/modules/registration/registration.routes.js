import { Router } from "express";
import { pool } from "../../config/database.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";

export const registrationRoutes = Router();
registrationRoutes.use(authenticate, authorize("admin"));

registrationRoutes.get("/", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT r.id, u.full_name, u.phone_number,
      array_remove(array_agg(DISTINCT CASE c.school_level WHEN 'jhs' THEN 'JHS' WHEN 'primary' THEN 'Primary' END || ' – ' || s.name), NULL) AS subjects
     FROM registration_requests r
     JOIN users u ON u.id = r.user_id
     LEFT JOIN assignment_requests a ON a.registration_request_id = r.id
     LEFT JOIN class_subjects cs ON cs.id = a.class_subject_id
     LEFT JOIN classes c ON c.id = cs.class_id
     LEFT JOIN subjects s ON s.id = cs.subject_id
     WHERE r.status = 'pending'
     GROUP BY r.id, u.id ORDER BY r.created_at`
  );
  res.json(rows);
});

registrationRoutes.patch("/:id", async (req, res) => {
  const { status } = req.body ?? {};
  if (!["approved", "rejected"].includes(status)) {
    return res.status(400).json({ message: "Status must be approved or rejected" });
  }
  const client = await pool.connect();
  const fail = async (code, message) => {
    await client.query("ROLLBACK");
    res.status(code).json({ message });
  };
  try {
    await client.query("BEGIN");
    const found = await client.query(
      `UPDATE registration_requests SET status = $1, reviewed_by = $2, reviewed_at = NOW()
       WHERE id = $3 AND status = 'pending' RETURNING user_id`,
      [status, req.user.id, req.params.id]
    );
    if (!found.rowCount) return await fail(404, "No pending request found");
    const userId = found.rows[0].user_id;

    if (status === "approved") {
      const year = await client.query("SELECT id FROM academic_years WHERE status = 'active'");
      if (!year.rowCount) return await fail(400, "Create an academic year first");
      await client.query("UPDATE users SET account_status = 'active' WHERE id = $1", [userId]);
      await client.query(
        `INSERT INTO teacher_assignments (teacher_id, class_subject_id, academic_year_id, assigned_by)
         SELECT $1, class_subject_id, $2, $3 FROM assignment_requests
         WHERE registration_request_id = $4
         ON CONFLICT DO NOTHING`,
        [userId, year.rows[0].id, req.user.id, req.params.id]
      );
    }

    const reviewed = await client.query(
      `UPDATE assignment_requests a SET reviewed_by = $1, reviewed_at = NOW(),
         status = CASE WHEN EXISTS (SELECT 1 FROM teacher_assignments t
           WHERE t.teacher_id = $2 AND t.class_subject_id = a.class_subject_id)
           THEN 'approved' ELSE 'rejected' END
       WHERE registration_request_id = $3 RETURNING status`,
      [req.user.id, userId, req.params.id]
    );
    await client.query("COMMIT");

    const skipped = reviewed.rows.filter((r) => r.status === "rejected").length;
    res.json({
      message: status === "approved" && skipped
        ? `Approved, but ${skipped} subject(s) already have a teacher`
        : `Request ${status}`,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});