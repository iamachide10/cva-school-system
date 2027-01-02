import { useEffect, useState } from "react";
import { Link, useNavigate ,Navigate} from "react-router-dom";
import { api } from "../services/api";
import ThemeToggle from "../components/layout/ThemeToggle";
import PasswordInput from "../components/common/PasswordInput";

const input = "w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-primary";

export default function AuthPage({ register }) {
  const [message, setMessage] = useState("");
  const [options, setOptions] = useState([]);
  const [level, setLevel] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    setMessage("");
    if (register) api("/auth/options").then(setOptions).catch((e) => setMessage(e.message));
  }, [register]);

  async function submit(e) {
    e.preventDefault();
    const form = new FormData(e.target);
   const values = { ...Object.fromEntries(form), subjectIds: form.getAll("subjectIds") };
    try {
      const data = await api(`/auth/${register ? "register" : "login"}`, "POST", values);
      if (register) return setMessage(data.message);
      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.user.role);
      navigate(data.user.role === "admin" ? "/admin" : "/marks", { replace: true });
    } catch (error) {
      setMessage(error.message);
    }
  }

  const role = localStorage.getItem("role");
if (localStorage.getItem("token") && role) {
return <Navigate to={role === "admin" ? "/admin" : "/marks"} replace />;
}

  return (
    <main className="min-h-screen grid place-items-center p-4">
      <div className="fixed top-4 right-4"><ThemeToggle /></div>
      <div className="w-full max-w-md bg-card border border-border rounded-3xl p-8 space-y-5">
        <div className="text-center space-y-2">
          <span className="inline-grid w-12 h-12 place-items-center rounded-xl bg-primary text-white text-sm font-bold">CVA</span>
          <h1 className="text-3xl font-bold">{register ? "Create account" : "Welcome back"}</h1>
          <p className="text-sm text-text-muted">Christ Victory Academy</p>
        </div>
        <form key={register ? "r" : "l"} onSubmit={submit} className="space-y-4">
          {register && <input name="fullName" placeholder="Full name" className={input} required />}
          <input name="phone" placeholder="Phone (0XXXXXXXXX)" inputMode="tel" className={input} required />
         <PasswordInput key={register ? "new" : "current"} name="password" placeholder="Password" minLength={4} className={input} required />
            {!register && (
            <div className="text-right">
                <Link
                to="/forgot-password"
                className="text-sm font-semibold text-primary hover:underline"
                >
                Forgot Password?
                </Link>
            </div>
            )}
                    {register && (
            <fieldset className="space-y-3">
            <legend className="font-semibold mb-2">I teach in</legend>
            <div className="grid grid-cols-2 gap-2">
                {[["primary", "Primary"], ["jhs", "JHS"]].map(([value, label]) => (
                <label key={value} className="cursor-pointer">
                    <input type="radio" name="level" value={value} required className="peer sr-only"
                    onChange={() => setLevel(value)} />
                    <span className="block text-center rounded-xl border border-border py-2.5 font-semibold peer-checked:bg-primary peer-checked:text-white">{label}</span>
                </label>
                ))}
            </div>
            <div key={level} className="flex flex-wrap gap-2">
                {options.filter((o) => o.level === level).map((o) => (
                <label key={o.id} className="cursor-pointer">
                    <input type="checkbox" name="subjectIds" value={o.id} className="peer sr-only" />
                    <span className="block rounded-full border border-border px-4 py-2 text-sm peer-checked:bg-primary peer-checked:text-white">{o.name}</span>
                </label>
                ))}
            </div>
            </fieldset>
          )}
          {message && <p role="status" className="text-sm text-text-secondary">{message}</p>}
          <button className="w-full rounded-xl bg-primary hover:bg-primary-dark text-white font-semibold py-3">
            {register ? "Register" : "Sign In"}
          </button>
        </form>
        <Link replace to={register ? "/login" : "/register"} className="block text-center text-sm font-semibold text-primary">
          {register ? "Already approved? Sign in" : "Create an account"}
        </Link>
      </div>
    </main>
  );
}