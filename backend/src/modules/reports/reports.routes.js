import { Router } from "express";
import puppeteer from "puppeteer";
import { pool } from "../../config/database.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { buildHTML } from "./template.js";
import { randomUUID } from "node:crypto";
import { PDFDocument } from "pdf-lib";

export const reportRoutes = Router();
reportRoutes.use(authenticate, authorize("admin"));

const jobs = new Map();

reportRoutes.post("/jobs", async (req, res) => {
   const { classId, termId } = req.body;
    const term = await pool.query("SELECT 1 FROM academic_terms WHERE id = $1 AND status = 'open'", [termId]);
    if (!term.rowCount) return res.status(400).json({ message: "Choose the open term" });

      const missing = await pool.query(
      `SELECT s.name FROM class_subjects cs
      JOIN subjects s ON s.id = cs.subject_id
      WHERE cs.class_id = $1 AND NOT EXISTS (
        SELECT 1 FROM mark_sheets m
        WHERE m.class_subject_id = cs.id AND m.academic_term_id = $2
          AND m.status IN ('submitted', 'approved'))
      ORDER BY s.name`,
      [classId, termId]
    );
    if (missing.rowCount) {
      return res.status(400).json({
        message: `Not submitted yet: ${missing.rows.map((r) => r.name).join(", ")}`,
      });
    }
    const { rows } = await pool.query(
    `SELECT e.id, s.full_name AS name, c.name AS class, t.name AS term, sub.name AS subject,
       ROUND(SUM(m.score / comp.maximum_score * comp.weight_percentage), 1) AS score
     FROM student_enrollments e
     JOIN students s ON s.id = e.student_id AND s.status = 'active'
     JOIN classes c ON c.id = e.class_id
     JOIN academic_terms t ON t.id = $2 AND t.academic_year_id = e.academic_year_id
     JOIN class_subjects cs ON cs.class_id = c.id
     JOIN subjects sub ON sub.id = cs.subject_id
     LEFT JOIN mark_sheets ms ON ms.class_subject_id = cs.id AND ms.academic_term_id = t.id
       AND ms.status IN ('submitted', 'approved')
     LEFT JOIN marks m ON m.mark_sheet_id = ms.id AND m.enrollment_id = e.id
     LEFT JOIN assessment_components comp ON comp.id = m.assessment_component_id
     WHERE e.class_id = $1
     GROUP BY e.id, s.id, c.name, t.name, sub.name
     ORDER BY s.gender DESC, s.full_name, e.id, sub.name`,
    [classId, termId]
  );
  if (!rows.some((r) => r.score !== null)) {
    return res.status(400).json({ message: "No submitted marks for this class and term" });
  }

  const students = new Map();
  for (const r of rows) {
    if (!students.has(r.id)) students.set(r.id, { name: r.name, className: r.class, term: r.term, grades: [] });
    students.get(r.id).grades.push({ subject: r.subject, score: r.score });
  }
  for (const s of students.values()) {
    const scores = s.grades.filter((g) => g.score !== null).map((g) => Number(g.score));
    s.average = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : "—";
  }

  const id = randomUUID();
  const list = [...students.values()];
  const job = { completed: 0, total: list.length, status: "working" };
  jobs.set(id, job);
  build(job, list).catch((error) => {
    console.error(error);
    job.status = "failed";
  });
  setTimeout(() => jobs.delete(id), 10 * 60 * 1000).unref();
  res.json({ jobId: id, total: job.total });
});

async function build(job, list) {
  const browser = await puppeteer.launch({
            args: ["--no-sandbox", "--disable-dev-shm-usage"],
            });
  try {
    const page = await browser.newPage();
    const merged = await PDFDocument.create();
    for (const student of list) {
      await page.setContent(buildHTML([student]));
      const part = await PDFDocument.load(await page.pdf({ format: "A4", printBackground: true }));
      const pages = await merged.copyPages(part, part.getPageIndices());
      pages.forEach((p) => merged.addPage(p));
      job.completed++;
    }
    job.pdf = Buffer.from(await merged.save());
    job.status = "done";
  } finally {
    await browser.close();
  }
}

reportRoutes.get("/jobs/:id", (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job) return res.status(404).json({ message: "Report not found. Generate it again." });
  res.json({ completed: job.completed, total: job.total, status: job.status });
});

reportRoutes.get("/jobs/:id/download", (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job?.pdf) return res.status(404).json({ message: "Report not ready" });
  res.type("application/pdf").send(job.pdf);
});