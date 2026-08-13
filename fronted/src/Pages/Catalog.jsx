import { useCallback, useEffect, useState } from "react"
import { api } from "../api/client"
import {
    PageHeader, Spinner, EmptyState, Modal, Field, inputClass,
    Button, Badge, useToast,
} from "../components/ui"
import { BookOpen, Plus, Pencil, Trash2, Search } from "lucide-react"

const emptyForm = { title: "", author: "", isbn: "", subject: "", published_year: "", total_copies: 1, format: "Physical", shelf_location: "" }

export default function Catalog() {
    const [books, setBooks] = useState([])
    const [subjects, setSubjects] = useState([])
    const [search, setSearch] = useState("")
    const [subject, setSubject] = useState("")
    const [loading, setLoading] = useState(true)
    const [editing, setEditing] = useState(null)   // null | "new" | book object
    const [deleting, setDeleting] = useState(null)
    const [form, setForm] = useState(emptyForm)
    const [saving, setSaving] = useState(false)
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

    function openNew() {
        setForm(emptyForm)
        setEditing("new")
    }

    function openEdit(book) {
        setForm({
            title: book.title,
            author: book.author,
            isbn: book.isbn || "",
            subject: book.subject || "",
            published_year: book.published_year ?? "",
            total_copies: book.total_copies,
            format: book.format || "Physical",
            shelf_location: book.shelf_location || "",
        })
        setEditing(book)
    }

    async function save(e) {
        e.preventDefault()
        setSaving(true)
        try {
            const payload = {
                ...form,
                published_year: form.published_year === "" ? null : Number(form.published_year),
                total_copies: Number(form.total_copies),
            }
            if (editing === "new") {
                await api.post("/api/books", payload)
                toast("Book added to catalog")
            } else {
                await api.put(`/api/books/${editing.id}`, payload)
                toast("Book record updated")
            }
            setEditing(null)
            await load()
        } catch (err) {
            toast(err.message, "error")
        } finally {
            setSaving(false)
        }
    }

    async function confirmDelete() {
        try {
            await api.del(`/api/books/${deleting.id}`)
            toast(`"${deleting.title}" deleted`)
            setDeleting(null)
            await load()
        } catch (err) {
            toast(err.message, "error")
        }
    }

    return (
        <div className="animate-fadeUp">
            <PageHeader
                title="Catalog Management"
                subtitle="Create, edit and organise bibliographic records"
                actions={
                    <Button onClick={openNew}>
                        <Plus size={16} /> Add book
                    </Button>
                }
            />

            {/* Filters */}
            <div className="mb-4 flex flex-wrap gap-3">
                <div className="relative min-w-64 flex-1">
                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                    <input
                        className={`${inputClass} pl-10`}
                        placeholder="Search by title, author, ISBN or subject…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <select className={`${inputClass} w-48`} value={subject} onChange={(e) => setSubject(e.target.value)}>
                    <option value="">All subjects</option>
                    {subjects.map((s) => (
                        <option key={s} value={s}>{s}</option>
                    ))}
                </select>
            </div>

            {loading ? (
                <Spinner />
            ) : books.length === 0 ? (
                <EmptyState icon={BookOpen} title="No books found" subtitle="Try a different search, or add a book to the catalog." />
            ) : (
                <div className="overflow-x-auto rounded-3xl border border-border bg-card shadow-card">
                    <table className="w-full text-left text-sm">
                        <thead>
                            <tr className="border-b border-border text-xs uppercase tracking-wide text-text-muted">
                                <th className="px-5 py-3.5">Title</th>
                                <th className="px-5 py-3.5">Author</th>
                                <th className="px-5 py-3.5">ISBN</th>
                                <th className="px-5 py-3.5">Subject</th>
                                <th className="px-5 py-3.5">Format</th>
                                <th className="px-5 py-3.5">Location</th>
                                <th className="px-5 py-3.5">Year</th>
                                <th className="px-5 py-3.5">Copies</th>
                                <th className="px-5 py-3.5">Availability</th>
                                <th className="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {books.map((b) => (
                                <tr key={b.id} className="border-b border-border last:border-0 hover:bg-background/60">
                                    <td className="px-5 py-3 font-medium">{b.title}</td>
                                    <td className="px-5 py-3 text-text-secondary">{b.author}</td>
                                    <td className="px-5 py-3 text-text-muted">{b.isbn || "—"}</td>
                                    <td className="px-5 py-3">{b.subject ? <Badge color="blue">{b.subject}</Badge> : "—"}</td>
                                    <td className="px-5 py-3">
                                        <Badge color={b.format === "Electronic" ? "yellow" : "gray"}>
                                            {b.format === "Electronic" ? "E-Book" : "Hard copy"}
                                        </Badge>
                                    </td>
                                    <td className="px-5 py-3 text-text-secondary whitespace-nowrap">
                                        {b.format === "Electronic" ? "Online" : b.shelf_location || "—"}
                                    </td>
                                    <td className="px-5 py-3 text-text-secondary">{b.published_year ?? "—"}</td>
                                    <td className="px-5 py-3 text-text-secondary">{b.total_copies}</td>
                                    <td className="px-5 py-3">
                                        <Badge color={b.available_copies === 0 ? "red" : "green"}>
                                            {b.available_copies === 0 ? "All out" : `${b.available_copies} available`}
                                        </Badge>
                                    </td>
                                    <td className="px-5 py-3">
                                        <div className="flex justify-end gap-1">
                                            <button
                                                onClick={() => openEdit(b)}
                                                className="rounded-full p-2 text-text-muted hover:bg-background hover:text-primary"
                                                title="Edit"
                                            >
                                                <Pencil size={15} />
                                            </button>
                                            <button
                                                onClick={() => setDeleting(b)}
                                                className="rounded-full p-2 text-text-muted hover:bg-background hover:text-red-500"
                                                title="Delete"
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Add / edit modal */}
            {editing && (
                <Modal title={editing === "new" ? "Add book" : "Edit book"} onClose={() => setEditing(null)}>
                    <form onSubmit={save}>
                        <Field label="Title *">
                            <input className={inputClass} required value={form.title}
                                onChange={(e) => setForm({ ...form, title: e.target.value })} />
                        </Field>
                        <Field label="Author *">
                            <input className={inputClass} required value={form.author}
                                onChange={(e) => setForm({ ...form, author: e.target.value })} />
                        </Field>
                        <div className="grid grid-cols-2 gap-3">
                            <Field label="ISBN">
                                <input className={inputClass} value={form.isbn}
                                    onChange={(e) => setForm({ ...form, isbn: e.target.value })} />
                            </Field>
                            <Field label="Subject">
                                <input className={inputClass} value={form.subject} list="subjects"
                                    onChange={(e) => setForm({ ...form, subject: e.target.value })} />
                                <datalist id="subjects">
                                    {subjects.map((s) => <option key={s} value={s} />)}
                                </datalist>
                            </Field>
                            <Field label="Published year">
                                <input className={inputClass} type="number" value={form.published_year}
                                    onChange={(e) => setForm({ ...form, published_year: e.target.value })} />
                            </Field>
                            <Field label="Total copies">
                                <input className={inputClass} type="number" min="0" required value={form.total_copies}
                                    onChange={(e) => setForm({ ...form, total_copies: e.target.value })} />
                            </Field>
                            <Field label="Format *">
                                <select className={inputClass} value={form.format}
                                    onChange={(e) => setForm({ ...form, format: e.target.value })}>
                                    <option value="Physical">Hard copy</option>
                                    <option value="Electronic">Electronic (E-Book)</option>
                                </select>
                            </Field>
                            {form.format === "Physical" && (
                                <Field label="Shelf location">
                                    <input className={inputClass} value={form.shelf_location} list="shelf-locations"
                                        placeholder="e.g. Aisle 1 · Shelf A"
                                        onChange={(e) => setForm({ ...form, shelf_location: e.target.value })} />
                                    <datalist id="shelf-locations">
                                        {["Aisle 1 · Shelf A", "Aisle 1 · Shelf B", "Aisle 2 · Shelf A", "Aisle 3 · Shelf A",
                                          "Aisle 4 · Shelf A", "Aisle 5 · Shelf A", "Aisle 6 · Shelf A", "Aisle 6 · Shelf B"]
                                            .map((loc) => <option key={loc} value={loc} />)}
                                    </datalist>
                                </Field>
                            )}
                        </div>
                        {form.format === "Physical" && (
                            <p className="mb-3 -mt-1 text-xs text-text-muted">
                                Sections: Aisle 1 Fiction · Aisle 2 Children · Aisle 3 Science · Aisle 4 Technology · Aisle 5 History · Aisle 6 Philosophy &amp; Psychology
                            </p>
                        )}
                        <div className="mt-2 flex justify-end gap-2">
                            <Button type="button" variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
                            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
                        </div>
                    </form>
                </Modal>
            )}

            {/* Delete confirm */}
            {deleting && (
                <Modal title="Delete book" onClose={() => setDeleting(null)}>
                    <p className="text-sm text-text-secondary">
                        Delete <strong>“{deleting.title}”</strong> and all of its loan history? This cannot be undone.
                    </p>
                    <div className="mt-5 flex justify-end gap-2">
                        <Button variant="secondary" onClick={() => setDeleting(null)}>Cancel</Button>
                        <Button variant="danger" onClick={confirmDelete}>Delete</Button>
                    </div>
                </Modal>
            )}
        </div>
    )
}
