import { Router } from "express";
import { pool } from "../../config/database.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";

export const adminRoutes = Router();
adminRoutes.use(authenticate, authorize("admin"));

const rows = async (sql, values) => (await pool.query(sql, values)).rows;

adminRoutes.get("/setup", async (req, res) => {
  res.json({
        years: await rows(`SELECT id, name,
      to_char(start_date, 'DD Mon YYYY') AS starts,
      to_char(end_date, 'DD Mon YYYY') AS ends,
      end_date - CURRENT_DATE AS days_left,
      GREATEST(0, LEAST(100, (CURRENT_DATE - start_date) * 100 / (end_date - start_date))) AS percent
      FROM academic_years WHERE status = 'active'`),
    terms: await rows(`SELECT t.id, t.name, t.status FROM academic_terms t
      JOIN academic_years y ON y.id = t.academic_year_id
      WHERE y.status = 'active' ORDER BY t.term_number`),
    classes: await rows("SELECT id, name FROM classes ORDER BY array_position(ARRAY['kg','primary','jhs']::text[], school_level::text), name"),
    subjects: await rows("SELECT id, name FROM subjects ORDER BY name"),
    classSubjects: await rows("SELECT class_id, subject_id FROM class_subjects"),
  });
});

// null = completes school, undefined = name not understood
function nextClass(name) {
  const match = name.match(/^(primary|jhs|form|basic)(\s*)(\d+)(.*)$/i);
  if (!match) return undefined;
  const [, word, space, number, stream] = match;
  const type = word.toLowerCase(), n = Number(number);
  if (type === "primary" && n === 6) return `JHS${space}1${stream}`;
  if (((type === "jhs" || type === "form") && n === 3) || (type === "basic" && n === 9)) return null;
  return `${word}${space}${n + 1}${stream}`;
}

async function promote(client, oldId, newId) {
  const classes = (await client.query(
    `SELECT DISTINCT c.id, c.name FROM student_enrollments e JOIN classes c ON c.id = e.class_id
     WHERE e.academic_year_id = $1`, [oldId])).rows;
  const active = `FROM student_enrollments e JOIN students s ON s.id = e.student_id AND s.status = 'active'
     WHERE e.academic_year_id = $1 AND e.class_id = $2`;

  for (const c of classes) {
    const name = nextClass(c.name);
    if (name === null) {
      await client.query(`UPDATE students SET status = 'inactive' WHERE id IN (SELECT e.student_id ${active})`, [oldId, c.id]);
      continue;
    }
    const level = /^(jhs|form)|^basic\s*[789]/i.test(name) ? "jhs" : "primary";
    const created = await client.query(
      "INSERT INTO classes (name, school_level) VALUES ($1, $2) ON CONFLICT (name) DO NOTHING RETURNING id", [name, level]);
    if (created.rowCount) {
      await client.query(
        `INSERT INTO class_subjects (class_id, subject_id)
         SELECT DISTINCT $1::bigint, cs.subject_id FROM class_subjects cs
         JOIN classes k ON k.id = cs.class_id WHERE k.school_level = $2`, [created.rows[0].id, level]);
    }
    const target = (await client.query("SELECT id FROM classes WHERE name = $1", [name])).rows[0].id;
    await client.query(
      `INSERT INTO student_enrollments (student_id, class_id, academic_year_id)
       SELECT e.student_id, $3, $4 ${active}`, [oldId, c.id, target, newId]);
  }
}

adminRoutes.post("/years", async (req, res) => {
  const { name, startDate, endDate } = req.body;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const old = (await client.query(
      "SELECT id, name, end_date >= CURRENT_DATE AS running FROM academic_years WHERE status = 'active'"
    )).rows[0];
    if (old?.running) {
      await client.query("ROLLBACK");
      return res.status(409).json({ message: `${old.name} is still running` });
    }

    await client.query("UPDATE academic_terms SET status = 'closed' WHERE status = 'open'");
    await client.query("UPDATE academic_years SET status = 'completed' WHERE status = 'active'");
    const year = (await client.query(
      `INSERT INTO academic_years (name, start_date, end_date, status)
       VALUES ($1, $2, $3, 'active') RETURNING id`,
      [name, startDate, endDate]
    )).rows[0];
    await client.query(
      `INSERT INTO academic_terms (academic_year_id, name, term_number)
       SELECT $1, 'Term ' || n, n FROM generate_series(1, 3) n`,
      [year.id]
    );

       if (old) {
      // Move students to their next class
      await promote(client, old.id, year.id);

      const ids = [year.id, old.id];
      await client.query(
        `INSERT INTO teacher_assignments (teacher_id, class_subject_id, academic_year_id, assigned_by)
         SELECT teacher_id, class_subject_id, $1, assigned_by FROM teacher_assignments
         WHERE academic_year_id = $2 AND status = 'active'`, ids);
      await client.query(
        `INSERT INTO class_teachers (class_id, academic_year_id, teacher_id)
         SELECT class_id, $1, teacher_id FROM class_teachers WHERE academic_year_id = $2`, ids);

      // DELETE old marks permanently
      await client.query("DELETE FROM marks WHERE mark_sheet_id IN (SELECT id FROM mark_sheets WHERE academic_year_id = $1)", [old.id]);
      await client.query("DELETE FROM mark_sheets WHERE academic_year_id = $1", [old.id]);
    }

    await client.query("COMMIT");
    res.status(201).json({});
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});
adminRoutes.patch("/terms/:id/open", async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      "UPDATE academic_terms SET status = 'closed', closed_by = $1, closed_at = NOW() WHERE status = 'open'",
      [req.user.id]
    );
    await client.query(
      "UPDATE academic_terms SET status = 'open', opened_by = $1, opened_at = NOW() WHERE id = $2",
      [req.user.id, req.params.id]
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  res.json({});
});

adminRoutes.post("/subjects", async (req, res) => {
  await pool.query("INSERT INTO subjects (name) VALUES ($1)", [req.body.name?.trim() || null]);
  res.status(201).json({});
});

adminRoutes.post("/class-subjects", async (req, res) => {
  const { level, subjectIds = [] } = req.body;
  if (!subjectIds.length) {
    return res.status(400).json({ message: "Tick at least one subject" });
  }
  const found = await rows("SELECT 1 FROM classes WHERE school_level = $1 LIMIT 1", [level]);
  if (!found.length) {
    return res.status(400).json({ message: "No classes for this level" });
  }
  await pool.query(
    `INSERT INTO class_subjects (class_id, subject_id)
     SELECT c.id, s.id FROM classes c CROSS JOIN subjects s
     WHERE c.school_level = $1 AND s.id = ANY($2::bigint[])
     ON CONFLICT (class_id, subject_id) DO NOTHING`,
    [level, subjectIds]
  );
  res.status(201).json({});
});

adminRoutes.get("/students", async (req, res) => {
  res.json(await rows(
    `SELECT s.id, s.full_name, s.gender FROM students s
     JOIN student_enrollments e ON e.student_id = s.id
     JOIN academic_years y ON y.id = e.academic_year_id AND y.status = 'active'
     WHERE e.class_id = $1 AND s.status = 'active' ORDER BY s.gender DESC, s.full_name`,
    [req.query.classId]
  ));
});

adminRoutes.post("/students", async (req, res) => {
  const { names = "", gender, classId } = req.body;
  const list = names.split("\n").map((n) => n.trim()).filter(Boolean);
  const result = await pool.query(
    `WITH y AS (SELECT id FROM academic_years WHERE status = 'active'),
     s AS (INSERT INTO students (full_name, gender)
           SELECT n, $2 FROM unnest($1::text[]) n, y RETURNING id)
     INSERT INTO student_enrollments (student_id, class_id, academic_year_id)
     SELECT s.id, $3, y.id FROM s, y`,
    [list, gender, classId]
  );
  if (!result.rowCount) return res.status(400).json({ message: "Add names, and create an academic year first" });
  res.status(201).json({});
});


adminRoutes.get("/removals", async (req, res) => {
  res.json(await rows(
    `SELECT r.id, s.full_name, u.full_name AS teacher FROM removal_requests r
     JOIN students s ON s.id = r.student_id JOIN users u ON u.id = r.requested_by
     WHERE r.status = 'pending' ORDER BY r.created_at`
  ));
});

adminRoutes.patch("/removals/:id", async (req, res) => {
  const status = req.body.status === "approved" ? "approved" : "rejected";
  await pool.query(
    `WITH r AS (UPDATE removal_requests SET status = $1, reviewed_by = $2
       WHERE id = $3 AND status = 'pending' RETURNING student_id)
     UPDATE students SET status = 'inactive' WHERE $1 = 'approved' AND id IN (SELECT student_id FROM r)`,
    [status, req.user.id, req.params.id]
  );
  res.json({});
});


adminRoutes.get("/classes", async (req, res) => {
  res.json(await rows("SELECT id, name, school_level FROM classes ORDER BY array_position(ARRAY['kg','primary','jhs']::text[], school_level::text), name"));
});

adminRoutes.post("/classes", async (req, res) => {
  const { level, stream } = req.body;
  const number = Number(req.body.number);
  const label = { kg: "KG", primary: "Primary", jhs: "JHS" }[level];
  const max = { kg: 2, primary: 6, jhs: 3 }[level];
  if (!label || !(number >= 1 && number <= max) || !["none", "A", "B", "C", "D"].includes(stream)) {
    return res.status(400).json({ message: "Choose level, number and stream" });
  }
  const name = `${label} ${number}${stream === "none" ? "" : stream}`;
  await pool.query(
    `WITH c AS (INSERT INTO classes (name, school_level) VALUES ($1, $2) RETURNING id)
     INSERT INTO class_subjects (class_id, subject_id)
     SELECT DISTINCT c.id, cs.subject_id FROM c, class_subjects cs
     JOIN classes old ON old.id = cs.class_id WHERE old.school_level = $2`,
    [name, level]
  );
  res.status(201).json({});
});


adminRoutes.patch("/classes/:id", async (req, res) => {
  await pool.query("UPDATE classes SET name = $1 WHERE id = $2", [req.body.name?.trim() || null, req.params.id]);
  res.json({});
});

adminRoutes.get("/teachers", async (req, res) => {
  res.json(await rows(
    `SELECT id, full_name, phone_number, account_status FROM users
     WHERE role = 'teacher' AND account_status <> 'pending' AND phone_number <> '0000000000'
     ORDER BY full_name`
  ));
});

adminRoutes.patch("/teachers/:id", async (req, res) => {
  const status = req.body.active ? "active" : "suspended";
  await pool.query(
    `WITH t AS (UPDATE users SET account_status = $1 WHERE id = $2 AND role = 'teacher' RETURNING id),
     a AS (UPDATE teacher_assignments SET status = 'inactive'
           WHERE $1 = 'suspended' AND teacher_id IN (SELECT id FROM t))
     DELETE FROM class_teachers WHERE $1 = 'suspended' AND teacher_id IN (SELECT id FROM t)
       AND academic_year_id IN (SELECT id FROM academic_years WHERE status = 'active')`,
    [status, req.params.id]
  );
  res.json({});
});
adminRoutes.patch("/classes/:id", async (req, res) => {
  await pool.query("UPDATE classes SET name = $1 WHERE id = $2", [req.body.name?.trim() || null, req.params.id]);
  res.json({});
});

adminRoutes.get("/teachers", async (req, res) => {
  res.json(await rows(
    `SELECT id, full_name, phone_number, account_status FROM users
     WHERE role = 'teacher' AND account_status <> 'pending' AND phone_number <> '0000000000'
     ORDER BY full_name`
  ));
});


adminRoutes.delete("/classes/:id", async (req, res) => {
  const id = [req.params.id];
  const used = await rows(
    `SELECT 1 FROM student_enrollments e
     JOIN students s ON s.id = e.student_id AND s.status = 'active'
     JOIN academic_years y ON y.id = e.academic_year_id AND y.status = 'active'
     WHERE e.class_id = $1
     UNION ALL
     SELECT 1 FROM mark_sheets m JOIN class_subjects cs ON cs.id = m.class_subject_id
     WHERE cs.class_id = $1 LIMIT 1`, id
  );
  if (used.length) return res.status(409).json({ message: "This class has students or marks" });

  const subjects = "(SELECT id FROM class_subjects WHERE class_id = $1)";
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const sql of [
      `DELETE FROM assignment_requests WHERE class_subject_id IN ${subjects}`,
      `DELETE FROM teacher_assignments WHERE class_subject_id IN ${subjects}`,
      `DELETE FROM assessment_components WHERE assessment_scheme_id IN
         (SELECT id FROM assessment_schemes WHERE class_subject_id IN ${subjects})`,
      `DELETE FROM assessment_schemes WHERE class_subject_id IN ${subjects}`,
      "DELETE FROM class_subjects WHERE class_id = $1",
      "DELETE FROM class_teachers WHERE class_id = $1",
      "DELETE FROM student_enrollments WHERE class_id = $1",
      "DELETE FROM classes WHERE id = $1",
    ]) await client.query(sql, id);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  res.json({});
});


async function removeSubjects(where, values, subjectId) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const ids = (await client.query(`SELECT id FROM class_subjects WHERE ${where}`, values)).rows.map((r) => r.id);
    const used = await client.query(
      `SELECT 1 FROM marks m JOIN mark_sheets s ON s.id = m.mark_sheet_id
       WHERE s.class_subject_id = ANY($1::bigint[]) AND m.score IS NOT NULL LIMIT 1`, [ids]
    );
    if (used.rowCount) {
      await client.query("ROLLBACK");
      return false;
    }
    for (const sql of [
      "DELETE FROM marks WHERE mark_sheet_id IN (SELECT id FROM mark_sheets WHERE class_subject_id = ANY($1::bigint[]))",
      "DELETE FROM mark_sheets WHERE class_subject_id = ANY($1::bigint[])",
      "DELETE FROM assessment_components WHERE assessment_scheme_id IN (SELECT id FROM assessment_schemes WHERE class_subject_id = ANY($1::bigint[]))",
      "DELETE FROM assessment_schemes WHERE class_subject_id = ANY($1::bigint[])",
      "DELETE FROM assignment_requests WHERE class_subject_id = ANY($1::bigint[])",
      "DELETE FROM teacher_assignments WHERE class_subject_id = ANY($1::bigint[])",
      "DELETE FROM class_subjects WHERE id = ANY($1::bigint[])",
    ]) await client.query(sql, [ids]);
    if (subjectId) await client.query("DELETE FROM subjects WHERE id = $1", [subjectId]);
    await client.query("COMMIT");
    return true;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

const reply = (res, done) =>
  done ? res.json({}) : res.status(409).json({ message: "Marks are already recorded for this subject" });

adminRoutes.delete("/class-subjects", async (req, res) => {
  const { classIds, subjectId } = req.body;
  reply(res, await removeSubjects("class_id = ANY($1::bigint[]) AND subject_id = $2", [classIds, subjectId]));
});

adminRoutes.delete("/subjects/:id", async (req, res) => {
  reply(res, await removeSubjects("subject_id = $1", [req.params.id], req.params.id));
});