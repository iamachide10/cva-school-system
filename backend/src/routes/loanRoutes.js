import express from "express"
import { listLoans, checkout, returnLoan, renewLoan } from "../controllers/loanController.js"

const router = express.Router()

router.get("/", listLoans)
router.post("/", checkout)
router.post("/:id/return", returnLoan)
router.post("/:id/renew", renewLoan)

export default router
