import { useCallback, useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { api } from "../api/client"
import { PageHeader, Spinner, EmptyState, Badge, Button, useToast, patronStatusColor } from "../components/ui"
import { ArrowLeft, BookOpen, Repeat, RotateCcw, AlertTriangle, Mail, Phone, CalendarDays } from "lucide-react"

export default function PatronDetail() {
    const { id } = useParams()
    const [patron, setPatron] = useState(null)
    const [loading, setLoading] = useState(true)
    const [busyLoan, setBusyLoan] = useState(null)
    const toast = useToast()

    const load = useCallback(
        () => api.get(`/api/patrons/${id}`).then(setPatron),
        [id]
    )

    useEffect(() => {
        setLoading(true)
        load().catch((e) => toast(e.message, "error")).finally(() => setLoading(false))
    }, [load]) // eslint-disable-line react-hooks/exhaustive-deps

    async function act(loan, action) {
        setBusyLoan(loan.id)
        try {
            await api.post(`/api/loans/${loan.id}/${action}`)
            toast(action === "return" ? `"${loan.book_title}" returned` : `"${loan.book_title}" renewed`)
            await load()
        } catch (err) {
            toast(err.message, "error")
        } finally {
            setBusyLoan(null)
        }
    }

    if (loading) return <Spinner />
    if (!patron) return <EmptyState icon={BookOpen} title="Patron not found" />

    const activeLoans = patron.loans.filter((l) => l.status === "active")
    const pastLoans = patron.loans.filter((l) => l.status === "returned")

    function loanRow(l) {
        return (
            <div
                key={l.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border p-4 ${
                    l.is_overdue ? "bg-red-50/60 dark:bg-red-950/20" : "bg-background/50"
                }`}
            >
                <div>
                    <p className="text-sm font-medium">{l.book_title}</p>
                    <p className="text-xs text-text-muted">{l.book_author}</p>
                    <p className="mt-1 text-xs text-text-secondary">
                        Out {new Date(l.checkout_date).toLocaleDateString()}
                        {l.status === "returned"
                            ? ` · returned ${new Date(l.return_date).toLocaleDateString()}`
                            : ` · due ${new Date(l.due_date).toLocaleDateString()}`}
                        {l.renewals_count > 0 && ` · renewed ×${l.renewals_count}`}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    {l.status === "returned" ? (
                        <Badge color="gray">Returned</Badge>
                    ) : l.is_overdue ? (
                        <Badge color="red"><AlertTriangle size={11} className="mr-1" /> Overdue</Badge>
                    ) : (
                        <Badge color="green">Active</Badge>
                    )}
                    {l.status === "active" && (
                        <>
                            <Button variant="secondary" className="!px-3 !py-1.5 !text-xs"
                                disabled={busyLoan === l.id} onClick={() => act(l, "renew")}>
                                <Repeat size={13} /> Renew
                            </Button>
                            <Button className="!px-3 !py-1.5 !text-xs"
                                disabled={busyLoan === l.id} onClick={() => act(l, "return")}>
                                <RotateCcw size={13} /> Return
                            </Button>
                        </>
                    )}
                </div>
            </div>
        )
    }

    return (
        <div className="animate-fadeUp">
            <Link to="/patrons" className="mb-4 inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-primary">
                <ArrowLeft size={15} /> Back to patrons
            </Link>

            <PageHeader
                title={patron.name}
                subtitle={`Patron #${patron.id}`}
                actions={<Badge color={patronStatusColor(patron.status)}>{patron.status}</Badge>}
            />

            <div className="mb-6 grid gap-4 sm:grid-cols-3">
                <div className="flex items-center gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
                    <Mail size={17} className="text-primary" />
                    <div>
                        <p className="text-xs text-text-muted">Email</p>
                        <p className="text-sm font-medium">{patron.email}</p>
                    </div>
                </div>
                <div className="flex items-center gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
                    <Phone size={17} className="text-primary" />
                    <div>
                        <p className="text-xs text-text-muted">Phone</p>
                        <p className="text-sm font-medium">{patron.phone || "—"}</p>
                    </div>
                </div>
                <div className="flex items-center gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
                    <CalendarDays size={17} className="text-primary" />
                    <div>
                        <p className="text-xs text-text-muted">Member since</p>
                        <p className="text-sm font-medium">
                            {new Date(patron.join_date).toLocaleDateString()} · {patron.patron_type}
                        </p>
                    </div>
                </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-3xl border border-border bg-card p-6 shadow-card">
                    <h2 className="mb-4 text-base">Current loans ({activeLoans.length})</h2>
                    <div className="flex flex-col gap-3">
                        {activeLoans.length === 0 && <p className="text-sm text-text-muted">No books currently out.</p>}
                        {activeLoans.map(loanRow)}
                    </div>
                </div>
                <div className="rounded-3xl border border-border bg-card p-6 shadow-card">
                    <h2 className="mb-4 text-base">Loan history ({pastLoans.length})</h2>
                    <div className="flex max-h-[28rem] flex-col gap-3 overflow-y-auto pr-1">
                        {pastLoans.length === 0 && <p className="text-sm text-text-muted">No past loans.</p>}
                        {pastLoans.map(loanRow)}
                    </div>
                </div>
            </div>
        </div>
    )
}
