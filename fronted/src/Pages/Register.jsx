import { useState } from "react"
import { Link, Navigate, useNavigate } from "react-router-dom"
import { Library, UserPlus } from "lucide-react"
import { useAuth } from "../context/AuthContext"
import { Button, Field, inputClass } from "../components/ui"

const PATRON_TYPES = ["Adult", "Student", "Senior", "Child"]

export default function Register() {
    const { user, register } = useAuth()
    const navigate = useNavigate()
    const [form, setForm] = useState({ name: "", email: "", phone: "", patron_type: "Adult", password: "" })
    const [error, setError] = useState("")
    const [submitting, setSubmitting] = useState(false)

    if (user) return <Navigate to="/" replace />

    const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

    async function handleSubmit(e) {
        e.preventDefault()
        setError("")
        setSubmitting(true)
        try {
            await register(form)
            navigate("/", { replace: true })
        } catch (err) {
            setError(err.message)
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-background p-4">
            <div className="w-full max-w-md animate-fadeUp">
                <div className="mb-6 flex flex-col items-center gap-3">
                    <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-primary text-white">
                        <Library size={26} />
                    </div>
                    <div className="text-center">
                        <h1 className="font-display text-2xl font-bold text-text">Join the library</h1>
                        <p className="text-sm text-text-muted">Create a patron account to borrow books</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="rounded-3xl border border-border bg-card p-6 shadow-card">
                    {error && (
                        <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
                            {error}
                        </div>
                    )}
                    <Field label="Full name *">
                        <input className={inputClass} required autoFocus value={form.name} onChange={set("name")} placeholder="Jane Doe" />
                    </Field>
                    <Field label="Email *">
                        <input type="email" className={inputClass} required value={form.email} onChange={set("email")} placeholder="you@example.com" />
                    </Field>
                    <Field label="Phone">
                        <input className={inputClass} value={form.phone} onChange={set("phone")} placeholder="+233 20 000 0000" />
                    </Field>
                    <Field label="Patron type *">
                        <select className={inputClass} value={form.patron_type} onChange={set("patron_type")}>
                            {PATRON_TYPES.map((t) => (
                                <option key={t} value={t}>{t}</option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Password * (min 6 characters)">
                        <input type="password" className={inputClass} required minLength={6} value={form.password} onChange={set("password")} placeholder="••••••••" />
                    </Field>
                    <Button type="submit" className="mt-2 w-full" disabled={submitting}>
                        <UserPlus size={15} />
                        {submitting ? "Creating account…" : "Create account"}
                    </Button>
                    <p className="mt-4 text-center text-sm text-text-muted">
                        Already a member?{" "}
                        <Link to="/login" className="font-medium text-primary hover:underline">
                            Sign in
                        </Link>
                    </p>
                </form>
            </div>
        </div>
    )
}
