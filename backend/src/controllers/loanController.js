import * as loanModel from "../models/loanModel.js"

export async function listLoans(req, res, next) {
    try {
        const loans = await loanModel.getAllLoans({ status: req.query.status })
        res.json(loans)
    } catch (error) {
        next(error)
    }
}

export async function myLoans(req, res, next) {
    try {
        const loans = await loanModel.getLoansForPatron(req.user.id)
        console.log(loans);
        
        res.json(loans)
    } catch (error) {
        next(error)
    }
}

export async function checkout(req, res, next) {
    try {
        const { book_id } = req.body
        // Patrons can only borrow for themselves; librarians can check out to anyone
        const patron_id = req.user.role === "librarian"
            ? req.body.patron_id
            : req.user.id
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
        if (req.user.role !== "librarian") {
            const existing = await loanModel.getLoanById(req.params.id)
            if (!existing) return res.status(404).json({ message: "Loan not found" })
            if (existing.patron_id !== req.user.id)
                return res.status(403).json({ message: "You can only renew your own loans" })
        }
        const loan = await loanModel.renewLoan(req.params.id)
        res.json(loan)
    } catch (error) {
        if (error.status) return res.status(error.status).json({ message: error.message })
        next(error)
    }
}
