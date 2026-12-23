import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Radio } from "lucide-react";
import { api, fmtDate, inr } from "@/lib/api";
import { NEW_ORDER } from "@/lib/orderStates";

const ROLE_CLS = { admin: "bg-ao-btn", customer: "bg-ao-good" };

const SHOWN = 5;

// The box under the workspace's bell: the newest orders placed, each a press away, then everything
// that has happened to any order lately
export function LiveActivity({ onOpenOrders, orders = [], openOrder }) {
  const [items, setItems] = useState([]);
  const seen = useRef(null);

  useEffect(() => {
    const load = () =>
      api.get("/activity").then((r) => {
        const fresh = seen.current ? r.data.filter((a) => !seen.current.has(a.entry.id)) : [];
        fresh.forEach((a) => toast(`${a.order_number} · ${a.entry.status}`, { description: `${a.entry.by_role}: ${a.entry.note || a.entry.by_name}` }));
        seen.current = new Set(r.data.map((a) => a.entry.id));
        setItems(r.data);
      }).catch(() => {});
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, []);

  // An order placed is said once, in the list above
  const listed = new Set(orders.slice(0, SHOWN).map((o) => o.id));
  const updates = items.filter((a) => a.entry.status !== NEW_ORDER || !listed.has(a.order_id));

  return (
    <div className="max-h-[80dvh] overflow-y-auto scrollbar-thin rounded-[18px] border border-ao-line-strong bg-ao-raised p-5 shadow-2xl" data-testid="live-activity">
      <div className="flex items-center justify-between mb-4">
        <p className="font-display text-[24px] flex items-center gap-2"><Radio className="h-4 w-4 text-ao-pop" /> Notifications</p>
        <span className="flex items-center gap-2 text-[13px] uppercase tracking-[0.2em] text-ao-good"><span className="h-2 w-2 rounded-full bg-ao-good animate-pulse" /> live</span>
      </div>
      {orders.length > 0 && (
        <section className="mb-5 border-b border-ao-line pb-3" data-testid="orders-placed">
          <h3 className="mb-1 text-[16px]">Orders placed</h3>
          <ul>
            {orders.slice(0, SHOWN).map((o) => (
              <li key={o.id}>
                <button onClick={() => openOrder(o.id)} className="-mx-2 w-[calc(100%+16px)] rounded-md px-2 py-2 text-left transition-colors hover:bg-ao-ink/5" data-testid={`placed-${o.id}`}>
                  <span className="flex justify-between gap-3 text-[16px] font-semibold"><span className="min-w-0 truncate">{o.unread_admin && <span className="mr-2 text-ao-accent">New</span>}{o.customer.name}</span><span className="tabular-nums">{inr(o.total)}</span></span>
                  <span className="block truncate text-[15px] text-ao-muted">{o.order_number}, {fmtDate(o.created_at)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!updates.length && !listed.size && <p className="text-sm text-ao-faint">No activity yet. New orders and updates appear here instantly.</p>}
      {updates.length > 0 && <h3 className="mb-3 text-[16px]">Latest updates</h3>}
      <ul className="space-y-3">
        {updates.map((a) => (
          <li key={a.entry.id} className="flex gap-3 text-sm" data-testid={`activity-${a.entry.id}`}>
            <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${ROLE_CLS[a.entry.by_role] || "bg-ao-pop"}`} />
            <button onClick={onOpenOrders} className="text-left min-w-0">
              <p><span className="font-display">{a.order_number}</span> <span className="text-ao-accent">{a.entry.status}</span></p>
              <p className="text-xs text-ao-faint truncate">{a.entry.by_role} · {a.entry.note || a.entry.by_name} · {fmtDate(a.entry.at)}</p>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
