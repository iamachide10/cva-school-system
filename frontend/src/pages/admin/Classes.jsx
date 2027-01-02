import { useEffect, useState } from "react";
import { Pencil, Trash2 } from "lucide-react"
import { api } from "../../services/api";
import QuickForm, { field, card } from "./QuickForm";

export default function Classes() {
  const [list, setList] = useState([]);
  const [level, setLevel] = useState("");

  const load = async () => setList(await api("/admin/classes"));
  useEffect(() => { load(); }, []);

  async function rename(c) {
    const name = window.prompt("New class name", c.name);
    if (!name) return;
    try {
      await api(`/admin/classes/${c.id}`, "PATCH", { name });
      await load();
    } catch (e) { window.alert(e.message); }
  }

  async function remove(c) {
    if (!window.confirm(`Delete ${c.name}?`)) return;
    try {
      await api(`/admin/classes/${c.id}`, "DELETE");
      await load();
    } catch (e) { window.alert(e.message); }
  }  
  return (
    <div className="grid gap-5 md:grid-cols-2 items-start">
     <QuickForm title="Add class" onSave={async (v) => { await api("/admin/classes", "POST", v); setLevel(""); await load(); }}>
  <select name="level" value={level} onChange={(e) => setLevel(e.target.value)} required className={field}>
    <option value="" disabled>Choose level</option>
    <option value="kg">KG</option>
    <option value="primary">Primary</option>
    <option value="jhs">JHS</option>
  </select>
  <select key={level} name="number" defaultValue="" required disabled={!level} className={field}>
    <option value="" disabled>Choose number</option>
    {Array.from({ length: { kg: 2, primary: 6, jhs: 3 }[level] ?? 0 }, (_, i) => (
      <option key={i} value={i + 1}>{i + 1}</option>
    ))}
  </select>
  <select name="stream" defaultValue="" required className={field}>
    <option value="" disabled>Choose stream</option>
    <option value="none">No stream</option>
    {["A", "B" ].map((s) => <option key={s} value={s}>{s}</option>)}
  </select>
</QuickForm>

      <div className={card}>
        {list.map((c) => (
          <div key={c.id} className="flex items-center justify-between gap-3 py-2.5 border-b border-border last:border-0">
            <span className="font-semibold">{c.name}</span>
            <div className="flex items-center gap-2 shrink-0">
              <button onClick={() => rename(c)} aria-label={`Rename ${c.name}`} title="Rename"
                className="grid place-items-center w-9 h-9 rounded-lg border border-border text-text-muted hover:text-primary hover:border-primary">
                <Pencil className="w-4 h-4" />
              </button>
              <button onClick={() => remove(c)} aria-label={`Delete ${c.name}`} title="Delete"
                className="grid place-items-center w-9 h-9 rounded-lg border border-border text-text-muted hover:text-red-500 hover:border-red-500">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}