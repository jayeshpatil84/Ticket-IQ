import { useState } from "react";
import { useData } from "../api";
import {
  Avatar,
  BarBreakdown,
  Card,
  DonutChart,
  ErrorBanner,
  MonthlyChart,
  StatCard,
  TicketTable,
  TrendChart,
  inputClass,
} from "../components/UI";

const countBy = (rows, key) =>
  rows.reduce((acc, item) => ({ ...acc, [item[key]]: (acc[item[key]] || 0) + 1 }), {});

export default function DashboardPage() {
  const [all = [], err] = useData("/tickets");
  const [cats = []] = useData("/categories");
  const [users] = useData(sessionStorage.role === "admin" ? "/users" : null);
  const [days, setDays] = useState(0);

  const rows = days ? all.filter((t) => Date.now() - new Date(t.created) < days * 864e5) : all;
  const countStatus = (status) => rows.filter((t) => t.status === status).length;
  const solvedCount = countStatus("Resolved") + countStatus("Closed");
  const resolutionRate = rows.length ? `${Math.round((solvedCount / rows.length) * 100)}%` : "";

  return (
    <div className="space-y-5">
      <ErrorBanner error={err} />

      <section className="rounded-xl bg-blue-950 text-white p-6 flex flex-wrap gap-6 justify-between items-center shadow-xs">
        <div>
          <p className="text-xs uppercase tracking-widest text-amber-300 font-semibold">Executive Overview</p>
          <h2 className="text-2xl font-bold mt-1">
            Welcome back, {sessionStorage.email?.split("@")[0]}
          </h2>
          <p className="text-sm text-blue-200 mt-1">
            Live snapshot of incoming tickets, SLA status, and AI triage distribution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {users &&
            [
              ["Users", users.length],
              ["Agents", users.filter((u) => u.role === "agent").length],
              ["Categories", cats.length],
            ].map(([label, val]) => (
              <div key={label} className="bg-white/10 border border-white/15 rounded-lg px-4 py-2.5 text-center min-w-[84px]">
                <p className="text-xl font-bold">{val}</p>
                <p className="text-[11px] text-blue-200 uppercase tracking-wider">{label}</p>
              </div>
            ))}
          <select
            aria-label="Filter timeframe"
            className={`${inputClass} bg-white text-slate-800`}
            value={days}
            onChange={(e) => setDays(+e.target.value)}
          >
            <option value="0">All time</option>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
          </select>
        </div>
      </section>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Tickets" value={rows.length} />
        <StatCard label="Open" value={countStatus("Open")} />
        <StatCard label="In Progress" value={countStatus("In Progress")} />
        <StatCard label="Resolved & Closed" value={solvedCount} note={resolutionRate} />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Card title="Ticket Volume Trends" subtitle="New vs. resolved tickets over the last 12 months">
            <TrendChart rows={all} />
          </Card>
        </div>
        <Card title="Priority Distribution" subtitle="Current breakdown by urgency">
          <BarBreakdown data={countBy(rows, "priority")} />
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Tickets by Category">
          <DonutChart data={countBy(rows, "category")} />
        </Card>
        <Card title="Tickets by Assignee">
          <DonutChart data={countBy(rows.map((t) => ({ a: t.assignee || "Unassigned" })), "a")} />
        </Card>
      </div>

      <Card title="Monthly Status Breakdown">
        <MonthlyChart rows={all} />
      </Card>

      <Card
        title="Recent Tickets"
        action={
          <a className="text-sm font-medium text-blue-900 hover:underline" href="#tickets">
            View all tickets ›
          </a>
        }
      >
        <TicketTable rows={rows.slice(0, 5)} />
      </Card>

      {users && (
        <Card title="Recently Registered Accounts">
          <div className="divide-y divide-stone-100">
            {users.slice(-5).reverse().map((u) => (
              <div key={u.id} className="py-2.5 flex justify-between items-center text-sm">
                <span className="flex items-center text-slate-700">
                  <Avatar name={u.email} />
                  {u.email}
                </span>
                <span className="rounded-md bg-stone-100 border border-stone-200 text-slate-700 px-2.5 py-0.5 text-xs font-medium capitalize">
                  {u.role}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
