import { useState } from "react";
import { ShieldCheck, Sparkles } from "lucide-react";
import { api } from "../api";
import { ErrorBanner, inputClass, primaryBtn, secondaryBtn } from "../components/UI";

export default function LoginPage() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [mode, setMode] = useState("login");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await api(mode === "login" ? "/login" : "/register", "POST", form);
      Object.assign(sessionStorage, data, { email: data.email || form.email });
      location.hash = "";
      location.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#f6f5f1]">
      {/* Classic editorial brand panel */}
      <div className="hidden lg:flex flex-col justify-between bg-blue-950 text-white p-12">
        <div>
          <span className="inline-flex items-center gap-2 text-amber-300 text-xs font-semibold uppercase tracking-widest">
            <Sparkles size={14} /> AI Support Intelligence
          </span>
          <h1 className="text-4xl font-bold mt-4 leading-tight">
            TicketIQ Support Desk
          </h1>
          <p className="text-blue-200 mt-4 max-w-md text-sm leading-relaxed">
            Automated ticket triage, priority scoring, and semantic similarity search powered by
            scikit-learn, Sentence Transformers, and Oracle AI Vector Search.
          </p>
        </div>
        <div className="border-t border-blue-900 pt-6 text-xs text-blue-200 space-y-1">
          <p className="flex items-center gap-2 font-medium text-white">
            <ShieldCheck size={15} className="text-amber-300" /> Role-based Access Control
          </p>
          <p>End Users submit & track tickets · Agents resolve issues · Admins retrain AI models.</p>
        </div>
      </div>

      {/* Sign in / Register form */}
      <div className="grid place-items-center p-6">
        <div className="w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-sm p-8 space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-900 lg:hidden">
              TicketIQ
            </p>
            <h2 className="text-2xl font-bold text-slate-900 mt-1">
              {mode === "login" ? "Sign in to your account" : "Create a support account"}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {mode === "login"
                ? "Enter your credentials to access the support workspace."
                : "Register as a user. Admins can promote accounts to Agent."}
            </p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Email Address
              </label>
              <input
                required
                type="email"
                className={`${inputClass} w-full`}
                placeholder="you@company.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Password
              </label>
              <input
                required
                minLength={8}
                type="password"
                className={`${inputClass} w-full`}
                placeholder="8+ characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>

            <ErrorBanner error={error} />

            <button type="submit" disabled={loading} className={`${primaryBtn} w-full py-2.5`}>
              {loading ? "Please wait…" : mode === "login" ? "Sign In" : "Create Account"}
            </button>
          </form>

          <div className="border-t border-stone-100 pt-4 flex items-center justify-between text-sm">
            <span className="text-slate-500">
              {mode === "login" ? "New to TicketIQ?" : "Already registered?"}
            </span>
            <button
              type="button"
              className={secondaryBtn}
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
              }}
            >
              {mode === "login" ? "Register" : "Back to Sign In"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
