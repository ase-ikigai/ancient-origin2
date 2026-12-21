import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useAuth } from "@/context/AuthContext";
import { useCategories } from "@/context/CategoriesContext";
import { api, fmtDate, inr } from "@/lib/api";

export const MENU_TABS = [
  { k: "categories", l: "Categories" },
  { k: "account", l: "My account" },
  { k: "orders", l: "Orders" },
];

const FLOW = ["Placed", "Accepted", "Weaving", "Ready", "Dispatched", "Delivered"];
const btn = "inline-flex items-center justify-center h-11 px-5 rounded-md text-[14px] font-semibold";

// One branch of the tree. A thin gold thread runs down the left of each open branch, like a warp
// thread, so it's clear which parent a long list of saree types belongs to.
function Branch({ node, depth, open, toggle, go }) {
  const isOpen = open.has(node.id);
  const has = node.children.length > 0;
  return (
    <li>
      <div className="flex items-center" style={{ paddingLeft: depth * 14 }}>
        <button onClick={() => go(node.id)} className={`flex-1 min-w-0 text-left py-2 pr-2 truncate ${depth === 0 ? "font-display text-[20px] text-[#F3E6D3]" : "text-[14px] text-[#E6D6C0]"} hover:text-[#E9C48C]`} data-testid={`menu-cat-${node.id}`}>
          {node.name}
          {node.total > 0 && <span className="ml-2 text-[12px] font-sans text-[#8F7A66] tabular-nums">{node.total}</span>}
        </button>
        {has && (
          <button onClick={() => toggle(node.id)} aria-expanded={isOpen} aria-label={`${isOpen ? "Hide" : "Show"} ${node.name} types`} className="h-8 w-8 grid place-items-center rounded-full text-[#BFA58A] hover:bg-white/5" data-testid={`menu-toggle-${node.id}`}>
            <ChevronRight className={`h-4 w-4 transition-transform duration-200 ${isOpen ? "rotate-90" : ""}`} />
          </button>
        )}
      </div>
      <AnimatePresence initial={false}>
        {has && isOpen && (
          <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden border-l border-[#E9C48C]/25" style={{ marginLeft: depth * 14 + 6 }}>
            {node.children.map((k) => <Branch key={k.id} node={k} depth={1} open={open} toggle={toggle} go={go} />)}
          </motion.ul>
        )}
      </AnimatePresence>
    </li>
  );
}

function Categories({ go, close }) {
  const { roots, loaded } = useCategories();
  const [open, setOpen] = useState(() => new Set());
  const toggle = (id) => setOpen((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  return (
    <div>
      <div className="flex gap-2 mb-4">
        <Link to="/store#collection" onClick={close} className="flex-1 rounded-md border border-[#4A3226] py-2 text-center text-[14px] hover:border-[#E9C48C]/60">Everything</Link>
        <Link to="/store?section=fresh#collection" onClick={close} className="flex-1 rounded-md border border-[#4A3226] py-2 text-center text-[14px] hover:border-[#E9C48C]/60">New arrivals</Link>
      </div>
      {!loaded ? <p className="text-[14px] text-[#BFA58A]">Loading categories…</p> : roots.length === 0 ? (
        <p className="text-[14px] text-[#BFA58A]">No categories yet.</p>
      ) : (
        <ul data-testid="menu-categories">{roots.map((n) => <Branch key={n.id} node={n} depth={0} open={open} toggle={toggle} go={go} />)}</ul>
      )}
    </div>
  );
}

function SignInPrompt({ why, close }) {
  return (
    <div className="py-2">
      <p className="text-[15px] text-[#D9C6AE] leading-[1.7]">{why}</p>
      <div className="flex gap-2 mt-5">
        <Link to="/account?mode=login" onClick={close} className={`${btn} bg-[#E9C48C] text-[#2A170D]`} data-testid="menu-login">Log in</Link>
        <Link to="/account?mode=signup" onClick={close} className={`${btn} border border-[#4A3226] text-[#F3E6D3] font-normal`}>Create an account</Link>
      </div>
    </div>
  );
}

function Account({ close, show }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  if (!user) return <SignInPrompt why="Log in to see your orders and check out faster. You can browse and fill your bag without an account." close={close} />;
  const staff = user.role !== "customer";
  const signOut = () => {
    logout();
    close();
    nav("/store");
  };
  return (
    <div>
      <p className="font-display text-[26px] leading-tight">{user.name}</p>
      <p className="text-[14px] text-[#BFA58A] mt-1">{user.email}</p>
      <ul className="mt-6 border-t border-[#4A3226]">
        {[
          { l: "Your orders", on: () => show("orders") },
          { l: "Wishlist", to: "/wishlist" },
          { l: "Shopping bag", to: "/bag" },
          ...(staff ? [{ l: user.role === "admin" ? "Owner workspace" : "Maker portal", to: user.role === "admin" ? "/admin" : "/manufacturer" }] : []),
        ].map((r) => (
          <li key={r.l} className="border-b border-[#4A3226]">
            {r.to ? <Link to={r.to} onClick={close} className="block py-3.5 text-[15px] hover:text-[#E9C48C]">{r.l}</Link> : <button onClick={r.on} className="w-full text-left py-3.5 text-[15px] hover:text-[#E9C48C]">{r.l}</button>}
          </li>
        ))}
      </ul>
      <button onClick={signOut} className="mt-6 text-[14px] text-[#BFA58A] underline underline-offset-4 hover:text-[#F3E6D3]" data-testid="nav-signout">Sign out</button>
    </div>
  );
}

function Order({ o }) {
  const [open, setOpen] = useState(false);
  const reached = Math.max(0, FLOW.indexOf(o.public_status));
  const cancelled = o.public_status === "Cancelled";
  return (
    <li className="border-b border-[#4A3226]" data-testid={`my-order-${o.order_number}`}>
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="w-full text-left py-4 flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <p className="font-display text-[20px] leading-tight">{o.order_number}</p>
          <p className="text-[13px] text-[#BFA58A] mt-0.5">{new Date(o.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}, {inr(o.total)}</p>
        </div>
        <span className={`text-[13px] mt-1 ${cancelled ? "text-[#E8B4A2]" : "text-[#E9C48C]"}`}>{o.public_status}</span>
        <ChevronRight className={`h-4 w-4 mt-1.5 text-[#BFA58A] transition-transform ${open ? "rotate-90" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden">
            <ul className="text-[13px] text-[#E6D6C0] space-y-1">
              {o.items.map((i) => <li key={i.product_id} className="flex justify-between gap-3"><span className="truncate">{i.name} × {i.qty}</span><span className="tabular-nums">{inr(i.price * i.qty)}</span></li>)}
            </ul>
            {!cancelled && (
              <ol className="mt-4 mb-5 flex items-center" aria-label="Progress">
                {FLOW.map((s, i) => (
                  <li key={s} className="flex-1 flex flex-col items-center text-center" title={o.steps.find((x) => x.status === s) ? fmtDate(o.steps.filter((x) => x.status === s).pop().at) : undefined}>
                    <span className={`h-2.5 w-2.5 rounded-full ${i <= reached ? "bg-[#E9C48C]" : "border border-[#7A5A3E]"}`} />
                    <span className={`mt-1.5 text-[10.5px] ${i <= reached ? "text-[#F3E6D3]" : "text-[#8F7A66]"}`}>{s}</span>
                  </li>
                ))}
              </ol>
            )}
            {cancelled && <p className="text-[13px] text-[#E8B4A2] mt-3 mb-5">This order was cancelled.</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

function Orders({ close }) {
  const { user } = useAuth();
  const [orders, setOrders] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (user) api.get("/my/orders").then((r) => setOrders(r.data)).catch(() => setFailed(true));
  }, [user]);
  if (!user) return <SignInPrompt why="Log in to see your orders and where each one has got to." close={close} />;
  if (failed) return <p className="text-[14px] text-[#E8B4A2]">Your orders couldn't be loaded. Close the menu and open it again to retry.</p>;
  if (!orders) return <p className="text-[14px] text-[#BFA58A]">Loading your orders…</p>;
  if (!orders.length)
    return (
      <div>
        <p className="text-[15px] text-[#D9C6AE]">No orders yet. Orders you place while logged in will show here.</p>
        <Link to="/store#collection" onClick={close} className={`${btn} bg-[#E9C48C] text-[#2A170D] mt-5`}>Browse the collection</Link>
      </div>
    );
  return <ul data-testid="my-orders">{orders.map((o) => <Order key={o.order_number} o={o} />)}</ul>;
}

export function SideMenu({ open, setOpen, tab, setTab }) {
  const nav = useNavigate();
  const close = () => setOpen(false);
  const goCategory = (id) => {
    close();
    nav(`/store?category=${id}#collection`);
  };
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="left" className="boutique bg-[#22140E] border-r border-[#4A3226] text-[#F3E6D3] w-[88vw] sm:max-w-[400px] p-0 flex flex-col" data-testid="side-menu">
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <SheetDescription className="sr-only">Browse categories, your account and your orders</SheetDescription>
        <div className="px-6 pt-6 border-b border-[#4A3226]" role="tablist">
          <div className="flex gap-6">
            {MENU_TABS.map((t) => (
              <button key={t.k} role="tab" aria-selected={tab === t.k} onClick={() => setTab(t.k)} className={`relative pb-3 text-[14px] ${tab === t.k ? "text-[#F3E6D3]" : "text-[#BFA58A] hover:text-[#F3E6D3]"}`} data-testid={`menu-tab-${t.k}`}>
                {t.l}
                {tab === t.k && <motion.span layoutId="menu-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-[#E9C48C]" />}
              </button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto scrollbar-thin px-6 py-5" role="tabpanel">
          {tab === "categories" && <Categories go={goCategory} close={close} />}
          {tab === "account" && <Account close={close} show={setTab} />}
          {tab === "orders" && <Orders close={close} />}
        </div>
        <nav className="px-6 py-4 border-t border-[#4A3226] flex gap-5 text-[13px] text-[#BFA58A]">
          <Link to="/home" onClick={close} className="hover:text-[#F3E6D3]">Our story</Link>
          <Link to="/wishlist" onClick={close} className="hover:text-[#F3E6D3]">Wishlist</Link>
          <Link to="/help" onClick={close} className="hover:text-[#F3E6D3]">Need help?</Link>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
