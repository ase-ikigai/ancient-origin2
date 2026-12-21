import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { GoogleButton } from "@/components/site/GoogleButton";
import { useAuth } from "@/context/AuthContext";
import { errMsg } from "@/lib/api";

// Two photographs, one per door. Signing up opens on the carved arch with the gold spire beyond
// it; logging in on the saree resting on the lawn. Neither is framed: each photo's own shadows
// are the page colour, and a gradient mask lets the picture dissolve into it, so the form sits in
// the empty part of the photograph itself (the stone on one side, the grass on the other).
const SCENES = {
  arch: {
    src: "/auth/arch.jpg",
    bg: "#1A110B",
    alt: "A carved sandstone arch framing a gold temple spire at sunset",
    side: "left",
    photo: "lg:left-auto lg:right-0 lg:w-[60vw] [mask-image:linear-gradient(to_bottom,#000_55%,transparent)] lg:[mask-image:linear-gradient(to_right,transparent_0%,#000_34%,#000_88%,transparent_100%)]",
    fit: "object-[50%_72%]",
  },
  lawn: {
    src: "/auth/saree.jpg",
    bg: "#10110A",
    alt: "A maroon silk saree with a gold zari border, its wearer seated on a sunlit lawn",
    side: "right",
    photo: "lg:right-auto lg:left-0 lg:w-full [mask-image:linear-gradient(to_bottom,#000_55%,transparent)] lg:[mask-image:none]",
    fit: "object-[18%_50%] lg:object-left",
  },
};

const ease = [0.22, 1, 0.36, 1];

// Full-screen layout shared by the shop's sign-in pages and the staff portal login.
export function AuthShell({ scene, children }) {
  const s = SCENES[scene];
  const still = useReducedMotion();
  return (
    <div className="boutique relative min-h-screen flex flex-col transition-colors duration-700" style={{ background: s.bg }} data-testid="auth-page">
      <BoutiqueHeader />
      <div className="relative flex-1 flex flex-col lg:block">
        <AnimatePresence initial={false}>
          <motion.div
            key={scene}
            initial={still ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease }}
            className={`relative h-[38vh] w-full lg:absolute lg:inset-y-0 lg:h-auto overflow-hidden ${s.photo}`}
            aria-hidden
          >
            <img src={s.src} alt={s.alt} className={`h-full w-full object-cover ${s.fit}`} />
            {scene === "lawn" && <div className="absolute inset-0 hidden lg:block bg-[linear-gradient(to_left,rgba(16,17,10,0.95)_0%,rgba(16,17,10,0.88)_44%,rgba(16,17,10,0.35)_64%,transparent_80%)]" />}
            {scene === "arch" && <div className="absolute inset-0 hidden lg:block bg-[radial-gradient(ellipse_at_60%_45%,transparent_40%,rgba(26,17,11,0.55)_100%)]" />}
          </motion.div>
        </AnimatePresence>
        <main className={`relative z-10 w-full max-w-[1240px] mx-auto px-5 sm:px-8 -mt-16 lg:mt-0 pb-16 lg:py-16 lg:min-h-[calc(100vh-72px)] flex items-center ${s.side === "right" ? "lg:justify-end" : ""}`}>
          <div className="w-full max-w-[460px]">{children}</div>
        </main>
      </div>
    </div>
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
      {hint && <p className="text-[13px] text-[#A8A196] leading-relaxed mt-3">{hint}</p>}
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

// Staff who log in through the shop's form go straight to their portal
const homeFor = (u) => (u?.role === "admin" ? "/admin" : u?.role === "manufacturer" ? "/manufacturer" : "/store");

const strong = (p) => p.length >= 8 && /\d/.test(p);

// ?next= is where to go once signed in; the bag sends shoppers here with next=/checkout
export default function AuthPage({ initialMode }) {
  const [sp, setSp] = useSearchParams();
  const resetToken = sp.get("token");
  const mode = initialMode === "reset" ? "reset" : sp.get("mode") || "login";
  const next = sp.get("next");
  const setMode = (m) => {
    setErr("");
    setSent(false);
    setSp({ ...(m === "login" ? {} : { mode: m }), ...(next ? { next } : {}) }, { replace: true });
  };
  const { login, register, loginWithGoogle, requestReset, resetPassword } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: "", email: "", password: "", confirm: "", agree: false, remember: true });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const ch = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  // Shoppers go back to what they were doing; staff to their portal
  const onward = (u) => nav(u?.role === "customer" && next ? next : homeFor(u), { replace: true });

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
        onward(await register(f.name, f.email, f.password));
      } else if (mode === "login") {
        const u = await login(f.email, f.password, undefined, f.remember);
        onward(u);
      } else if (mode === "forgot") {
        await requestReset(f.email);
        setSent(true);
      } else {
        const u = await resetPassword(resetToken, f.password);
        toast.success("Password updated. Welcome back.");
        nav(homeFor(u), { replace: true });
      }
    });
  };

  const google = (token) =>
    run(async () => {
      const { user } = await loginWithGoogle(token);
      onward(user);
    });


  const scene = mode === "signup" ? "arch" : "lawn";
  const submitLabel = { signup: "Create account", login: "Log in", forgot: "Send reset link", reset: "Save new password" }[mode];

  return (
    <AuthShell scene={scene}>
          <AnimatePresence mode="wait">
            <motion.form
              key={mode + sent}
              onSubmit={submit}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.45, ease }}
              className="w-full"
              data-testid={`auth-form-${mode}`}
            >
              {mode === "signup" && (
                <>
                  <h1 className="font-display text-[clamp(2.3rem,3.4vw,3.1rem)] leading-[1.1] tracking-[-0.015em] text-[#F2EDE4]">Begin your story.</h1>
                  <p className="max-w-[44ch] text-[17px] text-[#BDB5A8] leading-[1.8] mt-6">{next ? "Create an account to place your order. Your bag is saved." : "Create an account to save the sarees you love, track your orders and discover new heirlooms."}</p>
                </>
              )}
              {mode === "login" && (
                <>
                  <h1 className="font-display text-[clamp(2.3rem,3.4vw,3.1rem)] leading-[1.1] tracking-[-0.015em] text-[#F2EDE4]">Welcome back.</h1>
                  <p className="max-w-[44ch] text-[17px] text-[#BDB5A8] leading-[1.8] mt-6" data-testid="auth-lede">{next ? "Log in to place your order. Your bag is saved." : "Prepare yourself for the journey ahead!"}</p>
                </>
              )}
              {mode === "forgot" && (
                <>
                  <button type="button" onClick={() => setMode("login")} className="inline-flex items-center gap-2 text-sm text-[#A8A196] hover:text-[#F2EDE4] mb-10"><ArrowLeft className="h-4 w-4" /> Back to log in</button>
                  <h1 className="font-display text-[clamp(2.2rem,3.2vw,2.9rem)] leading-[1.1] tracking-[-0.015em] text-[#F2EDE4]">{sent ? "Check your inbox." : "Forgot your password?"}</h1>
                  <p className="max-w-[44ch] text-[17px] text-[#BDB5A8] leading-[1.8] mt-6">
                    {sent ? `If an account exists for ${f.email}, a link to choose a new password is on its way. It expires in 30 minutes.` : "Enter the email you signed up with and we'll send you a link to choose a new one."}
                  </p>
                </>
              )}
              {mode === "reset" && (
                <>
                  <h1 className="font-display text-[clamp(2.2rem,3.2vw,2.9rem)] leading-[1.1] tracking-[-0.015em] text-[#F2EDE4]">Choose a new password.</h1>
                  <p className="max-w-[44ch] text-[17px] text-[#BDB5A8] leading-[1.8] mt-6">{resetToken ? "You'll be signed in as soon as it's saved." : "This link is missing its reset code. Please request a new one."}</p>
                </>
              )}

              {sent ? (
                <div className="mt-11 flex items-center gap-4 rounded-2xl border border-white/10 bg-black/20 p-5 text-[#CFC8BC]" data-testid="reset-sent">
                  <MailCheck className="h-6 w-6 text-[#C4A574] shrink-0" strokeWidth={1.5} />
                  <p className="text-sm">Didn't get it? Check spam, or <button type="button" onClick={() => setSent(false)} className="link-gold">try again</button>.</p>
                </div>
              ) : (
                <div className="auth-zone mt-11 space-y-7">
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

                  {err && (
                    <p className="text-sm text-[#E58A6B]" role="alert" data-testid="auth-error">
                      {err}
                      {mode === "signup" && /already has an account/i.test(err) && (
                        <> <button type="button" onClick={() => setMode("login")} className="link-gold ml-1" data-testid="auth-error-login">Log in</button></>
                      )}
                    </p>
                  )}

                  <button disabled={busy || (mode === "reset" && !resetToken)} className="btn-primary w-full" data-testid="auth-submit">
                    {busy ? "One moment…" : submitLabel} <ArrowRight className="h-5 w-5" strokeWidth={1.6} />
                  </button>
                </div>
              )}

              {(mode === "signup" || mode === "login") && (
                <>
                  <div className="mt-11"><OrDivider /></div>
                  <div className="mt-7"><GoogleButton onToken={google} disabled={busy} /></div>
                  <p className="text-center text-[16px] text-[#CFC8BC] mt-10">
                    {mode === "signup" ? "Already part of our story?" : "New to Ancient Origin?"}{" "}
                    <button type="button" onClick={() => setMode(mode === "signup" ? "login" : "signup")} className="link-gold ml-1" data-testid="auth-switch">
                      {mode === "signup" ? "Log in" : "Create an account"}
                    </button>
                  </p>
                </>
              )}
              {mode === "login" && (
                <p className="flex items-center justify-center gap-2 text-[13px] text-[#A8A196] mt-7"><Lock className="h-3.5 w-3.5" strokeWidth={1.6} /> Your details, always held with care.</p>
              )}
            </motion.form>
          </AnimatePresence>
    </AuthShell>
  );
}
