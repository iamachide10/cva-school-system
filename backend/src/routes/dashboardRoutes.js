import express from "express"
import { getStats, getAvailability, getActivity } from "../controllers/dashboardController.js"
import { requireAuth, requireLibrarian } from "../middleware/auth.js"

const router = express.Router()

router.use(requireAuth, requireLibrarian)

router.get("/stats", getStats)
router.get("/availability", getAvailability)
router.get("/activity", getActivity)

export default router
