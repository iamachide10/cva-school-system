import { createContext, useCallback, useContext, useState } from "react"
import { CheckCircle2, AlertCircle, X, Loader2 } from "lucide-react"

/* ── Toasts ────────────────────────────────────────── */
const ToastContext = createContext(null)

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([])

    const push = useCallback((message, type = "success") => {
        const id = Date.now() + Math.random()
        setToasts((t) => [...t, { id, message, type }])
        setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000)
    }, [])

    return (
        <ToastContext.Provider value={push}>
            {children}
            <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2">
                {toasts.map((t) => (
                    <div
                        key={t.id}
                        className={`animate-slideDown flex items-center gap-2 rounded-2xl px-4 py-3 shadow-card-hover text-sm font-medium text-white ${
                            t.type === "error" ? "bg-red-600" : "bg-primary"
                        }`}
                    >
                        {t.type === "error" ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
                        {t.message}
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    )
}

export function useToast() {
    return useContext(ToastContext)
}

/* ── Modal ─────────────────────────────────────────── */
export function Modal({ title, onClose, children, wide = false }) {
    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fadeIn"
            onClick={onClose}
        >
            <div
                className={`w-full ${wide ? "max-w-2xl" : "max-w-md"} max-h-[90vh] overflow-y-auto rounded-3xl bg-card border border-border shadow-card-hover p-6 animate-fadeUp`}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-lg">{title}</h3>
                    <button
                        onClick={onClose}
                        className="rounded-full p-1.5 text-text-muted hover:bg-background hover:text-text"
                    >
                        <X size={18} />
                    </button>
                </div>
                {children}
            </div>
        </div>
    )
}

/* ── Badges ────────────────────────────────────────── */
const badgeStyles = {
    green: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400",
    red: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400",
    yellow: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400",
    gray: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
    blue: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400",
}

export function Badge({ color = "gray", children }) {
    return (
        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeStyles[color]}`}>
            {children}
        </span>
    )
}

export function patronStatusColor(status) {
    return { Active: "green", Suspended: "red", Expired: "yellow" }[status] || "gray"
}

/* ── Form primitives ───────────────────────────────── */
export function Field({ label, children }) {
    return (
        <label className="block mb-3">
            <span className="mb-1 block text-sm font-medium text-text-secondary">{label}</span>
            {children}
        </label>
    )
}

export const inputClass =
    "w-full rounded-2xl border border-border bg-input px-3.5 py-2.5 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none"

export function Button({ children, variant = "primary", className = "", ...props }) {
    const styles = {
        primary: "bg-primary text-white hover:bg-primary-dark",
        secondary: "border border-border bg-card text-text hover:bg-background",
        danger: "bg-red-600 text-white hover:bg-red-700",
        ghost: "text-text-secondary hover:bg-background",
    }
    return (
        <button
            className={`inline-flex items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${styles[variant]} ${className}`}
            {...props}
        >
            {children}
        </button>
    )
}

/* ── States ────────────────────────────────────────── */
export function Spinner() {
    return (
        <div className="flex justify-center py-16">
            <Loader2 className="animate-spin text-primary" size={32} />
        </div>
    )
}

export function EmptyState({ icon: Icon, title, subtitle }) {
    return (
        <div className="flex flex-col items-center gap-2 py-16 text-center">
            {Icon && <Icon size={40} className="text-text-muted" />}
            <p className="font-semibold text-text">{title}</p>
            {subtitle && <p className="text-sm text-text-muted">{subtitle}</p>}
        </div>
    )
}

/* ── Page header ───────────────────────────────────── */
export function PageHeader({ title, subtitle, actions }) {
    return (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
                <h1 className="text-2xl">{title}</h1>
                {subtitle && <p className="mt-1 text-sm text-text-muted">{subtitle}</p>}
            </div>
            {actions}
        </div>
    )
}
