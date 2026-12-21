import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { BarChart3, Bell, ClipboardCheck, FolderTree, MapPin, Menu, Package, ShoppingBag, Users, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/site/Logo";
import { LiveActivity } from "@/components/portal/LiveActivity";

export const VIEWS = [
  { k: "orders", l: "Orders", icon: ShoppingBag },
  { k: "inventory", l: "Inventory", icon: Package },
  { k: "categories", l: "Categories", icon: FolderTree },
  { k: "states", l: "States", icon: MapPin },
  { k: "approvals", l: "Approvals", icon: ClipboardCheck },
  { k: "reports", l: "Reports", icon: BarChart3 },
  { k: "users", l: "User access", icon: Users },
];

function Nav({ view, go, counts, onPick }) {
  const { logout } = useAuth();
  const nav = useNavigate();
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 h-[72px] flex items-center border-b border-[#2B4A6B]"><Logo to="/store" compact /></div>
      <p className="px-5 pt-7 pb-3 text-[12px] text-[#A3B2D6]">Owner workspace</p>
      <nav className="px-3 space-y-1">
        {VIEWS.map((v) => {
          const on = view === v.k;
          const Icon = v.icon;
          return (
            <button
              key={v.k}
              onClick={() => { go(v.k); onPick?.(); }}
              aria-current={on ? "page" : undefined}
              className={`relative w-full flex items-center gap-3 rounded-md px-3 h-10 text-[14px] transition-colors ${on ? "text-[#3FA172]" : "text-[#D3DCF2] hover:bg-white/[0.04]"}`}
              data-testid={`portal-tab-${v.k}`}
            >
              {on && <motion.span layoutId="admin-nav" className="absolute inset-0 rounded-md bg-[#173A5C] border-l-2 border-[#3FA172]" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
              <Icon className="relative h-4 w-4" strokeWidth={1.6} />
              <span className="relative flex-1 text-left">{v.l}</span>
              {counts[v.k] > 0 && <span className="relative min-w-5 h-5 px-1.5 rounded-full bg-[#006A4E] text-white text-[11px] font-semibold grid place-items-center">{counts[v.k]}</span>}
            </button>
          );
        })}
      </nav>
      <div className="mt-auto px-5 pb-6 pt-5 mx-3 border-t border-[#2B4A6B] space-y-3 text-[13px]">
        <Link to="/manufacturer" className="block text-[#A3B2D6] hover:text-[#EEF3FC]" data-testid="portal-switch-button">Manufacturer view</Link>
        <Link to="/store" className="block text-[#A3B2D6] hover:text-[#EEF3FC]">Back to shop</Link>
        <button onClick={() => { logout(); nav("/login"); }} className="block text-[#A3B2D6] hover:text-[#EEF3FC]" data-testid="logout-button">Sign out</button>
      </div>
    </div>
  );
}

export function AdminShell({ view, go, counts, crumb, children }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const label = VIEWS.find((v) => v.k === view)?.l;
  return (
    <div className="admin-grid boutique min-h-screen lg:grid lg:grid-cols-[240px_1fr]" data-testid="portal-shell">
      <aside className="no-print hidden lg:block sticky top-0 h-screen border-r border-[#2B4A6B] bg-[#091640]">
        <Nav view={view} go={go} counts={counts} />
      </aside>

      {open && (
        <div className="no-print lg:hidden fixed inset-0 z-50">
          <button className="absolute inset-0 bg-black/60" aria-label="Close menu" onClick={() => setOpen(false)} />
          <motion.aside initial={{ x: -260 }} animate={{ x: 0 }} transition={{ type: "spring", stiffness: 400, damping: 40 }} className="absolute inset-y-0 left-0 w-[260px] bg-[#091640] border-r border-[#2B4A6B]">
            <button onClick={() => setOpen(false)} className="absolute right-3 top-5 h-9 w-9 grid place-items-center text-[#EEF3FC]" aria-label="Close menu"><X className="h-5 w-5" /></button>
            <Nav view={view} go={go} counts={counts} onPick={() => setOpen(false)} />
          </motion.aside>
        </div>
      )}

      <div className="min-w-0">
        <header className="no-print sticky top-0 z-40 h-[72px] border-b border-[#2B4A6B] ao-sheen backdrop-blur-xl px-4 sm:px-8 flex items-center gap-3">
          <button onClick={() => setOpen(true)} className="lg:hidden -ml-1 h-9 w-9 grid place-items-center text-[#EEF3FC]" aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <nav className="flex-1 min-w-0 text-[13px] text-[#A3B2D6] truncate" aria-label="Breadcrumb">
            <span className="hidden sm:inline">The Ancient Origins / </span>
            {crumb ? <><button onClick={() => go(view)} className="hover:text-[#EEF3FC]">{label}</button> / <span className="text-[#EEF3FC]">{crumb}</span></> : <span className="text-[#EEF3FC]">{label}</span>}
          </nav>
          <Popover>
            <PopoverTrigger className="relative h-9 w-9 grid place-items-center rounded-full text-[#EEF3FC] hover:bg-white/5" aria-label="Recent activity" data-testid="notification-bell">
              <Bell className="h-[18px] w-[18px]" strokeWidth={1.6} />
              {counts.orders > 0 && <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-[#006A4E]" data-testid="notification-count" />}
            </PopoverTrigger>
            <PopoverContent align="end" className="w-[360px] p-0 bg-transparent border-0 shadow-none">
              <LiveActivity onOpenOrders={() => go("orders")} />
            </PopoverContent>
          </Popover>
          <span className="hidden sm:inline text-[13px] text-[#D3DCF2]">{user?.name}</span>
        </header>
        <main className="px-4 sm:px-8 py-8 max-w-[1120px]">{children}</main>
      </div>
    </div>
  );
}
