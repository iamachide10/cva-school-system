import { useEffect, useState } from "react";
import { api } from "../../../services/api";
import MarksSheet from "../components/MarksSheet";

export default function RecordMarks() {
  const [list, setList] = useState([]);
  const [id, setId] = useState("");
  const [sheet, setSheet] = useState();
  const [marks, setMarks] = useState({});
  const [search, setSearch] = useState("");
  const [unsaved, setUnsaved] = useState(false);
  const [message, setMessage] = useState("");

  const fail = (e) => setMessage(e.message);
  useEffect(() => { api("/marks").then(setList).catch(fail); }, []);

  async function open(next) {
    setId(next); setMessage(""); setSearch(""); setUnsaved(false);
    try {
      const data = await api(`/marks/${next}`);
      setMarks(data.marks);
      setSheet({ ...data, students: data.students.map((s, i) => ({ ...s, no: i + 1 })) });
    } catch (e) { fail(e); }
  }

  function back() {
    if (unsaved && !window.confirm("Leave without saving?")) return;
    setSheet(); setId(""); setMessage("");
  }

  function change(update) {
    setUnsaved(true);
    setMarks(update);
  }

  async function save(submit) {
    if (submit && !window.confirm("Submit? You cannot edit after this.")) return;
    try {
      const data = await api(`/marks/${id}`, "PUT", { marks, submit });
      setMessage(data.message);
      setUnsaved(false);
      if (submit) setSheet({ ...sheet, status: "submitted" });
    } catch (e) { fail(e); }
  }

  const current = list.find((a) => a.id === id);
  const locked = sheet && !["draft", "returned"].includes(sheet.status);
  const shown = sheet?.students.filter((s) => s.name.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <div className="space-y-4">
        {list.length > 0 && (
        <span className="inline-block rounded-full bg-primary text-white text-sm font-bold px-4 py-1.5">
            {list[0].term}
        </span>
        )}
      {!sheet && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...new Set(list.map((a) => a.subject))].map((subject) => (
            <div key={subject} className="bg-card border border-border rounded-2xl p-5 space-y-3">
              <h2 className="text-lg font-bold">📘 {subject}</h2>
              <div className="flex flex-wrap gap-2">
                {list.filter((a) => a.subject === subject).map((a) => (
                  <button key={a.id} onClick={() => open(a.id)}
                    className="rounded-xl border border-border px-4 py-2 font-semibold hover:bg-primary hover:text-white">
                    {a.class}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {sheet && (
        <div className="bg-card border border-border rounded-2xl p-3 space-y-3">
          <div className="flex items-center gap-3">
            <button onClick={back} aria-label="Back to classes"
              className="w-10 h-10 shrink-0 rounded-full border border-border text-xl hover:border-primary hover:text-primary">←</button>
            <div>
              <h2 className="font-bold">{current?.subject} · {current?.class}</h2>
              <p className="text-sm text-text-muted">Number on roll: {sheet.students.length} · {sheet.status}</p>
            </div>
          </div>
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 Search student name"
            className="w-full sm:max-w-xs rounded-xl border border-border bg-background px-4 py-2 outline-none focus:border-primary" />
          {sheet.note && <p className="text-red-500">{sheet.note}</p>}
          <MarksSheet students={shown} marks={marks} setMarks={change} readOnly={locked} />
          {!shown.length && <p className="text-text-muted">No student found.</p>}
          {!locked && (
            <div className="flex gap-3">
              <button onClick={() => save(false)} className="rounded-xl border border-border px-5 py-2 font-semibold">Save draft</button>
              <button onClick={() => save(true)} className="rounded-xl bg-primary text-white px-5 py-2 font-semibold">Submit</button>
            </div>
          )}
        </div>
      )}
      {!list.length && <p className="text-text-muted">No classes yet. A term must be open and subjects assigned to you.</p>}
      {message && <p role="status" className="font-semibold">{message}</p>}
    </div>
  );
}