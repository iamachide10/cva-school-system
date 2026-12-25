import { readdir, readFile } from "node:fs/promises";
import { pool } from "../config/database.js";

const folder = new URL("./migrations/", import.meta.url);

const client = await pool.connect();
try {
  await client.query(
    "CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY)"
  );
  const files = (await readdir(folder)).filter((f) => f.endsWith(".sql")).sort();

  for (const file of files) {
    const done = await client.query(
      "SELECT 1 FROM schema_migrations WHERE name = $1",
      [file]
    );
    if (done.rowCount) continue;

    await client.query("BEGIN");
    await client.query(await readFile(new URL(file, folder), "utf8"));
    await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
    await client.query("COMMIT");
    console.log(`Applied ${file}`);
  }
} catch (error) {
  await client.query("ROLLBACK");
  console.error(error.message);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}