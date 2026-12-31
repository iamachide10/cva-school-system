import { Router } from "express";
import { pool } from "../../config/database.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";

export const marksRoutes = Router();
marksRoutes.use(authenticate, authorize("teacher"));

const maximums = { a1: 5, a2: 5, a3: 5, a4: 5, a5: 5, a6: 6, a7: 7, a8: 7, a9: 10, a10: 10, a11: 15, a12: 20, exam: 100 };
const rows = async (sql, values) => (await pool.query(sql, values)).rows;

const assignments = (teacherId) => rows(
  `SELECT t.id, t.class_subject_id, t.academic_year_id, cs.class_id,
     c.name AS class, s.name AS subject, term.id AS term_id, term.name AS term
   FROM teacher_assignments t
   JOIN class_subjects cs ON cs.id = t.class_subject_id
   JOIN classes c ON c.id = cs.class_id
   JOIN subjects s ON s.id = cs.subject_id
   JOIN academic_years y ON y.id = t.academic_year_id AND y.status = 'active'
   JOIN academic_terms term ON term.academic_year_id = y.id AND term.status = 'open'
   WHERE t.teacher_id = $1 AND t.status = 'active'
   ORDER BY c.name, s.name`,
  [teacherId]
);

async function openSheet(a) {
  const [scheme] = await rows(
    `INSERT INTO assessment_schemes (class_subject_id, academic_year_id, name) VALUES ($1, $2, 'Standard')
     ON CONFLICT (class_subject_id, academic_year_id, name) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
    [a.class_subject_id, a.academic_year_id]
  );
  await pool.query(
    `INSERT INTO assessment_components (assessment_scheme_id, name, maximum_score, weight_percentage, position)
     SELECT $1, x.n, x.m, CASE WHEN x.n = 'exam' THEN 50 ELSE x.m * 0.5 END, x.p
     FROM unnest($2::text[], $3::numeric[]) WITH ORDINALITY AS x(n, m, p)
     ON CONFLICT (assessment_scheme_id, name) DO NOTHING`,
    [scheme.id, Object.keys(maximums), Object.values(maximums)]
  );
  // If the subject changed teachers, the new teacher takes over the same sheet
  await pool.query(
    `INSERT INTO mark_sheets (teacher_assignment_id, class_subject_id, academic_year_id, academic_term_id, assessment_scheme_id)
     VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING`,
    [a.id, a.class_subject_id, a.academic_year_id, a.term_id, scheme.id]
  );
  const [sheet] = await rows(
    `SELECT id, status, assessment_scheme_id, review_note FROM mark_sheets
     WHERE class_subject_id = $1 AND academic_term_id = $2`,
    [a.class_subject_id, a.term_id]
  );

  return sheet;
}

const students = (a) => rows(
  `SELECT e.id, s.full_name AS name FROM student_enrollments e
   JOIN students s ON s.id = e.student_id AND s.status = 'active'
   WHERE e.class_id = $1 AND e.academic_year_id = $2
   ORDER BY s.gender DESC, s.full_name`,
  [a.class_id, a.academic_year_id]
);

marksRoutes.get("/", async (req, res) => res.json(await assignments(req.user.id)));

marksRoutes.param("id", async (req, res, next, id) => {
  req.assignment = (await assignments(req.user.id)).find((a) => a.id === id);
  if (!req.assignment) return res.status(404).json({ message: "Class not assigned to you" });
  next();
});

marksRoutes.get("/:id", async (req, res) => {
  const sheet = await openSheet(req.assignment);
  const scores = await rows(
    `SELECT m.enrollment_id, c.name, m.score FROM marks m
     JOIN assessment_components c ON c.id = m.assessment_component_id
     WHERE m.mark_sheet_id = $1 AND m.score IS NOT NULL`,
    [sheet.id]
  );
  const marks = {};
  for (const m of scores) (marks[m.enrollment_id] ??= {})[m.name] = String(Number(m.score));
  res.json({ status: sheet.status, note: sheet.review_note, students: await students(req.assignment), marks });
});

marksRoutes.put("/:id", async (req, res) => {
    const { marks = {}, base = {}, submit, termId } = req.body;
    if (termId !== req.assignment.term_id) {
      return res.status(409).json({conflicts, message: "The term changed, or the app is outdated. Reopen it." });
    }
  const sheet = await openSheet(req.assignment);
  if (!["draft", "returned"].includes(sheet.status)) {
    return res.status(409).json({conflicts , message: "Already submitted" });
  }
    const conflicts = [];
  const saved = await rows(
    `SELECT m.enrollment_id, c.name, m.score FROM marks m
     JOIN assessment_components c ON c.id = m.assessment_component_id
     WHERE m.mark_sheet_id = $1`, [sheet.id]
  );
  const norm = (v) => (v === undefined || v === null || v === "" || v === "." ? "" : String(Number(v)));
  for (const [student, row] of Object.entries(marks))
    for (const [key, value] of Object.entries(row)) {
      const now = norm(saved.find((m) => m.enrollment_id === student && m.name === key)?.score);
      if (now !== norm(base[student]?.[key]) && now !== norm(value)) {
        conflicts.push(`${student}|${key}`);
        delete row[key];
      }
    }


  const allowed = new Set((await students(req.assignment)).map((s) => s.id));
  const ids = [], names = [], scores = [];
  for (const [id, row] of Object.entries(marks)) {
    for (const [name, value] of Object.entries(row)) {
      const score = value === "" || value === "." ? null : Number(value);
      if (!allowed.has(id) || !(name in maximums) || (score !== null && !(score >= 0 && score <= maximums[name]))) {
        return res.status(400).json({ message: "A mark is invalid" });
      }
      ids.push(id); names.push(name); scores.push(score);
    }
  }
  await pool.query(
    `INSERT INTO marks (mark_sheet_id, assessment_scheme_id, enrollment_id, assessment_component_id, score, entered_by)
     SELECT $1, $2, x.e, c.id, x.score, $3
     FROM unnest($4::bigint[], $5::text[], $6::numeric[]) AS x(e, n, score)
     JOIN assessment_components c ON c.assessment_scheme_id = $2 AND c.name = x.n
     ON CONFLICT (mark_sheet_id, enrollment_id, assessment_component_id)
     DO UPDATE SET score = EXCLUDED.score, entered_by = EXCLUDED.entered_by, updated_at = NOW()`,
    [sheet.id, sheet.assessment_scheme_id, req.user.id, ids, names, scores]
  );
   if (submit) {
    const incomplete = await rows(
      `SELECT s.full_name, $4::int - COUNT(m.score) AS missing
       FROM student_enrollments e
       JOIN students s ON s.id = e.student_id AND s.status = 'active'
       LEFT JOIN marks m ON m.enrollment_id = e.id AND m.mark_sheet_id = $1
       WHERE e.class_id = $2 AND e.academic_year_id = $3
       GROUP BY e.id, s.id
       HAVING COUNT(m.score) < $4::int
       ORDER BY s.gender DESC, s.full_name`,
      [sheet.id, req.assignment.class_id, req.assignment.academic_year_id, Object.keys(maximums).length]
    );
    if (incomplete.length) {
      const empty = incomplete.reduce((total, r) => total + Number(r.missing), 0);
      return res.json({
        message: `Saved as draft, not submitted. ${empty} empty spaces for ${incomplete.length} students, starting with ${incomplete[0].full_name}.`,
      });
    }
    await pool.query("UPDATE mark_sheets SET status = 'submitted', submitted_at = NOW() WHERE id = $1", [sheet.id]);
  }
  res.json({ message: submit ? "Submitted to admin" : "Draft saved" });
});