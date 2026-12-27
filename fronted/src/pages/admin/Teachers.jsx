import { useEffect, useState } from "react";
import { api } from "../../services/api";
import { field } from "./QuickForm";

function Picker({ teachers, selected = [], onChange }) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {teachers.filter((t) => selected.includes(t.id)).map((t) => (
          <button key={t.id} onClick={() => onChange(t.id, false)} aria-label={`Remove ${t.full_name}`}
            className="rounded-full bg-primary text-white text-sm px-3 py-1.5">
            {t.full_name} ×
          </button>
        ))}
      </div>
      <select value="" onChange={(e) => onChange(e.target.value, true)} className={field}>
        <option value="" disabled>Add teacher…</option>
        {teachers.filter((t) => !selected.includes(t.id)).map((t) => (
          <option key={t.id} value={t.id}>{t.full_name}</option>
        ))}
      </select>
    </div>
  );
}

export default function Teachers() {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState("");
  const [data, setData] = useState();
  const [message, setMessage] = useState("");

  useEffect(() => { api("/admin/setup").then((d) => setClasses(d.classes)); }, []);

  async function run(id, path, method, body) {
    try {
      if (path) await api(`/assignments/${path}`, method, body);
      setData(await api(`/assignments/${id}`));
      setMessage(path ? "Saved" : "");
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <div className="max-w-2xl space-y-4">
      <div className="flex flex-wrap gap-2">
        {classes.map((c) => (
          <button key={c.id} onClick={() => { setClassId(c.id); setData(); run(c.id); }}
            className={`rounded-full border px-4 py-2 text-sm font-semibold ${classId === c.id ? "bg-primary border-primary text-white" : "border-border"}`}>
            {c.name}
          </button>
        ))}
      </div>
      {message && <p role="status" className="text-sm text-text-muted">{message}</p>}

      {data && (
        <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
          <h2 className="font-bold">Class teachers</h2>
          <Picker teachers={data.teachers} selected={data.classTeacherIds}
            onChange={(teacherId, assigned) => run(classId, `${classId}/class-teacher`, "PUT", { teacherId, assigned })} />
          {data.classTeacherIds?.length > 0 && (
            <button onClick={() => run(classId, `${classId}/fill`, "POST")} className="text-sm font-semibold text-primary">
              Give class teachers all unassigned subjects
            </button>
          )}
          <h2 className="font-bold border-t border-border pt-4">Subject teachers</h2>
          {data.subjects.map((s) => (
            <div key={s.id} className="space-y-2">
              <p className="font-semibold">{s.name}</p>
              <Picker teachers={data.teachers} selected={s.teacher_ids}
                onChange={(teacherId, assigned) => run(classId, `subject/${s.id}`, "PUT", { teacherId, assigned })} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}