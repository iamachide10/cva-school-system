// ─── components/ClassRow.jsx ──────────────────────────────────────────────────

import { fmt } from "./helpers";

export default function ClassRow({ cls }) {
  const pct = cls.total_required > 0
    ? Math.round((cls.total_paid / cls.total_required) * 100)
    : 0;

  const barColor =
    pct >= 90 ? "bg-emerald-500" :
    pct >= 70 ? "bg-amber-500" :
    "bg-red-500";

  return (
    <div className="flex items-center gap-3 py-3 border-b border-border last:border-0">
      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
        <span className="text-xs font-bold text-primary">
          {cls.class_name?.charAt(0)?.toUpperCase() ?? "?"}
        </span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <p className="text-sm font-semibold text-text truncate">{cls.class_name}</p>
          <p className="text-xs font-bold text-text-muted ml-2 shrink-0">{pct}%</p>
        </div>
        <div className="h-1.5 bg-border rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${barColor}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex justify-between mt-1">
          <p className="text-xs text-text-muted">{cls.student_count} students</p>
          <p className="text-xs text-red-500 font-semibold">{fmt(cls.outstanding)} outstanding</p>
        </div>
      </div>
    </div>
  );
}
