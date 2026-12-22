import { useEffect, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { AuthShell } from "@/pages/AuthPage";
import { PASSWORD_RULE, strong } from "@/lib/password";
import { useBrand } from "@/context/BrandContext";
import { useAuth } from "@/context/AuthContext";
import { api, errMsg } from "@/lib/api";

// Before anyone has claimed the store there is no admin to log in as, so the portal
// offers to create the first one. The backend closes /portal/setup the moment one exists.
function ClaimStore({ onDone }) {
  const { claimStore } = useAuth();
  const { brand } = useBrand();
  const [f, setF] = useState({ name: "", email: "", password: "", confirm: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const ch = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (!strong(f.password)) return setErr(PASSWORD_RULE);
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
      <h1 className="font-display text-[clamp(2.3rem,3.4vw,3.1rem)] leading-[1.1] tracking-[-0.015em] text-ao-ink">Claim this store.</h1>
      <p className="max-w-[44ch] text-[17px] text-ao-ink-2 leading-[1.8] mt-6">
        Nobody owns {brand.name} yet. Choose the email and password you'll use as the store owner — you'll add your weavers from the portal afterwards.
      </p>
      <div className="auth-zone space-y-7 mt-11">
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
          <input id="spass" required type="password" placeholder="8+ characters, a number and a letter or symbol" autoComplete="new-password" value={f.password} onChange={ch("password")} className="field" data-testid="setup-password" />
        </div>
        <div>
          <label htmlFor="sconf" className="field-label">Confirm password</label>
          <input id="sconf" required type="password" placeholder="Re-enter your password" autoComplete="new-password" value={f.confirm} onChange={ch("confirm")} className="field" data-testid="setup-confirm" />
        </div>
        {err && <p className="text-sm text-ao-alert" role="alert" data-testid="setup-error">{err}</p>}
        <button disabled={busy} className="btn-primary w-full" data-testid="setup-submit">
          {busy ? "Setting up…" : "Create the admin account"} <ArrowRight className="h-5 w-5" strokeWidth={1.6} />
        </button>
      </div>
      <p className="text-sm text-ao-muted text-center mt-9">This only appears until the store has an owner.</p>
    </form>
  );
}

const portalFor = (u) => (u?.role === "admin" ? "/admin" : u?.role === "manufacturer" ? "/manufacturer" : null);

// Staff who are already signed in on this device go straight to their portal; the form is only
// for the first time, or after signing out.
export default function Login() {
  const { user } = useAuth();
  if (user === null) return <AuthShell><p className="text-ao-muted" data-testid="login-loading">One moment…</p></AuthShell>;
  if (portalFor(user)) return <Navigate to={portalFor(user)} replace />;
  return <LoginForm />;
}

function LoginForm() {
  const { login } = useAuth();
  const { brand } = useBrand();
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
    return <AuthShell><p className="text-ao-muted" data-testid="login-loading">One moment…</p></AuthShell>;
  }

  if (setupNeeded) {
    return <AuthShell><ClaimStore onDone={() => nav("/admin", { replace: true })} /></AuthShell>;
  }

  return (
    <AuthShell>
      <form onSubmit={submit} className="w-full fade-up" data-testid="login-form">
        <h1 className="font-display text-[clamp(2.3rem,3.4vw,3.1rem)] leading-[1.1] tracking-[-0.015em] text-ao-ink">Enter the sanctum.</h1>
        <p className="max-w-[44ch] text-[17px] text-ao-ink-2 leading-[1.8] mt-6">For the {brand.name.replace(/^the /i, "")} team and our weaving partners.</p>
        <div className="grid grid-cols-2 mt-11 border-b border-ao-line">
          {["admin", "manufacturer"].map((r) => (
            <button type="button" key={r} onClick={() => setRole(r)} className={`pb-3.5 text-[15px] -mb-px border-b-2 transition-colors ${role === r ? "border-ao-accent text-ao-ink" : "border-transparent text-ao-muted hover:text-ao-ink"}`} data-testid={`login-role-${r}`}>
              {r === "admin" ? "Admin" : "Manufacturer"}
            </button>
          ))}
        </div>
        <div className="space-y-7 mt-9">
          <div>
            <label htmlFor="pemail" className="field-label">Email address</label>
            <input id="pemail" required type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="field" data-testid="login-email" />
          </div>
          <div>
            <label htmlFor="ppass" className="field-label">Password</label>
            <input id="ppass" required type="password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} className="field" data-testid="login-password" />
          </div>
          {err && <p className="text-sm text-ao-alert" data-testid="login-error">{err}</p>}
          <button disabled={busy} className="btn-primary w-full" data-testid="login-submit-button">
            {busy ? "Signing in…" : "Sign in"} <ArrowRight className="h-5 w-5" strokeWidth={1.6} />
          </button>
        </div>
        <p className="text-sm text-ao-muted text-center mt-9">Manufacturer accounts are created by the admin.</p>
      </form>
    </AuthShell>
  );
}
