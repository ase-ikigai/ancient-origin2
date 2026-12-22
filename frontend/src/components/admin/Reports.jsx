import { useEffect, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";
import { useBrand } from "@/context/BrandContext";
import { api, inr } from "@/lib/api";

const field = "h-10 w-full rounded-md border border-ao-line bg-ao-sunk px-3 text-[16px] text-ao-ink placeholder:text-ao-faint outline-none focus:border-ao-accent/70";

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
      ["By admin", "Orders", "Units", "Sales", "Gross profit"], ...data.by_admin.map((r) => [r.name, r.orders, r.units, r.sales, r.profit]), [],
      ["By customer", "Contact", "Orders", "Units", "Sales", "Gross profit"], ...data.by_customer.map((r) => [r.name, r.key, r.orders, r.units, r.sales, r.profit])];
    const blob = new Blob(["\ufeff" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `ancient-origin-report-${period}.csv` });
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const Table = ({ title, rows, first, contact }) => (
    <section className="mt-10">
      <h2 className="font-display text-[26px]">{title}</h2>
      {rows.length === 0 ? <p className="text-[16px] text-ao-muted mt-2">No orders in this period.</p> : (
        <table className="w-full mt-3 text-[16px]">
          <thead><tr className="text-left text-[14px] text-ao-accent bg-ao-well">{[first, "Orders", "Units", "Sales", "Gross profit"].map((h) => <th key={h} className={`font-semibold px-3 sm:px-4 py-3 ${h === first ? "" : "text-right"}`}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-b border-ao-line">
                <td className="px-3 sm:px-4 py-3">{r.name}{contact && <span className="block text-[14px] text-ao-faint">{r.key}</span>}</td>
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
          <p className="text-[16px] text-ao-muted mt-3">{range}. Paid and confirmed orders, cancellations left out.</p>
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
                <p className="text-[15px] text-ao-muted">{l}</p>
                <p className="font-display text-[40px] leading-none mt-3 text-ao-accent [font-variant-numeric:lining-nums_tabular-nums]" data-testid={`report-${l.toLowerCase().replace(" ", "-")}`}><Figure value={v} money={money} /></p>
              </div>
            ))}
          </div>
          {data.total.uncosted > 0 && <p className="text-[15px] text-ao-muted mt-3">* {data.total.uncosted} {data.total.uncosted === 1 ? "unit has" : "units have"} no cost recorded, so {data.total.uncosted === 1 ? "it counts" : "they count"} in sales but not in gross profit. Add costs in Inventory.</p>}
          <Table title="By admin" rows={data.by_admin} first="Admin" />
          <Table title="By customer" rows={data.by_customer} first="Customer" contact />
          <p className="text-[15px] text-ao-faint mt-8">Gross profit is sales after any sale price, less each item's current cost to source.</p>
        </>
      )}
    </div>
  );
}
