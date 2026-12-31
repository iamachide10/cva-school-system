import { useState } from "react"; 
import { Sun, Moon } from "lucide-react";

export function applySavedTheme() {
  const system = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme = localStorage.getItem("theme") || system;
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("theme", next);
    setTheme(next);
  }

  return (
    <button onClick={toggle} aria-label="Switch theme"
      className="w-10 h-10 rounded-full border border-border hover:border-primary">
      {theme === "dark" ? <Sun className="mx-auto w-5 h-5" /> : <Moon className="mx-auto w-5 h-5" />}
    </button>
  );
}