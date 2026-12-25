
import { useEffect, useState } from "react";
import { Navigate, NavLink, useNavigate } from "react-router-dom";
import ThemeToggle from "./ThemeToggle";
import { api } from "../../services/api";

const tabs = {
  admin: [
    ["/admin", "Approvals"],
    ["/admin/setup", "Setup"],
    ["/admin/students", "Students"],
    ["/admin/teachers", "Teachers"],
  ],

  teacher: [
    ["/my-class", "My Class"],
    ["/marks", "Marks"],
  ],
};

export default function Layout({ role, title, children }) {
  const navigate = useNavigate();
  const [isClassTeacher, setIsClassTeacher] = useState(false);

  if (localStorage.getItem("role") !== role)
    return <Navigate to="/login" replace />;

  useEffect(() => {
    if (role !== "teacher") return;

    async function checkClassTeacher() {
      try {
        const data = await api("/my-class");

        setIsClassTeacher(
          Array.isArray(data.classes) && data.classes.length > 0
        );
      } catch (error) {
        console.error("Could not check class teacher status:", error);
        setIsClassTeacher(false);
      }
    }

    checkClassTeacher();
  }, [role]);

  function logOut() {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/login");
  }

  const visibleTabs =
    role === "teacher"
      ? tabs.teacher.filter(([to]) =>
          to === "/my-class" ? isClassTeacher : true
        )
      : tabs[role];

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 bg-card border-b border-border">
        <div className="max-w-6xl mx-auto h-16 px-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold">
            <span className="w-10 h-10 grid place-items-center rounded-xl bg-primary text-white text-xs">
              CVA
            </span>
            <span className="hidden sm:block">
              Christ Victory Academy
            </span>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={logOut}
              className="px-4 py-2 rounded-xl border border-border text-sm font-semibold hover:text-red-500"
            >
              Log Out
            </button>
          </div>
        </div>

        <nav className="max-w-6xl mx-auto px-4 flex gap-1 overflow-x-auto">
          {visibleTabs.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                `px-4 py-3 text-sm font-semibold border-b-2 ${
                  isActive
                    ? "border-primary text-primary"
                    : "border-transparent text-text-muted hover:text-text"
                }`
              }
            >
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
