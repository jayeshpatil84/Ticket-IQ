import { useEffect, useState } from "react";

const API_BASE = import.meta.env.VITE_API_URL || "/api";

export const STATUSES = ["Open", "In Progress", "Resolved", "Closed"];
export const PRIORITIES = ["Critical", "High", "Medium", "Low"];
export const SLA_HOURS = { Critical: 4, High: 24, Medium: 72, Low: 168 };

export function isOverdue(ticket) {
  if (ticket.resolved) return false;
  const elapsedMs = Date.now() - new Date(ticket.created).getTime();
  return elapsedMs > (SLA_HOURS[ticket.priority] || 72) * 36e5;
}

export async function api(path, method = "GET", body) {
  const res = await fetch(API_BASE + path, {
    method,
    body: body ? JSON.stringify(body) : undefined,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${sessionStorage.token || ""}`,
    },
  });

  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && sessionStorage.token) {
    sessionStorage.clear();
    location.reload();
  }
  if (!res.ok) {
    const message =
      typeof data.detail === "string"
        ? data.detail
        : Array.isArray(data.detail)
          ? data.detail.map((d) => d.msg).join(", ")
          : "Request failed. Please check your input.";
    throw new Error(message);
  }
  return data;
}

export function useData(path) {
  const [data, setData] = useState(undefined);
  const [error, setError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    setError("");
    if (!path) return;
    let cancelled = false;
    api(path)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [path, reloadCount]);

  return [data, error, () => setReloadCount((n) => n + 1)];
}
