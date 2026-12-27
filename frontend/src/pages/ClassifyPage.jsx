import { useState } from "react";
import { api } from "../api";
import { Badge, Card, ErrorBanner, inputClass, primaryBtn } from "../components/UI";

export default function ClassifyPage() {
  const [text, setText] = useState("");
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const runBatch = async (e) => {
    e.preventDefault();
    const texts = text
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!texts.length) return;
    setError("");
    setLoading(true);
    try {
      const results = await api("/predict", "POST", { texts });
      setRows(results.map((res, i) => ({ ...res, text: texts[i] })));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <Card
        title="AI Batch Classification Playground"
        subtitle="Test the trained category & priority pipeline on multiple ticket descriptions at once."
      >
        <form onSubmit={runBatch} className="space-y-4">
          <textarea
            className={`${inputClass} w-full`}
            rows={6}
            placeholder={"Enter one ticket per line (10+ characters each), e.g.\nVPN disconnects every few minutes on Windows\nOracle tablespace is full in production"}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button type="submit" disabled={loading || !text.trim()} className={primaryBtn}>
            {loading ? "Classifying…" : "Classify Tickets"}
          </button>
          <ErrorBanner error={error} />
        </form>
      </Card>

      {rows.length > 0 && (
        <Card title="Prediction Results">
          <div className="divide-y divide-stone-100">
            {rows.map((r, i) => (
              <div key={i} className="py-3 space-y-1.5 text-sm">
                <p className="text-slate-800 font-medium">{r.text}</p>
                <div className="flex gap-2 items-center flex-wrap text-xs">
                  <Badge value={r.priority} />
                  <span className="rounded-md bg-blue-50 text-blue-900 border border-blue-200 px-2 py-0.5 font-semibold">
                    {r.category}
                  </span>
                  <span className="text-slate-500">Confidence: {(r.confidence * 100).toFixed(0)}%</span>
                  {r.needs_review && (
                    <span className="text-amber-700 font-medium">⚠ Low confidence — manual review</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
