import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { useAdmins } from "@/components/admin/AdminAccounts";
import { api, errMsg, fmtDate, img, inr } from "@/lib/api";

const DONE = ["Delivered", "Cancelled"];
const UPDATE_STATUSES = ["Weaving", "Ready", "Dispatched", "Delivered", "Cancelled"];

// What the owner has to do next, if anything. Drives the queue's action button and filter.
export function nextStep(o) {
  if (["Placed", "Declined"].includes(o.status)) return { label: o.status === "Declined" ? "Reassign maker" : "Assign maker", urgent: true };
  if (o.timeline.some((e) => e.by_role === "manufacturer" && !e.confirmed)) return { label: "Review update", urgent: true };
  if (DONE.includes(o.status)) return { label: "View order", urgent: false };
  return { label: "Send update", urgent: false };
}

const FILTERS = [
  { k: "needs", l: "Needs you", test: (o) => nextStep(o).urgent },
  { k: "progress", l: "In progress", test: (o) => !nextStep(o).urgent && !DONE.includes(o.status) },
  { k: "done", l: "Completed", test: (o) => DONE.includes(o.status) },
  { k: "all", l: "All", test: () => true },
];

const dateOnly = (s) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

function StatusText({ o }) {
  const urgent = nextStep(o).urgent;
  return <span className={urgent ? "text-ao-accent" : o.status === "Cancelled" ? "text-ao-alert" : "text-ao-ink-2"}>{o.status}</span>;
}

export function OrderQueue({ orders, open }) {
  const [filter, setFilter] = useState("needs");
  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f.k, orders.filter(f.test).length])), [orders]);
  const shown = orders.filter(FILTERS.find((f) => f.k === filter).test);

  return (
    <div data-testid="orders-panel">
      <h1 className="font-display text-[40px] leading-none">Orders</h1>
      <p className="text-[14px] text-ao-muted mt-3">{orders.length} {orders.length === 1 ? "order" : "orders"}, {counts.needs} {counts.needs === 1 ? "needs" : "need"} your attention</p>

      <div className="mt-7 flex gap-1 border-b border-ao-line overflow-x-auto scrollbar-thin" role="tablist">
        {FILTERS.map((f) => (
          <button key={f.k} role="tab" aria-selected={filter === f.k} onClick={() => setFilter(f.k)} className={`relative shrink-0 px-3 pb-3 pt-1 text-[14px] ${filter === f.k ? "text-ao-ink" : "text-ao-muted hover:text-ao-ink"}`} data-testid={`orders-filter-${f.k}`}>
            {f.l} <span className="text-[12px] text-ao-faint tabular-nums">{counts[f.k]}</span>
            {filter === f.k && <motion.span layoutId="orders-filter" className="absolute inset-x-0 -bottom-px h-0.5 bg-ao-btn" />}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="py-14 text-[15px] text-ao-muted" data-testid="orders-empty">
          {filter === "needs" ? "You're all caught up. New orders and maker updates will appear here." : "No orders here yet."}
        </p>
      ) : (
        <>
          <table className="hidden md:table w-full mt-2 text-[14px]">
            <thead>
              <tr className="text-left text-[12px] text-ao-accent bg-ao-well">
                {["Order", "Placed", "Customer", "Maker", "Status", "Subtotal", ""].map((h, i) => <th key={i} className={`font-semibold px-4 py-3 ${h === "Subtotal" ? "text-right" : ""}`}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {shown.map((o) => {
                const step = nextStep(o);
                return (
                  <tr key={o.id} onClick={() => open(o)} className="border-b border-ao-line hover:bg-ao-ink/[0.025] cursor-pointer" data-testid={`order-row-${o.order_number}`}>
                    <td className="px-4 py-4"><span className="flex items-center gap-2">{o.unread_admin && <span className="h-2 w-2 rounded-full bg-ao-btn" aria-label="Unread" data-testid="order-unread-dot" />}{o.order_number}</span></td>
                    <td className="px-4 py-4 text-ao-muted">{dateOnly(o.created_at)}</td>
                    <td className="px-4 py-4">{o.customer.name}</td>
                    <td className="px-4 py-4 text-ao-muted">{o.manufacturer_name || "Unassigned"}</td>
                    <td className="px-4 py-4"><StatusText o={o} /></td>
                    <td className="px-4 py-4 text-right tabular-nums">{inr(o.total)}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={(e) => { e.stopPropagation(); open(o); }} className={`${step.urgent ? "bq-btn" : "bq-ghost"} !h-9 !px-4 !text-[13px] w-[150px]`}>{step.label}</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <ul className="md:hidden">
            {shown.map((o) => {
              const step = nextStep(o);
              return (
                <li key={o.id} className="border-b border-ao-line py-5" data-testid={`order-row-${o.order_number}`}>
                  <div className="flex justify-between items-baseline"><span className="font-display text-[24px] flex items-center gap-2">{o.unread_admin && <span className="h-2 w-2 rounded-full bg-ao-btn" />}{o.order_number}</span><span className="text-ao-accent tabular-nums">{inr(o.total)}</span></div>
                  <p className="text-[13px] text-ao-muted mt-1">{o.customer.name}, <StatusText o={o} /></p>
                  <button onClick={() => open(o)} className={`${step.urgent ? "bq-btn" : "bq-ghost"} w-full !h-10 mt-3`}>{step.label}</button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

function History({ timeline }) {
  return (
    <ol className="relative mt-5" data-testid="order-timeline">
      {timeline.map((e, i) => {
        const last = i === timeline.length - 1;
        const waiting = e.by_role === "manufacturer" && !e.confirmed;
        return (
          <li key={e.id} className="relative pl-8 pb-6" data-testid={`timeline-entry-${e.id}`}>
            {!last && <span className="absolute left-[7px] top-4 bottom-0 w-px bg-ao-line-strong" />}
            <span className={`absolute left-0 top-1 h-[15px] w-[15px] rounded-full border-2 ${waiting ? "border-ao-accent bg-ao-page" : "border-ao-accent-soft bg-ao-accent-soft/30"}`} />
            <p className={`text-[14px] font-semibold ${waiting ? "text-ao-accent" : "text-ao-accent-soft"}`}>{e.status}</p>
            <p className="text-[13px] text-ao-muted mt-0.5">
              {e.by_role === "customer" ? "Customer" : e.by_role === "admin" ? "You" : e.by_name}, {fmtDate(e.at)}{waiting ? ". Not yet shown to the customer" : ""}
            </p>
            {e.note && <p className="text-[13px] text-ao-ink-2 mt-1">{e.note}</p>}
          </li>
        );
      })}
    </ol>
  );
}

const field = "h-10 w-full rounded-md border border-ao-line bg-ao-sunk px-3 text-[14px] text-ao-ink outline-none focus:border-ao-accent/70";

function Decision({ order, manufacturers, onChange }) {
  const [mid, setMid] = useState("");
  // Start on the step after the one the customer last saw
  const [status, setStatus] = useState(() => UPDATE_STATUSES[Math.min(UPDATE_STATUSES.indexOf(order.public_status) + 1, UPDATE_STATUSES.length - 2)] || "Weaving");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = order.timeline.filter((e) => e.by_role === "manufacturer" && !e.confirmed);

  const run = async (fn, ok) => {
    setBusy(true);
    try {
      const { data } = await fn();
      toast.success(ok);
      setNote("");
      onChange(data);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const needsMaker = ["Placed", "Declined"].includes(order.status);
  return (
    <div className="rounded-md border border-ao-line bg-ao-raised p-5 sm:p-6 space-y-6" data-testid="order-decision">
      {pending.length > 0 && (
        <div>
          <p className="font-display text-[24px] text-ao-accent">Maker updates to review</p>
          <ul className="mt-3 space-y-3">
            {pending.map((e) => (
              <li key={e.id} className="flex items-start gap-3">
                <div className="flex-1 min-w-0 text-[14px]">
                  <p>{e.by_name} marked it <span className="text-ao-accent">{e.status}</span></p>
                  {e.note && <p className="text-[13px] text-ao-muted mt-0.5">{e.note}</p>}
                </div>
                <button disabled={busy} onClick={() => run(() => api.post(`/orders/${order.id}/confirm/${e.id}`), "Published to the customer")} className="bq-btn !h-9 !px-4 !text-[13px]" data-testid={`confirm-update-${e.id}`}>Publish</button>
              </li>
            ))}
          </ul>
          <p className="text-[12px] text-ao-faint mt-3">Publishing shows the status on the customer's tracking page.</p>
        </div>
      )}

      {needsMaker ? (
        <div data-testid="assign-section">
          <p className="font-display text-[24px] text-ao-accent">{order.status === "Declined" ? "The maker declined. Choose another" : "Choose who makes this order"}</p>
          <select value={mid} onChange={(e) => setMid(e.target.value)} className={`${field} mt-3`} data-testid="assign-manufacturer-select">
            <option value="">Choose a maker…</option>
            {manufacturers.map((m) => <option key={m.id} value={m.id}>{m.name}{m.region ? `, ${m.region}` : ""}</option>)}
          </select>
          {manufacturers.length === 0 && <p className="text-[12px] text-ao-muted mt-2">No makers yet. Add one under User access.</p>}
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note for the maker (optional)" className={`${field} mt-2`} />
          <button disabled={!mid || busy} onClick={() => run(() => api.post(`/orders/${order.id}/assign`, { manufacturer_id: mid, note }), "Order assigned")} className="bq-btn w-full mt-3" data-testid="assign-order-button">Assign order</button>
        </div>
      ) : (
        <div data-testid="post-update-section">
          <p className="font-display text-[24px] text-ao-accent">Update the customer</p>
          <p className="text-[13px] text-ao-muted mt-1">They currently see <span className="text-ao-ink" data-testid="order-public-status">{order.public_status}</span>.</p>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${field} mt-3`} data-testid="update-status-select">
            {UPDATE_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note (optional)" className={`${field} mt-2`} data-testid="update-note-input" />
          <button disabled={busy} onClick={() => run(() => api.post(`/orders/${order.id}/updates`, { status, note }), status === "Cancelled" ? "Order cancelled" : "Update sent")} className={`${status === "Cancelled" ? "bq-ghost !border-ao-alert/60 !text-ao-alert" : "bq-btn"} w-full mt-3`} data-testid="post-update-button">
            {status === "Cancelled" ? "Cancel this order" : `Mark as ${status.toLowerCase()}`}
          </button>
        </div>
      )}
    </div>
  );
}

const PAID_BY = {
  paid: "Paid",
  awaiting_transfer: "Waiting for the customer's payment",
  pay_later: "Payment on confirmation",
};

// Whether the money has come, and who it's for. Only that admin can say it has arrived.
function Payment({ order, onChange }) {
  const { me } = useAdmins();
  const [busy, setBusy] = useState(false);
  const mine = !order.payee_id || order.payee_id === me?.id;
  const paid = async () => {
    setBusy(true);
    try {
      const { data } = await api.post(`/orders/${order.id}/paid`);
      toast.success("Marked as paid");
      onChange(data);
    } catch (e) {
      toast.error(errMsg(e));
      setBusy(false);
    }
  };
  if (!PAID_BY[order.payment_status]) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3 text-[14px]" data-testid="order-payment">
      <span>{PAID_BY[order.payment_status]}{order.payee_name ? `, to ${mine ? "you" : order.payee_name}` : ""}</span>
      {mine && order.payment_status !== "paid" && order.status !== "Cancelled" && <button disabled={busy} onClick={paid} className="bq-ghost !h-9 !px-3.5 !text-[13px]" data-testid="order-mark-paid">I've received the payment</button>}
    </div>
  );
}

export function OrderDetail({ order, manufacturers, onChange }) {
  return (
    <div data-testid="order-detail">
      <h1 className="font-display text-[40px] leading-none" data-testid="order-detail-number">Order {order.order_number}</h1>
      <p className="text-[14px] text-ao-accent mt-3" data-testid="order-detail-status">{order.status}{order.manufacturer_name ? `, with ${order.manufacturer_name}` : ""}</p>
      <p className="text-[13px] text-ao-muted mt-1">Placed {fmtDate(order.created_at)}</p>
      <Payment key={order.payment_status} order={order} onChange={onChange} />

      <div className="mt-6 text-[14px] text-ao-ink-2" data-testid="order-customer">
        <p className="text-ao-ink">{order.customer.name}, {order.customer.phone}{order.customer.email ? `, ${order.customer.email}` : ""}</p>
        <p className="text-ao-muted whitespace-pre-line mt-0.5">{order.customer.address}</p>
      </div>

      <ul className="mt-6 space-y-3">
        {order.items.map((i) => (
          <li key={i.product_id} className="flex items-center gap-4">
            <img src={img(i.image_url)} alt="" className="h-16 w-16 rounded-md object-cover bg-ao-well" />
            <div className="flex-1 min-w-0">
              <p className="font-display text-[24px] leading-tight truncate">{i.name}</p>
              <p className="text-[13px] text-ao-muted">{i.qty} {i.qty === 1 ? "piece" : "pieces"}, {inr(i.price)} each</p>
            </div>
            <span className="text-ao-accent tabular-nums">{inr(i.price * i.qty)}</span>
          </li>
        ))}
      </ul>
      <p className="text-right mt-3 text-[14px]">Subtotal <span className="ml-3 text-[18px] font-semibold text-ao-accent tabular-nums">{inr(order.total)}</span></p>

      <div className="border-t border-ao-line mt-7 pt-7 grid lg:grid-cols-[1fr_360px] gap-8 items-start">
        <div>
          <h2 className="font-display text-[26px]">Order history</h2>
          <History timeline={order.timeline} />
        </div>
        <Decision key={`${order.id}:${order.timeline.length}:${order.public_status}`} order={order} manufacturers={manufacturers} onChange={onChange} />
      </div>
    </div>
  );
}

// Polls the order list, and marks an order read the moment the owner opens it
export function useOrders(onRead) {
  const [orders, setOrders] = useState(null);
  const load = () => api.get("/orders").then((r) => setOrders(r.data)).catch(() => {});
  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);
  const replace = (o) => setOrders((list) => list.map((x) => (x.id === o.id ? o : x)));
  const markRead = async (o) => {
    if (!o?.unread_admin) return;
    await api.post(`/orders/${o.id}/read`).catch(() => {});
    setOrders((list) => list.map((x) => (x.id === o.id ? { ...x, unread_admin: false } : x)));
    onRead?.();
  };
  return { orders, replace, markRead };
}
