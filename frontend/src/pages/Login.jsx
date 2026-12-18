import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/site/Header";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { errMsg } from "@/lib/api";

const STATUE = "https://static.prod-images.emergentagent.com/jobs/55e8a073-484f-45a0-9ce0-724193ee87a9/images/f3a1cf0ddc46deb2c12db4959544af4be179fab967318b2e99a19945022ed054.jpeg";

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
      await login(email, password);
      nav("/admin");
    } catch (ex) {
      setErr(errMsg(ex));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen relative grid place-items-center px-6" data-testid="login-page">
      <Header />
      <img src={STATUE} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_10%,#0B0907_75%)]" />
      <form onSubmit={submit} className="relative w-full max-w-md rounded-sm border border-[#D4AF37]/25 bg-[#14110E]/80 backdrop-blur-xl p-8 fade-up" data-testid="login-form">
        <h1 className="font-display text-3xl text-center">Admin sign in</h1>
        <div className="space-y-4 mt-6">
          <Input required type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-[#0B0907] border-[#D4AF37]/20 h-11" data-testid="login-email" />
          <Input required type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="bg-[#0B0907] border-[#D4AF37]/20 h-11" data-testid="login-password" />
        </div>
        {err && <p className="text-sm text-[#E06D3B] mt-4" data-testid="login-error">{err}</p>}
        <button disabled={busy} className="btn-glow w-full mt-6 rounded-full bg-[#D4AF37] py-3.5 font-semibold uppercase tracking-[0.2em] text-sm text-[#0B0907] hover:bg-[#F3E5AB] disabled:opacity-50" data-testid="login-submit-button">
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
