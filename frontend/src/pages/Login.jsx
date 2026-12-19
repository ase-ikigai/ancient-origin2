import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { AuthShell } from "@/pages/AuthPage";
import { useAuth } from "@/context/AuthContext";
import { api, errMsg } from "@/lib/api";

// Before anyone has claimed the store there is no admin to log in as, so the portal
// offers to create the first one. The backend closes /portal/setup the moment one exists.
function ClaimStore({ onDone }) {
  const { claimStore } = useAuth();
  const [f, setF] = useState({ name: "", email: "", password: "", confirm: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const ch = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (f.password !== f.confirm) return setErr("Both passwords need to match.");
    setBusy(true);
    try {
      await claimStore(f.name, f.email, f.password);
      onDone();
    } catch (ex) {
      setErr(errMsg(ex));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="w-full fade-up" data-testid="setup-form">
      <p className="eyebrow">First run</p>
      <h1 className="font-display text-[clamp(2.4rem,4vw,3.5rem)] leading-[1.05] text-[#F2EDE4] mt-4">Claim this store.</h1>
      <p className="text-[17px] text-[#BDB5A8] mt-4">
        Nobody owns Ancient Origin yet. Choose the email and password you'll use as the store owner — you'll add your weavers from the portal afterwards.
      </p>
      <div className="space-y-6 mt-8">
        <div>
          <label htmlFor="sname" className="field-label">Your name</label>
          <input id="sname" required minLength={2} placeholder="Enter your full name" autoComplete="name" value={f.name} onChange={ch("name")} className="field" data-testid="setup-name" />
        </div>
        <div>
          <label htmlFor="semail" className="field-label">Email address</label>
          <input id="semail" required type="email" placeholder="you@example.com" autoComplete="email" value={f.email} onChange={ch("email")} className="field" data-testid="setup-email" />
        </div>
        <div>
          <label htmlFor="spass" className="field-label">Password</label>
          <input id="spass" required type="password" placeholder="At least 8 characters, including a number" autoComplete="new-password" value={f.password} onChange={ch("password")} className="field" data-testid="setup-password" />
        </div>
        <div>
          <label htmlFor="sconf" className="field-label">Confirm password</label>
          <input id="sconf" required type="password" placeholder="Re-enter your password" autoComplete="new-password" value={f.confirm} onChange={ch("confirm")} className="field" data-testid="setup-confirm" />
        </div>
        {err && <p className="text-sm text-[#E58A6B]" role="alert" data-testid="setup-error">{err}</p>}
        <button disabled={busy} className="btn-primary w-full" data-testid="setup-submit">
          {busy ? "Setting up…" : "Create the admin account"} <ArrowRight className="h-5 w-5" strokeWidth={1.6} />
        </button>
      </div>
      <p className="text-sm text-[#A8A196] text-center mt-8">This only appears until the store has an owner.</p>
    </form>
  );
}

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const [role, setRole] = useState(sp.get("role") === "manufacturer" ? "manufacturer" : "admin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  // null while we're still asking, so the two forms never flash past each other
  const [setupNeeded, setSetupNeeded] = useState(null);

  useEffect(() => {
    api.get("/portal/setup").then((r) => setSetupNeeded(r.data.needed)).catch(() => setSetupNeeded(false));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const u = await login(email, password, role);
      nav(u.role === "admin" ? "/admin" : "/manufacturer");
    } catch (ex) {
      setErr(errMsg(ex));
    } finally {
      setBusy(false);
    }
  };

  if (setupNeeded === null) {
    return <AuthShell scene="nataraja"><p className="text-[#A8A196]" data-testid="login-loading">One moment…</p></AuthShell>;
  }

  if (setupNeeded) {
    return <AuthShell scene="nataraja"><ClaimStore onDone={() => nav("/admin", { replace: true })} /></AuthShell>;
  }

  return (
    <AuthShell scene="nataraja">
      <form onSubmit={submit} className="w-full fade-up" data-testid="login-form">
        <p className="eyebrow">Admin &amp; weaver portal</p>
        <h1 className="font-display text-[clamp(2.4rem,4vw,3.5rem)] leading-[1.05] text-[#F2EDE4] mt-4">Enter the sanctum.</h1>
        <p className="text-[17px] text-[#BDB5A8] mt-4">For the Ancient Origin team and our weaving partners.</p>
        <div className="grid grid-cols-2 mt-9 border-b border-[#35312B]">
          {["admin", "manufacturer"].map((r) => (
            <button type="button" key={r} onClick={() => setRole(r)} className={`pb-3.5 text-[15px] -mb-px border-b-2 transition-colors ${role === r ? "border-[#C4A574] text-[#F2EDE4]" : "border-transparent text-[#A8A196] hover:text-[#F2EDE4]"}`} data-testid={`login-role-${r}`}>
              {r === "admin" ? "Admin" : "Manufacturer"}
            </button>
          ))}
        </div>
        <div className="space-y-6 mt-8">
          <div>
            <label htmlFor="pemail" className="field-label">Email address</label>
            <input id="pemail" required type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="field" data-testid="login-email" />
          </div>
          <div>
            <label htmlFor="ppass" className="field-label">Password</label>
            <input id="ppass" required type="password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} className="field" data-testid="login-password" />
          </div>
          {err && <p className="text-sm text-[#E58A6B]" data-testid="login-error">{err}</p>}
          <button disabled={busy} className="btn-primary w-full" data-testid="login-submit-button">
            {busy ? "Signing in…" : "Sign in"} <ArrowRight className="h-5 w-5" strokeWidth={1.6} />
          </button>
        </div>
        <p className="text-sm text-[#A8A196] text-center mt-8">Manufacturer accounts are created by the admin.</p>
      </form>
    </AuthShell>
  );
}
