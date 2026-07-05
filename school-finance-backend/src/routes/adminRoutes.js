import express from "express";
import { getDashboardStats } from "../controllers/adminController.js";

const router = express.Router();

// GET /admin/dashboard/stats
router.get("/stats", getDashboardStats);

export default router;
