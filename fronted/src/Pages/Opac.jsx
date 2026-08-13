import { useCallback, useEffect, useState } from "react"
import { api } from "../api/client"
import {
    PageHeader, Spinner, EmptyState, Modal, Field, inputClass,
    Button, Badge, useToast, SearchSelect,
} from "../components/ui"
import { Search, BookOpen, BookMarked, MapPin, Monitor } from "lucide-react"
import { useAuth } from "../context/AuthContext"

const COVER_COLORS = [
    "from-green-500 to-emerald-700", "from-teal-500 to-cyan-700",
    "from-emerald-600 to-green-800", "from-lime-500 to-green-700",
    "from-cyan-600 to-teal-800", "from-green-400 to-teal-600",
]

export default function Opac() {
    const { user } = useAuth()
    const isLibrarian = user?.role === "librarian"
    const [books, setBooks] = useState([])
    const [subjects, setSubjects] = useState([])
    const [patrons, setPatrons] = useState([])
    const [search, setSearch] = useState("")
    const [subject, setSubject] = useState("")
    const [loading, setLoading] = useState(true)
    const [requesting, setRequesting] = useState(null)   // book being checked out
    const [patronId, setPatronId] = useState("")
    const [submitting, setSubmitting] = useState(false)
    const toast = useToast()

    const load = useCallback(async () => {
        const params = new URLSearchParams()
        if (search) params.set("search", search)
        if (subject) params.set("subject", subject)
        const [b, s] = await Promise.all([
            api.get(`/api/books?${params}`),
            api.get("/api/books/subjects"),
        ])
        setBooks(b)
        setSubjects(s)
    }, [search, subject])

    useEffect(() => {
        const t = setTimeout(() => {
            setLoading(true)
            load().catch((e) => toast(e.message, "error")).finally(() => setLoading(false))
        }, search ? 300 : 0)
        return () => clearTimeout(t)
    }, [load]) // eslint-disable-line react-hooks/exhaustive-deps

    async function openRequest(book) {
        setRequesting(book)
        setPatronId("")
        // Patrons always borrow as themselves — only staff pick a patron
        if (isLibrarian && patrons.length === 0) {
            try {
                setPatrons(await api.get("/api/patrons"))
            } catch (e) {
                toast(e.message, "error")
            }
        }
    }

    async function submitRequest(e) {
        e.preventDefault()
        setSubmitting(true)
        try {
            const loan = await api.post("/api/loans", {
                book_id: requesting.id,
                ...(isLibrarian ? { patron_id: Number(patronId) } : {}),
            })
            toast(`"${loan.book_title}" checked out — due ${new Date(loan.due_date).toLocaleDateString()}`)
            setRequesting(null)
            await load()
        } catch (err) {
            toast(err.message, "error")
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="animate-fadeUp">
            <PageHeader
                title="Public Catalog"
                subtitle="Search and browse the collection — checkout requests welcome"
            />

            {/* Search */}
            <div className="relative mb-4">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                    className={`${inputClass} py-3.5 pl-12 text-base`}
                    placeholder="Search titles, authors, subjects…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {/* Subject chips */}
            <div className="mb-6 flex flex-wrap gap-2">
                <button
                    onClick={() => setSubject("")}
                    className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                        subject === "" ? "bg-primary text-white" : "border border-border bg-card text-text-secondary hover:bg-background"
                    }`}
                >
                    All
                </button>
                {subjects.map((s) => (
                    <button
                        key={s}
                        onClick={() => setSubject(s === subject ? "" : s)}
                        className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                            subject === s ? "bg-primary text-white" : "border border-border bg-card text-text-secondary hover:bg-background"
                        }`}
                    >
                        {s}
                    </button>
                ))}
            </div>

            {loading ? (
                <Spinner />
            ) : books.length === 0 ? (
                <EmptyState icon={BookOpen} title="Nothing matched your search" subtitle="Try different keywords or clear the subject filter." />
            ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {books.map((b, i) => (
                        <div key={b.id} className="flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-card transition-shadow hover:shadow-card-hover">
                            <div className={`flex h-32 items-center justify-center bg-gradient-to-br ${COVER_COLORS[i % COVER_COLORS.length]}`}>
                                <BookOpen size={36} className="text-white/80" />
                            </div>
                            <div className="flex flex-1 flex-col p-4">
                                <div className="mb-1 flex items-start justify-between gap-2">
                                    <h3 className="text-sm leading-snug">{b.title}</h3>
                                    <Badge color={b.available_copies > 0 ? "green" : "red"}>
                                        {b.available_copies > 0 ? "Available" : "All out"}
                                    </Badge>
                                </div>
                                <p className="text-xs text-text-muted">{b.author}{b.published_year ? ` · ${b.published_year}` : ""}</p>
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                    {b.subject && <Badge color="blue">{b.subject}</Badge>}
                                    {b.format === "Electronic" && <Badge color="yellow">E-Book</Badge>}
                                    <span className="text-xs text-text-muted">
                                        {b.available_copies} of {b.total_copies} {b.format === "Electronic" ? "licences free" : "on shelf"}
                                    </span>
                                </div>
                                <p className="mt-2 flex items-center gap-1.5 text-xs text-text-secondary">
                                    {b.format === "Electronic" ? (
                                        <>
                                            <Monitor size={13} className="shrink-0 text-text-muted" />
                                            Available online
                                        </>
                                    ) : (
                                        <>
                                            <MapPin size={13} className="shrink-0 text-text-muted" />
                                            {b.shelf_location || "Ask at the front desk"}
                                        </>
                                    )}
                                </p>
                                <div className="mt-auto pt-4">
                                    <Button
                                        className="w-full"
                                        disabled={b.available_copies === 0}
                                        onClick={() => openRequest(b)}
                                    >
                                        <BookMarked size={15} />
                                        {b.available_copies === 0 ? "Unavailable" : "Check out"}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Checkout request modal */}
            {requesting && (
                <Modal title={`Check out "${requesting.title}"`} onClose={() => setRequesting(null)}>
                    <form onSubmit={submitRequest}>
                        {isLibrarian ? (
                            <Field label="Borrowing patron *">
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
                        ) : (
                            <p className="mb-2 text-sm text-text-secondary">
                                This book will be checked out to <span className="font-semibold text-text">{user?.name}</span>.
                            </p>
                        )}
                        <p className="mb-4 text-xs text-text-muted">
                            Loan period is 14 days. Availability updates across the system immediately.
                        </p>
                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="secondary" onClick={() => setRequesting(null)}>Cancel</Button>
                            <Button type="submit" disabled={submitting || (isLibrarian && !patronId)}>
                                {submitting ? "Processing…" : isLibrarian ? "Confirm checkout" : "Borrow this book"}
                            </Button>
                        </div>
                    </form>
                </Modal>
            )}
        </div>
    )
}
