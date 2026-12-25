import { useEffect, useState } from "react";
import { api } from "../../services/api";
import { field } from "./QuickForm";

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
      setMessage(path ? "✓ Saved" : "");
    } catch (error) {
      setMessage(error.message);
    }
  }

  const picker = (value, onChange) => (
    <select value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={field}>
      <option value="">Not assigned</option>
      {data.teachers.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
    </select>
  );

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
          <label className="block font-bold">Class teacher
            {picker(data.classTeacherId, (teacherId) => run(classId, `${classId}/class-teacher`, "PUT", { teacherId }))}
          </label>
          {data.classTeacherId && (
            <button onClick={() => run(classId, `${classId}/fill`, "POST")} className="text-sm font-semibold text-primary">
              Give class teacher all unassigned subjects
            </button>
          )}
          <h2 className="font-bold border-t border-border pt-4">Subject teachers</h2>
          {data.subjects.map((s) => (
            <label key={s.id} className="grid sm:grid-cols-2 items-center gap-2">
              {s.name}
              {picker(s.teacher_id, (teacherId) => run(classId, `subject/${s.id}`, "PUT", { teacherId }))}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}