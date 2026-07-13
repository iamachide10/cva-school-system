import express from "express"
import { getStats, getAvailability, getActivity } from "../controllers/dashboardController.js"

const router = express.Router()

router.get("/stats", getStats)
router.get("/availability", getAvailability)
router.get("/activity", getActivity)

export default router
