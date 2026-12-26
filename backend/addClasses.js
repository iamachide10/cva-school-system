import { pool } from "./src/config/database.js";

const classes = [
  ["Primary 1", "primary"],
  ["Primary 2", "primary"],
  ["Primary 3", "primary"],
  ["Primary 4", "primary"],
  ["Primary 5", "primary"],
  ["Primary 6", "primary"],
  ["JHS 1", "jhs"],
  ["JHS 2", "jhs"],
  ["JHS 3", "jhs"]
];

try {
  for (const [name, level] of classes) {
    await pool.query(
      `INSERT INTO classes (name, school_level)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [name, level]
    );
  }

  const result = await pool.query(
    "SELECT id, name, school_level FROM classes ORDER BY id"
  );

  console.table(result.rows);
  console.log("Class setup completed.");
} catch (error) {
  console.error(error);
} finally {
  await pool.end();
}
