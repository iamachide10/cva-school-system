
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../services/api";
import ThemeToggle from "../components/layout/ThemeToggle";

const input =
  "w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-primary";

export default function ForgotPassword() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();

    const form = new FormData(e.target);
    const phone = form.get("phone");
    const password = form.get("password");
    const confirmPassword = form.get("confirmPassword");

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const data = await api(
        "/auth/forgot-password",
        "POST",
        {
          phone,
          newPassword: password,
        }
      );

      setMessage(data.message || "Password updated successfully.");

      setTimeout(() => navigate("/login"), 1500);

    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen grid place-items-center p-4">
      <div className="fixed top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md bg-card border border-border rounded-3xl p-8 space-y-5">

        <div className="text-center space-y-2">
          <span className="inline-grid w-12 h-12 place-items-center rounded-xl bg-primary text-white text-sm font-bold">
            CVA
          </span>

          <h1 className="text-3xl font-bold">
            Reset Password
          </h1>

          <p className="text-sm text-text-muted">
            Christ Victory Academy
          </p>

          <p className="text-sm text-text-secondary pt-2">
            Enter your registered phone number and choose a new password.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">

          <input
            name="phone"
            placeholder="Phone (0XXXXXXXXX)"
            inputMode="tel"
            className={input}
            required
          />

          <input
            name="password"
            type="password"
            placeholder="New password"
            minLength={8}
            className={input}
            required
          />

          <input
            name="confirmPassword"
            type="password"
            placeholder="Confirm new password"
            minLength={8}
            className={input}
            required
          />

          {message && (
            <p role="status" className="text-sm text-text-secondary">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-primary hover:bg-primary-dark disabled:opacity-50 text-white font-semibold py-3"
          >
            {loading ? "Updating..." : "Reset Password"}
          </button>

        </form>

        <Link
          to="/login"
          className="block text-center text-sm font-semibold text-primary hover:underline"
        >
          Back to Sign In
        </Link>

      </div>
    </main>
  );
}
