import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { api, errMsg } from "@/lib/api";

// Shown where a category or state has nothing to buy. The shopper says what they need in their own
// words, and it is emailed to the owner. Someone without an account also leaves an address, or there
// would be no way to answer them.
export function RequestPiece({ category, state, className = "" }) {
  const { user } = useAuth();
  const [step, setStep] = useState("ask"); // ask, write, sent
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const replyTo = user ? user.email : email;

  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    setProblem("");
    try {
      await api.post("/requests", { message, email: replyTo, category, state });
      setStep("sent");
    } catch (err) {
      setProblem(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  if (step === "sent") {
    return (
      <div className={`py-16 text-center ${className}`} role="status" data-testid="request-sent">
        <p className="font-display text-3xl text-ao-ink">Your request has been sent.</p>
        <p className="mt-3 text-[18px] text-ao-muted break-words">We'll reply to {replyTo}.</p>
        <Link to="/shop" className="bq-ghost mt-6">Show everything</Link>
      </div>
    );
  }
  return (
    <div className={`mx-auto max-w-[640px] py-16 text-center ${className}`} data-testid="request-piece">
      <p className="font-display text-[28px] sm:text-[32px] leading-snug text-ao-ink">This product is either not available or sold out. Want to place a request?</p>
      {step === "ask" ? (
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button onClick={() => setStep("write")} className="bq-btn" data-testid="request-open">Place a request</button>
          <Link to="/shop" className="bq-ghost">Show everything</Link>
        </div>
      ) : (
        <form onSubmit={send} className="mt-8 text-left" data-testid="request-form">
          <label htmlFor="request-message" className="field-label">What do you need?</label>
          <textarea id="request-message" autoFocus required maxLength={2000} rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className="field" data-testid="request-message" />
          {user ? (
            <p className="mt-3 text-[16px] text-ao-muted break-words">We'll reply to {user.email}.</p>
          ) : (
            <div className="mt-5">
              <label htmlFor="request-email" className="field-label">Your email address, so we can reply</label>
              <input id="request-email" type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="field" data-testid="request-email" />
            </div>
          )}
          {problem && <p className="mt-4 text-[16px] text-ao-alert" role="alert" data-testid="request-problem">{problem}</p>}
          <button disabled={busy || !message.trim()} className="bq-btn mt-6" data-testid="request-send">{busy ? "Sending…" : "Send request"}</button>
        </form>
      )}
    </div>
  );
}
