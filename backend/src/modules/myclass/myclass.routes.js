import { Router } from "express";
import { pool } from "../../config/database.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";

export const myClassRoutes = Router();
myClassRoutes.use(authenticate, authorize("teacher"));

const mine = `class_teachers ct JOIN academic_years y ON y.id = ct.academic_year_id AND y.status = 'active'`;
const myStudent = `EXISTS (SELECT 1 FROM ${mine}
  JOIN student_enrollments e ON e.class_id = ct.class_id AND e.academic_year_id = y.id
  WHERE ct.teacher_id = $1 AND e.student_id = $2)`;

myClassRoutes.get("/", async (req, res) => {
  const classes = await pool.query(
    `SELECT c.id, c.name FROM ${mine} JOIN classes c ON c.id = ct.class_id WHERE ct.teacher_id = $1`,
    [req.user.id]
  );
  const students = await pool.query(
    `SELECT s.id, s.full_name, e.class_id,
       EXISTS (SELECT 1 FROM removal_requests r WHERE r.student_id = s.id AND r.status = 'pending') AS pending
     FROM ${mine}
     JOIN student_enrollments e ON e.class_id = ct.class_id AND e.academic_year_id = y.id
     JOIN students s ON s.id = e.student_id AND s.status = 'active'
     WHERE ct.teacher_id = $1 ORDER BY s.gender DESC, s.full_name`,
    [req.user.id]
  );
  res.json({ classes: classes.rows, students: students.rows });
});

myClassRoutes.post("/:classId/students", async (req, res) => {
  const name = String(req.body.name ?? "").trim();
  if (!name) return res.status(400).json({ message: "Enter a name" });
  const result = await pool.query(
    `WITH allowed AS (SELECT ct.class_id, y.id AS year_id FROM ${mine}
       WHERE ct.teacher_id = $1 AND ct.class_id = $2),
     s AS (INSERT INTO students (full_name, gender) SELECT $3, $4 FROM allowed RETURNING id)
     INSERT INTO student_enrollments (student_id, class_id, academic_year_id)
     SELECT s.id, allowed.class_id, allowed.year_id FROM s, allowed`,
    [req.user.id, req.params.classId, name, req.body.gender]
  );
  if (!result.rowCount) return res.status(403).json({ message: "Not your class" });
  res.status(201).json({});
});

myClassRoutes.patch("/students/:id", async (req, res) => {
  const name = String(req.body.name ?? "").trim();
  if (!name) return res.status(400).json({ message: "Enter a name" });
  const result = await pool.query(
    `UPDATE students SET full_name = $3 WHERE id = $2 AND ${myStudent}`,
    [req.user.id, req.params.id, name]
  );
  if (!result.rowCount) return res.status(403).json({ message: "Not your student" });
  res.json({});
});

myClassRoutes.post("/students/:id/removal", async (req, res) => {
  const result = await pool.query(
    `INSERT INTO removal_requests (student_id, requested_by) SELECT $2::bigint, $1::bigint WHERE ${myStudent}`,
    [req.user.id, req.params.id]
  );
  if (!result.rowCount) return res.status(403).json({ message: "Not your student" });
  res.status(201).json({});
});