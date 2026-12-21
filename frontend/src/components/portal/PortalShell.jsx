import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/site/Logo";
import { api } from "@/lib/api";

export function useUnread() {
  const [count, setCount] = useState(0);
  const refresh = () => api.get("/orders/unread").then((r) => setCount(r.data.count)).catch(() => {});
  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 5000);
    return () => clearInterval(t);
  }, []);
  return [count, refresh];
}

export function PortalShell({ title, tabs, active, setActive, unread, children }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <div data-mode="default" className="min-h-screen bg-ao-page text-ao-ink" data-testid="portal-shell">
      <header className="border-b border-ao-hilite bg-ao-sunk/90 backdrop-blur-xl sticky top-0 z-40">
        <div className="mx-auto max-w-7xl px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Logo to="/store" compact />
            <span className="hidden sm:inline font-display text-[24px] text-ao-muted truncate">{title}</span>
            {user?.role === "admin" && (
              <Link to={title === "Admin portal" ? "/manufacturer" : "/admin"} className="rounded border border-ao-line px-3 py-1.5 text-xs text-ao-accent-soft hover:border-ao-accent/60" data-testid="portal-switch-button">
                {title === "Admin portal" ? "Manufacturer view" : "Admin view"}
              </Link>
            )}
          </div>
          <div className="flex items-center gap-4">
            <button onClick={() => setActive("orders")} className="relative text-ao-accent-soft" data-testid="notification-bell" aria-label="Order updates">
              <Bell className="h-5 w-5" strokeWidth={1.4} />
              {unread > 0 && <span className="absolute -top-2 -right-2 h-4 min-w-4 px-1 rounded-full bg-ao-pop-fill text-[10px] text-ao-pop-ink grid place-items-center" data-testid="notification-count">{unread}</span>}
            </button>
            <span className="hidden md:inline text-xs text-ao-muted">{user?.name}</span>
            <button onClick={() => { logout(); nav("/login"); }} className="text-ao-muted hover:text-ao-pop" data-testid="logout-button" aria-label="Log out"><LogOut className="h-4 w-4" /></button>
          </div>
        </div>
        <nav className="mx-auto max-w-7xl px-5 flex gap-1 overflow-x-auto scrollbar-thin">
          {tabs.map((t) => (
            <button key={t.k} onClick={() => setActive(t.k)} className={`shrink-0 px-4 py-3 text-xs uppercase tracking-[0.18em] border-b-2 transition-colors ${active === t.k ? "border-ao-accent text-ao-accent-soft" : "border-transparent text-ao-faint hover:text-ao-muted"}`} data-testid={`portal-tab-${t.k}`}>
              {t.l}{t.badge ? <span className="ml-2 rounded-full bg-ao-pop-fill px-1.5 text-[10px] text-ao-pop-ink">{t.badge}</span> : null}
            </button>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-8">{children}</main>
    </div>
  );
}
