import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Header } from "@/components/site/Header";
import { FooterBar } from "@/components/site/Footer";
import { ArchPanel } from "@/pages/AuthPage";
import { useAuth } from "@/context/AuthContext";
import { errMsg } from "@/lib/api";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const [role, setRole] = useState(sp.get("role") === "manufacturer" ? "manufacturer" : "admin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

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

  return (
    <div className="min-h-screen flex flex-col bg-[#121110]" data-testid="login-page">
      <Header />
      <main className="flex-1 grid lg:grid-cols-2 pt-20 sm:pt-24">
        <ArchPanel scene="nataraja" />
        <section className="flex items-center justify-center px-4 sm:px-10 py-12 lg:py-16">
          <form onSubmit={submit} className="w-full max-w-[570px] fade-up" data-testid="login-form">
            <p className="eyebrow">Admin &amp; weaver portal</p>
            <h1 className="font-display text-[clamp(2.8rem,5vw,4.4rem)] leading-[1.05] text-[#F2EDE4] mt-4">Enter the sanctum.</h1>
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
        </section>
      </main>
      <FooterBar />
    </div>
  );
}
