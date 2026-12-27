import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { PRIORITIES, STATUSES, api, isOverdue, useData } from "../api";
import {
  Badge,
  Card,
  ErrorBanner,
  SelectField,
  TicketTable,
  inputClass,
  primaryBtn,
} from "../components/UI";

export default function TicketDetailPage({ id }) {
  const isStaff = sessionStorage.role !== "user";
  const isAdmin = sessionStorage.role === "admin";

  const [ticket, loadErr, reload] = useData(`/tickets/${id}`);
  const [agents = []] = useData(isStaff ? "/agents" : null);
  const [cats = []] = useData("/categories");
  const [similar = []] = useData(`/tickets/${id}/similar`);

  const [err, setErr] = useState("");
  const [fix, setFix] = useState("");

  useEffect(() => {
    if (ticket?.resolution) setFix(ticket.resolution);
  }, [ticket?.id, ticket?.resolution]);

  if (!ticket) return <ErrorBanner error={loadErr} />;

  const patchTicket = async (payload) => {
    setErr("");
    try {
      await api(`/tickets/${id}`, "PATCH", payload);
      reload();
    } catch (e) {
      setErr(e.message);
    }
  };

  return (
    <div className="space-y-5">
      <Card
        title={
          <span className="flex items-center gap-2.5 flex-wrap">
            <span className="font-mono-id text-blue-900">#TC-{ticket.id}</span>
            <span>{ticket.title}</span>
          </span>
        }
        subtitle={`Created ${new Date(ticket.created).toLocaleString()} · Assignee: ${ticket.assignee || "Unassigned"}`}
      >
        <p className="whitespace-pre-wrap text-slate-700 leading-relaxed text-sm bg-stone-50 rounded-lg p-4 border border-stone-200/70">
          {ticket.description}
        </p>

        <div className="flex gap-2.5 flex-wrap items-center text-sm">
          <Badge value={ticket.priority} />
          <Badge value={ticket.status} />
          <span className="rounded-md bg-stone-100 border border-stone-200 px-2.5 py-0.5 text-xs font-medium text-slate-700">
            {ticket.category}
          </span>
          <span className="text-xs text-slate-500">
            AI Confidence: <b>{(ticket.confidence * 100).toFixed(0)}%</b>
          </span>
          {ticket.needs_review && (
            <span className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
              ⚠ Flagged for manual review
            </span>
          )}
          {isOverdue(ticket) && (
            <span className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-md">
              SLA Overdue
            </span>
          )}
        </div>

        {isStaff && (
          <div className="flex gap-2.5 flex-wrap pt-2 border-t border-stone-100">
            <SelectField
              label="Update status"
              options={STATUSES}
              value=""
              onChange={(e) => e.target.value && patchTicket({ status: e.target.value })}
            />
            <SelectField
              label="Assign agent"
              options={agents.map((a) => a.email)}
              value=""
              onChange={(e) => {
                const match = agents.find((a) => a.email === e.target.value);
                if (match) patchTicket({ agent_id: match.id });
              }}
            />
            {isAdmin && (
              <>
                <SelectField
                  label="Correct category"
                  options={cats}
                  value=""
                  onChange={(e) => e.target.value && patchTicket({ category: e.target.value })}
                />
                <SelectField
                  label="Correct priority"
                  options={PRIORITIES}
                  value=""
                  onChange={(e) => e.target.value && patchTicket({ priority: e.target.value })}
                />
              </>
            )}
          </div>
        )}

        <ErrorBanner error={err} />
      </Card>

      {ticket.resolution && (
        <Card title="Recorded Resolution">
          <p className="text-sm text-slate-700 whitespace-pre-wrap">{ticket.resolution}</p>
        </Card>
      )}

      {isStaff && (
        <Card title="Record Fix & Resolve" subtitle="Documenting the solution helps future AI similarity suggestions.">
          <textarea
            className={`${inputClass} w-full`}
            rows={4}
            placeholder="Describe how this issue was resolved…"
            value={fix}
            onChange={(e) => setFix(e.target.value)}
          />
          <button
            type="button"
            className={primaryBtn}
            disabled={!fix.trim()}
            onClick={() => patchTicket({ resolution: fix.trim(), status: "Resolved" })}
          >
            Save Fix & Mark Resolved
          </button>
        </Card>
      )}

      {similar.some((x) => x.resolution) && (
        <Card
          title={
            <span className="flex items-center gap-2 text-blue-950">
              <Sparkles size={16} className="text-amber-600" /> Suggested Fixes from Similar Tickets
            </span>
          }
        >
          <div className="space-y-2.5">
            {similar
              .filter((x) => x.resolution)
              .map((x) => (
                <div key={x.id} className="text-sm bg-stone-50 border border-stone-200 rounded-lg p-3">
                  <a className="font-mono-id text-blue-900 font-semibold hover:underline mr-2" href={`#ticket/${x.id}`}>
                    #TC-{x.id}
                  </a>
                  <span className="text-slate-700">{x.resolution}</span>
                </div>
              ))}
          </div>
        </Card>
      )}

      {similar.length > 0 && (
        <Card title="Similar Historical Tickets" subtitle="Ranked by semantic vector similarity">
          <TicketTable rows={similar} />
        </Card>
      )}
    </div>
  );
}
