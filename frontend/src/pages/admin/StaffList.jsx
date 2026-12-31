import { useEffect, useState } from "react";
import { api } from "../../services/api";
import { card } from "./QuickForm";

export default function StaffList() {
  const [list, setList] = useState([]);
  const load = async () => setList(await api("/admin/teachers"));
  useEffect(() => { load(); }, []);

  async function change(t) {
    const active = t.account_status !== "active";
    if (!active && !window.confirm(`Remove ${t.full_name}? They will lose access and their classes.`)) return;
    await api(`/admin/teachers/${t.id}`, "PATCH", { active });
    window.location.reload();
  }

  return (
    <div className={`${card} max-w-2xl`}>
      <h2 className="font-bold mb-2">All teachers</h2>
      {list.map((t) => (
        <div key={t.id} className="flex justify-between gap-2 py-2 border-b border-border last:border-0">
          <span>{t.full_name} <span className="text-sm text-text-muted">{t.phone_number}</span></span>
          <button onClick={() => change(t)} className={`font-semibold text-sm ${t.account_status === "active" ? "text-red-500" : "text-primary"}`}>
            {t.account_status === "active" ? "Remove" : "Restore"}
          </button>
        </div>
      ))}
    </div>
  );
}