import { useEffect, useState } from "react";
import { api } from "../../services/api";

export default function Removals() {
  const [list, setList] = useState([]);
  const load = () => api("/admin/removals").then(setList);
  useEffect(() => { load(); }, []);
  const review = (id, status) => api(`/admin/removals/${id}`, "PATCH", { status }).then(load);

  return list.map((r) => (
    <div key={r.id} className="bg-card border border-border rounded-2xl p-4 flex flex-wrap justify-between gap-2">
      <span>Remove <b>{r.full_name}</b>? Requested by {r.teacher}</span>
      <span className="flex gap-3 font-semibold">
        <button onClick={() => review(r.id, "approved")} className="text-red-500">Approve removal</button>
        <button onClick={() => review(r.id, "rejected")}>Reject</button>
      </span>
    </div>
  ));
}