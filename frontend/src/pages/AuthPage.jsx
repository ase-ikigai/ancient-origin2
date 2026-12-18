import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/site/Header";
import { FooterBar } from "@/components/site/Footer";
import { GoogleButton } from "@/components/site/GoogleButton";
import { useAuth } from "@/context/AuthContext";
import { errMsg } from "@/lib/api";
import { DancerSunsetArt, NatarajaArt, AMBIENT } from "@/components/site/AuthArt";
import authBackgrounds from "@/config/authBackgrounds";

// Each scene is original SVG art (components/site/AuthArt), drawn twice over. A soft CSS wash
// in the scene's own colours (`ambient`) fills the viewport whatever its shape, so there is never
// a letterbox or an edge to see; the drawing is laid over it at its own `ratio`, scaled to the
// viewport's height, and alpha-masked so it has no edges of its own — it dissolves into the wash.
// `x` is where its middle sits across the screen, clear of the sign-in card.
// The owner can swap either drawing for a picture of their own: see config/authBackgrounds.js.
const SCENES = {
  dancer: {
    photo: authBackgrounds.createAccount,
    Art: DancerSunsetArt,
    ambient: AMBIENT.dancer,
    ratio: "16 / 9",
    x: "60%",
    xSm: "26%",
    caption: "Tradition, in every movement",
    title: "Wear a story. Carry a legacy.",
    lines: ["Inspired by the art of India. Woven by its artisans.", "Treasured by you, anywhere in the world."],
  },
  nataraja: {
    photo: authBackgrounds.logIn,
    Art: NatarajaArt,
    ambient: AMBIENT.nataraja,
    ratio: "1000 / 1056",
    x: "66%",
    xSm: "50%",
    caption: "The art of eternal grace",
    title: "Every weave, a legacy.",
    lines: ["Timeless sarees. Extraordinary craftsmanship.", "A little of India, wherever you call home."],
  },
};

const ease = [0.22, 1, 0.36, 1];

// Whether the owner's picture for a scene is there: "checking" until we know, then "ok" or
// "missing". Nothing is drawn while checking, so the drawn art never flashes before a photo.
function usePhoto(src) {
  const [state, setState] = useState(src ? "checking" : "missing");
  useEffect(() => {
    if (!src) return setState("missing");
    setState("checking");
    let live = true;
    const img = new Image();
    img.onload = () => live && setState("ok");
    img.onerror = () => live && setState("missing");
    img.src = src;
    return () => {
      live = false;
    };
  }, [src]);
  return state;
}

// Full-screen layout shared by the shop's sign-in pages and the staff portal login.
// The scene is the page: its colour wash fills the whole viewport, the drawing dissolves into
// that, and the card and verse lie over the scene.
export function AuthShell({ scene, children }) {
  const s = SCENES[scene];
  const src = s.photo?.image || null;
  const photo = usePhoto(src);
  const usePic = photo === "ok";
  const vars = usePic
    ? { "--auth-x": s.photo.x || "62%", "--auth-x-sm": s.photo.xSm || "50%" }
    : { "--auth-x": s.x, "--auth-x-sm": s.xSm, aspectRatio: s.ratio };
  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden bg-[#0E0D0B]" data-testid="auth-page">
      <Header />
      {/* Pinned to the viewport, not the page: a long form must not stretch and crop the scene */}
      <div className="fixed inset-0" aria-hidden>
        <AnimatePresence>
          <motion.div key={scene + photo} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.1, ease }} className="absolute inset-0">
            {/* The scene's own colours as a wash: fills any viewport shape, so the picture
                never has a background it can look pasted onto. For a photo, the wash is the
                same photo blurred until it is only colour. */}
            {usePic ? (
              <div className="auth-ambient auth-ambient--photo absolute inset-0">
                <img src={src} alt="" className="h-full w-full object-cover" />
              </div>
            ) : (
              <div className="auth-ambient absolute inset-0" style={{ background: s.ambient }} />
            )}
            {photo !== "checking" && (
              <motion.div
                initial={{ scale: 1.07, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 2.4, ease }}
                className={usePic ? "auth-subject auth-subject--photo" : "auth-subject"}
                style={vars}
              >
                {usePic ? <img src={src} alt="" /> : <s.Art />}
              </motion.div>
            )}
            <div className="auth-vignette absolute inset-0" />
          </motion.div>
        </AnimatePresence>
        <div className="liquid absolute -left-40 top-1/4 h-[560px] w-[560px] bg-[#8B1E1E]/20 blur-[120px]" />
        <div className="liquid absolute left-[30%] -bottom-48 h-[520px] w-[520px] bg-[#C4A574]/[0.10] blur-[120px]" style={{ animationDelay: "-6s" }} />
      </div>

      <main className="relative z-10 flex-1 w-full max-w-[1500px] mx-auto flex items-center px-4 sm:px-8 lg:px-[6vw] pt-[42vh] sm:pt-[38vh] lg:pt-32 pb-14">
        <div className="relative w-full max-w-[540px]">
          <div className="liquid absolute -inset-8 bg-[#C4A574]/[0.06] blur-3xl" aria-hidden />
          <div className="relative rounded-[32px] border border-white/[0.09] bg-[#17140F]/60 backdrop-blur-2xl shadow-[0_40px_120px_-30px_rgba(0,0,0,0.85)] p-6 sm:p-10">
            <div className="absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-[#C4A574]/60 to-transparent" />
            {children}
          </div>
        </div>
      </main>

      <AnimatePresence mode="wait">
        <motion.div key={scene} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.9, delay: 0.3, ease }} className="hidden lg:block absolute right-[6vw] bottom-28 z-10 max-w-md text-right">
          <p className="inline-flex items-center gap-3 rounded-full border border-white/10 bg-black/30 backdrop-blur-md px-4 py-2 text-[11px] uppercase tracking-[0.14em] text-[#E8D5AE]">
            <span className="h-px w-5 bg-[#C4A574]" /> {s.caption}
          </p>
          <h2 className="font-display text-[clamp(2.4rem,3.4vw,3.4rem)] leading-tight text-[#F2EDE4] mt-5 drop-shadow-[0_4px_24px_rgba(0,0,0,0.8)]">{s.title}</h2>
          <div className="text-[16px] text-[#D8D0C3] leading-relaxed mt-3 drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
            {s.lines.map((l) => <p key={l}>{l}</p>)}
          </div>
        </motion.div>
      </AnimatePresence>
      <div className="relative z-10"><FooterBar /></div>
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

// Staff who log in through the shop's form go straight to their portal
const homeFor = (u) => (u?.role === "admin" ? "/admin" : u?.role === "manufacturer" ? "/manufacturer" : "/store");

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
        const u = await login(f.email, f.password, undefined, f.remember);
        nav(homeFor(u), { replace: true });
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
      const { user, created } = await loginWithGoogle(token);
      created ? afterNew() : nav(homeFor(user), { replace: true });
    });

  const browseAsGuest = () => {
    localStorage.setItem("ao_guest", "1");
    nav("/intro", { replace: true });
  };

  const scene = mode === "signup" ? "dancer" : "nataraja";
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
                  <p className="eyebrow">A new chapter in tradition</p>
                  <h1 className="font-display text-[clamp(2.4rem,4vw,3.5rem)] leading-[1.05] text-[#F2EDE4] mt-4">Begin your story.</h1>
                  <p className="text-[17px] text-[#BDB5A8] leading-relaxed mt-4">Create an account to save the sarees you love, track your orders and discover new heirlooms.</p>
                </>
              )}
              {mode === "login" && (
                <>
                  <h1 className="font-display text-[clamp(2.4rem,4vw,3.5rem)] leading-[1.05] text-[#F2EDE4]">Welcome back.</h1>
                  <p className="text-[17px] text-[#BDB5A8] mt-4">Prepare yourself for the journey ahead!</p>
                </>
              )}
              {mode === "forgot" && (
                <>
                  <button type="button" onClick={() => setMode("login")} className="inline-flex items-center gap-2 text-sm text-[#A8A196] hover:text-[#F2EDE4] mb-8"><ArrowLeft className="h-4 w-4" /> Back to log in</button>
                  <h1 className="font-display text-[clamp(2.3rem,3.8vw,3.2rem)] leading-[1.05] text-[#F2EDE4]">{sent ? "Check your inbox." : "Forgot your password?"}</h1>
                  <p className="text-[17px] text-[#BDB5A8] leading-relaxed mt-4">
                    {sent ? `If an account exists for ${f.email}, a link to choose a new password is on its way. It expires in 30 minutes.` : "Enter the email you signed up with and we'll send you a link to choose a new one."}
                  </p>
                </>
              )}
              {mode === "reset" && (
                <>
                  <h1 className="font-display text-[clamp(2.3rem,3.8vw,3.2rem)] leading-[1.05] text-[#F2EDE4]">Choose a new password.</h1>
                  <p className="text-[17px] text-[#BDB5A8] mt-4">{resetToken ? "You'll be signed in as soon as it's saved." : "This link is missing its reset code. Please request a new one."}</p>
                </>
              )}

              {sent ? (
                <div className="mt-8 flex items-center gap-4 rounded-2xl border border-white/10 bg-black/20 p-5 text-[#CFC8BC]" data-testid="reset-sent">
                  <MailCheck className="h-6 w-6 text-[#C4A574] shrink-0" strokeWidth={1.5} />
                  <p className="text-sm">Didn't get it? Check spam, or <button type="button" onClick={() => setSent(false)} className="link-gold">try again</button>.</p>
                </div>
              ) : (
                <div className="mt-8 space-y-5">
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
    </AuthShell>
  );
}
