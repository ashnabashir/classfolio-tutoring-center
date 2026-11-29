import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  BarChart3,
  BookOpenCheck,
  CalendarDays,
  ChevronLeft,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  Menu,
  ReceiptText,
  Search,
  Settings,
  TimerReset,
  Users,
  WalletCards,
  Workflow,
  Wrench,
  PanelsTopLeft,
  X,
} from "lucide-react";
import { useApp } from "../app/AppContext";
import { Button } from "./ui";

const navigation = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/students", label: "Students", icon: GraduationCap },
  { to: "/tutors", label: "Tutors", icon: Users },
  { to: "/timetable", label: "Timetable", icon: CalendarDays },
  { to: "/attendance", label: "Attendance", icon: ClipboardCheck },
  { to: "/gradebook", label: "Gradebook", icon: BookOpenCheck },
  { to: "/packages", label: "Packages", icon: WalletCards },
  { to: "/timesheets", label: "Tutor pay", icon: TimerReset },
  { to: "/invoices", label: "Invoices", icon: ReceiptText },
  { to: "/reports", label: "Reports", icon: BarChart3 },
  { to: "/studio", label: "Studio workspace", icon: Wrench },
  { to: "/operations", label: "Operations center", icon: Workflow },
  { to: "/command", label: "Command center", icon: PanelsTopLeft },
];

export function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const location = useLocation();
  const { data, saving, error, notice, clearMessages } = useApp();

  const currentLabel =
    navigation.find((item) =>
      item.end
        ? location.pathname === item.to
        : location.pathname.startsWith(item.to),
    )?.label ??
    (location.pathname.startsWith("/settings") ? "Settings" : "Classfolio");

  return (
    <div className={`app-shell ${compact ? "sidebar-compact" : ""}`}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            C
          </span>
          <div className="brand-copy">
            <strong>Classfolio</strong>
            <small>Tutoring operations</small>
          </div>
          <button
            className="mobile-close"
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>
        <div className="center-switcher">
          <span className="center-avatar">N</span>
          <div>
            <strong>{data.settings.centerName}</strong>
            <small>Demo workspace</small>
          </div>
        </div>
        <nav className="nav" aria-label="Main navigation">
          <p>Workspace</p>
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={compact ? label : undefined}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => (isActive ? "active" : "")}
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <NavLink
            to="/settings"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) => (isActive ? "active" : "")}
          >
            <Settings size={18} />
            <span>Settings & audit</span>
          </NavLink>
          <button
            type="button"
            className="collapse-button"
            onClick={() => setCompact((value) => !value)}
          >
            <ChevronLeft size={17} />
            <span>Collapse menu</span>
          </button>
          <div className="profile">
            <span className="profile-avatar">DA</span>
            <div>
              <strong>Demo administrator</strong>
              <small>Workspace owner</small>
            </div>
          </div>
        </div>
      </aside>
      {sidebarOpen && (
        <button
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <div className="app-content">
        <header className="topbar">
          <button
            className="menu-button"
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={21} />
          </button>
          <div className="mobile-page-title">{currentLabel}</div>
          <button
            className="global-search"
            type="button"
            onClick={() =>
              document.dispatchEvent(
                new KeyboardEvent("keydown", { key: "/", bubbles: true }),
              )
            }
          >
            <Search size={17} />
            <span>Search students, lessons, invoices…</span>
            <kbd>/</kbd>
          </button>
          <div className="save-status" aria-live="polite">
            <span className={saving ? "saving" : ""} />
            {saving ? "Saving" : "Saved locally"}
          </div>
        </header>
        {error && (
          <div className="banner banner-error" role="alert">
            <span>{error}</span>
            <Button size="small" variant="ghost" onClick={clearMessages}>
              Dismiss
            </Button>
          </div>
        )}
        {notice && (
          <div className="banner banner-success" role="status">
            <span>{notice}</span>
            <Button size="small" variant="ghost" onClick={clearMessages}>
              Dismiss
            </Button>
          </div>
        )}
        <main id="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
