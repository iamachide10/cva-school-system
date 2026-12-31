import { api } from "./api";

const userId = () => {
  try {
    const part = localStorage.getItem("token").split(".")[1];
    return JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/"))).id;
  } catch { return "none"; }
};
const prefix = () => `offline:${userId()}:`;

export const read = (name, fallback) => JSON.parse(localStorage.getItem(prefix() + name)) ?? fallback;
export const write = (name, value) => localStorage.setItem(prefix() + name, JSON.stringify(value));
export const hasPending = () => Object.keys(localStorage).some((k) =>
  k.startsWith(prefix() + "pending:") && Object.keys(JSON.parse(localStorage.getItem(k)).cells).length);
export const clearCache = () => Object.keys(localStorage)
  .filter((k) => k.startsWith("offline:") && !k.includes(":pending:"))
  .forEach((k) => localStorage.removeItem(k));

// Run uploads and downloads one at a time
let chain = Promise.resolve();
const queue = (task) => (chain = chain.then(task, task));
const quiet = { quiet: true };

export const syncSheet = (id) => queue(async () => {
  const sent = read(`pending:${id}`);
  if (!sent || !Object.keys(sent.cells).length) return 0;
  const marks = {}, base = {};
  for (const [cell, c] of Object.entries(sent.cells)) {
    const [student, key] = cell.split("|");
    (marks[student] ??= {})[key] = c.value;
    (base[student] ??= {})[key] = c.base;
  }
  const res = await api(`/marks/${id}`, "PUT", { marks, base, termId: sent.termId }, quiet);
  const now = read(`pending:${id}`), sheet = read(`sheet:${id}`);
  for (const [cell, c] of Object.entries(sent.cells)) {
    const [student, key] = cell.split("|");
    const clash = res.conflicts.includes(cell);
    if (!clash) (sheet.marks[student] ??= {})[key] = c.value;
    if (clash || now.cells[cell]?.value === c.value) delete now.cells[cell];
    else if (now.cells[cell]) now.cells[cell].base = c.value;
  }
  write(`sheet:${id}`, sheet);
  write(`pending:${id}`, now);
  return res.conflicts.length;
});

export const download = () => queue(async () => {
  const list = await api("/marks", "GET", undefined, quiet);
  write("list", list);
  for (const a of list) write(`sheet:${a.id}`, await api(`/marks/${a.id}`, "GET", undefined, quiet));
});