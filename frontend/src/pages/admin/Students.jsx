import { useEffect, useState } from "react";
import { api } from "../../services/api";
import QuickForm, { field } from "./QuickForm";

export default function Students() {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState("");
  const [students, setStudents] = useState([]);

  const load = (id) => (id ? api(`/admin/students?classId=${id}`).then(setStudents) : setStudents([]));
  useEffect(() => { api("/admin/setup").then((d) => setClasses(d.classes)); }, []);

  return (
    <div className="space-y-4">
      <select value={classId} onChange={(e) => { setClassId(e.target.value); load(e.target.value); }} className={field}>
        <option value="">Choose a class</option>
        {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>

      {classId && (
        <>
          <QuickForm title="Add students" onSave={async (v) => { await api("/admin/students", "POST", { ...v, classId }); await load(classId); }}>
            <textarea name="names" rows={6} placeholder="One full name per line" className={field} required />
           <select name="gender" defaultValue="" required className={field}>
          <option value="" disabled>Choose gender</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
        </select>
          </QuickForm>
          <div className="bg-card border border-border rounded-2xl p-4">
            <h2 className="font-bold mb-2">Number on roll: {students.length}</h2>
            <ol className="list-decimal pl-6">{students.map((s) => <li key={s.id}>{s.full_name}</li>)}</ol>
          </div>
        </>
      )}
    </div>
  );
}