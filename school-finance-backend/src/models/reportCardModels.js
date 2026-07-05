import pool from "../config/db.js";

export const getStudentsForReportCard = async (classId, term) => {
  const result = await pool.query(
    `SELECT id, full_name, image FROM students WHERE class_id = $1`,
    [classId]
  );

  const students = [];
  for (const row of result.rows) {
    const grades = await pool.query(
      `SELECT subject, score FROM grades WHERE student_id = $1 AND term = $2`,
      [row.id, term]
    );

    const scores = grades.rows.map((g) => Number(g.score));
    const average = scores.length
      ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)
      : 0;

    students.push({
      name: row.full_name,
      className: null, // fetched separately below if needed
      term,
      imageBase64: row.image ? `data:image/jpeg;base64,${row.image.toString("base64")}` : null,
      grades: grades.rows,
      average
    });
  }

  return students;
};

export const getStudentCountForClass = async (classId) => {
  const result = await pool.query(
    `SELECT COUNT(*) FROM students WHERE class_id = $1`,
    [classId]
  );
  return parseInt(result.rows[0].count, 10);
};