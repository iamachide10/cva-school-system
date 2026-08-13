import { useState } from "react"
import { Link, Navigate, useNavigate } from "react-router-dom"
import { Library, LogIn } from "lucide-react"
import { useAuth } from "../context/AuthContext"
import { Button, Field, inputClass } from "../components/ui"

export default function Login() {
    const { user, login } = useAuth()
    const navigate = useNavigate()
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [error, setError] = useState("")
    const [submitting, setSubmitting] = useState(false)

    if (user) return <Navigate to="/" replace />

    async function handleSubmit(e) {
        e.preventDefault()
        setError("")
        setSubmitting(true)
        try {
            await login(email, password)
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
                        <h1 className="font-display text-2xl font-bold text-text">Group 19 — Library ILS</h1>
                        <p className="text-sm text-text-muted">Sign in to access the library</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="rounded-3xl border border-border bg-card p-6 shadow-card">
                    {error && (
                        <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
                            {error}
                        </div>
                    )}
                    <Field label="Email *">
                        <input
                            type="email"
                            className={inputClass}
                            required
                            autoFocus
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                        />
                    </Field>
                    <Field label="Password *">
                        <input
                            type="password"
                            className={inputClass}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                        />
                    </Field>
                    <Button type="submit" className="mt-2 w-full" disabled={submitting}>
                        <LogIn size={15} />
                        {submitting ? "Signing in…" : "Sign in"}
                    </Button>
                    <p className="mt-4 text-center text-sm text-text-muted">
                        New to the library?{" "}
                        <Link to="/register" className="font-medium text-primary hover:underline">
                            Create a patron account
                        </Link>
                    </p>
                </form>

                <div className="mt-4 rounded-2xl border border-border bg-surface px-4 py-3 text-xs text-text-muted">
                    <p className="mb-1 font-semibold text-text-secondary">Demo accounts</p>
                    <p>Librarian: librarian@library.com / admin123</p>
                    <p>Patron: alice.mensah@example.com / patron123</p>
                </div>
            </div>
        </div>
    )
}
