import express from "express";
import cors from "cors";
import { env } from "./config/environment.js";
import { pool } from "./config/database.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { registrationRoutes } from "./modules/registration/registration.routes.js";
import { adminRoutes } from "./modules/academic/admin.routes.js";
import { myClassRoutes } from "./modules/myclass/myclass.routes.js";
import { assignmentRoutes } from "./modules/assignments/assignments.routes.js";
import { marksRoutes } from "./modules/marks/marks.routes.js";
import { reportRoutes } from "./modules/reports/reports.routes.js";
export const app = express();

app.use(cors({ origin: env.clientUrl }));
app.use(express.json());

app.get("/api/health", async (req, res) => {
    await pool.query("SELECT 1");
    res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/registrations", registrationRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/assignments", assignmentRoutes);  
app.use("/api/marks", marksRoutes);   
app.use("/api/my-class", myClassRoutes);
app.use("/api/reports", reportRoutes);

app.use(errorHandler);