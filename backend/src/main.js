import express from "express"
import cors from "cors"
import dotenv from "dotenv"
import bookRoutes from "./routes/bookRoutes.js"
import patronRoutes from "./routes/patronRoutes.js"
import loanRoutes from "./routes/loanRoutes.js"
import dashboardRoutes from "./routes/dashboardRoutes.js"
import { errorHandler } from "./middleware/errorHandler.js"

dotenv.config()

const app = express()

app.use(
    cors({
        origin: process.env.FRONTEND_URL,
        credentials: true,
    })
)

app.use(express.json())

app.get("/api/health", (req, res) => res.json({ status: "ok" }))

app.use("/api/books", bookRoutes)
app.use("/api/patrons", patronRoutes)
app.use("/api/loans", loanRoutes)
app.use("/api/dashboard", dashboardRoutes)

app.use(errorHandler)

export default app
