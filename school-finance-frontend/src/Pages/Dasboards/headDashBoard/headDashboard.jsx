// ─── HeadDashboard.jsx ───────────────────────────────────────────────────────

import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom";

import BACKEND_URL from "../../../utils/backend";
import FullScreenLoader from "../../../components/loader";

import { fmt } from "./helpers";
import {icons} from "./icons";

import StatCard from "./StatCard"
import SectionTitle  from "./SectionTitle";
import CollectionRing from "./CollectionRing";
import ClassRow      from "./ClassRow";
import SessionRow    from "./SessionRow";
import Empty         from "./Empty";

// ─── Sub-sections (local to this file — too small to extract) ─────────────────

function TermProgressBar({ collectionRate, totalPaid, outstanding }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
      <div className="flex justify-between items-center">
        <p className="text-sm font-semibold text-text">Term Fee Progress</p>
        <p className="text-sm font-bold text-primary">{collectionRate}%</p>
      </div>
      <div className="h-3 bg-border rounded-full overflow-hidden">
        <div
          className="h-full bg-primary rounded-full transition-all duration-700"
          style={{ width: `${Math.min(collectionRate, 100)}%` }}
        />
      </div>
      <div className="flex justify-between text-xs text-text-muted">
        <span>{fmt(totalPaid)} collected</span>
        <span>{fmt(outstanding)} remaining</span>
      </div>
    </div>
  );
}

function PendingAlert({ count, onReview }) {
  if (count === 0) return null;
  return (
    <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/20 px-4 py-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <svg className="w-4 h-4 text-amber-600 shrink-0" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
        </svg>
        <p className="text-sm text-amber-800 dark:text-amber-400 font-semibold">
          {count} session{count !== 1 ? "s" : ""} waiting for confirmation
        </p>
      </div>
      <button
        onClick={onReview}
        className="text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline shrink-0"
      >
        Review →
      </button>
    </div>
  );
}

function ErrorBanner({ message }) {
  if (!message) return null;
  return (
    <div className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/20 px-4 py-3 flex items-center gap-3">
      <svg className="w-4 h-4 text-red-600 shrink-0" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
      </svg>
      <p className="text-sm text-red-700 dark:text-red-400 font-medium">{message}</p>
    </div>
  );
}

// ─── Quick actions config ─────────────────────────────────────────────────────

const QUICK_ACTIONS = [
  { label: "View All Sessions", path: "/accountant-dashboard", iconKey: "week"     },
  { label: "Student Records",   path: "/students",             iconKey: "students" },
  { label: "Pending Approvals", path: "/accountant-dashboard", iconKey: "pending"  },
];

// ─── Main component ───────────────────────────────────────────────────────────

export default function HeadDashboard() {
  const navigate = useNavigate();

  const [stats, setStats]           = useState(null);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchStats = async () => {
    try {
      const res  = await fetch(`${BACKEND_URL}/admin/dashboard/stats`, { credentials: "include" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to load.");
      setStats(data);
      console.log(data);
      
      setLastUpdated(new Date());
      setError("");
    } catch (err) {
      setError("Could not load dashboard data. Please refresh.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 120_000); // auto-refresh every 2 min
    return () => clearInterval(interval);
  }, []);

  if (loading) return <FullScreenLoader />;

  return (
    <div className="min-h-screen bg-background pt-24 pb-16 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-8 animate-fadeUp">

        {/* Page header */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-primary text-sm font-semibold uppercase tracking-widest mb-1">Overview</p>
            <h1 className="font-display text-4xl font-bold text-text">Dashboard</h1>
            <p className="text-text-muted text-sm mt-1">
              {lastUpdated
                ? `Last updated ${lastUpdated.toLocaleTimeString("en-GH", { hour: "2-digit", minute: "2-digit" })}`
                : "Loading live data…"}
            </p>
          </div>

          <button
            onClick={() => { setLoading(true); fetchStats(); }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border hover:border-primary/40 hover:bg-primary/5 text-sm font-semibold text-text-muted hover:text-primary transition-all duration-150"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>

        <ErrorBanner message={error} />

        {stats && (
          <>
            <PendingAlert
              count={stats.pending_sessions}
              onReview={() => navigate("/accountant-dashboard")}
            />

        {/* Top stats grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <StatCard label="Daily Fees Today"        value={fmt(stats.daily_fees_today)}   sub="Session collections today"                  icon={icons.today}       accent="blue"  />
              <StatCard label="School Fees Today"       value={fmt(stats.school_fees_today)}  sub="Term fee payments today"                    icon={icons.today}       accent="green" />
              <StatCard label="Daily Fees This Week"    value={fmt(stats.daily_fees_week)}    sub="Monday to today"                            icon={icons.week}        accent="blue"  />
              <StatCard label="School Fees This Week"   value={fmt(stats.school_fees_week)}   sub="Monday to today"                            icon={icons.week}        accent="green" />
              <StatCard label="Daily Fees This Term"    value={fmt(stats.daily_fees_term)}    sub="Session collections this term"              icon={icons.term}        accent="blue"  />
              <StatCard label="School Fees This Term"   value={fmt(stats.school_fees_term)}   sub={`of ${fmt(stats.total_required)} required`} icon={icons.term}        accent="green" />
              <StatCard label="Outstanding Balance"     value={fmt(stats.outstanding)}        sub="Total unpaid school-wide"                   icon={icons.outstanding} accent="red"   />
              <StatCard label="Total Students"          value={stats.total_students.toLocaleString()} sub="Currently enrolled"                icon={icons.students}    accent="blue"  />
              <StatCard label="Pending Sessions" value={stats.pending_sessions}  sub={stats.pending_sessions > 0 ? "Awaiting confirmation" : "All sessions confirmed"}   icon={icons.pending}   accent={stats.pending_sessions > 0 ? "amber" : "green"} />
                
              </div>

            {/* Collection rate + class breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <CollectionRing rate={stats.collection_rate} />
                <TermProgressBar
                  collectionRate={stats.collection_rate}
                  totalPaid={stats.total_paid}
                  outstanding={stats.outstanding}
                />
              </div>
              <div className="bg-card border border-border rounded-2xl p-5">
                <SectionTitle>Outstanding by Class</SectionTitle>
                {stats.class_breakdown.length > 0 ? (
                  <div className="divide-y divide-border">
                    {stats.class_breakdown.map((cls, i) => (
                      <ClassRow key={i} cls={cls} />
                    ))}
                  </div>
                ) : (
                  <Empty message="No class data available yet." />
                )}
              </div>
            </div>

            {/* Recent sessions */}
            <div className="bg-card border border-border rounded-2xl p-5">
              <SectionTitle
                action={
                  <button onClick={() => navigate("/accountant-dashboard")} className="text-xs font-bold text-primary hover:underline">
                    View all →
                  </button>
                }
              >
                Recent Sessions
              </SectionTitle>
              {stats.recent_sessions.length > 0 ? (
                <div className="space-y-2">
                  {stats.recent_sessions.map((session) => (
                    <SessionRow
                      key={session.id}
                      session={session}
                      onClick={() => navigate(`/session/${session.id}`)}
                    />
                  ))}
                </div>
              ) : (
                <Empty message="No sessions recorded yet." />
              )}
            </div>

            {/* Quick actions */}
            <div className="bg-card border border-border rounded-2xl p-5">
              <SectionTitle>Quick Actions</SectionTitle>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {QUICK_ACTIONS.map((action) => (
                  <button
                    key={action.label}
                    onClick={() => navigate(action.path)}
                    className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:border-primary/40 hover:bg-primary/5 transition-all duration-150 group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-primary/10 group-hover:bg-primary/15 flex items-center justify-center text-primary transition-colors">
                      {icons[action.iconKey]}
                    </div>
                    <span className="text-xs font-semibold text-text-muted group-hover:text-text transition-colors text-center leading-tight">
                      {action.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
