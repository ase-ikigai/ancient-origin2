import { QRCodeSVG } from "qrcode.react";
import { inr } from "@/lib/api";

// Where a customer sends the money for an order that's paid by bank transfer or UPI
export function PayTo({ to, total, orderNumber }) {
  if (!to) return null;
  if (to.method === "upi") {
    const link = `upi://pay?${new URLSearchParams({ pa: to.upi_id, pn: to.account_name, am: Number(total).toFixed(2), cu: "INR", tn: orderNumber }).toString().replace(/\+/g, "%20")}`;
    return (
      <div className="rounded-md border border-ao-line bg-ao-raised p-5 text-left flex flex-wrap items-center gap-5" data-testid={`pay-to-${orderNumber}`}>
        <div className="bg-white p-2 rounded shrink-0"><QRCodeSVG value={link} size={128} marginSize={1} /></div>
        <div className="flex-1 min-w-[180px] text-[17px]">
          <p className="font-bold">Pay {inr(total)} by UPI</p>
          <p className="mt-1 text-ao-ink-2">Scan with any UPI app, or send it to <span className="font-bold text-ao-ink break-all">{to.upi_id}</span> with the note {orderNumber}.</p>
          <a href={link} className="sm:hidden inline-block mt-2 link-gold">Open a UPI app</a>
        </div>
      </div>
    );
  }
  const rows = [["Name", to.account_name], ["Account number", to.account_number], ["IFSC", to.ifsc], ["Bank", to.bank_name], ["Reference", orderNumber]].filter(([, v]) => v);
  return (
    <div className="rounded-md border border-ao-line bg-ao-raised p-5 text-left text-[17px]" data-testid={`pay-to-${orderNumber}`}>
      <p className="font-bold">Transfer {inr(total)} to this account</p>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5">
        {rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-ao-muted">{k}</dt><dd className="font-bold break-all tabular-nums">{v}</dd></div>)}
      </dl>
      <p className="mt-3 text-[16px] text-ao-muted">Use the order number as the reference, so your payment can be matched.</p>
    </div>
  );
}
