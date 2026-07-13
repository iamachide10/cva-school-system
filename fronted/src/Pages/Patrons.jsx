import { useCallback, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { api } from "../api/client"
import {
    PageHeader, Spinner, EmptyState, Modal, Field, inputClass,
    Button, Badge, useToast, patronStatusColor,
} from "../components/ui"
import { Users, Plus, Pencil, Trash2, Search, ChevronRight } from "lucide-react"

const PATRON_TYPES = ["Adult", "Student", "Senior", "Child", "Staff"]
const STATUSES = ["Active", "Suspended", "Expired"]
const emptyForm = { name: "", email: "", phone: "", patron_type: "Adult", status: "Active" }

export default function Patrons() {
    const [patrons, setPatrons] = useState([])
    const [search, setSearch] = useState("")
    const [loading, setLoading] = useState(true)
    const [editing, setEditing] = useState(null)   // null | "new" | patron
    const [deleting, setDeleting] = useState(null)
    const [form, setForm] = useState(emptyForm)
    const [saving, setSaving] = useState(false)
    const toast = useToast()
    const navigate = useNavigate()

    const load = useCallback(async () => {
        const params = search ? `?search=${encodeURIComponent(search)}` : ""
        setPatrons(await api.get(`/api/patrons${params}`))
    }, [search])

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

    function openEdit(patron) {
        setForm({
            name: patron.name,
            email: patron.email,
            phone: patron.phone || "",
            patron_type: patron.patron_type,
            status: patron.status,
        })
        setEditing(patron)
    }

    async function save(e) {
        e.preventDefault()
        setSaving(true)
        try {
            if (editing === "new") {
                await api.post("/api/patrons", form)
                toast("Patron registered")
            } else {
                await api.put(`/api/patrons/${editing.id}`, form)
                toast("Patron updated")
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
            await api.del(`/api/patrons/${deleting.id}`)
            toast(`${deleting.name} removed`)
            setDeleting(null)
            await load()
        } catch (err) {
            toast(err.message, "error")
        }
    }

    return (
        <div className="animate-fadeUp">
            <PageHeader
                title="Patron Management"
                subtitle="Register and manage library members"
                actions={
                    <Button onClick={openNew}>
                        <Plus size={16} /> Register patron
                    </Button>
                }
            />

            <div className="relative mb-4">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                    className={`${inputClass} pl-10`}
                    placeholder="Search by name, email or patron ID…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {loading ? (
                <Spinner />
            ) : patrons.length === 0 ? (
                <EmptyState icon={Users} title="No patrons found" subtitle="Register a patron to get started." />
            ) : (
                <div className="overflow-x-auto rounded-3xl border border-border bg-card shadow-card">
                    <table className="w-full text-left text-sm">
                        <thead>
                            <tr className="border-b border-border text-xs uppercase tracking-wide text-text-muted">
                                <th className="px-5 py-3.5">ID</th>
                                <th className="px-5 py-3.5">Name</th>
                                <th className="px-5 py-3.5">Contact</th>
                                <th className="px-5 py-3.5">Type</th>
                                <th className="px-5 py-3.5">Status</th>
                                <th className="px-5 py-3.5">Active loans</th>
                                <th className="px-5 py-3.5">Joined</th>
                                <th className="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {patrons.map((p) => (
                                <tr
                                    key={p.id}
                                    className="cursor-pointer border-b border-border last:border-0 hover:bg-background/60"
                                    onClick={() => navigate(`/patrons/${p.id}`)}
                                >
                                    <td className="px-5 py-3 text-text-muted">#{p.id}</td>
                                    <td className="px-5 py-3 font-medium">{p.name}</td>
                                    <td className="px-5 py-3">
                                        <p className="text-text-secondary">{p.email}</p>
                                        {p.phone && <p className="text-xs text-text-muted">{p.phone}</p>}
                                    </td>
                                    <td className="px-5 py-3"><Badge color="blue">{p.patron_type}</Badge></td>
                                    <td className="px-5 py-3"><Badge color={patronStatusColor(p.status)}>{p.status}</Badge></td>
                                    <td className="px-5 py-3 text-text-secondary">{p.active_loans}</td>
                                    <td className="px-5 py-3 text-text-secondary">{new Date(p.join_date).toLocaleDateString()}</td>
                                    <td className="px-5 py-3" onClick={(e) => e.stopPropagation()}>
                                        <div className="flex items-center justify-end gap-1">
                                            <button
                                                onClick={() => openEdit(p)}
                                                className="rounded-full p-2 text-text-muted hover:bg-background hover:text-primary"
                                                title="Edit"
                                            >
                                                <Pencil size={15} />
                                            </button>
                                            <button
                                                onClick={() => setDeleting(p)}
                                                className="rounded-full p-2 text-text-muted hover:bg-background hover:text-red-500"
                                                title="Delete"
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                            <button
                                                onClick={() => navigate(`/patrons/${p.id}`)}
                                                className="rounded-full p-2 text-text-muted hover:bg-background hover:text-primary"
                                                title="View history"
                                            >
                                                <ChevronRight size={15} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Register / edit modal */}
            {editing && (
                <Modal title={editing === "new" ? "Register patron" : "Edit patron"} onClose={() => setEditing(null)}>
                    <form onSubmit={save}>
                        <Field label="Full name *">
                            <input className={inputClass} required value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })} />
                        </Field>
                        <Field label="Email *">
                            <input className={inputClass} type="email" required value={form.email}
                                onChange={(e) => setForm({ ...form, email: e.target.value })} />
                        </Field>
                        <Field label="Phone">
                            <input className={inputClass} value={form.phone}
                                onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                        </Field>
                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Patron type">
                                <select className={inputClass} value={form.patron_type}
                                    onChange={(e) => setForm({ ...form, patron_type: e.target.value })}>
                                    {PATRON_TYPES.map((t) => <option key={t}>{t}</option>)}
                                </select>
                            </Field>
                            <Field label="Status">
                                <select className={inputClass} value={form.status}
                                    onChange={(e) => setForm({ ...form, status: e.target.value })}>
                                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                                </select>
                            </Field>
                        </div>
                        <div className="mt-2 flex justify-end gap-2">
                            <Button type="button" variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
                            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
                        </div>
                    </form>
                </Modal>
            )}

            {/* Delete confirm */}
            {deleting && (
                <Modal title="Delete patron" onClose={() => setDeleting(null)}>
                    <p className="text-sm text-text-secondary">
                        Delete <strong>{deleting.name}</strong> and their entire loan history? This cannot be undone.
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
