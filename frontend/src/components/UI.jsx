import { AlertTriangle, Clock } from "lucide-react";
import { STATUSES, isOverdue } from "../api";

export const inputClass =
  "border border-stone-300 rounded-lg px-3 py-2 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-900 focus:outline-none transition";

export const primaryBtn =
  "bg-blue-950 hover:bg-blue-900 text-white font-medium text-sm rounded-lg px-4 py-2 cursor-pointer transition shadow-xs disabled:opacity-50 disabled:cursor-not-allowed";

export const secondaryBtn =
  "border border-stone-300 bg-white hover:bg-stone-50 text-slate-700 font-medium text-sm rounded-lg px-4 py-2 cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed";

const BADGE_TONES = {
  Critical: "bg-red-50 text-red-800 border-red-200",
  High: "bg-orange-50 text-orange-800 border-orange-200",
  Medium: "bg-amber-50 text-amber-800 border-amber-200",
  Low: "bg-emerald-50 text-emerald-800 border-emerald-200",
  Open: "bg-blue-50 text-blue-800 border-blue-200",
  "In Progress": "bg-amber-50 text-amber-800 border-amber-200",
  Resolved: "bg-emerald-50 text-emerald-800 border-emerald-200",
  Closed: "bg-stone-100 text-stone-700 border-stone-200",
};

const CHART_COLORS = [
  "#1e3a8a",
  "#b45309",
  "#047857",
  "#6d28d9",
  "#0369a1",
  "#be123c",
  "#4338ca",
  "#0f766e",
  "#c2410c",
  "#475569",
];

export function Badge({ value }) {
  const tone = BADGE_TONES[value] || "bg-stone-100 text-slate-700 border-stone-200";
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${tone}`}>
      {value}
    </span>
  );
}

export function Card({ title, subtitle, action, children, className = "" }) {
  return (
    <section className={`bg-white rounded-xl border border-stone-200/90 shadow-xs p-5 space-y-4 min-w-0 ${className}`}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-3">
          <div>
            {title && <h3 className="font-semibold text-slate-900 text-base">{title}</h3>}
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function ErrorBanner({ error }) {
  if (!error) return null;
  return (
    <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800 flex items-center gap-2">
      <AlertTriangle size={16} className="shrink-0" />
      <span>{error}</span>
    </div>
  );
}

export function SelectField({ label, options, ...props }) {
  return (
    <select className={inputClass} aria-label={label} {...props}>
      <option value="">{label}</option>
      {options.map((opt) => (
        <option key={opt} value={opt}>
          {opt}
        </option>
      ))}
    </select>
  );
}

export function Avatar({ name }) {
  const initials = name ? name.slice(0, 2).toUpperCase() : "—";
  return (
    <span className="inline-grid place-items-center size-7 rounded-full bg-blue-950/10 text-blue-950 text-xs font-bold mr-2 shrink-0">
      {initials}
    </span>
  );
}

export function StatCard({ label, value, note }) {
  return (
    <div className="bg-white rounded-xl border border-stone-200/90 shadow-xs p-4 space-y-1">
      <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
      <div className="flex items-baseline gap-2">
        <p className="text-2xl font-bold text-slate-900">{value}</p>
        {note && <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">{note}</span>}
      </div>
    </div>
  );
}

export function TicketTable({ rows, picked = [], toggle, sort }) {
  const columns = [
    ["id", "Ticket"],
    ["title", "Subject"],
    ["category", "Category"],
    ["assignee", "Assignee"],
    ["priority", "Priority"],
    ["status", "Status"],
    ["created", "Created"],
  ];

  return (
    <div className="overflow-x-auto -mx-5 px-5">
      <table className="w-full text-sm text-left border-collapse">
        <thead>
          <tr className="border-b border-stone-200 text-xs uppercase tracking-wider text-slate-500 bg-stone-50/70">
            {toggle && <th className="p-3 w-8" />}
            {columns.map(([key, heading]) => (
              <th key={key} className="p-3 font-semibold whitespace-nowrap">
                {sort ? (
                  <button type="button" onClick={() => sort(key)} className="hover:text-slate-900 cursor-pointer">
                    {heading} ↕
                  </button>
                ) : (
                  heading
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {rows.map((t) => (
            <tr key={t.id} className="hover:bg-stone-50/80 transition-colors">
              {toggle && (
                <td className="p-3">
                  <input
                    type="checkbox"
                    aria-label={`Select ticket ${t.id}`}
                    checked={picked.includes(t.id)}
                    onChange={() => toggle(t.id)}
                    className="rounded border-stone-300"
                  />
                </td>
              )}
              <td className="p-3 whitespace-nowrap">
                <a className="font-mono-id text-blue-900 hover:underline font-medium" href={`#ticket/${t.id}`}>
                  #TC-{t.id}
                </a>
              </td>
              <td className="p-3 max-w-md">
                <a href={`#ticket/${t.id}`} className="font-medium text-slate-800 hover:text-blue-900">
                  {t.title}
                </a>
                <div className="flex items-center gap-2 mt-0.5">
                  {t.needs_review && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
                      <AlertTriangle size={12} /> Needs review
                    </span>
                  )}
                  {isOverdue(t) && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700">
                      <Clock size={12} /> SLA overdue
                    </span>
                  )}
                </div>
              </td>
              <td className="p-3 text-slate-600 whitespace-nowrap">{t.category}</td>
              <td className="p-3 whitespace-nowrap text-slate-600">
                <div className="flex items-center">
                  <Avatar name={t.assignee} />
                  <span>{t.assignee ? t.assignee.split("@")[0] : "Unassigned"}</span>
                </div>
              </td>
              <td className="p-3"><Badge value={t.priority} /></td>
              <td className="p-3"><Badge value={t.status} /></td>
              <td className="p-3 text-slate-500 whitespace-nowrap">{new Date(t.created).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <p className="py-8 text-center text-sm text-slate-500">No tickets match the current view.</p>
      )}
    </div>
  );
}

export function BarBreakdown({ data }) {
  const entries = Object.entries(data || {});
  if (!entries.length) return <p className="text-sm text-slate-400">No data yet.</p>;
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return (
    <div className="space-y-3">
      {entries.map(([key, val]) => (
        <div key={key} className="text-sm">
          <div className="flex justify-between mb-1">
            <span className="text-slate-700 font-medium">{key}</span>
            <span className="font-semibold text-slate-900">{val}</span>
          </div>
          <div className="bg-stone-100 rounded-full h-2 overflow-hidden">
            <div className="bg-blue-900 h-2 rounded-full transition-all" style={{ width: `${(val / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DonutChart({ data }) {
  const entries = Object.entries(data || {});
  const total = entries.reduce((sum, [, v]) => sum + v, 0);
  let offset = 0;
  const stops = entries.map(([, v], i) => {
    const start = offset;
    offset += (v / total) * 100;
    return `${CHART_COLORS[i % CHART_COLORS.length]} ${start}% ${offset}%`;
  });

  return (
    <div className="flex gap-5 items-center flex-wrap">
      <div
        className="size-32 rounded-full grid place-items-center shrink-0"
        style={{ background: total ? `conic-gradient(${stops.join(", ")})` : "#e7e5e4" }}
      >
        <div className="size-20 rounded-full bg-white grid place-items-center text-xl font-bold text-slate-900 shadow-inner">
          {total}
        </div>
      </div>
      <ul className="text-xs space-y-1.5 flex-1 min-w-[140px]">
        {entries.map(([key, val], i) => (
          <li key={key} className="flex items-center justify-between gap-2 text-slate-700">
            <span className="flex items-center gap-1.5 truncate">
              <span className="size-2.5 rounded-full shrink-0" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
              <span className="truncate">{key}</span>
            </span>
            <span className="font-semibold text-slate-900">{val}</span>
          </li>
        ))}
        {!entries.length && <li className="text-slate-400">No data yet.</li>}
      </ul>
    </div>
  );
}

const MONTHS = [...Array(12)].map((_, i) => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - 11 + i);
  return d;
});
const inMonth = (val, monthDate) =>
  val && new Date(val).getMonth() === monthDate.getMonth() && new Date(val).getFullYear() === monthDate.getFullYear();
const monthLabel = (m) => m.toLocaleString("en", { month: "short" });

export function TrendChart({ rows }) {
  const series = ["created", "resolved"].map((key) =>
    MONTHS.map((m) => rows.filter((t) => inMonth(t[key], m)).length)
  );
  const max = Math.max(1, ...series.flat());
  const points = (arr) => arr.map((v, i) => `${i * 54},${150 - (v / max) * 135}`).join(" ");

  return (
    <div className="space-y-2">
      <svg viewBox="-6 0 606 160" className="w-full" role="img" aria-label="Monthly ticket trend">
        <polygon fill="#1e3a8a12" points={`0,150 ${points(series[0])} 594,150`} />
        {series.map((arr, idx) => {
          const stroke = idx ? "#047857" : "#1e3a8a";
          return (
            <g key={idx} fill={stroke}>
              <polyline fill="none" stroke={stroke} strokeWidth="2.5" points={points(arr)} />
              {arr.map((val, i) => (
                <circle key={i} cx={i * 54} cy={150 - (val / max) * 135} r="4">
                  <title>{`${monthLabel(MONTHS[i])}: ${val} ${idx ? "resolved" : "new"}`}</title>
                </circle>
              ))}
            </g>
          );
        })}
      </svg>
      <div className="flex justify-between text-xs text-slate-500">
        {MONTHS.map((m) => (
          <span key={+m}>{monthLabel(m)}</span>
        ))}
      </div>
      <div className="flex gap-4 text-xs font-medium pt-1">
        <span className="text-blue-900">● New tickets</span>
        <span className="text-emerald-700">● Resolved tickets</span>
      </div>
    </div>
  );
}

export function MonthlyChart({ rows }) {
  const data = MONTHS.map((m) =>
    STATUSES.slice(0, 3).map((s) => rows.filter((t) => t.status === s && inMonth(t.created, m)).length)
  );
  const max = Math.max(1, ...data.map((d) => d[0] + d[1] + d[2]));

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-end h-36 pt-2">
        {data.map((counts, i) => (
          <div key={i} className="flex flex-col items-center gap-1 justify-end h-full">
            {counts.map(
              (val, j) =>
                val > 0 && (
                  <div
                    key={j}
                    title={`${STATUSES[j]}: ${val}`}
                    className="w-2.5 rounded-full"
                    style={{ height: `${(val / max) * 80}%`, background: CHART_COLORS[j] }}
                  />
                )
            )}
            <span className="text-xs text-slate-500">{monthLabel(MONTHS[i])}</span>
          </div>
        ))}
      </div>
      <div className="flex gap-4 text-xs font-medium">
        {STATUSES.slice(0, 3).map((status, j) => (
          <span key={status} style={{ color: CHART_COLORS[j] }}>
            ● {status}
          </span>
        ))}
      </div>
    </div>
  );
}
