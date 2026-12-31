import { useEffect, useRef, useState } from "react";
import { ArrowLeft, BookOpen } from "lucide-react";
import { api } from "../../../services/api";
import { read, write, syncSheet, download } from "../../../services/offline";
import MarksSheet from "../components/MarksSheet";

export default function RecordMarks() {
  const [id, setId] = useState("");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [, setVersion] = useState(0);
  const timer = useRef();
  const redraw = () => setVersion((v) => v + 1);

  const list = read("list", []);
  const sheet = id ? read(`sheet:${id}`) : null;
  const current = list.find((a) => a.id === id);
  const pending = id ? read(`pending:${id}`, { cells: {} }).cells : {};
  const waiting = Object.keys(pending).length;

  const marks = structuredClone(sheet?.marks ?? {});
  for (const [cell, c] of Object.entries(pending)) {
    const [student, key] = cell.split("|");
    (marks[student] ??= {})[key] = c.value;
  }

  async function sync(sheetId) {
    try {
      const clashes = await syncSheet(sheetId);
      setMessage(clashes ? `${clashes} marks were changed by another teacher. Check them.` : "");
      if (clashes) await download();
    } catch (e) {
      setMessage(e.status ? e.message : "No connection. Your marks are safe on this phone.");
    }
    redraw();
  }

  async function refresh() {
    for (const a of read("list", [])) await sync(a.id);
    try { await download(); } catch { /* offline: use the saved copy */ }
    redraw();
  }

  useEffect(() => {
    refresh();
    window.addEventListener("online", refresh);
    const retry = setInterval(() => read("list", []).forEach((a) => sync(a.id)), 30000);
    return () => { window.removeEventListener("online", refresh); clearInterval(retry); };
  }, []);

  function change(update) {
    const next = update(marks);
    const queued = read(`pending:${id}`, { termId: current.term_id, cells: {} });
    for (const [student, row] of Object.entries(next))
      for (const [key, value] of Object.entries(row)) {
        if (value === (marks[student]?.[key] ?? "")) continue;
        const cell = `${student}|${key}`;
        queued.cells[cell] = { value, base: queued.cells[cell]?.base ?? sheet.marks[student]?.[key] ?? "" };
      }
    write(`pending:${id}`, queued);
    redraw();
    clearTimeout(timer.current);
    timer.current = setTimeout(() => sync(id), 1500);
  }

  async function submit() {
    if (!window.confirm("Submit? No one can edit after this.")) return;
    await sync(id);
    if (Object.keys(read(`pending:${id}`, { cells: {} }).cells).length) return;
    try {
      const data = await api(`/marks/${id}`, "PUT", { marks: {}, submit: true, termId: current.term_id });
      await download();
      setMessage(data.message);
    } catch (e) { setMessage(e.status ? e.message : "Connect to the internet to submit."); }
  }

  const locked = sheet && !["draft", "returned"].includes(sheet.status);
  const students = sheet?.students.map((s, i) => ({ ...s, no: i + 1 }))
    .filter((s) => s.name.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <div className="space-y-4">
      {list[0] && <span className="inline-block rounded-full bg-primary text-white text-sm font-bold px-4 py-1.5">{list[0].year} · {list[0].term}</span>}
      {!sheet && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...new Set(list.map((a) => a.subject))].map((subject) => (
            <div key={subject} className="bg-card border border-border rounded-2xl p-5 space-y-3">
              <h2 className="flex items-center gap-2 font-bold"><BookOpen className="w-5 h-5 text-primary" /> {subject}</h2>
              <div className="flex flex-wrap gap-2">
                {list.filter((a) => a.subject === subject).map((a) => (
                  <button key={a.id} onClick={() => { setId(a.id); setSearch(""); setMessage(""); }}
                    className="rounded-xl border border-border px-4 py-2 font-semibold">{a.class}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {sheet && (
        <div className="bg-card border border-border rounded-2xl p-3 space-y-3">
          <div className="flex items-center gap-3">
            <button onClick={() => setId("")} aria-label="Back" className="p-2 rounded-full border border-border"><ArrowLeft className="w-5 h-5" /></button>
            <div>
              <h2 className="font-bold">{current?.subject} · {current?.class}</h2>
              <p className="text-sm text-text-muted">{sheet.students.length} students · {sheet.status} · {waiting ? `${waiting} waiting to upload` : "All saved"}</p>
            </div>
          </div>
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student name"
            className="w-full sm:max-w-xs rounded-xl border border-border bg-background px-4 py-2" />
          {sheet.note && <p className="text-red-500">{sheet.note}</p>}
          <MarksSheet students={students} marks={marks} setMarks={change} readOnly={locked} />
          {!locked && <button onClick={submit} className="rounded-xl bg-primary text-white font-semibold px-5 py-2">Submit</button>}
          {locked && waiting > 0 && (
            <button onClick={() => { write(`pending:${id}`, { cells: {} }); redraw(); }} className="text-red-500">
              Discard {waiting} marks that can't upload
            </button>
          )}
        </div>
      )}
      {!list.length && <p className="text-text-muted">No saved classes. Connect to the internet once.</p>}
      {message && <p role="status" className="font-semibold">{message}</p>}
    </div>
  );
}