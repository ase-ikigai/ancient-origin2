import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import { api, errMsg } from "@/lib/api";

const field = "h-10 w-full rounded-md border border-ao-line bg-ao-sunk px-3 text-[16px] text-ao-ink placeholder:text-ao-faint outline-none focus:border-ao-accent/70";
const label = "block text-[14px] text-ao-muted mb-1.5";

const METHODS = [
  { k: "bank", l: "Bank transfer", d: "Customers see your account details once they've ordered, and transfer the money." },
  { k: "upi", l: "UPI", d: "Customers get a code to scan, or your UPI ID, once they've ordered." },
  { k: "razorpay", l: "Razorpay", d: "Cards, UPI and net banking, paid at checkout into your own Razorpay account." },
  { k: "later", l: "Pay on confirmation", d: "No online payment. You contact the customer to collect it." },
];

function Field({ id, l, hint, ...rest }) {
  return (
    <div>
      <label className={label} htmlFor={id}>{l}</label>
      <input id={id} className={field} autoComplete="off" data-testid={id} {...rest} />
      {hint && <p className="text-[14px] text-ao-faint mt-1.5">{hint}</p>}
    </div>
  );
}

// The signed-in admin's own payment details. Buyers of their items pay into these; no other admin
// can see or change them. What's saved comes back masked, so the secret boxes start empty.
export function PaymentsEditor() {
  const [saved, setSaved] = useState(null);
  const [f, setF] = useState(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const show = (d) => {
    setSaved(d);
    setF({ ...d, account_number: "", razorpay_secret: "", password: "" });
  };
  useEffect(() => {
    api.get("/admin/payout").then((r) => show(r.data)).catch(() => setFailed(true));
  }, []);
  const ch = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { account_last4, razorpay_secret_saved, ...body } = f;
      const { data } = await api.put("/admin/payout", body);
      show(data);
      toast.success("Saved. New orders for your items are paid this way.");
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-[640px]" data-testid="payments-editor">
      <h1 className="font-display text-[40px] leading-none">Payments</h1>
      <p className="text-[16px] text-ao-muted mt-3 max-w-[64ch]">How you are paid for your own items. Each admin sets their own details here, and money goes straight to them.</p>
      {failed && <p className="mt-8 text-ao-alert">Your payment details couldn't be loaded. Refresh the page to try again.</p>}
      {!failed && !f && <p className="mt-8 text-ao-muted">Loading your payment details…</p>}
      {f && (
        <form onSubmit={save} className="mt-8">
          <div role="radiogroup" aria-label="How you are paid" className="grid sm:grid-cols-2 gap-2">
            {METHODS.map((m) => (
              <button key={m.k} type="button" role="radio" aria-checked={f.method === m.k} onClick={() => setF({ ...f, method: m.k })} className={`rounded-md border p-3.5 text-left ${f.method === m.k ? "border-ao-accent bg-ao-hilite" : "border-ao-line hover:border-ao-accent/60"}`} data-testid={`pay-${m.k}`}>
                <span className="block text-[16px] font-bold">{m.l}{saved.method === m.k && <span className="font-normal text-ao-accent"> (in use)</span>}</span>
                <span className="block text-[14px] text-ao-muted mt-0.5">{m.d}</span>
              </button>
            ))}
          </div>

          <div className="mt-6 grid sm:grid-cols-2 gap-4">
            {f.method === "bank" && (
              <>
                <Field id="pay-account-name" l="Account holder's name" required value={f.account_name} onChange={ch("account_name")} />
                <Field id="pay-bank-name" l="Bank, optional" value={f.bank_name} onChange={ch("bank_name")} />
                <Field id="pay-account-number" l="Account number" inputMode="numeric" required={!saved.account_last4} value={f.account_number} onChange={ch("account_number")} placeholder={saved.account_last4 ? `Saved, ending ${saved.account_last4}` : ""} hint={saved.account_last4 ? "Leave empty to keep the saved one." : undefined} />
                <Field id="pay-ifsc" l="IFSC code" required value={f.ifsc} onChange={ch("ifsc")} placeholder="SBIN0001234" />
              </>
            )}
            {f.method === "upi" && (
              <>
                <Field id="pay-upi" l="UPI ID" required value={f.upi_id} onChange={ch("upi_id")} placeholder="name@bank" />
                <Field id="pay-account-name" l="Name on the account, optional" value={f.account_name} onChange={ch("account_name")} />
              </>
            )}
            {f.method === "razorpay" && (
              <>
                <Field id="pay-rzp-id" l="Key ID" required value={f.razorpay_key_id} onChange={ch("razorpay_key_id")} placeholder="rzp_live_…" />
                <Field id="pay-rzp-secret" l="Key secret" type="password" autoComplete="new-password" required={!saved.razorpay_secret_saved} value={f.razorpay_secret} onChange={ch("razorpay_secret")} placeholder={saved.razorpay_secret_saved ? "Saved" : ""} hint={saved.razorpay_secret_saved ? "Leave empty to keep the saved one." : undefined} />
                <div className="sm:col-span-2 rounded-md border border-ao-line p-4 text-[16px] text-ao-ink-2" data-testid="razorpay-steps">
                  <p className="font-semibold text-ao-ink">Where to find these</p>
                  <ol className="mt-2 list-decimal space-y-1 pl-5">
                    <li>Open your own account at razorpay.com with your own bank account, and finish its KYC. Each admin needs their own.</li>
                    <li>In the Razorpay dashboard, switch to Live Mode.</li>
                    <li>Go to Account &amp; Settings, then API Keys, and press Generate Key.</li>
                    <li>Copy the Key ID and Key Secret into the boxes above. Razorpay shows the secret only once.</li>
                  </ol>
                </div>
              </>
            )}
          </div>

          <div className="mt-6 border-t border-ao-line pt-6 max-w-[312px]">
            <Field id="pay-password" l="Your password, to confirm it's you" type="password" autoComplete="current-password" required value={f.password} onChange={ch("password")} />
          </div>
          <button disabled={busy} className="bq-btn mt-5 min-w-[160px]" data-testid="pay-save">{busy ? "Saving…" : "Save payment details"}</button>
          <p className="mt-5 flex gap-2 text-[15px] text-ao-muted"><ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" /> Account numbers and secrets are stored encrypted. Only a customer who has ordered from you sees where to pay.</p>
        </form>
      )}
    </div>
  );
}
