import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, ArrowRight, Sparkles } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { errMsg } from "@/lib/api";

const IMG_CDN = "https://static.prod-images.emergentagent.com/jobs/55e8a073-484f-45a0-9ce0-724193ee87a9/images/";
const NATARAJA = IMG_CDN + "57f12d36b81074e7c92028ed57169c05a2784e9357f7cfca51140a26eab8dc0f.jpeg";
const SAREE_IMG = "/images/saree-lotus.jpg";

const HERO_CONTENT = {
  signin: {
    image: SAREE_IMG,
    tagline: "Welcome home",
    heading: (
      <>
        Draped in tradition,<br />
        <span className="font-serif-it text-[#E06D3B]">woven with love</span>
      </>
    ),
    sub: "Sign in to rediscover the elegance of India's timeless handlooms — your curated collection awaits.",
  },
  signup: {
    image: NATARAJA,
    tagline: "Begin your journey",
    heading: (
      <>
        Where every thread<br />
        <span className="font-serif-it text-[#E06D3B]">tells a story</span>
      </>
    ),
    sub: "Join us and explore handwoven silk sarees from India's legendary weaving towns — sourced directly from the looms.",
  },
};

function AuthInput({ label, type: initialType, value, onChange, testId, togglePassword }) {
  const [focused, setFocused] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const type = togglePassword ? (showPw ? "text" : "password") : initialType;
  const active = focused || value.length > 0;

  return (
    <div className="relative group">
      <div className={`relative rounded-lg border transition-all duration-300 ${focused ? "border-[#D4AF37] shadow-[0_0_20px_-6px_rgba(212,175,55,0.3)]" : "border-[#D4AF37]/15 hover:border-[#D4AF37]/30"} bg-[#0B0907]/60`}>
        <label className={`absolute left-4 transition-all duration-200 pointer-events-none ${active ? "top-2 text-[10px] uppercase tracking-[0.15em] text-[#D4AF37]" : "top-1/2 -translate-y-1/2 text-sm text-[#6E6558]"}`}>
          {label}
        </label>
        <input
          required
          type={type}
          value={value}
          onChange={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className="w-full bg-transparent pt-6 pb-2.5 px-4 text-[#F5EFE6] text-sm outline-none"
          data-testid={testId}
        />
        {togglePassword && (
          <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6E6558] hover:text-[#A89F91] transition-colors">
            {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
}

export default function AuthPage() {
  const { login, register } = useAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { setErr(""); }, [mode]);

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (mode === "signup" && password !== confirmPw) { setErr("Passwords do not match"); return; }
    if (mode === "signup" && password.length < 6) { setErr("Password must be at least 6 characters"); return; }
    setBusy(true);
    try {
      if (mode === "signin") {
        await login(email, password, "customer");
      } else {
        await register(name, email, password);
      }
      nav("/store");
    } catch (ex) {
      setErr(errMsg(ex));
    } finally {
      setBusy(false);
    }
  };

  const isSignUp = mode === "signup";
  const hero = HERO_CONTENT[mode];

  return (
    <div className="min-h-screen flex" data-testid="auth-page">
      {/* Left — hero image, seamlessly blended */}
      <div className="hidden lg:block lg:w-[55%] relative overflow-hidden bg-[#0B0907]">
        <AnimatePresence mode="wait">
          <motion.div
            key={mode}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7 }}
          >
            <img
              src={hero.image}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
            {/* Multi-layer blending into #0B0907 background */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B0907]/40 via-transparent to-[#0B0907]" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0907] via-[#0B0907]/30 to-[#0B0907]/60" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0B0907] via-transparent to-transparent h-[30%]" />
            <div className="absolute inset-0 bg-[#0B0907]/20" />
          </motion.div>
        </AnimatePresence>

        {/* Text overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-12 z-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <p className="text-[11px] uppercase tracking-[0.5em] text-[#D4AF37] mb-4">{hero.tagline}</p>
              <h2 className="font-display text-4xl xl:text-5xl leading-tight text-[#F5EFE6]">
                {hero.heading}
              </h2>
              <p className="mt-4 text-[#A89F91] max-w-md leading-relaxed text-sm">
                {hero.sub}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Right — auth form */}
      <div className="w-full lg:w-[45%] relative flex flex-col justify-center items-center px-6 sm:px-12 py-12 bg-[#0B0907]">
        {/* Ambient glow */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full bg-[#D4AF37]/[0.03] blur-3xl" />
          <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full bg-[#8B1E1E]/[0.05] blur-3xl" />
        </div>

        <motion.div
          className="relative w-full max-w-md"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Logo */}
          <div className="text-center mb-10">
            <h1 className="font-display text-2xl tracking-[0.3em] text-[#F3E5AB]">ANCIENT ORIGIN</h1>
            <div className="zari-divider mt-4 mx-auto max-w-[120px]" />
          </div>

          {/* Toggle */}
          <div className="relative grid grid-cols-2 gap-1 rounded-full border border-[#D4AF37]/20 p-1 mb-8 bg-[#14110E]/50">
            <motion.div
              className="absolute top-1 bottom-1 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F3E5AB]"
              style={{ width: "calc(50% - 4px)" }}
              animate={{ left: isSignUp ? "calc(50% + 2px)" : "4px" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            />
            {["signin", "signup"].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`relative z-10 rounded-full py-2.5 text-xs uppercase tracking-[0.2em] transition-colors font-medium ${mode === m ? "text-[#0B0907]" : "text-[#6E6558] hover:text-[#A89F91]"}`}
                data-testid={`auth-mode-${m}`}
              >
                {m === "signin" ? "Sign In" : "Sign Up"}
              </button>
            ))}
          </div>

          {/* Heading */}
          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, x: isSignUp ? 20 : -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: isSignUp ? -20 : 20 }}
              transition={{ duration: 0.3 }}
              className="mb-8"
            >
              <h2 className="font-display text-3xl text-[#F5EFE6]">
                {isSignUp ? "Create your account" : "Welcome back"}
              </h2>
              <p className="mt-2 text-sm text-[#6E6558]">
                {isSignUp
                  ? "Join us and explore India's finest handwoven sarees"
                  : "Sign in to continue your journey"}
              </p>
            </motion.div>
          </AnimatePresence>

          <form onSubmit={submit} className="space-y-4" data-testid="auth-form">
            <AnimatePresence>
              {isSignUp && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <AuthInput label="Full Name" type="text" value={name} onChange={(e) => setName(e.target.value)} testId="register-name-input" />
                </motion.div>
              )}
            </AnimatePresence>

            <AuthInput label="Email Address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} testId={isSignUp ? "register-email-input" : "login-email-input"} />
            <AuthInput label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} testId={isSignUp ? "register-password-input" : "login-password-input"} togglePassword />

            <AnimatePresence>
              {isSignUp && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <AuthInput label="Confirm Password" type="password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} testId="register-password-confirm-input" togglePassword />
                </motion.div>
              )}
            </AnimatePresence>

            {!isSignUp && (
              <div className="flex justify-end">
                <button type="button" className="text-xs text-[#D4AF37]/70 hover:text-[#D4AF37] transition-colors" data-testid="login-forgot-password-link">
                  Forgot password?
                </button>
              </div>
            )}

            <AnimatePresence>
              {err && (
                <motion.p
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-sm text-[#E06D3B] bg-[#E06D3B]/10 rounded-lg px-4 py-2.5 border border-[#E06D3B]/20"
                  data-testid="auth-error"
                >
                  {err}
                </motion.p>
              )}
            </AnimatePresence>

            <button
              disabled={busy}
              className="btn-glow w-full mt-2 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#F3E5AB] py-3.5 font-semibold uppercase tracking-[0.2em] text-sm text-[#0B0907] hover:shadow-[0_0_32px_-4px_rgba(212,175,55,0.5)] disabled:opacity-50 flex items-center justify-center gap-2 transition-all"
              data-testid={isSignUp ? "register-submit-button" : "login-submit-button"}
            >
              {busy ? (
                <motion.div
                  className="h-5 w-5 rounded-full border-2 border-[#0B0907]/30 border-t-[#0B0907]"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                />
              ) : (
                <>
                  {isSignUp ? "Create Account" : "Sign In"}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-4 my-8">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent to-[#D4AF37]/20" />
            <span className="text-[10px] uppercase tracking-[0.3em] text-[#6E6558]">or</span>
            <div className="flex-1 h-px bg-gradient-to-l from-transparent to-[#D4AF37]/20" />
          </div>

          {/* Guest */}
          <button
            onClick={() => nav("/store")}
            className="w-full rounded-lg border border-[#D4AF37]/15 bg-[#14110E]/50 backdrop-blur py-3 text-xs uppercase tracking-[0.2em] text-[#A89F91] hover:border-[#D4AF37]/30 hover:text-[#F3E5AB] transition-all flex items-center justify-center gap-2"
            data-testid="auth-skip-button"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Continue as Guest
          </button>

          {/* Bottom text */}
          <p className="text-center text-xs text-[#6E6558] mt-8">
            {isSignUp ? (
              <>Already have an account?{" "}<button onClick={() => setMode("signin")} className="text-[#D4AF37] hover:text-[#F3E5AB] transition-colors" data-testid="register-login-link">Sign in</button></>
            ) : (
              <>Don't have an account?{" "}<button onClick={() => setMode("signup")} className="text-[#D4AF37] hover:text-[#F3E5AB] transition-colors" data-testid="login-register-link">Create one</button></>
            )}
          </p>

          <p className="text-center text-[10px] text-[#6E6558]/60 mt-4">
            Admin or Manufacturer?{" "}
            <button onClick={() => nav("/login")} className="text-[#6E6558] hover:text-[#A89F91] transition-colors underline underline-offset-2">
              Go to Portal
            </button>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
