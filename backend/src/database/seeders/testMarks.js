import { pool } from "../../config/database.js";

const client = await pool.connect();
try {
  await client.query("BEGIN");
  const found = await client.query(
    `SELECT c.id AS class_id, y.id AS year_id, t.id AS term_id
     FROM classes c, academic_years y
     JOIN academic_terms t ON t.academic_year_id = y.id AND t.status = 'open'
     WHERE c.name = 'JHS 2' AND y.status = 'active'`
  );
  if (!found.rowCount) throw new Error("Open a term first");
  const { class_id, year_id, term_id } = found.rows[0];

  // Placeholder teacher (cannot log in) for subjects nobody teaches yet
  const teacher = await client.query(
    `INSERT INTO users (full_name, phone_number, password_hash, account_status)
     VALUES ('Test Teacher', '0000000000', 'x', 'suspended')
     ON CONFLICT (phone_number) DO UPDATE SET full_name = EXCLUDED.full_name RETURNING id`
  );
  await client.query(
    `INSERT INTO teacher_assignments (teacher_id, class_subject_id, academic_year_id)
     SELECT $1, cs.id, $3 FROM class_subjects cs
     WHERE cs.class_id = $2 AND NOT EXISTS (SELECT 1 FROM teacher_assignments a
       WHERE a.class_subject_id = cs.id AND a.academic_year_id = $3 AND a.status = 'active')
     ON CONFLICT (teacher_id, class_subject_id, academic_year_id) DO UPDATE SET status = 'active'`,
    [teacher.rows[0].id, class_id, year_id]
  );
  await client.query(
    `INSERT INTO assessment_schemes (class_subject_id, academic_year_id, name)
     SELECT id, $2, 'Standard' FROM class_subjects WHERE class_id = $1
     ON CONFLICT (class_subject_id, academic_year_id, name) DO NOTHING`,
    [class_id, year_id]
  );
  await client.query(
    `INSERT INTO assessment_components (assessment_scheme_id, name, maximum_score, weight_percentage, position)
     SELECT s.id, x.n, x.m, CASE WHEN x.n = 'exam' THEN 50 ELSE x.m * 0.5 END, x.p
     FROM assessment_schemes s JOIN class_subjects cs ON cs.id = s.class_subject_id,
     unnest(ARRAY['a1','a2','a3','a4','a5','a6','a7','a8','a9','a10','a11','a12','exam'],
            ARRAY[5,5,5,5,5,6,7,7,10,10,15,20,100]::numeric[]) WITH ORDINALITY AS x(n, m, p)
     WHERE cs.class_id = $1 AND s.academic_year_id = $2 AND s.name = 'Standard'
     ON CONFLICT (assessment_scheme_id, name) DO NOTHING`,
    [class_id, year_id]
  );
  await client.query(
    `INSERT INTO mark_sheets (teacher_assignment_id, class_subject_id, academic_year_id, academic_term_id, assessment_scheme_id)
     SELECT a.id, cs.id, $2, $3, s.id FROM class_subjects cs
     JOIN teacher_assignments a ON a.class_subject_id = cs.id AND a.academic_year_id = $2 AND a.status = 'active'
     JOIN assessment_schemes s ON s.class_subject_id = cs.id AND s.academic_year_id = $2 AND s.name = 'Standard'
     WHERE cs.class_id = $1 AND NOT EXISTS (SELECT 1 FROM mark_sheets m
       WHERE m.class_subject_id = cs.id AND m.academic_term_id = $3)`,
    [class_id, year_id, term_id]
  );
  const added = await client.query(
    `INSERT INTO marks (mark_sheet_id, assessment_scheme_id, enrollment_id, assessment_component_id, score)
     SELECT ms.id, ms.assessment_scheme_id, e.id, c.id,
       floor(c.maximum_score * 0.5 + random()::numeric * (c.maximum_score * 0.5 + 1))
     FROM mark_sheets ms
     JOIN class_subjects cs ON cs.id = ms.class_subject_id AND cs.class_id = $1
     JOIN assessment_components c ON c.assessment_scheme_id = ms.assessment_scheme_id
     JOIN student_enrollments e ON e.class_id = cs.class_id AND e.academic_year_id = ms.academic_year_id
     JOIN students st ON st.id = e.student_id AND st.status = 'active'
     WHERE ms.academic_term_id = $2
     ON CONFLICT (mark_sheet_id, enrollment_id, assessment_component_id)
     DO UPDATE SET score = COALESCE(marks.score, EXCLUDED.score)`,
    [class_id, term_id]
  );
  await client.query(
    `UPDATE mark_sheets SET status = 'submitted', submitted_at = NOW()
     WHERE academic_term_id = $2 AND status IN ('draft', 'returned')
       AND class_subject_id IN (SELECT id FROM class_subjects WHERE class_id = $1)`,
    [class_id, term_id]
  );
  await client.query("COMMIT");
  console.log(`Filled ${added.rowCount} score cells`);
} catch (error) {
  await client.query("ROLLBACK");
  console.error(error.message);
} finally {
  client.release();
  await pool.end();
}

