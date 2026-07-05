// ─── components/CollectionRing.jsx ───────────────────────────────────────────

export default function CollectionRing({ rate }) {
  const r    = 44;
  const circ = 2 * Math.PI * r;
  const pct  = Math.min(Math.max(rate, 0), 100);
  const dash = (pct / 100) * circ;

  const color = pct >= 90 ? "#057A55" : pct >= 70 ? "#D03801" : "#C81E1E";

  const label =
    pct >= 90 ? "Excellent" :
    pct >= 75 ? "On Track" :
    pct >= 60 ? "Needs Attention" :
    "Critical";

  const description =
    pct >= 90 ? "School is collecting near-full fees." :
    pct >= 75 ? "Most fees collected — keep following up." :
    "Significant outstanding balance. Action required.";

  return (
    <div className="bg-card border border-border rounded-2xl p-5 flex items-center gap-5">
      <svg width="108" height="108" viewBox="0 0 108 108" className="shrink-0">
        <circle cx="54" cy="54" r={r} fill="none" stroke="var(--color-border, #E5E7EB)" strokeWidth="10" />
        <circle
          cx="54" cy="54" r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          transform="rotate(-90 54 54)"
          style={{ transition: "stroke-dasharray 0.8s ease" }}
        />
        <text x="54" y="50" textAnchor="middle" fontSize="18" fontWeight="bold" fill={color} fontFamily="inherit">
          {pct}%
        </text>
        <text x="54" y="66" textAnchor="middle" fontSize="9" fill="#6B7280" fontFamily="inherit">
          collected
        </text>
      </svg>
      <div>
        <p className="text-xs font-semibold text-text-muted uppercase tracking-wide mb-1">Collection Rate</p>
        <p className="font-display text-base font-bold text-text">{label}</p>
        <p className="text-xs text-text-muted mt-1">{description}</p>
      </div>
    </div>
  );
}
