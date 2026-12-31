import { useEffect, useState } from "react";
import { api } from "../../services/api";
import QuickForm, { field } from "./QuickForm";
import { CalendarDays, CalendarRange, BookOpen, School  ,Layers ,Trash2 ,X} from "lucide-react";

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
        result[key] ??= { classes: [], ids: [], subjects };
        result[key].classes.push(c.name);
        result[key].ids.push(c.id);
        return result;
      }, {})
  );

    const current = data.years.find((y) => y.days_left >= 0);
    const openTerm = data.terms.find((t) => t.status === "open");
    async function remove(question, path, body) {
    if (!window.confirm(question)) return;
    try {
      await api(`/admin/${path}`, "DELETE", body);
      await load();
    } catch (e) { window.alert(e.message); }
  }
  return (
  <div className="grid gap-5 md:grid-cols-2 items-start">
    {current ? (
      <div className={`${card} space-y-4`}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <CalendarDays className="w-5 h-5 text-primary" /> {current.name}
          </h2>
          <span className="rounded-full bg-primary text-white text-xs font-bold px-3 py-1">In progress</span>
        </div>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-text-muted">Starts</dt><dd className="font-semibold">{current.starts}</dd></div>
          <div><dt className="text-text-muted">Ends</dt><dd className="font-semibold">{current.ends}</dd></div>
          <div><dt className="text-text-muted">Current term</dt><dd className="font-semibold">{openTerm?.name ?? "None open"}</dd></div>
          <div><dt className="text-text-muted">Days left</dt><dd className="font-semibold">{current.days_left}</dd></div>
        </dl>
        <div className="h-2 rounded-full bg-border overflow-hidden">
          <div className="h-full bg-primary" style={{ width: `${current.percent}%` }} />
        </div>
      </div>
    ) : (
      <QuickForm
        title={<><CalendarDays className="w-5 h-5 text-primary" /> New academic year</>}
        onSave={async (values) => {
          if (!window.confirm("Start a new year? Last year's marks will be permanently deleted."))
            throw new Error("Cancelled");
          await save("years")(values);
        }}
      >
        <input name="name" placeholder="2026/2027" autoComplete="off" pattern="\d{4}/\d{4}" title="Like 2026/2027" className={field} required />
        <label className="block text-sm">Starts<input name="startDate" type="date" className={field} required /></label>
        <label className="block text-sm">Ends<input name="endDate" type="date" className={field} required /></label>
      </QuickForm>
    )}

    <div className={`${card} space-y-3`}>
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <CalendarRange className="w-5 h-5 text-primary" /> Terms
      </h2>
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

    <QuickForm title={<><BookOpen className="w-5 h-5 text-primary" /> Add subject</>} onSave={save("subjects")}>
      <input name="name" placeholder="Mathematics" className={field} required />
    </QuickForm>

    <QuickForm
      title={<><School className="w-5 h-5 text-primary" /> Give subjects to a level</>}
      onSave={async ({ level, ...ticked }) => {
        await save("class-subjects")({ level, subjectIds: Object.keys(ticked) });
      }}
    >
     <select name="level" defaultValue="" required className={field}>
        <option value="" disabled>Choose level</option>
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
        <div className={`${card} md:col-span-2`}>
  <h2 className="font-bold mb-3">All subjects</h2>
  <div className="flex flex-wrap gap-2">
    {data.subjects.map((s) => (
      <span key={s.id} className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-sm">
        {s.name}
        <button aria-label={`Delete ${s.name}`} className="text-red-500"
          onClick={() => remove(`Delete ${s.name} from the whole school?`, `subjects/${s.id}`)}>
          <Trash2 className="w-4 h-4" />
        </button>
      </span>
    ))}
  </div>
</div>
    <div className="md:col-span-2 space-y-3">

      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Layers className="w-5 h-5 text-primary" /> Classes and subjects
      </h2>
      {groups.map((g) => (
        <div key={g.classes[0]} className={card}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="font-bold">{g.classes.join(" · ")}</h3>
            <span className="text-sm text-text-muted">{g.subjects.length} subjects</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {g.subjects.map((s) => (
      <span key={s.id} className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary text-sm font-semibold pl-3 pr-2 py-1">
        {s.name}
        <button aria-label={`Remove ${s.name}`}
          onClick={() => remove(`Remove ${s.name} from ${g.classes.join(", ")}?`, "class-subjects", { classIds: g.ids, subjectId: s.id })}>
          <X className="w-3.5 h-3.5" />
        </button>
      </span>
    ))}
    {!g.subjects.length && <span className="text-sm text-text-muted">No subjects yet</span>}
          </div>
        </div>
      ))}
    </div>
  </div>
);
}