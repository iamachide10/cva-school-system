import { getStudentsForReportCard, getStudentCountForClass } from "../models/reportCardModels.js";
import {generateBatchPDF }from "../utils/pdfService.js";
import { createJob, getJob } from "../utils/jobStore.js";

export const generateReportCards = async (req, res) => {
  const { classId, term } = req.body;
  try {
    const students = await getStudentsForReportCard(classId, term);
    if (!students.length) {
      return res.status(404).json({ status: "error", message: "No students found." });
    }

    const jobId = createJob(students.length);
    const batchLabel = `${classId}-${term}`.replace(/\s+/g, "-").toLowerCase();

    generateBatchPDF(students, jobId, batchLabel).catch((err) => console.error(err));

    return res.status(200).json({ status: "success", jobId, total: students.length });
  } catch (e) {
    console.error("Error generating report cards:", e);
    return res.status(500).json({ status: "error", message: "Something went wrong." });
  }
};

export const getReportStatus = (req, res) => {
  const job = getJob(req.params.jobId);
  if (!job) return res.status(404).json({ status: "error", message: "Job not found." });
  return res.status(200).json({ status: job.status, completed: job.completed, total: job.total });
};

export const downloadReportCards = (req, res) => {
  const job = getJob(req.params.jobId);
  if (!job) return res.status(404).json({ status: "error", message: "Job not found." });
  if (job.status !== "done") {
    return res.status(400).json({ status: "error", message: `Job not ready (${job.status})` });
  }
  return res.download(job.filePath);
};


export const getStudentCount = async (req, res) => {
  try {
    const count = await getStudentCountForClass(req.params.classId);
    return res.status(200).json({ status: "success", count });
  } catch (e) {
    console.error("Error fetching student count:", e);
    return res.status(500).json({ status: "error", message: "Something went wrong." });
  }
};