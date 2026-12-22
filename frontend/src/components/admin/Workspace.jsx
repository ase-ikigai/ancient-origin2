import { useEffect, useState } from "react";
import { toast } from "sonner";
import { motion, AnimatePresence, animate, useReducedMotion } from "framer-motion";
import { Trash2 } from "lucide-react";
import { AdminAccounts } from "@/components/admin/AdminAccounts";
import { useCategories } from "@/context/CategoriesContext";
import { useBrand } from "@/context/BrandContext";
import { api, errMsg, img, inr } from "@/lib/api";

const field = "h-10 w-full rounded-md border border-ao-line bg-ao-sunk px-3 text-[14px] text-ao-ink placeholder:text-ao-faint outline-none focus:border-ao-accent/70";
const label = "block text-[12px] text-ao-muted mb-1.5";

// ---------- approvals: items makers have submitted ----------
export function Approvals({ products, reload }) {
  const { label } = useCategories();
  const pending = products.filter((p) => p.status === "pending");
  const rejected = products.filter((p) => p.status === "rejected");
  const act = async (p, approve) => {
    try {
      await api.post(`/admin/products/${p.id}/approve`, { approve });
      toast.success(approve ? `${p.name} is now in the store` : `${p.name} was turned down`);
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  return (
    <div data-testid="approvals-panel">
      <h1 className="font-display text-[40px] leading-none">Approvals</h1>
      <p className="text-[14px] text-ao-muted mt-3">Items your makers have submitted. Nothing reaches the store until you approve it.</p>
      {pending.length === 0 && <p className="py-12 text-[15px] text-ao-muted" data-testid="approvals-empty">Nothing waiting for you.</p>}
      <ul className="mt-6">
        <AnimatePresence initial={false}>
          {pending.map((p) => (
            <motion.li key={p.id} layout exit={{ opacity: 0, height: 0 }} className="border-b border-ao-line overflow-hidden" data-testid={`approval-card-${p.id}`}>
              <div className="flex flex-col sm:flex-row gap-5 py-5">
                <img src={img(p.image_url)} alt="" className="h-28 w-28 rounded-md object-cover bg-ao-well shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-display text-[24px] leading-tight">{p.name}</p>
                  <p className="text-[13px] text-ao-muted mt-1">{[p.category_id && label(p.category_id), p.origin].filter(Boolean).join(", ") || "No category"}. Submitted by {p.created_by_name}</p>
                  <p className="text-[15px] text-ao-accent mt-1">{inr(p.price)}</p>
                  {p.description && <p className="text-[13px] text-ao-ink-2 mt-2 line-clamp-2 max-w-[60ch]">{p.description}</p>}
                </div>
                <div className="flex sm:flex-col gap-2 sm:w-36">
                  <button onClick={() => act(p, true)} className="bq-btn flex-1 !h-10" data-testid={`approve-${p.id}`}>Approve</button>
                  <button onClick={() => act(p, false)} className="bq-ghost flex-1 !h-10" data-testid={`reject-${p.id}`}>Reject</button>
                </div>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {rejected.length > 0 && (
        <div className="mt-12" data-testid="rejected-list">
          <h2 className="font-display text-[26px]">Turned down</h2>
          <p className="text-[13px] text-ao-muted mt-1">Hidden from the store. Publish one if you change your mind.</p>
          <ul className="mt-3">
            {rejected.map((p) => (
              <li key={p.id} className="flex items-center gap-4 border-b border-ao-line py-3" data-testid={`rejected-${p.id}`}>
                <img src={img(p.image_url)} alt="" className="h-12 w-12 rounded object-cover bg-ao-well" />
                <div className="flex-1 min-w-0"><p className="truncate">{p.name}</p><p className="text-[12px] text-ao-faint">{inr(p.price)}, by {p.created_by_name}</p></div>
                <button onClick={() => act(p, true)} className="bq-ghost !h-9 !px-4 !text-[13px]" data-testid={`publish-${p.id}`}>Publish</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ---------- reports ----------
const iso = (d) => d.toISOString().slice(0, 10);
const PERIODS = {
  month: () => { const n = new Date(); return [new Date(n.getFullYear(), n.getMonth(), 1), null]; },
  last_month: () => { const n = new Date(); return [new Date(n.getFullYear(), n.getMonth() - 1, 1), new Date(n.getFullYear(), n.getMonth(), 1)]; },
  days30: () => [new Date(Date.now() - 30 * 864e5), null],
  year: () => [new Date(new Date().getFullYear(), 0, 1), null],
  all: () => [null, null],
};
const PERIOD_LABEL = { month: "This month", last_month: "Last month", days30: "Last 30 days", year: "This year", all: "All time" };

function Figure({ value, money }) {
  const still = useReducedMotion();
  const [n, setN] = useState(value);
  useEffect(() => {
    if (still) return setN(value);
    const c = animate(n, value, { duration: 0.6, ease: "easeOut", onUpdate: (v) => setN(v) });
    return () => c.stop();
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>{money ? inr(Math.round(n)) : Math.round(n)}</>;
}

const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export function Reports() {
  const { brand } = useBrand();
  const [period, setPeriod] = useState("month");
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [start, end] = PERIODS[period]();

  useEffect(() => {
    setFailed(false);
    const [s, e] = PERIODS[period]();
    api.get("/admin/reports", { params: { start: s ? iso(s) : "", end: e ? iso(e) : "" } }).then((r) => setData(r.data)).catch(() => setFailed(true));
  }, [period]);

  const range = start ? `${start.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} to ${(end ? new Date(end - 864e5) : new Date()).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}` : "Every order so far";

  const exportCsv = () => {
    const rows = [[`${brand.name} sales report`, PERIOD_LABEL[period], range], [], ["Orders", "Units", "Sales", "Gross profit", "Units without a cost"],
      [data.total.orders, data.total.units, data.total.sales, data.total.profit, data.total.uncosted], [],
      ["By maker", "Orders", "Units", "Sales", "Gross profit"], ...data.by_manufacturer.map((r) => [r.name, r.orders, r.units, r.sales, r.profit]), [],
      ["By customer", "Contact", "Orders", "Units", "Sales", "Gross profit"], ...data.by_customer.map((r) => [r.name, r.key, r.orders, r.units, r.sales, r.profit])];
    const blob = new Blob(["\ufeff" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `ancient-origin-report-${period}.csv` });
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const Table = ({ title, rows, first, contact }) => (
    <section className="mt-10">
      <h2 className="font-display text-[26px]">{title}</h2>
      {rows.length === 0 ? <p className="text-[14px] text-ao-muted mt-2">No orders in this period.</p> : (
        <table className="w-full mt-3 text-[14px]">
          <thead><tr className="text-left text-[12px] text-ao-accent bg-ao-well">{[first, "Orders", "Units", "Sales", "Gross profit"].map((h) => <th key={h} className={`font-semibold px-3 sm:px-4 py-3 ${h === first ? "" : "text-right"}`}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-b border-ao-line">
                <td className="px-3 sm:px-4 py-3">{r.name}{contact && <span className="block text-[12px] text-ao-faint">{r.key}</span>}</td>
                <td className="px-3 sm:px-4 py-3 text-right tabular-nums">{r.orders}</td>
                <td className="px-3 sm:px-4 py-3 text-right tabular-nums">{r.units}</td>
                <td className="px-3 sm:px-4 py-3 text-right tabular-nums">{inr(r.sales)}</td>
                <td className="px-3 sm:px-4 py-3 text-right tabular-nums">{inr(r.profit)}{r.uncosted > 0 && <span className="text-ao-faint">*</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );

  return (
    <div data-testid="reports-panel">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[40px] leading-none">Sales and gross profit</h1>
          <p className="text-[14px] text-ao-muted mt-3">{range}. Paid and confirmed orders, cancellations left out.</p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <select value={period} onChange={(e) => setPeriod(e.target.value)} className={`${field} !w-auto`} aria-label="Period" data-testid="report-period">
            {Object.entries(PERIOD_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <button onClick={() => window.print()} disabled={!data} className="bq-ghost !h-10" data-testid="report-pdf">Export PDF</button>
          <button onClick={exportCsv} disabled={!data} className="bq-btn !h-10" data-testid="report-excel">Export Excel</button>
        </div>
      </div>

      {failed && <p className="mt-8 text-ao-alert">The report couldn't be loaded. Change the period or refresh to try again.</p>}
      {data && (
        <>
          <div className="mt-8 grid sm:grid-cols-3 gap-4">
            {[["Orders", data.total.orders, false], ["Sales", data.total.sales, true], ["Gross profit", data.total.profit, true]].map(([l, v, money]) => (
              <div key={l} className="rounded-md border border-ao-line bg-ao-raised px-5 py-5">
                <p className="text-[13px] text-ao-muted">{l}</p>
                <p className="font-display text-[40px] leading-none mt-3 text-ao-accent [font-variant-numeric:lining-nums_tabular-nums]" data-testid={`report-${l.toLowerCase().replace(" ", "-")}`}><Figure value={v} money={money} /></p>
              </div>
            ))}
          </div>
          {data.total.uncosted > 0 && <p className="text-[13px] text-ao-muted mt-3">* {data.total.uncosted} {data.total.uncosted === 1 ? "unit has" : "units have"} no cost recorded, so {data.total.uncosted === 1 ? "it counts" : "they count"} in sales but not in gross profit. Add costs in Inventory.</p>}
          <Table title="By maker" rows={data.by_manufacturer} first="Maker" />
          <Table title="By customer" rows={data.by_customer} first="Customer" contact />
          <p className="text-[13px] text-ao-faint mt-8">Gross profit is sales after any sale price, less each item's current cost to source.</p>
        </>
      )}
    </div>
  );
}

// ---------- user access ----------
const EMPTY = { name: "", region: "", email: "", password: "" };

export function UserAccess({ list, reload }) {
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const ch = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/admin/manufacturers", f);
      toast.success(`Account created for ${f.name}`);
      setF(EMPTY);
      reload();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };
  const remove = async (m) => {
    if (!window.confirm(`Remove ${m.name}'s account? They will no longer be able to sign in.`)) return;
    try {
      await api.delete(`/admin/manufacturers/${m.id}`);
      toast.success(`Removed ${m.name}`);
      reload();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  return (
    <div data-testid="manufacturers-panel">
      <h1 className="font-display text-[40px] leading-none">User access</h1>
      <p className="text-[14px] text-ao-muted mt-3">Only admins can create maker accounts. Customers register themselves in the store.</p>
      <div className="mt-8 grid lg:grid-cols-[1fr_320px] gap-8 items-start">
        <form onSubmit={create} className="space-y-4" data-testid="manufacturer-form">
          <h2 className="font-display text-[26px]">Create a maker account</h2>
          <div><label className={label} htmlFor="m-name">Maker or studio name</label><input id="m-name" required value={f.name} onChange={ch("name")} className={field} data-testid="mfr-name" /></div>
          <div><label className={label} htmlFor="m-region">Region</label><input id="m-region" value={f.region} onChange={ch("region")} placeholder="Kanchipuram" className={field} data-testid="mfr-region" /></div>
          <div><label className={label} htmlFor="m-email">Sign-in email</label><input id="m-email" required type="email" value={f.email} onChange={ch("email")} className={field} data-testid="mfr-email" /></div>
          <div><label className={label} htmlFor="m-pass">First password</label><input id="m-pass" required minLength={6} type="text" autoComplete="off" value={f.password} onChange={ch("password")} className={field} data-testid="mfr-password" /><p className="text-[12px] text-ao-faint mt-1.5">At least 6 characters. Share it privately; they can change it with "Forgot password".</p></div>
          <button disabled={busy} className="bq-btn w-full sm:w-auto sm:min-w-[200px]" data-testid="mfr-submit">{busy ? "Creating…" : "Create account"}</button>
        </form>
        <aside className="rounded-md border border-ao-line bg-ao-raised p-5 text-[13px] text-ao-ink-2 leading-[1.7]">
          <p className="font-display text-[24px] text-ao-accent">What a maker can do</p>
          <p className="mt-2">Submit items for your approval, see the orders you assign them, and post progress updates.</p>
          <p className="mt-2">They never see customer details, costs, other makers' orders or reports. Their updates reach the customer only after you publish them.</p>
        </aside>
      </div>

      <h2 className="font-display text-[26px] mt-14">Makers</h2>
      {list.length === 0 ? <p className="text-[14px] text-ao-muted mt-2">No maker accounts yet.</p> : (
        <ul className="mt-3">
          {list.map((m) => (
            <li key={m.id} className="flex items-center gap-4 border-b border-ao-line py-3.5" data-testid={`mfr-row-${m.id}`}>
              <div className="flex-1 min-w-0"><p>{m.name}{m.region && <span className="text-ao-muted">, {m.region}</span>}</p><p className="text-[13px] text-ao-faint truncate">{m.email}</p></div>
              <button onClick={() => remove(m)} className="p-2 text-ao-muted hover:text-ao-alert" aria-label={`Remove ${m.name}`} data-testid={`mfr-delete-${m.id}`}><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}

      <AdminAccounts />
    </div>
  );
}
