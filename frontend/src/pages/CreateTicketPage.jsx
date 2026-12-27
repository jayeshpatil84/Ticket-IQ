import { useState } from "react";
import { api } from "../api";
import { Card, ErrorBanner, TicketTable, inputClass, primaryBtn, secondaryBtn } from "../components/UI";

export default function CreateTicketPage() {
  const [form, setForm] = useState({ title: "", description: "" });
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [duplicates, setDuplicates] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const checkDuplicates = async () => {
    setError("");
    setInfo("");
    try {
      const matches = await api("/similar", "POST", form);
      setDuplicates(matches);
      if (!matches.length) setInfo("No similar or duplicate tickets found.");
    } catch (err) {
      setError(err.message);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const created = await api("/tickets", "POST", form);
      location.hash = `ticket/${created.id}`;
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <Card
        title="Submit a Support Ticket"
        subtitle="AI will automatically classify the category, assign priority, and compute vector embeddings."
      >
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Subject / Title
            </label>
            <input
              required
              minLength={3}
              maxLength={200}
              className={`${inputClass} w-full`}
              placeholder="Brief summary (3+ characters)"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Description & Impact
            </label>
            <textarea
              required
              minLength={10}
              maxLength={3000}
              rows={7}
              className={`${inputClass} w-full`}
              placeholder="Describe what happened, error messages, and who is affected (10+ characters)…"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <ErrorBanner error={error} />
          {info && <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">{info}</p>}

          <div className="flex gap-3 flex-wrap">
            <button type="submit" disabled={submitting} className={primaryBtn}>
              {submitting ? "Submitting…" : "Submit Ticket"}
            </button>
            <button type="button" className={secondaryBtn} onClick={checkDuplicates}>
              Check for Duplicates
            </button>
          </div>
        </form>
      </Card>

      {duplicates.length > 0 && (
        <Card title="Potential Duplicate / Related Tickets" subtitle="Review these before creating a new ticket">
          <TicketTable rows={duplicates} />
        </Card>
      )}
    </div>
  );
}
