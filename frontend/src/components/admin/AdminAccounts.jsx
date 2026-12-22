import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { PASSWORD_RULE } from "@/lib/password";
import { api, errMsg } from "@/lib/api";

const field = "h-10 w-full rounded-md border border-ao-line bg-ao-sunk px-3 text-[16px] text-ao-ink placeholder:text-ao-faint outline-none focus:border-ao-accent/70";
const label = "block text-[14px] text-ao-muted mb-1.5";
// How each is paid, in the owner's words
const METHOD = { razorpay: "Paid through their Razorpay account", bank: "Paid by bank transfer", upi: "Paid by UPI", later: "Payments not set up yet" };
const EMPTY = { name: "", email: "", password: "" };

// Every admin of the store. The main one can add and remove the others.
export function useAdmins() {
  const [admins, setAdmins] = useState([]);
  const reload = () => api.get("/admin/admins").then((r) => setAdmins(r.data)).catch(() => {});
  useEffect(() => {
    reload();
  }, []);
  const me = admins.find((a) => a.me);
  return { admins, reload, me, main: Boolean(me?.main) };
}

export function AdminAccounts() {
  const { admins, reload, main } = useAdmins();
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const ch = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const run = async (fn, ok) => {
    setBusy(true);
    try {
      await fn();
      toast.success(ok);
      setF(EMPTY);
      reload();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };
  const remove = (a) => {
    if (!window.confirm(`Remove ${a.name}? They won't be able to sign in, their payment details are deleted, and their items will pay the main admin.`)) return;
    run(() => api.delete(`/admin/admins/${a.id}`), `Removed ${a.name}`);
  };

  return (
    <section data-testid="admin-accounts">
      <h1 className="font-display text-[40px] leading-none">Admins</h1>
      <p className="text-[16px] text-ao-muted mt-3 max-w-[64ch]">Admins share this workspace. Every item is given to one of them, and shoppers pay that admin, using the details they set under Payments while signed in as themselves.{admins.length > 0 && !main && " Only the main admin can add or remove admins."}</p>
      <ul className="mt-6">
        {admins.map((a) => (
          <li key={a.id} className="flex items-center gap-4 border-b border-ao-line py-3.5" data-testid={`admin-row-${a.id}`}>
            <div className="flex-1 min-w-0"><p>{a.name}<span className="text-ao-muted">{a.main ? ", main admin" : ""}{a.me ? " (you)" : ""}</span></p><p className="text-[15px] text-ao-faint truncate">{a.email}</p><p className={`text-[15px] ${a.method === "later" ? "text-ao-alert" : "text-ao-muted"}`} data-testid={`admin-method-${a.id}`}>{METHOD[a.method]}</p></div>
            {main && !a.main && <button disabled={busy} onClick={() => remove(a)} className="p-2 text-ao-muted hover:text-ao-alert" aria-label={`Remove ${a.name}`} data-testid={`admin-delete-${a.id}`}><Trash2 className="h-4 w-4" /></button>}
          </li>
        ))}
      </ul>
      {main && (
        <form onSubmit={(e) => { e.preventDefault(); run(() => api.post("/admin/admins", f), `${f.name} is now an admin`); }} className="mt-6 grid sm:grid-cols-3 gap-4" data-testid="admin-form">
          <h2 className="sm:col-span-3 font-display text-[26px] mt-4">Add an admin</h2>
          <div><label className={label} htmlFor="a-name">Name</label><input id="a-name" required minLength={2} value={f.name} onChange={ch("name")} className={field} data-testid="admin-name" /></div>
          <div><label className={label} htmlFor="a-email">Sign-in email</label><input id="a-email" required type="email" value={f.email} onChange={ch("email")} className={field} data-testid="admin-email" /></div>
          <div><label className={label} htmlFor="a-pass">First password</label><input id="a-pass" required minLength={8} type="text" autoComplete="off" value={f.password} onChange={ch("password")} className={field} data-testid="admin-password" /></div>
          <p className="sm:col-span-3 text-[14px] text-ao-faint -mt-2">{PASSWORD_RULE} Share it privately; they can change it with "Forgot password".</p>
          <div><button disabled={busy} className="bq-btn" data-testid="admin-submit">Add this admin</button></div>
        </form>
      )}
    </section>
  );
}
