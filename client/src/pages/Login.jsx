
import { useState } from "react";
import { api, errorText, setToken } from "../api.js";

export default function Login({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post(`/auth/${mode}`, form);
      setToken(data.token);
      onAuth();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const field = "w-full border border-line bg-sheet px-3 py-2 text-sm";

  return (
    <div className="min-h-screen grid place-items-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-sheet border border-line p-6 space-y-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold">PrepPilot</h1>
          <p className="text-sm text-slate mt-1">Ask questions about your own notes. Get quizzed on what you miss.</p>
        </div>

        {mode === "register" && (
          <label className="block text-sm">
            Name
            <input className={field} value={form.name} onChange={set("name")} required />
          </label>
        )}

        <label className="block text-sm">
          Email
          <input className={field} type="email" value={form.email} onChange={set("email")} required />
        </label>

        <label className="block text-sm">
          Password
          <div className="relative">
            <input
              className={`${field} pr-12`}
              type={showPassword ? "text" : "password"}
              value={form.password}
              onChange={set("password")}
              required
              minLength={8}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? "🙈" : "👁️"}
            </button>
          </div>
        </label>

        {error && <p role="alert" className="text-sm text-bad">{error}</p>}

        <button disabled={busy} className="w-full bg-ink text-sheet py-2 text-sm font-medium disabled:opacity-60">
          {mode === "login" ? "Sign in" : "Create account"}
        </button>

        <button
          type="button"
          className="text-sm text-slate underline"
          onClick={() => {
            setMode(mode === "login" ? "register" : "login");
            setShowPassword(false);
          }}
        >
          {mode === "login" ? "New here? Create an account" : "Have an account? Sign in"}
        </button>
      </form>
    </div>
  );
}
