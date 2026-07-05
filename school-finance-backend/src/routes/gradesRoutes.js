import express from "express";
import { submitGrades } from "../controllers/gradesControllers.js";


const router = express.Router();

router.post("/grades/submit",  submitGrades);

export default router;