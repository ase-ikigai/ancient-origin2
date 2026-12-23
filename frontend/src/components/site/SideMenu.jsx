import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useAuth } from "@/context/AuthContext";
import { ShadeSwitch } from "@/components/site/ShadeToggle";
import { PayTo } from "@/components/site/PayTo";
import { Thumb } from "@/components/site/CategoryTiles";
import { useCategories } from "@/context/CategoriesContext";
import { OrderSteps } from "@/components/site/OrderSteps";
import { api, inr } from "@/lib/api";
import { OPEN } from "@/lib/notices";
import { GLIDE } from "@/lib/motion";
import { CANCELLED, isOld, DELIVERED } from "@/lib/orderStates";
import { WriteReview } from "@/components/site/Reviews";

export const MENU_TABS = [
  { k: "categories", l: "Categories" },
  { k: "states", l: "States" },
  { k: "account", l: "Account" },
  { k: "orders", l: "Orders" },
];

const btn = "inline-flex items-center justify-center h-11 px-5 rounded-md text-[17px] font-semibold";

// A heading, a sub heading, and what comes under one. Types that have types of their own (Kanjeevaram,
// inside Sarees) are sub headings too.
const HEADING = "text-[18px] font-bold text-ao-ink";
const SUB = "text-[17px] font-semibold text-ao-ink";
const UNDER = "text-[16px] text-ao-muted";
const look = (node, level) => (level === 0 ? HEADING : level === 1 || node.children.length ? SUB : UNDER);

// One branch of the tree. A thin gold thread runs down the left of each open branch, like a warp
// thread, so it's clear which parent a long list of saree types belongs to.
function Branch({ node, level = 0, open, toggle, go }) {
  const depth = level ? 1 : 0; // how far it is set in from the branch it hangs on
  const isOpen = open.has(node.id);
  const has = node.children.length > 0;
  return (
    <li>
      <div className="flex items-center" style={{ paddingLeft: depth * 14 }}>
        <button onClick={() => go(node.id)} className={`flex flex-1 min-w-0 items-center gap-2.5 text-left py-1.5 pr-2 ${look(node, level)} hover:text-ao-accent`} data-testid={`menu-cat-${node.id}`}>
          {level > 0 && <Thumb of={node} />}
          <span className="min-w-0 truncate">{node.name}</span>
          {node.total > 0 && <span className="text-[16px] font-sans text-ao-faint tabular-nums">{node.total}</span>}
        </button>
        {has && (
          <button onClick={() => toggle(node.id)} aria-expanded={isOpen} aria-label={`${isOpen ? "Hide" : "Show"} ${node.name} types`} className="h-8 w-8 grid place-items-center rounded-full text-ao-muted hover:bg-ao-ink/5" data-testid={`menu-toggle-${node.id}`}>
            <ChevronRight className={`h-4 w-4 transition-transform duration-500 ao-glides ${isOpen ? "rotate-90" : ""}`} />
          </button>
        )}
      </div>
      <AnimatePresence initial={false}>
        {has && isOpen && (
          <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.42, ease: GLIDE }} className="overflow-hidden border-l border-ao-accent/25" style={{ marginLeft: depth * 14 + 6 }}>
            {node.children.map((k) => <Branch key={k.id} node={k} level={level + 1} open={open} toggle={toggle} go={go} />)}
          </motion.ul>
        )}
      </AnimatePresence>
    </li>
  );
}

function Categories({ go, close, show }) {
  const { roots, loaded } = useCategories();
  const [open, setOpen] = useState(() => new Set());
  const toggle = (id) => setOpen((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  return (
    <div>
      <div className="grid grid-cols-3 gap-2 mb-4">
        <Link to="/shop" onClick={close} className="rounded-md border border-ao-line px-1 py-2 text-center text-[17px] hover:border-ao-accent/60">Everything</Link>
        <Link to="/shop?section=fresh" onClick={close} className="rounded-md border border-ao-line px-1 py-2 text-center text-[17px] hover:border-ao-accent/60">New arrivals</Link>
        <button onClick={() => show("states")} className="rounded-md border border-ao-accent/60 px-1 py-2 text-center text-[17px] text-ao-accent hover:bg-ao-accent/10" data-testid="menu-by-state">By state</button>
      </div>
      {!loaded ? <p className="text-[17px] text-ao-muted">Loading categories…</p> : roots.length === 0 ? (
        <p className="text-[17px] text-ao-muted">No categories yet.</p>
      ) : (
        <ul data-testid="menu-categories">{roots.map((n) => <Branch key={n.id} node={n} open={open} toggle={toggle} go={go} />)}</ul>
      )}
      <Link to="/special-requests" onClick={close} className="mt-5 block rounded-md border border-ao-line bg-ao-well px-4 py-3 hover:border-ao-accent/60" data-testid="menu-requests">
        <span className="block text-[17px] font-bold text-ao-ink">Special requests</span>
        <span className="block text-[16px] text-ao-muted">Ask for an item, or have one custom made</span>
      </Link>
    </div>
  );
}

// Shop by the state a craft is known for: every state on the owner's list, with how many pieces it has. One
// with none still opens, and offers to take a request.
function States({ close }) {
  const [list, setList] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    api.get("/states").then((r) => setList(r.data)).catch(() => setFailed(true));
  }, []);
  if (failed) return <p className="text-[17px] text-ao-alert">The states couldn't be loaded. Close the menu and open it again to retry.</p>;
  if (!list) return <p className="text-[17px] text-ao-muted">Loading states…</p>;
  if (!list.length) return <p className="text-[17px] text-ao-muted">No states yet.</p>;
  return (
    <div>
      <p className="text-[17px] text-ao-muted mb-3">Pieces by the state each craft is known for.</p>
      <Link to="/shop?sort=state" onClick={close} className="mb-3 block rounded-md border border-ao-line px-3 py-2 text-center text-[17px] hover:border-ao-accent/60" data-testid="menu-all-states">See the whole shop by state</Link>
      <ul data-testid="menu-states">
        {list.map((s) => (
          <li key={s.name}>
            <Link to={`/shop?state=${encodeURIComponent(s.name)}`} onClick={close} className="flex items-baseline justify-between gap-3 py-2 text-[17px] text-ao-ink hover:text-ao-accent" data-testid={`menu-state-${s.name.toLowerCase().replace(/\s+/g, "-")}`}>
              <span className="truncate">{s.name}</span>
              {s.count > 0 && <span className="text-[16px] font-sans text-ao-faint tabular-nums">{s.count}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SignInPrompt({ why, close }) {
  return (
    <div className="py-2">
      <p className="text-[18px] text-ao-ink-2 leading-[1.7]">{why}</p>
      <div className="flex gap-2 mt-5">
        <Link to="/account?mode=login" onClick={close} className={`${btn} bg-ao-btn text-ao-btn-ink`} data-testid="menu-login">Log in</Link>
        <Link to="/account?mode=signup" onClick={close} className={`${btn} border border-ao-line text-ao-ink font-normal`}>Create an account</Link>
      </div>
    </div>
  );
}

function Account({ close, show }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  if (!user) return <SignInPrompt why="Log in to see your orders and check out faster. You can order without an account too." close={close} />;
  const signOut = () => {
    logout();
    close();
    nav("/store");
  };
  return (
    <div>
      <p className="font-display text-[26px] leading-tight">{user.name}</p>
      <p className="text-[17px] text-ao-muted mt-1">{user.email}</p>
      <ul className="mt-6 border-t border-ao-line">
        {[
          { l: "Your orders", on: () => show("orders") },
          { l: "Notifications", on: () => { close(); window.dispatchEvent(new CustomEvent(OPEN)); } },
          { l: "Wishlist", to: "/wishlist" },
          { l: "Shopping bag", to: "/bag" },
          ...(user.role === "admin" ? [{ l: "Owner workspace", to: "/admin" }] : []),
        ].map((r) => (
          <li key={r.l} className="border-b border-ao-line">
            {r.to ? <Link to={r.to} onClick={close} className="block py-3.5 text-[17px] hover:text-ao-accent">{r.l}</Link> : <button onClick={r.on} className="w-full text-left py-3.5 text-[17px] hover:text-ao-accent">{r.l}</button>}
          </li>
        ))}
      </ul>
      <button onClick={signOut} className="mt-6 text-[17px] text-ao-muted underline underline-offset-4 hover:text-ao-ink" data-testid="nav-signout">Sign out</button>
    </div>
  );
}

function Order({ o }) {
  const [open, setOpen] = useState(false);
  const cancelled = o.public_status === CANCELLED;
  return (
    <li className="border-b border-ao-line" data-testid={`my-order-${o.order_number}`}>
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="w-full text-left py-4 flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <p className="font-display text-[24px] leading-tight">{o.order_number}</p>
          <p className="text-[17px] text-ao-muted mt-0.5">{new Date(o.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}, {inr(o.total)}</p>
          <p className={`text-[17px] mt-0.5 ${cancelled ? "text-ao-alert" : "text-ao-accent"}`}>{o.public_status}</p>
        </div>
        <ChevronRight className={`h-4 w-4 mt-1.5 text-ao-muted transition-transform ${open ? "rotate-90" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.42, ease: GLIDE }} className="overflow-hidden">
            <ul className="text-[17px] text-ao-ink-2 space-y-1">
              {o.items.map((i) => <li key={i.product_id} className="flex justify-between gap-3"><span className="truncate">{i.name} × {i.qty}</span><span className="tabular-nums">{inr(i.price * i.qty)}</span></li>)}
            </ul>
            {o.pay_to && <div className="mt-4"><PayTo to={o.pay_to} total={o.total} orderNumber={o.order_number} /></div>}
            {o.public_status === DELIVERED && o.items.map((i) => <WriteReview key={i.product_id} order={o.order_number} item={i} done={o.reviewed?.includes(i.product_id)} />)}
            {!cancelled && <OrderSteps order={o} className="mt-5 mb-5" />}
            {cancelled && <p className="text-[17px] text-ao-alert mt-3 mb-5">This order was cancelled.</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

function Orders({ close }) {
  const { user } = useAuth();
  const [orders, setOrders] = useState(null);
  const [showOld, setShowOld] = useState(false); // delivered and cancelled ones stay out of the way until asked for
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (user) api.get("/my/orders").then((r) => setOrders(r.data)).catch(() => setFailed(true));
  }, [user]);
  if (!user) return <SignInPrompt why="Log in to see your orders and where each one has got to. If you ordered without an account, look for our emails about it." close={close} />;
  if (failed) return <p className="text-[17px] text-ao-alert">Your orders couldn't be loaded. Close the menu and open it again to retry.</p>;
  if (!orders) return <p className="text-[17px] text-ao-muted">Loading your orders…</p>;
  if (!orders.length)
    return (
      <div>
        <p className="text-[18px] text-ao-ink-2">No orders yet. Orders you place while logged in will show here.</p>
        <Link to="/shop" onClick={close} className={`${btn} bg-ao-btn text-ao-btn-ink mt-5`}>Browse the collection</Link>
      </div>
    );
  const old = orders.filter((o) => isOld(o.public_status));
  const current = orders.filter((o) => !isOld(o.public_status));
  return (
    <div data-testid="my-orders">
      {current.length ? <ul>{current.map((o) => <Order key={o.order_number} o={o} />)}</ul> : <p className="py-4 text-[17px] text-ao-muted">Nothing on its way right now.</p>}
      {old.length > 0 && (
        <section className="mt-5">
          <button onClick={() => setShowOld((v) => !v)} aria-expanded={showOld} className="flex w-full items-center justify-between rounded-md border border-ao-line bg-ao-well px-4 py-3 text-left text-[17px] font-semibold text-ao-ink" data-testid="old-orders">
            <span>Old orders <span className="font-normal text-ao-muted tabular-nums">{old.length}</span></span>
            <ChevronRight className={`h-4 w-4 text-ao-muted transition-transform ${showOld ? "rotate-90" : ""}`} />
          </button>
          {showOld && <ul className="px-1" data-testid="old-orders-list">{old.map((o) => <Order key={o.order_number} o={o} />)}</ul>}
        </section>
      )}
    </div>
  );
}

export function SideMenu({ open, setOpen, tab, setTab }) {
  const nav = useNavigate();
  const close = () => setOpen(false);
  const goCategory = (id) => {
    close();
    nav(`/shop?category=${id}`);
  };
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="left" className="boutique ao-surface border-r border-ao-line text-ao-ink w-[88vw] sm:max-w-[400px] p-0 flex flex-col" data-testid="side-menu">
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <SheetDescription className="sr-only">Browse categories and states, your account and your orders</SheetDescription>
        <div className="px-6 pt-14 sm:pt-6 sm:pr-12 border-b border-ao-line" role="tablist">
          <div className="flex justify-between sm:justify-start sm:gap-5 overflow-x-auto scrollbar-thin whitespace-nowrap">
            {MENU_TABS.map((t) => (
              <button key={t.k} role="tab" aria-selected={tab === t.k} onClick={() => setTab(t.k)} className={`relative shrink-0 pb-3 text-[16px] sm:text-[17px] ${tab === t.k ? "text-ao-ink" : "text-ao-muted hover:text-ao-ink"}`} data-testid={`menu-tab-${t.k}`}>
                {t.l}
                {tab === t.k && <motion.span layoutId="menu-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-ao-btn" />}
              </button>
            ))}
          </div>
        </div>
        <div key={tab} className="ao-arrive flex-1 overflow-y-auto scrollbar-thin px-6 py-5" role="tabpanel">
          {tab === "categories" && <Categories go={goCategory} close={close} show={setTab} />}
          {tab === "states" && <States close={close} />}
          {tab === "account" && <Account close={close} show={setTab} />}
          {tab === "orders" && <Orders close={close} />}
        </div>
        <ShadeSwitch className="mx-6 py-3.5 border-t border-ao-line" />
        <nav className="px-6 py-4 border-t border-ao-line flex flex-wrap gap-x-5 gap-y-2 text-[17px] text-ao-muted">
          <Link to="/home" onClick={close} className="hover:text-ao-ink">Our story</Link>
          <Link to="/wishlist" onClick={close} className="hover:text-ao-ink">Wishlist</Link>
          <Link to="/help" onClick={close} className="hover:text-ao-ink">Need help?</Link>
          <Link to="/exchange" onClick={close} className="hover:text-ao-ink">Exchange policy</Link>
          <Link to="/privacy" onClick={close} className="hover:text-ao-ink">Privacy policy</Link>
          <Link to="/terms" onClick={close} className="hover:text-ao-ink">Terms of service</Link>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
