import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BarChart3,
  Bell,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  Search,
  Shield,
  Sparkles,
  Ticket,
} from "lucide-react";
import "./index.css";
import { useData } from "./api";
import { Avatar, inputClass, primaryBtn } from "./components/UI";
import AdminPage from "./pages/AdminPage";
import ClassifyPage from "./pages/ClassifyPage";
import CreateTicketPage from "./pages/CreateTicketPage";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import ReportsPage from "./pages/ReportsPage";
import TicketDetailPage from "./pages/TicketDetailPage";
import TicketsPage from "./pages/TicketsPage";

function App() {
  const [hash, setHash] = useState(location.hash.slice(1));
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const onHash = () => setHash(location.hash.slice(1));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const [alerts = []] = useData(sessionStorage.token ? "/tickets" : null);

  if (!sessionStorage.token) return <LoginPage />;

  const { role, email } = sessionStorage;
  const isStaff = role !== "user";
  const [page, id] = (hash || (isStaff ? "dashboard" : "tickets")).split("/");

  const nav = {
    ...(isStaff && { dashboard: ["Dashboard", LayoutDashboard] }),
    tickets: ["All Tickets", Ticket],
    create: ["Create Ticket", PlusCircle],
    classify: ["AI Classification", Sparkles],
    ...(isStaff && { reports: ["Reports", BarChart3] }),
    ...(role === "admin" && { admin: ["Admin Panel", Shield] }),
  };

  const pages = {
    dashboard: <DashboardPage />,
    tickets: <TicketsPage initialQuery={searchQuery} />,
    ticket: <TicketDetailPage key={id} id={id} />,
    create: <CreateTicketPage />,
    classify: <ClassifyPage />,
    reports: <ReportsPage />,
    admin: <AdminPage />,
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setSearchQuery(e.target.q.value);
    location.hash = "tickets";
  };

  const reviewCount = alerts.filter((t) => t.needs_review).length;

  return (
    <div className="md:flex min-h-screen bg-[#f6f5f1]">
      {/* Classic deep-navy sidebar */}
      <aside className="bg-blue-950 text-blue-100 p-5 md:w-64 shrink-0 flex md:flex-col gap-2 flex-wrap">
        <div className="mb-3 flex items-center justify-between w-full">
          <a href="#dashboard" className="text-xl font-bold text-white font-display tracking-tight flex items-center gap-2">
            <span className="size-2.5 rounded-sm bg-amber-400 inline-block" />
            TicketIQ
          </a>
        </div>

        <a
          href="#create"
          className={`${primaryBtn} !bg-amber-500 hover:!bg-amber-400 !text-blue-950 font-semibold text-center w-full`}
        >
          + New Ticket
        </a>

        <p className="hidden md:block text-[11px] font-semibold uppercase tracking-widest text-blue-300/70 mt-4 mb-1 px-2">
          Workspace
        </p>

        <nav className="flex md:flex-col gap-1 flex-wrap w-full">
          {Object.entries(nav).map(([key, [label, Icon]]) => {
            const active = page === key;
            return (
              <a
                key={key}
                href={`#${key}`}
                className={`flex gap-3 items-center rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-white/15 text-white shadow-xs"
                    : "text-blue-200 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={17} />
                <span>{label}</span>
              </a>
            );
          })}
        </nav>

        <button
          type="button"
          className="md:mt-auto flex gap-2 items-center text-sm text-blue-200 hover:text-white px-3 py-2 rounded-lg hover:bg-white/10 cursor-pointer transition"
          onClick={() => {
            sessionStorage.clear();
            location.reload();
          }}
        >
          <LogOut size={17} />
          <span>Sign out</span>
        </button>
      </aside>

      {/* Main content area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-stone-200 px-5 py-3.5 flex gap-4 items-center flex-wrap">
          <h1 className="text-xl font-bold text-slate-900 mr-auto">
            {nav[page]?.[0] || "Ticket Details"}
          </h1>

          <form onSubmit={handleSearch} className={`${inputClass} flex gap-2 items-center py-1.5`}>
            <Search size={15} className="text-slate-400" />
            <input name="q" placeholder="Search tickets…" className="outline-none text-sm bg-transparent w-40 sm:w-56" />
          </form>

          {isStaff && (
            <a href="#tickets" className="relative p-1.5 rounded-lg hover:bg-stone-100 text-slate-600" title="Tickets needing review">
              <Bell size={18} />
              {reviewCount > 0 && (
                <span className="absolute -top-1 -right-1 text-[10px] font-bold bg-red-600 text-white rounded-full min-w-[18px] h-[18px] grid place-items-center px-1">
                  {reviewCount}
                </span>
              )}
            </a>
          )}

          <div className="flex items-center text-sm text-slate-700 border-l border-stone-200 pl-4">
            <Avatar name={email} />
            <div className="leading-tight">
              <p className="font-medium text-xs text-slate-900">{email?.split("@")[0]}</p>
              <p className="text-[11px] uppercase tracking-wider text-slate-500">{role}</p>
            </div>
          </div>
        </header>

        <main className="flex-1 p-5 md:p-7 max-w-7xl w-full mx-auto">
          {pages[page] || <DashboardPage />}
        </main>
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
