import { Navigate, NavLink, useNavigate } from "react-router-dom";
import ThemeToggle from "./ThemeToggle";
import { useEffect, useState } from "react";
import { api } from "../../services/api";
import { hasPending, clearCache } from  "../../services/offline"


const tabsByRole = {
  admin: [
    ["/admin", "Approvals"],
    ["/admin/setup", "Setup"],
    ["/admin/students", "Students"],
    ["/admin/teachers", "Teachers"],
    ["/admin/reports", "Report Cards"],
    ["/admin/classes", "Classes"]
  ],
  teacher: [["/my-class", "My Class"], ["/marks", "Marks"]],
};

export default function Layout({ role, title, children }) {
  const navigate = useNavigate();
  const [hasClass, setHasClass] = useState(false);

    useEffect(() => {
    if (role === "teacher" && localStorage.getItem("role") === "teacher") {
        api("/my-class")
        .then((data) => setHasClass(data.classes.length > 0))
        .catch(() => setHasClass(false));
    }
    }, [role]);

    const tabs = tabsByRole[role].filter(([to]) => to !== "/my-class" || hasClass);
  if (localStorage.getItem("role") !== role) return <Navigate to="/login" replace />;

  function logOut() {
    if (hasPending() && !window.confirm("Some marks haven't uploaded. They stay on this phone until you log in again. Log out?")) return;
    clearCache();
    localStorage.removeItem("token");
    localStorage.removeItem("role");
   navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 bg-card border-b border-border">
        <div className="max-w-6xl mx-auto h-16 px-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold">
            <span className="w-10 h-10 grid place-items-center rounded-xl bg-primary text-white text-xs">CVA</span>
            <span className="hidden sm:block">Christ Victory Academy</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button onClick={logOut} className="px-4 py-2 rounded-xl border border-border text-sm font-semibold hover:text-red-500">
              Log Out
            </button>
          </div>
        </div>
        <nav className="max-w-6xl mx-auto px-4 flex gap-1 overflow-x-auto">
          {tabs.map(([to, label]) => (
            <NavLink replace  key={to} to={to} end className={({ isActive }) =>
              `px-4 py-3 text-sm font-semibold whitespace-nowrap border-b-2 ${isActive
                ? "border-primary text-primary"
                : "border-transparent text-text-muted hover:text-text"}`}>
              {label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="max-w-6xl mx-auto p-4 sm:py-8 space-y-6">
        <h1 className="text-2xl sm:text-3xl font-bold">{title}</h1>
        {children}
      </main>
    </div>
  );
}