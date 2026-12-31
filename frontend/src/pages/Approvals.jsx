import { useEffect, useState } from "react";
import { api } from "../services/api";

export default function Approvals() {
  const [requests, setRequests] = useState([]);
  const [message, setMessage] = useState("");

  const load = () => api("/registrations").then(setRequests).catch((e) => setMessage(e.message));
  useEffect(() => { load(); }, []);

  async function review(id, status) {
    try {
      const data = await api(`/registrations/${id}`, "PATCH", { status });
      setMessage(data.message);
      await load();
    } catch (e) {
      setMessage(e.message);
    }
  }

  return (
    <div className="space-y-3">
      {message && <p role="status" className="text-primary font-semibold">{message}</p>}
      {!requests.length && <p className="text-text-muted">No pending requests.</p>}
      {requests.map((r) => (
        <div key={r.id} className="bg-card border border-border rounded-2xl p-5 space-y-3">
          <div className="font-bold">{r.full_name}
            <span className="ml-2 text-sm font-normal text-text-muted">{r.phone_number}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {r.subjects.map((s) => <span key={s} className="rounded-full bg-primary/10 text-primary text-xs font-semibold px-3 py-1">{s}</span>)}
          </div>
          <div className="flex gap-2">
            <button onClick={() => review(r.id, "approved")} className="rounded-xl bg-primary text-white font-semibold px-5 py-2">Approve</button>
            <button onClick={() => review(r.id, "rejected")} className="rounded-xl border border-border px-5 py-2">Reject</button>
          </div>
        </div>
      ))}
    </div>
  );
}