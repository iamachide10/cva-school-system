import pool from "../config/db.js";

export const addGrade = async (studentId, subject, score, term) => {
  const result = await pool.query(
    `INSERT INTO grades (student_id, subject, score, term)
     VALUES ($1, $2, $3, $4)
     RETURNING id, student_id, subject, score, term`,
    [studentId, subject, score, term]
  );
  return result.rows[0];
};

export const addGradesBulk = async (grades) => {
  // grades = [{ studentId, subject, score, term }, ...]
  const inserted = [];
  for (const g of grades) {
    const row = await addGrade(g.studentId, g.subject, g.score, g.term);
    inserted.push(row);
  }
  return inserted;
};

export const getGradesForStudent = async (studentId, term) => {
  const result = await pool.query(
    `SELECT subject, score FROM grades WHERE student_id = $1 AND term = $2`,
    [studentId, term]
  );
  return result.rows;
};