import { useState } from "react";

export const field = "w-full rounded-xl border border-border bg-background px-4 py-2.5 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";
export const card = "bg-card border border-border rounded-2xl p-5 shadow-sm";

export default function QuickForm({ title, onSave, children }) {
  const [message, setMessage] = useState("");

  async function submit(e) {
    e.preventDefault();
    const form = e.target;
    try {
      await onSave(Object.fromEntries(new FormData(form)));
      form.reset();
      setMessage("✓ Saved");
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <form onSubmit={submit} className={`${card} space-y-4`}>
      <h2 className="flex items-center gap-2 text-lg font-bold">{title}</h2>
      {children}
      <div className="flex items-center gap-3">
        <button className="rounded-xl bg-primary hover:bg-primary-dark text-white font-semibold px-6 py-2.5 active:scale-95">Save</button>
        {message && <p role="status" className="text-sm text-text-muted">{message}</p>}
      </div>
    </form>
  );
}