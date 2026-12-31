import { useEffect, useState } from "react";
import { api } from "../../services/api";
import { field, card } from "./QuickForm";


const BASE = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

export default function ReportCards() {
  const [setup, setSetup] = useState({ classes: [], terms: [] });
  const [classId, setClassId] = useState("");
  const [count, setCount] = useState();
  const [progress, setProgress] = useState();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [termId, setTermId] = useState("");


  const fail = (e) => setMessage(e.message);
  useEffect(() => { api("/admin/setup").then(setSetup).catch(fail); }, []);

  const openTerm = setup.terms.find((t) => t.status === "open");

  async function choose(id) {
    setClassId(id); setCount(); setProgress(); setMessage("");
    if (id) api(`/admin/students?classId=${id}`).then((s) => setCount(s.length)).catch(fail);
  }

  async function generate(e) {
    e.preventDefault();
    setBusy(true); setMessage("");
    try {
      const { jobId, total } = await api("/reports/jobs", "POST", { classId, termId});
      let job = { completed: 0, total, status: "working" };
      while (job.status === "working") {
        setProgress(job);
        await new Promise((r) => setTimeout(r, 700));
        job = await api(`/reports/jobs/${jobId}`);
      }
      setProgress(job);
      if (job.status === "failed") throw new Error("Generation failed. Check the backend window.");

      const res = await fetch(`${BASE}/api/reports/jobs/${jobId}/download`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (!res.ok) throw new Error("Download failed");
      const link = document.createElement("a");
      link.href = URL.createObjectURL(await res.blob());
      link.download = `${setup.classes.find((c) => c.id === classId)?.name} report cards.pdf`;
      link.click();
      setMessage("✓ PDF downloaded");
    } catch (error) { fail(error); }
    setBusy(false);
  }

  const percent = progress?.total ? Math.round((progress.completed / progress.total) * 100) : 0;

  return (
    <form onSubmit={generate} className={`${card} max-w-md space-y-4`}>
      <select value={classId} disabled={busy} onChange={(e) => choose(e.target.value)} className={field} required>
        <option value="">Choose a class</option>
        {setup.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
     <select value={termId} onChange={(e) => setTermId(e.target.value)} disabled={busy} className={field} required>
  <option value="" disabled>Choose term</option>
        {setup.terms.map((t) => (
          <option key={t.id} value={t.id} disabled={t.status !== "open"}>
            {t.name}{t.status !== "open" && ` (${t.status === "closed" ? "closed" : "not opened"})`}
          </option>
        ))}
      </select>
      {classId && <p className="text-sm text-text-muted">Students in this class: <b className="text-text">{count ?? "…"}</b></p>}
      {progress && (
        <div className="space-y-1">
          <div className="h-3 rounded-full bg-border overflow-hidden">
            <div className="h-full bg-primary transition-all duration-500" style={{ width: `${percent}%` }} />
          </div>
          <p className="text-sm text-text-muted">{progress.completed} of {progress.total} report cards · {percent}%</p>
        </div>
      )}
      <button disabled={busy || !termId || !count} className="w-full rounded-xl bg-primary text-white font-semibold py-3 disabled:opacity-50">
        {busy ? "Generating…" : "Download report cards"}
      </button>
      {message && <p role="status" className="text-sm">{message}</p>}
    </form>
  );
}