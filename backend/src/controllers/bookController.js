import * as bookModel from "../models/bookModel.js"
import { logActivity } from "../models/dashboardModel.js"

export async function listBooks(req, res, next) {
    try {
        const books = await bookModel.getAllBooks({
            search: req.query.search,
            subject: req.query.subject,
        })

        console.log(books);
        
        res.json(books)
    } catch (error) {
        next(error)
    }
}

export async function listSubjects(req, res, next) {
    try {
        res.json(await bookModel.getSubjects())
    } catch (error) {
        next(error)
    }
}

export async function getBook(req, res, next) {
    try {
        const book = await bookModel.getBookById(req.params.id)
        if (!book) return res.status(404).json({ message: "Book not found" })
        res.json(book)
    } catch (error) {
        next(error)
    }
}

export async function createBook(req, res, next) {
    try {
        const { title, author } = req.body
        if (!title || !author)
            return res.status(400).json({ message: "Title and author are required" })

        const book = await bookModel.createBook(req.body)
        await logActivity("catalog", `"${book.title}" added to the catalog`)
        res.status(201).json(book)
    } catch (error) {
        next(error)
    }
}

export async function updateBook(req, res, next) {
    try {
        const book = await bookModel.updateBook(req.params.id, req.body)
        if (!book) return res.status(404).json({ message: "Book not found" })
        await logActivity("catalog", `"${book.title}" record updated`)
        res.json(book)
    } catch (error) {
        next(error)
    }
}

export async function deleteBook(req, res, next) {
    try {
        const book = await bookModel.deleteBook(req.params.id)
        if (!book) return res.status(404).json({ message: "Book not found" })
        await logActivity("catalog", `"${book.title}" removed from the catalog`)
        res.json({ message: "Book deleted", book })
    } catch (error) {
        next(error)
    }
}
