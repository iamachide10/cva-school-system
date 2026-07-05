// ─── components/SessionRow.jsx ───────────────────────────────────────────────

import { fmt, timeAgo } from "./helpers";

export default function SessionRow({ session, onClick }) {
  const paidCount  = Number(session.paid_count);
  const totalCount = Number(session.total_students);
  const pct        = totalCount > 0 ? Math.round((paidCount / totalCount) * 100) : 0;

  const statusDot =
    session.confirmed ? "bg-emerald-500" :
    session.finished  ? "bg-amber-500 animate-pulse" :
    "bg-blue-500";

  const statusBadge =
    session.confirmed
      ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400"
      : session.finished
      ? "bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400"
      : "bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400";

  const statusLabel =
    session.confirmed ? "Confirmed" :
    session.finished  ? "Pending" :
    "Active";

  return (
    <button
      onClick={onClick}
      className="w-full flex items-center justify-between p-3 rounded-xl border border-border hover:border-primary/40 hover:bg-primary/5 transition-all duration-150 text-left"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className={`w-2 h-2 rounded-full shrink-0 mt-0.5 ${statusDot}`} />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-text truncate">{session.class_name}</p>
          <p className="text-xs text-text-muted">{timeAgo(session.time)}</p>
        </div>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <div className="text-right">
          <p className="text-xs font-bold text-primary">{fmt(session.amount_collected)}</p>
          <p className="text-xs text-text-muted">{paidCount}/{totalCount} paid</p>
        </div>
        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${statusBadge}`}>
          {statusLabel}
        </span>
      </div>
    </button>
  );
}
