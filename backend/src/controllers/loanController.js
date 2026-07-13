import * as loanModel from "../models/loanModel.js"

export async function listLoans(req, res, next) {
    try {
        const loans = await loanModel.getAllLoans({ status: req.query.status })
        res.json(loans)
    } catch (error) {
        next(error)
    }
}

export async function checkout(req, res, next) {
    try {
        const { book_id, patron_id } = req.body
        if (!book_id || !patron_id)
            return res.status(400).json({ message: "book_id and patron_id are required" })

        const loan = await loanModel.checkoutBook({ book_id, patron_id })
        res.status(201).json(loan)
    } catch (error) {
        if (error.status) return res.status(error.status).json({ message: error.message })
        next(error)
    }
}

export async function returnLoan(req, res, next) {
    try {
        const loan = await loanModel.returnBook(req.params.id)
        res.json(loan)
    } catch (error) {
        if (error.status) return res.status(error.status).json({ message: error.message })
        next(error)
    }
}

export async function renewLoan(req, res, next) {
    try {
        const loan = await loanModel.renewLoan(req.params.id)
        res.json(loan)
    } catch (error) {
        if (error.status) return res.status(error.status).json({ message: error.message })
        next(error)
    }
}
