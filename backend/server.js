import "dotenv/config";
import express from "express";
import cors from "cors";
import { testRoutes } from "./src/routes/testRoute.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:5173" }));
app.use(express.json());

app.use("/api/test", testRoutes);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});