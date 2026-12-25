import pg from "pg";
import { env } from "./environment.js";

export const pool = new pg.Pool({ connectionString: env.databaseUrl });
