import { useData } from "../api";
import { BarBreakdown, Card, ErrorBanner, StatCard } from "../components/UI";

export default function ReportsPage() {
  const [stats, err] = useData("/stats");
  const [rows = []] = useData("/tickets");

  if (!stats) return <ErrorBanner error={err} />;

  const resolved = rows.filter((t) => t.resolved);
  const avgHours =
    resolved.reduce((sum, t) => sum + (new Date(t.resolved) - new Date(t.created)) / 36e5, 0) /
    (resolved.length || 1);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatCard label="Avg. Resolution Hours" value={resolved.length ? avgHours.toFixed(1) : "—"} />
        <StatCard
          label="Admin Corrections"
          value={stats.corrected?.true || stats.corrected?.True || 0}
        />
        <StatCard label="Flagged for Review" value={rows.filter((t) => t.needs_review).length} />
        <StatCard label="Active ML Model" value={<span className="text-base font-mono-id">{stats.model?.best || "—"}</span>} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Assigned Tickets per Agent">
          <BarBreakdown data={stats.agents} />
        </Card>
        <Card title="Model Cross-Validation Macro F1" subtitle="Grouped 4-fold CV on synthetic + feedback data">
          <BarBreakdown data={stats.model?.cv_f1_macro || {}} />
        </Card>
      </div>
    </div>
  );
}
