import express from "express"
import cors from "cors"
import dotenv from "dotenv"
import authRoutes from "./routes/authRoutes.js"
import bookRoutes from "./routes/bookRoutes.js"
import patronRoutes from "./routes/patronRoutes.js"
import loanRoutes from "./routes/loanRoutes.js"
import dashboardRoutes from "./routes/dashboardRoutes.js"
import { errorHandler } from "./middleware/errorHandler.js"

dotenv.config()

const app = express()

const allowedOrigins = [
    process.env.FRONTEND_URL,
    "http://localhost:5173",
    "http://localhost:5174",
].filter(Boolean)

app.use(
    cors({
        origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)),
        credentials: true,
    })
)

app.use(express.json())

app.get("/api/health", (req, res) => res.json({ status: "ok" }))

app.use("/api/auth", authRoutes)
app.use("/api/books", bookRoutes)
app.use("/api/patrons", patronRoutes)
app.use("/api/loans", loanRoutes)
app.use("/api/dashboard", dashboardRoutes)

app.use(errorHandler)

export default app
