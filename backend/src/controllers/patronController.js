import * as patronModel from "../models/patronModel.js"
import { logActivity } from "../models/dashboardModel.js"

export async function listPatrons(req, res, next) {
    try {
        const patrons = await patronModel.getAllPatrons({ search: req.query.search })
        res.json(patrons)
    } catch (error) {
        next(error)
    }
}

export async function getPatron(req, res, next) {
    try {
        const patron = await patronModel.getPatronById(req.params.id)
        if (!patron) return res.status(404).json({ message: "Patron not found" })
        const loans = await patronModel.getPatronLoans(req.params.id)
        res.json({ ...patron, loans })
    } catch (error) {
        next(error)
    }
}

export async function createPatron(req, res, next) {
    try {
        const { name, email } = req.body
        if (!name || !email)
            return res.status(400).json({ message: "Name and email are required" })

        const patron = await patronModel.createPatron(req.body)
        await logActivity("registration", `${patron.name} registered as a ${patron.patron_type.toLowerCase()} patron`)
        res.status(201).json(patron)
    } catch (error) {
        if (error.code === "23505")
            return res.status(400).json({ message: "A patron with this email already exists" })
        next(error)
    }
}

export async function updatePatron(req, res, next) {
    try {
        const patron = await patronModel.updatePatron(req.params.id, req.body)
        if (!patron) return res.status(404).json({ message: "Patron not found" })
        res.json(patron)
    } catch (error) {
        if (error.code === "23505")
            return res.status(400).json({ message: "A patron with this email already exists" })
        next(error)
    }
}

export async function deletePatron(req, res, next) {
    try {
        const patron = await patronModel.deletePatron(req.params.id)
        if (!patron) return res.status(404).json({ message: "Patron not found" })
        res.json({ message: "Patron deleted", patron })
    } catch (error) {
        next(error)
    }
}
