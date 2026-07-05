import { addGradesBulk } from "../models/gradesModels.js";

// body: { term, grades: [{ studentId, subject, score }, ...] }
export const submitGrades = async (req, res) => {
  const { term, grades } = req.body;

  if (!term || !Array.isArray(grades) || !grades.length) {
    return res.status(400).json({ status: "error", message: "Term and grades are required." });
  }

  try {
    const formatted = grades.map((g) => ({ ...g, term }));
    const inserted = await addGradesBulk(formatted);
    return res.status(200).json({ status: "success", message: "Grades saved.", inserted });
  } catch (e) {
    console.error("Error saving grades:", e);
    return res.status(500).json({ status: "error", message: "Something went wrong while saving grades." });
  }
};