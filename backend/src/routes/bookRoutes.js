import express from "express"
import { listBooks, listSubjects, getBook, createBook, updateBook, deleteBook } from "../controllers/bookController.js"

const router = express.Router()

router.get("/", listBooks)
router.get("/subjects", listSubjects)
router.get("/:id", getBook)
router.post("/", createBook)
router.put("/:id", updateBook)
router.delete("/:id", deleteBook)

export default router
