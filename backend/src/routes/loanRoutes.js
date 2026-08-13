import express from "express"
import { listLoans, myLoans, checkout, returnLoan, renewLoan } from "../controllers/loanController.js"
import { requireAuth, requireLibrarian } from "../middleware/auth.js"

const router = express.Router()

router.get("/", requireAuth, requireLibrarian, listLoans)
router.get("/my", requireAuth, myLoans)
router.post("/", requireAuth, checkout)
router.post("/:id/return", requireAuth, requireLibrarian, returnLoan)
router.post("/:id/renew", requireAuth, renewLoan)

export default router
