import * as dashboardModel from "../models/dashboardModel.js"

export async function getStats(req, res, next) {
    try {
        res.json(await dashboardModel.getStats())
    } catch (error) {
        next(error)
    }
}

export async function getAvailability(req, res, next) {
    try {
        res.json(await dashboardModel.getAvailability())
    } catch (error) {
        next(error)
    }
}

export async function getActivity(req, res, next) {
    try {
        const limit = Math.min(parseInt(req.query.limit || "20", 10), 100)
        res.json(await dashboardModel.getActivity(limit))
    } catch (error) {
        next(error)
    }
}
