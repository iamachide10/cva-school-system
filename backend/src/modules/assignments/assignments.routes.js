import { Router } from "express";
import { pool } from "../../config/database.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";

export const assignmentRoutes = Router();
assignmentRoutes.use(authenticate, authorize("admin"));

assignmentRoutes.use(async (req, res, next) => {
  const { rows } = await pool.query("SELECT id FROM academic_years WHERE status = 'active'");
  if (!rows[0]) return res.status(400).json({ message: "Create an academic year first" });
  req.yearId = rows[0].id;
  next();
});

assignmentRoutes.get("/:classId", async (req, res) => {
  const values = [req.params.classId, req.yearId];
  const teachers = await pool.query(
    "SELECT id, full_name FROM users WHERE role = 'teacher' AND account_status = 'active' ORDER BY full_name"
  );
  const classTeacher = await pool.query(
    "SELECT teacher_id FROM class_teachers WHERE class_id = $1 AND academic_year_id = $2", values
  );
   const subjects = await pool.query(
    `SELECT cs.id, s.name,
       COALESCE(array_agg(t.teacher_id) FILTER (WHERE t.teacher_id IS NOT NULL), '{}') AS teacher_ids
     FROM class_subjects cs JOIN subjects s ON s.id = cs.subject_id
     LEFT JOIN teacher_assignments t ON t.class_subject_id = cs.id
       AND t.academic_year_id = $2 AND t.status = 'active'
     WHERE cs.class_id = $1 GROUP BY cs.id, s.name ORDER BY s.name`, values
  );
  res.json({
    teachers: teachers.rows,
    classTeacherIds: classTeacher.rows.map((r) => r.teacher_id),
    subjects: subjects.rows,
  });
});

assignmentRoutes.put("/:classId/class-teacher", async (req, res) => {
  const { teacherId, assigned } = req.body;
  await pool.query(
    assigned
      ? `INSERT INTO class_teachers (class_id, academic_year_id, teacher_id)
         VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`
      : `DELETE FROM class_teachers WHERE class_id = $1 AND academic_year_id = $2 AND teacher_id = $3`,
    [req.params.classId, req.yearId, teacherId]
  );
  res.json({});
});

assignmentRoutes.put("/subject/:classSubjectId", async (req, res) => {
  const { teacherId, assigned } = req.body;
  const values = [teacherId, req.params.classSubjectId, req.yearId];
  if (assigned) {
    await pool.query(
      `INSERT INTO teacher_assignments (teacher_id, class_subject_id, academic_year_id, assigned_by)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (teacher_id, class_subject_id, academic_year_id) DO UPDATE SET status = 'active'`,
      [...values, req.user.id]
    );
  } else {
    await pool.query(
      `UPDATE teacher_assignments SET status = 'inactive'
       WHERE teacher_id = $1 AND class_subject_id = $2 AND academic_year_id = $3`,
      values
    );
  }
  res.json({});
});

assignmentRoutes.post("/:classId/fill", async (req, res) => {
  await pool.query(
    `INSERT INTO teacher_assignments (teacher_id, class_subject_id, academic_year_id, assigned_by)
     SELECT ct.teacher_id, cs.id, ct.academic_year_id, $3 FROM class_teachers ct
     JOIN class_subjects cs ON cs.class_id = ct.class_id
     WHERE ct.class_id = $1 AND ct.academic_year_id = $2
       AND NOT EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.class_subject_id = cs.id
         AND t.academic_year_id = ct.academic_year_id AND t.status = 'active')
     ON CONFLICT (teacher_id, class_subject_id, academic_year_id) DO UPDATE SET status = 'active'`,
    [req.params.classId, req.yearId, req.user.id]
  );
  res.json({});
});