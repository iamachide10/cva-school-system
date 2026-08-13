import { useCallback, useEffect, useState } from "react"
import { api } from "../api/client"
import {
    PageHeader, Spinner, EmptyState, Modal, Field,
    Button, Badge, useToast, SearchSelect,
} from "../components/ui"
import { Repeat, Plus, RotateCcw, AlertTriangle, Search } from "lucide-react"

const TABS = [
    { key: "active", label: "Active" },
    { key: "overdue", label: "Overdue" },
    { key: "returned", label: "Returned" },
    { key: "all", label: "All" },
]

export default function Circulation() {
    const [tab, setTab] = useState("active")
    const [search, setSearch] = useState("")
    const [loans, setLoans] = useState([])
    const [loading, setLoading] = useState(true)
    const [checkoutOpen, setCheckoutOpen] = useState(false)
    const [books, setBooks] = useState([])
    const [patrons, setPatrons] = useState([])
    const [bookId, setBookId] = useState("")
    const [patronId, setPatronId] = useState("")
    const [submitting, setSubmitting] = useState(false)
    const [busyLoan, setBusyLoan] = useState(null)
    const toast = useToast()

    const load = useCallback(async () => {
        setLoans(await api.get(`/api/loans?status=${tab}`))
    }, [tab])

    useEffect(() => {
        setLoading(true)
        load().catch((e) => toast(e.message, "error")).finally(() => setLoading(false))
    }, [load]) // eslint-disable-line react-hooks/exhaustive-deps

    async function openCheckout() {
        setBookId("")
        setPatronId("")
        setCheckoutOpen(true)
        try {
            const [b, p] = await Promise.all([api.get("/api/books"), api.get("/api/patrons")])
            setBooks(b)
            setPatrons(p)
        } catch (e) {
            toast(e.message, "error")
        }
    }

    async function submitCheckout(e) {
        e.preventDefault()
        setSubmitting(true)
        try {
            const loan = await api.post("/api/loans", { book_id: Number(bookId), patron_id: Number(patronId) })
            toast(`"${loan.book_title}" checked out to ${loan.patron_name}`)
            setCheckoutOpen(false)
            await load()
        } catch (err) {
            toast(err.message, "error")
        } finally {
            setSubmitting(false)
        }
    }

    async function act(loan, action) {
        setBusyLoan(loan.id)
        try {
            await api.post(`/api/loans/${loan.id}/${action}`)
            toast(action === "return" ? `"${loan.book_title}" returned` : `"${loan.book_title}" renewed for 14 days`)
            await load()
        } catch (err) {
            toast(err.message, "error")
        } finally {
            setBusyLoan(null)
        }
    }

    const q = search.trim().toLowerCase()
    const visibleLoans = q
        ? loans.filter((l) =>
              [l.book_title, l.book_author, l.patron_name, l.patron_email]
                  .some((f) => f && f.toLowerCase().includes(q))
          )
        : loans

    function dueLabel(loan) {
        if (loan.status === "returned")
            return <span className="text-text-muted">Returned {new Date(loan.return_date).toLocaleDateString()}</span>
        const due = new Date(loan.due_date)
        if (loan.is_overdue) {
            const days = Math.ceil((Date.now() - due.getTime()) / 86400000)
            return (
                <span className="inline-flex items-center gap-1 font-semibold text-red-600 dark:text-red-400">
                    <AlertTriangle size={13} /> {days} day{days === 1 ? "" : "s"} overdue
                </span>
            )
        }
        return <span>Due {due.toLocaleDateString()}</span>
    }

    return (
        <div className="animate-fadeUp">
            <PageHeader
                title="Circulation"
                subtitle="Checkouts, returns, renewals and overdue tracking"
                actions={
                    <Button onClick={openCheckout}>
                        <Plus size={16} /> New checkout
                    </Button>
                }
            />

            {/* Tabs + search */}
            <div className="mb-4 flex flex-wrap items-center gap-3">
                <div className="flex gap-1 rounded-2xl border border-border bg-card p-1 shadow-card w-fit">
                    {TABS.map((t) => (
                        <button
                            key={t.key}
                            onClick={() => setTab(t.key)}
                            className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                                tab === t.key ? "bg-primary text-white" : "text-text-secondary hover:bg-background"
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
                <div className="relative min-w-56 flex-1 sm:max-w-xs">
                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                    <input
                        className="w-full rounded-2xl border border-border bg-input py-2.5 pl-10 pr-3.5 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none"
                        placeholder="Search by book, patron or email…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
            </div>

            {loading ? (
                <Spinner />
            ) : visibleLoans.length === 0 ? (
                <EmptyState
                    icon={Repeat}
                    title={q ? "No loans match your search" : `No ${tab === "all" ? "" : tab + " "}loans`}
                    subtitle={
                        q
                            ? "Try a different name, email or book title."
                            : tab === "overdue"
                              ? "Great — nothing is overdue."
                              : "Process a checkout to get started."
                    }
                />
            ) : (
                <div className="overflow-x-auto rounded-3xl border border-border bg-card shadow-card">
                    <table className="w-full text-left text-sm">
                        <thead>
                            <tr className="border-b border-border text-xs uppercase tracking-wide text-text-muted">
                                <th className="px-5 py-3.5">Book</th>
                                <th className="px-5 py-3.5">Patron</th>
                                <th className="px-5 py-3.5">Checked out</th>
                                <th className="px-5 py-3.5">Due / Returned</th>
                                <th className="px-5 py-3.5">Renewals</th>
                                <th className="px-5 py-3.5">Status</th>
                                <th className="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {visibleLoans.map((l) => (
                                <tr
                                    key={l.id}
                                    className={`border-b border-border last:border-0 hover:bg-background/60 ${
                                        l.is_overdue ? "bg-red-50/60 dark:bg-red-950/20" : ""
                                    }`}
                                >
                                    <td className="px-5 py-3">
                                        <p className="font-medium">{l.book_title}</p>
                                        <p className="text-xs text-text-muted">{l.book_author}</p>
                                    </td>
                                    <td className="px-5 py-3">
                                        <p>{l.patron_name}</p>
                                        <p className="text-xs text-text-muted">{l.patron_email}</p>
                                    </td>
                                    <td className="px-5 py-3 text-text-secondary">
                                        {new Date(l.checkout_date).toLocaleDateString()}
                                    </td>
                                    <td className="px-5 py-3">{dueLabel(l)}</td>
                                    <td className="px-5 py-3 text-text-secondary">{l.renewals_count}</td>
                                    <td className="px-5 py-3">
                                        {l.status === "returned" ? (
                                            <Badge color="gray">Returned</Badge>
                                        ) : l.is_overdue ? (
                                            <Badge color="red">Overdue</Badge>
                                        ) : (
                                            <Badge color="green">Active</Badge>
                                        )}
                                    </td>
                                    <td className="px-5 py-3">
                                        {l.status === "active" && (
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    variant="secondary"
                                                    className="!px-3 !py-1.5 !text-xs"
                                                    disabled={busyLoan === l.id}
                                                    onClick={() => act(l, "renew")}
                                                >
                                                    <Repeat size={13} /> Renew
                                                </Button>
                                                <Button
                                                    className="!px-3 !py-1.5 !text-xs"
                                                    disabled={busyLoan === l.id}
                                                    onClick={() => act(l, "return")}
                                                >
                                                    <RotateCcw size={13} /> Return
                                                </Button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Checkout modal */}
            {checkoutOpen && (
                <Modal title="New checkout" onClose={() => setCheckoutOpen(false)}>
                    <form onSubmit={submitCheckout}>
                        <Field label="Book *">
                            <SearchSelect
                                placeholder="Search books by title or author…"
                                value={bookId}
                                onChange={setBookId}
                                options={books.map((b) => ({
                                    value: b.id,
                                    label: b.title,
                                    sublabel: `${b.author} · ${b.available_copies} available`,
                                    disabled: b.available_copies === 0,
                                }))}
                            />
                        </Field>
                        <Field label="Patron *">
                            <SearchSelect
                                placeholder="Search patrons by name or email…"
                                value={patronId}
                                onChange={setPatronId}
                                options={patrons.map((p) => ({
                                    value: p.id,
                                    label: p.name,
                                    sublabel: `${p.email} · ${p.patron_type}${p.status !== "Active" ? ` — ${p.status}` : ""}`,
                                    disabled: p.status !== "Active",
                                }))}
                            />
                        </Field>
                        <p className="mb-4 text-xs text-text-muted">Loan period: 14 days from today.</p>
                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="secondary" onClick={() => setCheckoutOpen(false)}>Cancel</Button>
                            <Button type="submit" disabled={submitting || !bookId || !patronId}>
                                {submitting ? "Processing…" : "Check out"}
                            </Button>
                        </div>
                    </form>
                </Modal>
            )}
        </div>
    )
}
