import express from "express"
import { listPatrons, getPatron, createPatron, updatePatron, deletePatron } from "../controllers/patronController.js"

const router = express.Router()

router.get("/", listPatrons)
router.get("/:id", getPatron)
router.post("/", createPatron)
router.put("/:id", updatePatron)
router.delete("/:id", deletePatron)

export default router
