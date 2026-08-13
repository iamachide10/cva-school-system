import { NavLink, Outlet, useNavigate } from "react-router-dom"
import { useEffect, useState } from "react"
import {
    LayoutDashboard, BookOpen, Search, Repeat, Users,
    Library, Moon, Sun, Menu, X, LogOut, BookMarked,
} from "lucide-react"
import { useAuth } from "../context/AuthContext"

const librarianNav = [
    { to: "/", label: "Dashboard", icon: LayoutDashboard },
    { to: "/catalog", label: "Catalog", icon: BookOpen },
    { to: "/opac", label: "OPAC", icon: Search },
    { to: "/circulation", label: "Circulation", icon: Repeat },
    { to: "/patrons", label: "Patrons", icon: Users },
]

const patronNav = [
    { to: "/opac", label: "Browse Books", icon: Search },
    { to: "/my-loans", label: "My Loans", icon: BookMarked },
]

export default function Layout() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()
    const [dark, setDark] = useState(() => localStorage.getItem("theme") === "dark")
    const [mobileOpen, setMobileOpen] = useState(false)

    useEffect(() => {
        document.documentElement.classList.toggle("dark", dark)
        localStorage.setItem("theme", dark ? "dark" : "light")
    }, [dark])

    const navItems = user?.role === "librarian" ? librarianNav : patronNav

    function handleLogout() {
        logout()
        navigate("/login", { replace: true })
    }

    const links = (
        <nav className="flex flex-col gap-1">
            {navItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                    key={to}
                    to={to}
                    end={to === "/"}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                        `flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-medium transition-colors ${
                            isActive
                                ? "bg-primary text-white"
                                : "text-text-secondary hover:bg-background hover:text-text"
                        }`
                    }
                >
                    <Icon size={18} />
                    {label}
                </NavLink>
            ))}
        </nav>
    )

    const userBlock = (
        <div className="rounded-2xl border border-border bg-background px-4 py-3">
            <p className="truncate text-sm font-semibold">{user?.name}</p>
            <p className="text-xs capitalize text-text-muted">{user?.role === "librarian" ? "Librarian · Staff" : "Patron"}</p>
            <button
                onClick={handleLogout}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-border px-3 py-1.5 text-xs font-medium text-text-secondary hover:bg-surface hover:text-text"
            >
                <LogOut size={13} />
                Sign out
            </button>
        </div>
    )

    return (
        <div className="min-h-screen bg-background text-text">
            {/* Sidebar (desktop) */}
            <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-border bg-surface p-4 md:flex">
                <div className="mb-8 flex items-center gap-2.5 px-2 pt-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-primary text-white">
                        <Library size={18} />
                    </div>
                    <div>
                        <p className="font-display text-base font-bold leading-tight">Group 19</p>
                        <p className="text-xs text-text-muted leading-tight">Library ILS</p>
                    </div>
                </div>
                {links}
                <div className="mt-auto space-y-2">
                    <button
                        onClick={() => setDark(!dark)}
                        className="flex w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-medium text-text-secondary hover:bg-background hover:text-text"
                    >
                        {dark ? <Sun size={18} /> : <Moon size={18} />}
                        {dark ? "Light mode" : "Dark mode"}
                    </button>
                    {userBlock}
                </div>
            </aside>

            {/* Top bar (mobile) */}
            <header className="sticky top-0 z-40 flex items-center justify-between border-b border-border bg-surface px-4 py-3 md:hidden">
                <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-white">
                        <Library size={16} />
                    </div>
                    <span className="font-display font-bold">Group 19</span>
                </div>
                <div className="flex items-center gap-1">
                    <button onClick={() => setDark(!dark)} className="rounded-full p-2 text-text-secondary hover:bg-background">
                        {dark ? <Sun size={18} /> : <Moon size={18} />}
                    </button>
                    <button onClick={() => setMobileOpen(!mobileOpen)} className="rounded-full p-2 text-text-secondary hover:bg-background">
                        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>
            </header>
            {mobileOpen && (
                <div className="space-y-3 border-b border-border bg-surface p-3 md:hidden animate-slideDown">
                    {links}
                    {userBlock}
                </div>
            )}

            {/* Main content */}
            <main className="p-4 md:ml-60 md:p-8">
                <Outlet />
            </main>
        </div>
    )
}
