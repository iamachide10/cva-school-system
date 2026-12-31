import { useEffect, useState } from "react";
import { api } from "../../services/api";

const box = "rounded-xl border border-border bg-background px-4 py-2";

export default function MyClass() {
  const [data, setData] = useState({ classes: [], students: [] });
  const [message, setMessage] = useState("");
  const load = async () => setData(await api("/my-class"));
  useEffect(() => { load().catch((e) => setMessage(e.message)); }, []);

  async function send(path, method, body, done) {
    try {
      await api(`/my-class${path}`, method, body);
      await load();
      setMessage(done);
    } catch (e) { setMessage(e.message); }
  }

  function add(e, classId) {
    e.preventDefault();
    send(`/${classId}/students`, "POST", Object.fromEntries(new FormData(e.target)), "✓ Student added");
    e.target.reset();
  }

  function edit(s) {
    const name = window.prompt("Edit student name", s.full_name);
    if (name) send(`/students/${s.id}`, "PATCH", { name }, "✓ Name updated");
  }

  function remove(s) {
    if (window.confirm(`Ask admin to remove ${s.full_name}?`))
      send(`/students/${s.id}/removal`, "POST", {}, "Sent to admin for approval");
  }

  return (
    <div className="space-y-5">
      {message && <p role="status" className="font-semibold text-primary">{message}</p>}
      {!data.classes.length && <p className="text-text-muted">You are not a class teacher.</p>}
      {data.classes.map((c) => {
        const students = data.students.filter((s) => s.class_id === c.id);
        return (
          <section key={c.id} className="bg-card border border-border rounded-2xl p-5 space-y-3">
            <h2 className="text-lg font-bold">{c.name} · {students.length} students</h2>
            <form onSubmit={(e) => add(e, c.id)} className="flex flex-wrap gap-2">
              <input name="name" placeholder="Full name" className={box} required />
              <select name="gender" defaultValue="" required className={box}>
          <option value="" disabled>Choose gender</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
            </select>
              <button className="rounded-xl bg-primary text-white font-semibold px-5 py-2">Add</button>
            </form>
            {students.map((s, i) => (
              <div key={s.id} className="flex justify-between gap-2 border-t border-border pt-2">
                <span>{i + 1}. {s.full_name}</span>
                <span className="flex gap-3 text-sm font-semibold shrink-0">
                  <button onClick={() => edit(s)} className="text-primary">Edit</button>
                  {s.pending
                    ? <span className="text-text-muted">Awaiting approval</span>
                    : <button onClick={() => remove(s)} className="text-red-500">Remove</button>}
                </span>
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}