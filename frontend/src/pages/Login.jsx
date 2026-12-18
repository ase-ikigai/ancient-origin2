import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { AuthShell } from "@/pages/AuthPage";
import { useAuth } from "@/context/AuthContext";
import { errMsg } from "@/lib/api";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      await login(email, password, "admin");
      nav("/admin");
    } catch (ex) {
      setErr(errMsg(ex));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell scene="nataraja">
      <form onSubmit={submit} className="w-full fade-up" data-testid="login-form">
        <h1 className="font-display text-[clamp(2.4rem,4vw,3.5rem)] leading-[1.05] text-[#F2EDE4]">Admin sign in</h1>
        <p className="text-[17px] text-[#BDB5A8] mt-4">Use the admin email and password set on the server.</p>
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
      </form>
    </AuthShell>
  );
}
