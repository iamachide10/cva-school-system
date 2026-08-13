import { useCallback, useEffect, useState } from "react"
import { api } from "../api/client"
import { PageHeader, Spinner, EmptyState, Button, Badge, useToast } from "../components/ui"
import { BookMarked, RotateCw , BookOpen} from "lucide-react"

function fmt(date) {
    return new Date(date).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
}

export default function MyLoans() {
    const [loans, setLoans] = useState([])
    const [loading, setLoading] = useState(true)
    const [renewing, setRenewing] = useState(null)
    const toast = useToast()

    const load = useCallback(async () => {
        setLoans(await api.get("/api/loans/my"))
    }, [])


    function openReader(loan) {
    console.log("open reader for", loan.book_title);
    // TODO: wire this up to the protected reader endpoint
    }

    useEffect(() => {
        load().catch((e) => toast(e.message, "error")).finally(() => setLoading(false))
    }, [load]) // eslint-disable-line react-hooks/exhaustive-deps

    async function renew(loan) {
        setRenewing(loan.id)
        try {
            const updated = await api.post(`/api/loans/${loan.id}/renew`)
            toast(`"${updated.book_title}" renewed — now due ${fmt(updated.due_date)}`)
            await load()
        } catch (e) {
            toast(e.message, "error")
        } finally {
            setRenewing(null)
        }
    }

    const active = loans.filter((l) => l.status === "active")
    const returned = loans.filter((l) => l.status === "returned")

    return (
        <div className="animate-fadeUp">
            <PageHeader title="My Loans" subtitle="Books you currently have and your borrowing history" />

            {loading ? (
                <Spinner />
            ) : loans.length === 0 ? (
                <EmptyState
                    icon={BookMarked}
                    title="You haven't borrowed anything yet"
                    subtitle="Browse the catalog and check out a book to see it here."
                />
            ) : (
                <div className="space-y-8">
                    <section>
                        <h2 className="mb-3 font-display text-lg font-bold">Currently borrowed ({active.length})</h2>
                        {active.length === 0 ? (
                            <p className="text-sm text-text-muted">No active loans.</p>
                        ) : (
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                        {active.map((l) => (
                <div key={l.id} className="rounded-3xl border border-border bg-card p-5 shadow-card">
                    <div className="mb-1 flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold leading-snug">{l.book_title}</h3>
                        <Badge color={l.is_overdue ? "red" : "green"}>
                            {l.is_overdue ? "Overdue" : "On loan"}
                        </Badge>
                    </div>
                    <p className="text-xs text-text-muted">{l.book_author}</p>

                    {/* NEW: format badge */}
                    <div className="mt-2">
                        <Badge color={l.format === "Electronic" ? "yellow" : "gray"}>
                            {l.format === "Electronic" ? "E-Book" : "Hard copy"}
                        </Badge>
                    </div>

                    <div className="mt-3 space-y-1 text-xs text-text-secondary">
                        <p>Checked out: {fmt(l.checkout_date)}</p>
                        <p className={l.is_overdue ? "font-semibold text-red-600 dark:text-red-400" : ""}>
                            Due: {fmt(l.due_date)}
                        </p>
                        {l.renewals_count > 0 && <p>Renewed {l.renewals_count}×</p>}
                    </div>

                    <div className="mt-4 space-y-2">
                        {/* NEW: Read now button, only for active e-book loans */}
                        {l.format === "Electronic" && !l.is_overdue && (
                            <Button className="w-full" variant="primary" onClick={() => openReader(l)}>
                                <BookOpen size={14} />
                                Read now
                            </Button>
                        )}
                        <Button
                            className="w-full"
                            variant="secondary"
                            disabled={renewing === l.id}
                            onClick={() => renew(l)}
                        >
                            <RotateCw size={14} />
                            {renewing === l.id ? "Renewing…" : "Renew (+14 days)"}
                        </Button>
                    </div>
                </div>
            ))}
                            </div>
                        )}
                    </section>

                    {returned.length > 0 && (
                        <section>
                            <h2 className="mb-3 font-display text-lg font-bold">History ({returned.length})</h2>
                            <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-card">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-border text-xs text-text-muted">
                                        <tr>
                                            <th className="px-5 py-3 font-medium">Book</th>
                                            <th className="px-5 py-3 font-medium">Borrowed</th>
                                            <th className="px-5 py-3 font-medium">Returned</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {returned.map((l) => (
                                            <tr key={l.id}>
                                                <td className="px-5 py-3">
                                                    <p className="font-medium">{l.book_title}</p>
                                                    <p className="text-xs text-text-muted">{l.book_author}</p>
                                                </td>
                                                <td className="px-5 py-3 text-text-secondary">{fmt(l.checkout_date)}</td>
                                                <td className="px-5 py-3 text-text-secondary">{fmt(l.return_date)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    )}
                </div>
            )}
        </div>
    )
}
