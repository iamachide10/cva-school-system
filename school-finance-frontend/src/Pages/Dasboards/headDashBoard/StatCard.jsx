

const ACCENTS = {
  blue:  {
    ring: "border-primary/20",
    icon: "bg-primary/10 text-primary",
    text: "text-primary",
  },
  green: {
    ring: "border-emerald-200 dark:border-emerald-800",
    icon: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400",
    text: "text-emerald-600 dark:text-emerald-400",
  },
  red: {
    ring: "border-red-200 dark:border-red-800",
    icon: "bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400",
    text: "text-red-600 dark:text-red-400",
  },
  amber: {
    ring: "border-amber-200 dark:border-amber-800",
    icon: "bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400",
    text: "text-amber-600 dark:text-amber-400",
  },
};

export default function StatCard({ label, value, sub, icon, accent }) {
  const a = ACCENTS[accent] || ACCENTS.blue;

  return (
    <div className={`bg-card border ${a.ring} rounded-2xl p-5 flex items-start gap-4 transition-all duration-200 hover:shadow-md`}>
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${a.icon}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-text-muted uppercase tracking-wide mb-0.5">{label}</p>
        <p className={`font-display text-2xl font-bold leading-tight ${a.text}`}>{value}</p>
        {sub && <p className="text-xs text-text-muted mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}
