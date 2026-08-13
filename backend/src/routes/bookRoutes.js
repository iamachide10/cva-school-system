import express from "express"
import { listBooks, listSubjects, getBook, createBook, updateBook, deleteBook } from "../controllers/bookController.js"
import { requireAuth, requireLibrarian } from "../middleware/auth.js"

const router = express.Router()

router.get("/", requireAuth, listBooks)
router.get("/subjects", requireAuth, listSubjects)
router.get("/:id", requireAuth, getBook)
router.post("/", requireAuth, requireLibrarian, createBook)
router.put("/:id", requireAuth, requireLibrarian, updateBook)
router.delete("/:id", requireAuth, requireLibrarian, deleteBook)

export default router
