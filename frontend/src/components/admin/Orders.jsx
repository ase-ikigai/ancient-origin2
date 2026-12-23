import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { useAdmins } from "@/components/admin/AdminAccounts";
import { api, errMsg, fmtDate, img, inr } from "@/lib/api";
import { Pipe } from "@/components/site/OrderSteps";
import { CANCELLED, isOld, NEW_ORDER, ORDER_STEPS, WITH_COURIER } from "@/lib/orderStates";

// What the owner has to do next, if anything. Drives the queue's action button and filter.
export function nextStep(o) {
  if (o.status === NEW_ORDER) return { label: "Approve order", urgent: true };
  if (isOld(o.status)) return { label: "View order", urgent: false };
  return { label: "Send update", urgent: false };
}

const FILTERS = [
  { k: "needs", l: "Needs you", test: (o) => nextStep(o).urgent },
  { k: "progress", l: "In progress", test: (o) => !nextStep(o).urgent && !isOld(o.status) },
  { k: "all", l: "All current", test: (o) => !isOld(o.status) },
  { k: "old", l: "Old orders", test: (o) => isOld(o.status) },
];

const dateOnly = (s) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

function StatusText({ o }) {
  const urgent = nextStep(o).urgent;
  return <span className={urgent ? "text-ao-accent" : o.status === CANCELLED ? "text-ao-alert" : "text-ao-ink-2"}>{o.status}</span>;
}

export function OrderQueue({ orders, open }) {
  const [filter, setFilter] = useState("needs");
  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f.k, orders.filter(f.test).length])), [orders]);
  const shown = orders.filter(FILTERS.find((f) => f.k === filter).test);

  return (
    <div data-testid="orders-panel">
      <h1 className="font-display text-[40px] leading-none">Orders</h1>
      <p className="text-[16px] text-ao-muted mt-3">{counts.all} current {counts.all === 1 ? "order" : "orders"}, {counts.needs} {counts.needs === 1 ? "needs" : "need"} your attention</p>

      <div className="mt-7 flex gap-1 border-b border-ao-line overflow-x-auto scrollbar-thin" role="tablist">
        {FILTERS.map((f) => (
          <button key={f.k} role="tab" aria-selected={filter === f.k} onClick={() => setFilter(f.k)} className={`relative shrink-0 px-3 pb-3 pt-1 text-[16px] ${filter === f.k ? "text-ao-ink" : "text-ao-muted hover:text-ao-ink"}`} data-testid={`orders-filter-${f.k}`}>
            {f.l} <span className="text-[14px] text-ao-faint tabular-nums">{counts[f.k]}</span>
            {filter === f.k && <motion.span layoutId="orders-filter" className="absolute inset-x-0 -bottom-px h-0.5 bg-ao-btn" />}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="py-14 text-[17px] text-ao-muted" data-testid="orders-empty">
          {filter === "needs" ? "You're all caught up. New orders will appear here." : filter === "old" ? "No old orders yet. Delivered and cancelled orders are kept here." : "No orders here yet."}
        </p>
      ) : (
        <>
          <table className="hidden md:table w-full mt-2 text-[16px]">
            <thead>
              <tr className="text-left text-[14px] text-ao-accent bg-ao-well">
                {["Order", "Placed", "Customer", "Admin", "Status", "Subtotal", ""].map((h, i) => <th key={i} className={`font-semibold px-4 py-3 ${h === "Subtotal" ? "text-right" : ""}`}>{h}</th>)}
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
                    <td className="px-4 py-4 text-ao-muted">{o.payee_name || "–"}</td>
                    <td className="px-4 py-4"><StatusText o={o} /></td>
                    <td className="px-4 py-4 text-right tabular-nums">{inr(o.total)}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={(e) => { e.stopPropagation(); open(o); }} className={`${step.urgent ? "bq-btn" : "bq-ghost"} !h-9 !px-4 !text-[15px] w-[150px]`}>{step.label}</button>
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
                  <p className="text-[15px] text-ao-muted mt-1">{o.customer.name}, <StatusText o={o} /></p>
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
        return (
          <li key={e.id} className="relative pl-8 pb-6" data-testid={`timeline-entry-${e.id}`}>
            {!last && <Pipe filled className="left-[3.5px] top-[18px] -bottom-1" />}
            <span className="absolute left-0 top-1 h-[15px] w-[15px] rounded-full border-2 border-ao-btn bg-ao-raised" />
            <p className="text-[16px] font-semibold text-ao-accent-soft">{e.status}</p>
            <p className="text-[15px] text-ao-muted mt-0.5">
              {e.by_role === "customer" ? "Customer" : e.by_name}, {fmtDate(e.at)}
            </p>
            {e.note && <p className="text-[15px] text-ao-ink-2 mt-1">{e.note}</p>}
            {e.emailed?.length > 0 && <p className="text-[14px] text-ao-muted mt-1 break-words" data-testid="entry-emailed">Emailed {e.emailed.join(" and ")}</p>}
            {e.email_problem && <p className="text-[14px] text-ao-alert mt-1 break-words" data-testid="entry-email-problem">{e.email_problem}</p>}
          </li>
        );
      })}
    </ol>
  );
}

const field = "h-10 w-full rounded-md border border-ao-line bg-ao-sunk px-3 text-[16px] text-ao-ink outline-none focus:border-ao-accent/70";

function Decision({ order, onChange }) {
  // Start on the step after the one the customer last saw
  const [status, setStatus] = useState(() => ORDER_STEPS[Math.min(ORDER_STEPS.indexOf(order.public_status) + 1, ORDER_STEPS.length - 1)]);
  const [tracking, setTracking] = useState(order.tracking_number || "");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const courier = status === WITH_COURIER;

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

  return (
    <div className="rounded-md border border-ao-line bg-ao-raised p-5 sm:p-6" data-testid="order-decision">
      <p className="font-display text-[24px] text-ao-accent">Update the customer</p>
      <p className="text-[15px] text-ao-muted mt-1">Each update is emailed to them and to your orders desk.</p>
      <p className="text-[15px] text-ao-muted mt-1">They currently see <span className="text-ao-ink" data-testid="order-public-status">{order.public_status}</span>.</p>
      <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${field} mt-3`} aria-label="New status" data-testid="update-status-select">
        {[...ORDER_STEPS, CANCELLED].map((s) => <option key={s}>{s}</option>)}
      </select>
      {courier && (
        <label className="block mt-3 text-[15px] text-ao-ink-2">
          Courier tracking number
          <input value={tracking} onChange={(e) => setTracking(e.target.value)} maxLength={60} autoComplete="off" className={`${field} mt-1`} data-testid="update-tracking-input" />
          <span className="block mt-1 text-[14px] text-ao-muted">The customer sees it with their order.</span>
        </label>
      )}
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note for your team (optional)" aria-label="Note" className={`${field} mt-2`} data-testid="update-note-input" />
      <button disabled={busy || (courier && !tracking.trim())} onClick={() => run(() => api.post(`/orders/${order.id}/updates`, { status, note, ...(courier && { tracking_number: tracking.trim() }) }), status === CANCELLED ? "Order cancelled" : "Update sent")} className={`${status === CANCELLED ? "bq-ghost !border-ao-alert/60 !text-ao-alert" : "bq-btn"} w-full mt-3`} data-testid="post-update-button">
        {status === CANCELLED ? "Cancel this order" : "Send update"}
      </button>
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
    <div className="mt-3 flex flex-wrap items-center gap-3 text-[16px]" data-testid="order-payment">
      <span>{PAID_BY[order.payment_status]}{order.payee_name ? `, to ${mine ? "you" : order.payee_name}` : ""}</span>
      {mine && order.payment_status !== "paid" && order.status !== CANCELLED && <button disabled={busy} onClick={paid} className="bq-ghost !h-9 !px-3.5 !text-[15px]" data-testid="order-mark-paid">I've received the payment</button>}
    </div>
  );
}

export function OrderDetail({ order, onChange }) {
  return (
    <div data-testid="order-detail">
      <h1 className="font-display text-[40px] leading-none" data-testid="order-detail-number">Order {order.order_number}</h1>
      <p className="text-[16px] text-ao-accent mt-3" data-testid="order-detail-status">{order.status}</p>
      {order.tracking_number && <p className="text-[15px] text-ao-ink-2 mt-1" data-testid="order-tracking">Courier tracking number {order.tracking_number}</p>}
      <p className="text-[15px] text-ao-muted mt-1">Placed {fmtDate(order.created_at)}</p>
      <Payment key={order.payment_status} order={order} onChange={onChange} />

      <div className="mt-6 text-[16px] text-ao-ink-2" data-testid="order-customer">
        <p className="text-ao-ink">{order.customer.name}, {order.customer.phone}{order.customer.email ? `, ${order.customer.email}` : ""}</p>
        <p className="text-ao-muted whitespace-pre-line mt-0.5">{order.customer.address}</p>
      </div>

      <ul className="mt-6 space-y-3">
        {order.items.map((i) => (
          <li key={i.product_id} className="flex items-center gap-4">
            <img src={img(i.image_url)} alt="" className="h-16 w-16 object-contain bg-ao-well" />
            <div className="flex-1 min-w-0">
              <p className="font-display text-[24px] leading-tight truncate">{i.name}</p>
              <p className="text-[15px] text-ao-muted">{i.qty} {i.qty === 1 ? "piece" : "pieces"}, {inr(i.price)} each</p>
            </div>
            <span className="text-ao-accent tabular-nums">{inr(i.price * i.qty)}</span>
          </li>
        ))}
      </ul>
      <p className="text-right mt-3 text-[16px]">Subtotal <span className="ml-3 text-[18px] font-semibold text-ao-accent tabular-nums">{inr(order.total)}</span></p>

      <div className="border-t border-ao-line mt-7 pt-7 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-8 items-start">
        <div>
          <h2 className="font-display text-[26px]">Order history</h2>
          <History timeline={order.timeline} />
        </div>
        <Decision key={`${order.id}:${order.timeline.length}:${order.public_status}`} order={order} onChange={onChange} />
      </div>
    </div>
  );
}

// Polls the order list, and marks an order read the moment the owner opens it
export function useOrders() {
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
  };
  return { orders, replace, markRead };
}
