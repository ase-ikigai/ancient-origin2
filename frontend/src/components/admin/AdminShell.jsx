import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { BarChart3, Bell, Building2, FolderTree, MapPin, Menu, MessageCircle, Package, ShoppingBag, Users, Wallet, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/site/Logo";
import { useBrand } from "@/context/BrandContext";
import { ShadeToggle } from "@/components/site/ShadeToggle";
import { LiveActivity } from "@/components/admin/LiveActivity";

export const VIEWS = [
  { k: "orders", l: "Orders", icon: ShoppingBag },
  { k: "support", l: "Customer chat", icon: MessageCircle },
  { k: "inventory", l: "Inventory", icon: Package },
  { k: "categories", l: "Categories", icon: FolderTree },
  { k: "states", l: "States", icon: MapPin },
  { k: "reports", l: "Reports", icon: BarChart3 },
  { k: "users", l: "Admins", icon: Users },
  { k: "payments", l: "Payments", icon: Wallet },
  { k: "company", l: "Company", icon: Building2 },
];

function Nav({ view, go, counts, onPick }) {
  const { logout } = useAuth();
  const nav = useNavigate();
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 h-[72px] flex items-center border-b border-ao-line"><Logo to="/store" compact stack /></div>
      <p className="px-5 pt-7 pb-3 text-[14px] text-ao-muted">Owner workspace</p>
      <nav className="px-3 space-y-1">
        {VIEWS.map((v) => {
          const on = view === v.k;
          const Icon = v.icon;
          return (
            <button
              key={v.k}
              onClick={() => { go(v.k); onPick?.(); }}
              aria-current={on ? "page" : undefined}
              className={`relative w-full flex items-center gap-3 rounded-md px-3 h-10 text-[16px] transition-colors ${on ? "text-ao-accent" : "text-ao-ink-2 hover:bg-ao-ink/[0.04]"}`}
              data-testid={`portal-tab-${v.k}`}
            >
              {on && <motion.span layoutId="admin-nav" className="absolute inset-0 rounded-md bg-ao-hilite border-l-2 border-ao-accent" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
              <Icon className="relative h-4 w-4" strokeWidth={1.6} />
              <span className="relative flex-1 text-left">{v.l}</span>
              {counts[v.k] > 0 && <span className="relative min-w-5 h-5 px-1.5 rounded-full bg-ao-btn text-ao-btn-ink text-[13px] font-semibold grid place-items-center">{counts[v.k]}</span>}
            </button>
          );
        })}
      </nav>
      <div className="mt-auto px-5 pb-6 pt-5 mx-3 border-t border-ao-line space-y-3 text-[15px]">
        <Link to="/store" className="block text-ao-muted hover:text-ao-ink">Back to shop</Link>
        <button onClick={() => { logout(); nav("/login"); }} className="block text-ao-muted hover:text-ao-ink" data-testid="logout-button">Sign out</button>
      </div>
    </div>
  );
}

export function AdminShell({ view, go, counts, crumb, orders, children }) {
  const [bell, setBell] = useState(false);
  const { user } = useAuth();
  const { brand } = useBrand();
  const [open, setOpen] = useState(false);
  const label = VIEWS.find((v) => v.k === view)?.l;
  return (
    <div className="admin-grid boutique bg-ao-page min-h-screen lg:grid lg:grid-cols-[240px_1fr]" data-testid="portal-shell">
      <aside className="no-print hidden lg:block sticky top-0 h-screen border-r border-ao-line bg-ao-page">
        <Nav view={view} go={go} counts={counts} />
      </aside>

      {open && (
        <div className="no-print lg:hidden fixed inset-0 z-50">
          <button className="absolute inset-0 bg-black/60" aria-label="Close menu" onClick={() => setOpen(false)} />
          <motion.aside initial={{ x: -260 }} animate={{ x: 0 }} transition={{ type: "spring", stiffness: 400, damping: 40 }} className="absolute inset-y-0 left-0 w-[260px] bg-ao-page border-r border-ao-line">
            <button onClick={() => setOpen(false)} className="absolute right-3 top-5 h-9 w-9 grid place-items-center text-ao-ink" aria-label="Close menu"><X className="h-5 w-5" /></button>
            <Nav view={view} go={go} counts={counts} onPick={() => setOpen(false)} />
          </motion.aside>
        </div>
      )}

      <div className="min-w-0">
        <header className="no-print sticky top-0 z-40 h-[72px] border-b border-ao-line ao-sheen px-4 sm:px-8 flex items-center gap-3">
          <button onClick={() => setOpen(true)} className="lg:hidden -ml-1 h-9 w-9 grid place-items-center text-ao-ink" aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <nav className="flex-1 min-w-0 text-[15px] text-ao-muted truncate" aria-label="Breadcrumb">
            <span className="hidden sm:inline">{brand.name} / </span>
            {crumb ? <><button onClick={() => go(view)} className="hover:text-ao-ink">{label}</button> / <span className="text-ao-ink">{crumb}</span></> : <span className="text-ao-ink">{label}</span>}
          </nav>
          <ShadeToggle className="h-9 w-9" />
          <Popover open={bell} onOpenChange={setBell}>
            <PopoverTrigger className="relative h-9 w-9 grid place-items-center rounded-full text-ao-ink hover:bg-ao-ink/5" aria-label="Notifications: orders placed and recent activity" data-testid="notification-bell">
              <Bell className="h-[18px] w-[18px]" strokeWidth={1.6} />
              {counts.orders > 0 && <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-ao-btn" data-testid="notification-count" />}
            </PopoverTrigger>
            <PopoverContent align="end" className="w-[360px] p-0 bg-transparent border-0 shadow-none">
              <LiveActivity onOpenOrders={() => go("orders")} orders={orders || []} openOrder={(order) => { setBell(false); go("orders", { order }); }} />
            </PopoverContent>
          </Popover>
          <span className="hidden sm:inline text-[15px] text-ao-ink-2">{user?.name}</span>
        </header>
        <main key={view} className="ao-arrive px-4 sm:px-8 py-8 max-w-[1320px]">{children}</main>
      </div>
    </div>
  );
}
