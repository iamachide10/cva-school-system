import express from "express";
import { generateReportCards, getReportStatus, downloadReportCards, getStudentCount } from "../controllers/reportCardControllers.js";


const router = express.Router();

router.post("/generate", generateReportCards);
router.get("/status/:jobId",  getReportStatus);
router.get("/download/:jobId",  downloadReportCards);
router.get("/student-count/:classId",  getStudentCount);

export default router;