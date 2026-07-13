import { useEffect, useState } from "react"
import { api } from "../api/client"
import { PageHeader, Spinner } from "../components/ui"
import {
    BookOpen, BookCheck, Users, AlertTriangle,
    Activity, Repeat, UserPlus, RotateCcw, BookMarked, Settings,
} from "lucide-react"

const SPINE_COLORS = [
    "bg-green-600", "bg-emerald-700", "bg-teal-600", "bg-lime-700",
    "bg-green-800", "bg-emerald-500", "bg-teal-800", "bg-green-500",
]

const actionIcons = {
    checkout: BookMarked,
    return: RotateCcw,
    renewal: Repeat,
    registration: UserPlus,
    catalog: BookOpen,
    system: Settings,
}

function StatCard({ icon: Icon, label, value, tone }) {
    const tones = {
        green: "bg-primary-light text-primary-dark dark:bg-green-900/40 dark:text-green-400",
        red: "bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400",
        blue: "bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400",
        yellow: "bg-yellow-100 text-yellow-600 dark:bg-yellow-900/40 dark:text-yellow-400",
    }
    return (
        <div className="rounded-3xl border border-border bg-card p-5 shadow-card">
            <div className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-2xl ${tones[tone]}`}>
                <Icon size={20} />
            </div>
            <p className="text-2xl font-bold font-display">{value}</p>
            <p className="mt-0.5 text-sm text-text-muted">{label}</p>
        </div>
    )
}

export default function Dashboard() {
    const [stats, setStats] = useState(null)
    const [availability, setAvailability] = useState([])
    const [activity, setActivity] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        Promise.all([
            api.get("/api/dashboard/stats"),
            api.get("/api/dashboard/availability"),
            api.get("/api/dashboard/activity?limit=15"),
        ])
            .then(([s, av, ac]) => {
                setStats(s)
                setAvailability(av)
                setActivity(ac)
            })
            .catch(console.error)
            .finally(() => setLoading(false))
    }, [])

    if (loading) return <Spinner />
    if (!stats) return <p className="text-text-muted">Could not load dashboard. Is the backend running?</p>

    return (
        <div className="animate-fadeUp">
            <PageHeader title="Dashboard" subtitle="At-a-glance view of the library's health" />

            {/* Summary stats */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard icon={BookOpen} label="Total titles" value={stats.total_titles} tone="green" />
                <StatCard icon={BookCheck} label="Copies available" value={`${stats.available_copies} / ${stats.total_copies}`} tone="blue" />
                <StatCard icon={Users} label="Registered patrons" value={stats.total_patrons} tone="yellow" />
                <StatCard icon={AlertTriangle} label="Overdue loans" value={stats.overdue_loans} tone="red" />
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-5">
                {/* Collection availability */}
                <div className="rounded-3xl border border-border bg-card p-6 shadow-card lg:col-span-3">
                    <h2 className="mb-4 text-base">Collection availability</h2>
                    <div className="flex max-h-96 flex-col gap-3 overflow-y-auto pr-2">
                        {availability.map((b) => {
                            const pct = b.total_copies ? Math.round((b.available_copies / b.total_copies) * 100) : 0
                            return (
                                <div key={b.id}>
                                    <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                                        <span className="truncate font-medium">{b.title}</span>
                                        <span className="shrink-0 text-xs text-text-muted">
                                            {b.available_copies}/{b.total_copies} on shelf
                                        </span>
                                    </div>
                                    <div className="h-2 overflow-hidden rounded-full bg-background border border-border">
                                        <div
                                            className={`h-full rounded-full ${pct === 0 ? "bg-red-500" : pct < 50 ? "bg-yellow-500" : "bg-primary"}`}
                                            style={{ width: `${pct}%` }}
                                        />
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>

                {/* Activity feed */}
                <div className="rounded-3xl border border-border bg-card p-6 shadow-card lg:col-span-2">
                    <h2 className="mb-4 flex items-center gap-2 text-base">
                        <Activity size={16} className="text-primary" /> Recent activity
                    </h2>
                    <ul className="flex max-h-96 flex-col gap-3 overflow-y-auto pr-2">
                        {activity.length === 0 && <li className="text-sm text-text-muted">No activity yet.</li>}
                        {activity.map((a) => {
                            const Icon = actionIcons[a.action] || Activity
                            return (
                                <li key={a.id} className="flex items-start gap-3">
                                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-light text-primary-dark dark:bg-green-900/40 dark:text-green-400">
                                        <Icon size={13} />
                                    </div>
                                    <div>
                                        <p className="text-sm leading-snug">{a.details}</p>
                                        <p className="text-xs text-text-muted">
                                            {new Date(a.created_at).toLocaleString()}
                                        </p>
                                    </div>
                                </li>
                            )
                        })}
                    </ul>
                </div>
            </div>

            {/* Book spine overview */}
            <div className="mt-6 rounded-3xl border border-border bg-card p-6 shadow-card">
                <h2 className="mb-4 text-base">Catalog at a glance</h2>
                <div className="flex h-32 items-end gap-1 overflow-x-auto pb-1">
                    {availability.map((b, i) => (
                        <div
                            key={b.id}
                            title={`${b.title} — ${b.available_copies}/${b.total_copies} available`}
                            className={`w-5 shrink-0 rounded-t-sm ${SPINE_COLORS[i % SPINE_COLORS.length]} ${b.available_copies === 0 ? "opacity-30" : ""} transition-transform hover:-translate-y-1`}
                            style={{ height: `${55 + ((i * 37) % 45)}%` }}
                        />
                    ))}
                </div>
                <p className="mt-2 text-xs text-text-muted">
                    Each spine is a title — faded spines have no copies on shelf. Hover for details.
                </p>
            </div>
        </div>
    )
}
