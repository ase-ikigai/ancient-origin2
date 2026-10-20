import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { Header } from "@/components/site/Header";
import { Embers } from "@/components/site/Embers";
import { useAuth } from "@/context/AuthContext";
import { errMsg } from "@/lib/api";

const IMG = "https://static.prod-images.emergentagent.com/jobs/55e8a073-484f-45a0-9ce0-724193ee87a9/images/";
const TEMPLE = IMG + "3734763d436ea761c974faeb73838c5395d4e6cef5b936ae4140fba52b37fc2d.jpeg";
const DANCER = IMG + "50224b2b7050c9b5b7f64171c4cf786da7ab46cefb77efae40ccb4bb05349139.jpeg";
const BANARAS = IMG + "1ce0404c91c3e6df389cebfd516af16a111b0c8e44e597764487d3f14d34ea9f.jpeg";
const KANCHI = IMG + "dabcce0a80c1d3568f7a1a5d33fa8dc03213dd36f478d74a789b81e85f9680ce.jpeg";

const COPY = {
  signin: { eyebrow: "Welcome back", title: "Return to the loom", sub: "Sign in and pick up where your story left off.", cta: "Sign in", busy: "Signing in…" },
  signup: { eyebrow: "Join Ancient Origin", title: "Begin your own story", sub: "Save your bag, follow your orders, and skip the intro next time.", cta: "Create account", busy: "Creating account…" },
};

function LiquidImage({ src, alt, className, delay = 0, style }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 1.2, delay, ease: [0.22, 1, 0.36, 1] }}
      className={`absolute liquid overflow-hidden shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] ${className}`}
      style={style}
    >
      <img src={src} alt={alt} className="h-full w-full object-cover scale-110" />
      <div className="absolute inset-0 shadow-[inset_0_0_40px_6px_rgba(11,9,7,0.85)]" />
    </motion.div>
  );
}

function Gallery() {
  return (
    <div className="relative h-[620px] w-full max-w-[520px] mx-auto" data-testid="welcome-gallery">
      <div className="absolute left-[80px] top-[20px] h-[540px] w-[360px] liquid-glow" />
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        className="absolute left-[90px] top-[30px] h-[520px] w-[340px]"
      >
        <div className="absolute -inset-3 rounded-t-full border border-[#D4AF37]/40" />
        <div className="absolute -inset-6 rounded-t-full border border-[#D4AF37]/15" />
        <div className="relative h-full w-full overflow-hidden rounded-t-full">
          <img src={DANCER} alt="Bharatanatyam dancer in a silk saree" className="h-full w-full object-cover" />
          <div className="absolute inset-0 shadow-[inset_0_0_80px_20px_#0B0907]" />
        </div>
      </motion.div>
      <LiquidImage src={BANARAS} alt="Banarasi silk saree with gold zari" className="h-44 w-44 left-0 top-40 drift" delay={0.4} />
      <LiquidImage src={KANCHI} alt="Folded Kanchipuram silk saree" className="h-40 w-40 right-0 bottom-16 drift" delay={0.6} style={{ animationDelay: "-6s, -3s" }} />
      <p className="absolute bottom-0 inset-x-0 text-center font-serif-it text-lg text-[#A89F91]">Every thread carries a village.</p>
    </div>
  );
}

function Field({ label, type = "text", value, onChange, autoComplete, testid, children, ...rest }) {
  return (
    <label className="group relative block">
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        placeholder=" "
        className="peer h-14 w-full rounded-2xl border border-[#D4AF37]/20 bg-[#0B0907]/60 px-5 pt-5 text-[15px] text-[#F5EFE6] outline-none transition-colors focus:border-[#D4AF37]/70 focus:bg-[#0B0907]/80"
        data-testid={testid}
        {...rest}
      />
      <span className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-sm text-[#6E6558] transition-all peer-focus:top-4 peer-focus:text-[10px] peer-focus:uppercase peer-focus:tracking-[0.25em] peer-focus:text-[#D4AF37] peer-[:not(:placeholder-shown)]:top-4 peer-[:not(:placeholder-shown)]:text-[10px] peer-[:not(:placeholder-shown)]:uppercase peer-[:not(:placeholder-shown)]:tracking-[0.25em] peer-[:not(:placeholder-shown)]:text-[#A89F91]">
        {label}
      </span>
      {children}
    </label>
  );
}

export default function Welcome() {
  const { login, register } = useAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const c = COPY[mode];

  const switchMode = (m) => {
    setMode(m);
    setErr("");
  };

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      if (mode === "signup") await register(name, email, password);
      else await login(email, password, "customer");
      nav("/store", { replace: true });
    } catch (ex) {
      setErr(errMsg(ex));
    } finally {
      setBusy(false);
    }
  };

  const browseAsGuest = () => {
    localStorage.setItem("ao_guest", "1");
    nav("/store", { replace: true });
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0B0907]" data-testid="welcome-page">
      <Header />

      <div className="absolute inset-0" aria-hidden>
        <img src={TEMPLE} alt="" className="h-full w-full object-cover opacity-[0.18] blur-[3px] scale-105" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_45%,rgba(90,20,20,0.55)_0%,rgba(42,13,10,0.75)_40%,#0B0907_78%)]" />
        <div className="absolute -left-40 -top-40 h-[620px] w-[620px] liquid bg-[#8B1E1E]/30 blur-[90px]" />
        <div className="absolute -right-48 top-1/3 h-[560px] w-[560px] liquid bg-[#D4AF37]/[0.12] blur-[100px]" style={{ animationDelay: "-7s" }} />
        <div className="absolute left-1/3 -bottom-56 h-[520px] w-[520px] liquid bg-[#E06D3B]/[0.15] blur-[100px]" style={{ animationDelay: "-3s" }} />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#0B0907] to-transparent" />
      </div>
      <Embers count={18} />

      <main className="relative z-10 mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-4 sm:px-6 pt-28 pb-16 lg:grid-cols-2 lg:gap-16">
        <div className="hidden lg:block">
          <Gallery />
        </div>

        <div className="relative w-full max-w-md mx-auto">
          <div className="flex justify-center gap-4 mb-8 lg:hidden" aria-hidden>
            <div className="relative h-28 w-24 overflow-hidden rounded-t-full ring-1 ring-[#D4AF37]/40">
              <img src={DANCER} alt="" className="h-full w-full object-cover" />
            </div>
            <div className="relative h-24 w-24 self-end liquid overflow-hidden">
              <img src={BANARAS} alt="" className="h-full w-full object-cover" />
            </div>
          </div>

          <div className="absolute -inset-6 liquid bg-[#D4AF37]/[0.07] blur-2xl" aria-hidden />
          <motion.form
            onSubmit={submit}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative rounded-[2rem] border border-[#D4AF37]/20 bg-[#14110E]/65 p-6 sm:p-9 backdrop-blur-2xl shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)]"
            data-testid="welcome-form"
          >
            <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#D4AF37]/70 to-transparent" />

            <div className="relative grid grid-cols-2 rounded-full border border-[#D4AF37]/20 bg-[#0B0907]/50 p-1" role="tablist">
              {[["signup", "Create account"], ["signin", "Sign in"]].map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => switchMode(m)}
                  className={`relative rounded-full py-2.5 text-[11px] uppercase tracking-[0.2em] transition-colors ${mode === m ? "text-[#0B0907] font-semibold" : "text-[#A89F91] hover:text-[#F3E5AB]"}`}
                  data-testid={`welcome-tab-${m}`}
                >
                  {mode === m && <motion.span layoutId="welcome-tab" className="absolute inset-0 rounded-full bg-[#D4AF37]" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
                  <span className="relative">{label}</span>
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              <motion.div key={mode} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35 }} className="mt-8 text-center">
                <p className="text-[11px] uppercase tracking-[0.5em] text-[#D4AF37]">{c.eyebrow}</p>
                <h1 className="font-display text-3xl sm:text-4xl mt-3 leading-tight">
                  {c.title.split(" ").slice(0, -1).join(" ")} <span className="font-serif-it font-normal text-[#E06D3B]">{c.title.split(" ").slice(-1)}</span>
                </h1>
                <p className="mt-3 text-sm text-[#A89F91]">{c.sub}</p>
              </motion.div>
            </AnimatePresence>

            <div className="mt-8 space-y-3">
              <AnimatePresence initial={false}>
                {mode === "signup" && (
                  <motion.div key="name" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.35 }} className="overflow-hidden">
                    <Field label="Your name" value={name} onChange={setName} autoComplete="name" required minLength={2} testid="welcome-name" />
                  </motion.div>
                )}
              </AnimatePresence>
              <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" required testid="welcome-email" />
              <Field
                label="Password"
                type={show ? "text" : "password"}
                value={password}
                onChange={setPassword}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
                minLength={mode === "signup" ? 8 : undefined}
                testid="welcome-password"
              >
                <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6E6558] hover:text-[#F3E5AB]" aria-label={show ? "Hide password" : "Show password"}>
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </Field>
              {mode === "signup" && <p className="text-[11px] text-[#6E6558] pl-1">At least 8 characters.</p>}
            </div>

            {err && <p className="text-sm text-[#E06D3B] mt-4" data-testid="welcome-error">{err}</p>}

            <button disabled={busy} className="btn-glow group mt-7 flex w-full items-center justify-center gap-3 rounded-full bg-[#D4AF37] py-4 text-sm font-semibold uppercase tracking-[0.2em] text-[#0B0907] hover:bg-[#F3E5AB] disabled:opacity-50" data-testid="welcome-submit">
              {busy ? c.busy : c.cta}
              {!busy && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />}
            </button>

            <div className="zari-divider my-7" />

            <button type="button" onClick={browseAsGuest} className="w-full text-center text-xs uppercase tracking-[0.3em] text-[#A89F91] hover:text-[#F3E5AB] transition-colors" data-testid="welcome-guest">
              Continue as a guest
            </button>
          </motion.form>
        </div>
      </main>
    </div>
  );
}
