import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { PRIORITIES, STATUSES, api, useData } from "../api";
import {
  Card,
  ErrorBanner,
  SelectField,
  TicketTable,
  inputClass,
  primaryBtn,
  secondaryBtn,
} from "../components/UI";

export default function TicketsPage({ initialQuery = "" }) {
  const [filters, setFilters] = useState({ q: initialQuery, status: "", priority: "", category: "" });
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(15);
  const [sortBy, setSortBy] = useState({ key: "id", dir: -1 });
  const [todayOnly, setTodayOnly] = useState(false);
  const [picked, setPicked] = useState([]);
  const [actionErr, setActionErr] = useState("");

  useEffect(() => {
    setFilters((prev) => ({ ...prev, q: initialQuery }));
    setPage(0);
  }, [initialQuery]);

  const [data = [], loadErr, reload] = useData("/tickets?" + new URLSearchParams(filters));
  const [cats = []] = useData("/categories");

  const sortValue = (t) => (sortBy.key === "priority" ? -PRIORITIES.indexOf(t.priority) : t[sortBy.key] ?? "");
  const rows = data
    .filter((t) => !todayOnly || new Date(t.created).toDateString() === new Date().toDateString())
    .sort((a, b) => (sortValue(a) > sortValue(b) ? 1 : -1) * sortBy.dir);

  const resolvePicked = async () => {
    setActionErr("");
    try {
      await Promise.all(picked.map((id) => api(`/tickets/${id}`, "PATCH", { status: "Resolved" })));
      setPicked([]);
      reload();
    } catch (err) {
      setActionErr(err.message);
    }
  };

  const bindFilter = (key) => ({
    value: filters[key],
    onChange: (e) => {
      setFilters({ ...filters, [key]: e.target.value });
      setPage(0);
      setPicked([]);
    },
  });

  const exportCsv = () => {
    const keys = ["id", "title", "category", "priority", "status", "assignee", "created"];
    const escapeCell = (v) => '"' + String(v ?? "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""') + '"';
    const csv = [keys, ...rows.map((r) => keys.map((k) => r[k]))].map((r) => r.map(escapeCell).join(",")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = "tickets.csv";
    link.click();
  };

  const isStaff = sessionStorage.role !== "user";

  return (
    <Card>
      <div className="flex gap-2.5 flex-wrap items-center">
        <input className={`${inputClass} min-w-[200px] flex-1`} placeholder="Search subject or description…" {...bindFilter("q")} />
        <SelectField label="All statuses" options={STATUSES} {...bindFilter("status")} />
        <SelectField label="All priorities" options={PRIORITIES} {...bindFilter("priority")} />
        <SelectField label="All categories" options={cats} {...bindFilter("category")} />
        <button type="button" className={`${secondaryBtn} flex items-center gap-1.5`} onClick={exportCsv}>
          <Download size={14} /> Export CSV
        </button>
      </div>

      <div className="flex gap-2.5 items-center text-sm flex-wrap">
        <button
          type="button"
          className={`${secondaryBtn} ${todayOnly ? "!border-blue-900 !bg-blue-50 !text-blue-950" : ""}`}
          aria-pressed={todayOnly}
          onClick={() => {
            setTodayOnly(!todayOnly);
            setPage(0);
          }}
        >
          {todayOnly ? "✓ Today only" : "Today only"}
        </button>

        <select
          aria-label="Rows per page"
          className={inputClass}
          value={size}
          onChange={(e) => {
            setSize(+e.target.value);
            setPage(0);
          }}
        >
          {[15, 30, 50].map((v) => (
            <option key={v} value={v}>
              {v} per page
            </option>
          ))}
        </select>

        {picked.length > 0 && (
          <button type="button" className={primaryBtn} onClick={resolvePicked}>
            Resolve {picked.length} selected
          </button>
        )}
      </div>

      <ErrorBanner error={loadErr || actionErr} />

      <TicketTable
        rows={rows.slice(page * size, (page + 1) * size)}
        picked={picked}
        sort={(key) => setSortBy({ key, dir: sortBy.key === key ? -sortBy.dir : 1 })}
        toggle={
          isStaff
            ? (id) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id])
            : null
        }
      />

      <div className="flex gap-3 items-center text-sm pt-2 border-t border-stone-100">
        <button type="button" className={secondaryBtn} disabled={!page} onClick={() => setPage(page - 1)}>
          ‹ Previous
        </button>
        <span className="text-slate-600">
          Page <b>{page + 1}</b> of <b>{Math.max(1, Math.ceil(rows.length / size))}</b>
        </span>
        <button
          type="button"
          className={secondaryBtn}
          disabled={(page + 1) * size >= rows.length}
          onClick={() => setPage(page + 1)}
        >
          Next ›
        </button>
        <span className="ml-auto text-slate-500">{rows.length} total tickets</span>
      </div>
    </Card>
  );
}
