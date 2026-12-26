import { useEffect, useState } from "react";
import { api } from "../../services/api";
import QuickForm, { field } from "./QuickForm";

const card = "bg-card border border-border rounded-2xl p-5 shadow-sm";

export default function Setup() {
  const [data, setData] = useState();
  const load = () => api("/admin/setup").then(setData);
  useEffect(() => { load(); }, []);

  const save = (path, method = "POST") => async (values) => {
    await api(`/admin/${path}`, method, values);
    await load();
  };

  if (!data) return <p className="text-text-muted">Loading…</p>;

  const groups = Object.values(
    [...data.classes]
      .sort((a, b) => b.name.startsWith("Primary") - a.name.startsWith("Primary") || a.name.localeCompare(b.name))
      .reduce((result, c) => {
        const subjects = data.subjects.filter((s) =>
          data.classSubjects.some((x) => x.class_id === c.id && x.subject_id === s.id));
        const key = subjects.map((s) => s.id).join();
        result[key] ??= { classes: [], subjects };
        result[key].classes.push(c.name);
        return result;
      }, {})
  );

  return (
    <div className="grid gap-5 md:grid-cols-2 items-start">
      <QuickForm title="📅 New academic year" onSave={async (values) => {
        if (!window.confirm("Start a new year? Last year's marks will be permanently deleted."))
            throw new Error("Cancelled");
        await save("years")(values);
        }}>
        <input name="name" placeholder="2026/2027" className={field} required />
        <div className="grid sm:grid-cols-2 gap-3 text-sm text-text-muted">
          <label>Starts<input name="startDate" type="date" className={field} required /></label>
          <label>Ends<input name="endDate" type="date" className={field} required /></label>
        </div>
      </QuickForm>

      <div className={`${card} space-y-3`}>
        <h2 className="text-lg font-bold">🗓️ Terms</h2>
        {!data.terms.length && <p className="text-text-muted">Create an academic year first.</p>}
        {data.terms.map((t) => (
          <div key={t.id} className={`flex items-center justify-between rounded-xl border p-3 ${t.status === "open" ? "border-primary bg-primary/10" : "border-border"}`}>
            <span className="font-semibold">{t.name}</span>
            {t.status === "open" ? (
              <span className="rounded-full bg-primary text-white text-xs font-bold px-3 py-1">Open</span>
            ) : (
              <button onClick={() => save(`terms/${t.id}/open`, "PATCH")()}
                className="rounded-full border border-border px-3 py-1 text-xs font-bold hover:border-primary hover:text-primary">
                Open term
              </button>
            )}
          </div>
        ))}
      </div>

      <QuickForm title="📘 Add subject" onSave={save("subjects")}>
        <input name="name" placeholder="Mathematics" className={field} required />
      </QuickForm>

      <QuickForm title="🏫 Give subjects to a level"
        onSave={async ({ level, ...ticked }) => {
          await save("class-subjects")({ level, subjectIds: Object.keys(ticked) });
        }}>
        <select name="level" className={field}>
          <option value="primary">All Primary classes</option>
          <option value="jhs">All JHS classes</option>
        </select>
        <div className="flex flex-wrap gap-2">
          {data.subjects.map((s) => (
            <label key={s.id} className="cursor-pointer">
              <input type="checkbox" name={s.id} className="peer sr-only" />
              <span className="block rounded-full border border-border px-4 py-2 text-sm peer-checked:bg-primary peer-checked:border-primary peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-primary">
                {s.name}
              </span>
            </label>
          ))}
        </div>
      </QuickForm>

      <div className="md:col-span-2 space-y-3">
        <h2 className="text-lg font-bold">Classes and subjects</h2>
        {groups.map((g) => (
          <div key={g.classes[0]} className={card}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="font-bold">{g.classes.join(" · ")}</h3>
              <span className="text-sm text-text-muted">{g.subjects.length} subjects</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {g.subjects.map((s) => (
                <span key={s.id} className="rounded-full bg-primary/10 text-primary text-sm font-semibold px-3 py-1">{s.name}</span>
              ))}
              {!g.subjects.length && <span className="text-sm text-text-muted">No subjects yet</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}