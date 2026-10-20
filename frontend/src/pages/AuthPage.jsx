import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/site/Header";
import { FooterBar } from "@/components/site/Footer";
import { GoogleButton } from "@/components/site/GoogleButton";
import { useAuth } from "@/context/AuthContext";
import { errMsg } from "@/lib/api";

const SCENES = {
  dancer: {
    src: "/images/arch-dancer.jpg",
    alt: "Bharatanatyam dancer in a silk saree in a temple courtyard",
    caption: "Tradition, in every movement",
    title: "Wear a story. Carry a legacy.",
    lines: ["Inspired by the art of India. Woven by its artisans.", "Treasured by you, anywhere in the world."],
  },
  nataraja: {
    src: "/images/arch-nataraja.jpg",
    alt: "Bronze Nataraja in a lamp-lit temple sanctum",
    caption: "The art of eternal grace",
    title: "Every weave, a legacy.",
    lines: ["Timeless sarees. Extraordinary craftsmanship.", "A little of India, wherever you call home."],
  },
};

const ease = [0.22, 1, 0.36, 1];

export function ArchPanel({ scene }) {
  const s = SCENES[scene];
  return (
    <aside className="relative overflow-hidden bg-[radial-gradient(ellipse_at_30%_20%,#33261C_0%,#1D1712_45%,#141210_80%)] px-6 sm:px-12 pt-10 pb-12 lg:py-14 flex flex-col items-center justify-center" data-testid="arch-panel">
      <AnimatePresence mode="wait">
        <motion.div key={scene} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.7, ease }} className="w-full flex flex-col items-center">
          <div className="relative w-full max-w-[300px] lg:max-w-[540px] rounded-t-full border border-[#C4A574]/70 p-[10px] pb-[10px]">
            <div className="relative overflow-hidden rounded-t-full aspect-[666/705]">
              <img src={s.src} alt={s.alt} className="h-full w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/45 to-transparent" />
              <p className="absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap flex items-center gap-3 bg-[#141210]/80 backdrop-blur px-4 py-2 text-[10px] sm:text-[11px] uppercase tracking-[0.12em] text-[#E8D5AE]">
                <span className="h-px w-5 bg-[#C4A574]" /> {s.caption}
              </p>
            </div>
          </div>
          <h2 className="hidden lg:block font-display text-[clamp(2.4rem,3.6vw,3.6rem)] leading-tight text-[#F2EDE4] text-center mt-10">{s.title}</h2>
          <div className="hidden lg:block text-center text-[17px] text-[#BDB5A8] leading-relaxed mt-4">
            {s.lines.map((l) => <p key={l}>{l}</p>)}
          </div>
          <div className="hidden lg:flex diamond-rule mt-8 text-xs">◆</div>
        </motion.div>
      </AnimatePresence>
    </aside>
  );
}

function Field({ label, id, type = "text", hint, children, ...rest }) {
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      <div className="relative">
        <input id={id} type={type} className={`field ${children ? "pr-14" : ""}`} {...rest} />
        {children}
      </div>
      {hint && <p className="text-[13px] text-[#A8A196] mt-2.5">{hint}</p>}
    </div>
  );
}

function PasswordField(props) {
  const [show, setShow] = useState(false);
  return (
    <Field {...props} type={show ? "text" : "password"}>
      <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-5 top-1/2 -translate-y-1/2 text-[#CFC8BC] hover:text-white" aria-label={show ? "Hide password" : "Show password"}>
        {show ? <EyeOff className="h-5 w-5" strokeWidth={1.5} /> : <Eye className="h-5 w-5" strokeWidth={1.5} />}
      </button>
    </Field>
  );
}

function OrDivider() {
  return (
    <div className="flex items-center gap-5 text-sm text-[#A8A196]">
      <span className="h-px flex-1 bg-[#35312B]" /> or continue with <span className="h-px flex-1 bg-[#35312B]" />
    </div>
  );
}

const strong = (p) => p.length >= 8 && /\d/.test(p);

// entry: shown at "/" before the intro, so new accounts and guests continue to the intro afterwards
export default function AuthPage({ entry = false, initialMode }) {
  const [sp, setSp] = useSearchParams();
  const resetToken = sp.get("token");
  const mode = initialMode === "reset" ? "reset" : sp.get("mode") || (entry ? "signup" : "login");
  const setMode = (m) => {
    setErr("");
    setSent(false);
    setSp(m === (entry ? "signup" : "login") ? {} : { mode: m }, { replace: true });
  };
  const { login, register, loginWithGoogle, requestReset, resetPassword } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: "", email: "", password: "", confirm: "", agree: false, remember: true });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const ch = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const afterNew = () => nav(entry ? "/intro" : "/store", { replace: true });

  const run = async (fn) => {
    setErr("");
    setBusy(true);
    try {
      await fn();
    } catch (ex) {
      setErr(errMsg(ex));
    } finally {
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    if ((mode === "signup" || mode === "reset") && !strong(f.password)) return setErr("Use at least 8 characters, including a number.");
    if ((mode === "signup" || mode === "reset") && f.password !== f.confirm) return setErr("The two passwords don't match.");
    if (mode === "signup" && !f.agree) return setErr("Please agree to the Terms of service and Privacy policy.");
    run(async () => {
      if (mode === "signup") {
        await register(f.name, f.email, f.password);
        afterNew();
      } else if (mode === "login") {
        await login(f.email, f.password, "customer", f.remember);
        nav("/store", { replace: true });
      } else if (mode === "forgot") {
        await requestReset(f.email);
        setSent(true);
      } else {
        await resetPassword(resetToken, f.password);
        toast.success("Password updated. Welcome back.");
        nav("/store", { replace: true });
      }
    });
  };

  const google = (token) =>
    run(async () => {
      const { created } = await loginWithGoogle(token);
      created ? afterNew() : nav("/store", { replace: true });
    });

  const browseAsGuest = () => {
    localStorage.setItem("ao_guest", "1");
    nav("/intro", { replace: true });
  };

  const scene = mode === "signup" ? "dancer" : "nataraja";
  const submitLabel = { signup: "Create account", login: "Log in", forgot: "Send reset link", reset: "Save new password" }[mode];

  return (
    <div className="min-h-screen flex flex-col bg-[#121110]" data-testid="auth-page">
      <Header />
      <main className="flex-1 grid lg:grid-cols-2 pt-20 sm:pt-24">
        <ArchPanel scene={scene} />

        <section className="flex items-center justify-center px-4 sm:px-10 py-12 lg:py-16">
          <AnimatePresence mode="wait">
            <motion.form
              key={mode + sent}
              onSubmit={submit}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.45, ease }}
              className="w-full max-w-[570px]"
              data-testid={`auth-form-${mode}`}
            >
              {mode === "signup" && (
                <>
                  <p className="eyebrow">A new chapter in tradition</p>
                  <h1 className="font-display text-[clamp(2.8rem,5vw,4.4rem)] leading-[1.05] text-[#F2EDE4] mt-4">Begin your story.</h1>
                  <p className="text-[17px] text-[#BDB5A8] leading-relaxed mt-4">Create an account to save the sarees you love, track your orders and discover new heirlooms.</p>
                </>
              )}
              {mode === "login" && (
                <>
                  <h1 className="font-display text-[clamp(2.8rem,5vw,4.4rem)] leading-[1.05] text-[#F2EDE4]">Welcome back.</h1>
                  <p className="text-[17px] text-[#BDB5A8] mt-4">Prepare yourself for the journey ahead!</p>
                </>
              )}
              {mode === "forgot" && (
                <>
                  <button type="button" onClick={() => setMode("login")} className="inline-flex items-center gap-2 text-sm text-[#A8A196] hover:text-[#F2EDE4] mb-8"><ArrowLeft className="h-4 w-4" /> Back to log in</button>
                  <h1 className="font-display text-[clamp(2.6rem,4.6vw,4rem)] leading-[1.05] text-[#F2EDE4]">{sent ? "Check your inbox." : "Forgot your password?"}</h1>
                  <p className="text-[17px] text-[#BDB5A8] leading-relaxed mt-4">
                    {sent ? `If an account exists for ${f.email}, a link to choose a new password is on its way. It expires in 30 minutes.` : "Enter the email you signed up with and we'll send you a link to choose a new one."}
                  </p>
                </>
              )}
              {mode === "reset" && (
                <>
                  <h1 className="font-display text-[clamp(2.6rem,4.6vw,4rem)] leading-[1.05] text-[#F2EDE4]">Choose a new password.</h1>
                  <p className="text-[17px] text-[#BDB5A8] mt-4">{resetToken ? "You'll be signed in as soon as it's saved." : "This link is missing its reset code. Please request a new one."}</p>
                </>
              )}

              {sent ? (
                <div className="mt-10 flex items-center gap-4 rounded border border-[#35312B] bg-[#1A1816] p-5 text-[#CFC8BC]" data-testid="reset-sent">
                  <MailCheck className="h-6 w-6 text-[#C4A574] shrink-0" strokeWidth={1.5} />
                  <p className="text-sm">Didn't get it? Check spam, or <button type="button" onClick={() => setSent(false)} className="link-gold">try again</button>.</p>
                </div>
              ) : (
                <div className="mt-9 space-y-6">
                  {mode === "signup" && <Field id="name" label="Full name" placeholder="Enter your full name" autoComplete="name" required minLength={2} value={f.name} onChange={ch("name")} data-testid="auth-name" />}
                  {mode !== "reset" && <Field id="email" label="Email address" type="email" placeholder="you@example.com" autoComplete="email" required value={f.email} onChange={ch("email")} data-testid="auth-email" />}
                  {mode !== "forgot" && (
                    <PasswordField
                      id="password"
                      label={mode === "reset" ? "New password" : "Password"}
                      placeholder={mode === "login" ? "Enter your password" : "Create a password"}
                      autoComplete={mode === "login" ? "current-password" : "new-password"}
                      required
                      value={f.password}
                      onChange={ch("password")}
                      hint={mode !== "login" ? "Use at least 8 characters, including a number." : undefined}
                      data-testid="auth-password"
                    />
                  )}
                  {(mode === "signup" || mode === "reset") && (
                    <PasswordField id="confirm" label="Confirm password" placeholder="Re-enter your password" autoComplete="new-password" required value={f.confirm} onChange={ch("confirm")} data-testid="auth-confirm" />
                  )}
                  {mode === "signup" && (
                    <label className="flex items-center gap-3.5 text-[15px] text-[#CFC8BC] cursor-pointer">
                      <input type="checkbox" checked={f.agree} onChange={ch("agree")} className="h-5 w-5 rounded-sm accent-[#C4A574]" data-testid="auth-agree" />
                      <span>I agree to the <Link to="/terms" target="_blank" className="link-gold">Terms of service</Link> and <Link to="/privacy" target="_blank" className="link-gold">Privacy policy</Link>.</span>
                    </label>
                  )}
                  {mode === "login" && (
                    <div className="flex items-center justify-between gap-4 text-[15px]">
                      <label className="flex items-center gap-3 text-[#CFC8BC] cursor-pointer">
                        <input type="checkbox" checked={f.remember} onChange={ch("remember")} className="h-5 w-5 rounded-sm accent-[#C4A574]" data-testid="auth-remember" />
                        Remember me
                      </label>
                      <button type="button" onClick={() => setMode("forgot")} className="text-[#E8D5AE] hover:text-white" data-testid="auth-forgot-link">Forgot password?</button>
                    </div>
                  )}

                  {err && <p className="text-sm text-[#E58A6B]" role="alert" data-testid="auth-error">{err}</p>}

                  <button disabled={busy || (mode === "reset" && !resetToken)} className="btn-primary w-full" data-testid="auth-submit">
                    {busy ? "One moment…" : submitLabel} <ArrowRight className="h-5 w-5" strokeWidth={1.6} />
                  </button>
                </div>
              )}

              {(mode === "signup" || mode === "login") && (
                <>
                  <div className="mt-8"><OrDivider /></div>
                  <div className="mt-6"><GoogleButton onToken={google} disabled={busy} /></div>
                  <p className="text-center text-[16px] text-[#CFC8BC] mt-8">
                    {mode === "signup" ? "Already part of our story?" : "New to Ancient Origin?"}{" "}
                    <button type="button" onClick={() => setMode(mode === "signup" ? "login" : "signup")} className="link-gold ml-1" data-testid="auth-switch">
                      {mode === "signup" ? "Log in" : "Create an account"}
                    </button>
                  </p>
                </>
              )}
              {mode === "login" && (
                <p className="flex items-center justify-center gap-2 text-[13px] text-[#A8A196] mt-6"><Lock className="h-3.5 w-3.5" strokeWidth={1.6} /> Your details, always held with care.</p>
              )}
              {entry && (mode === "signup" || mode === "login") && (
                <p className="text-center mt-6">
                  <button type="button" onClick={browseAsGuest} className="text-sm text-[#A8A196] hover:text-[#F2EDE4] underline-offset-4 hover:underline" data-testid="auth-guest">Just looking? Browse as a guest</button>
                </p>
              )}
            </motion.form>
          </AnimatePresence>
        </section>
      </main>
      <FooterBar />
    </div>
  );
}
