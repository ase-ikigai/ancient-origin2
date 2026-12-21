import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Sparkles, Send, X } from "lucide-react";
import { api } from "@/lib/api";
import { streamPost } from "@/lib/stream";

const sid = () => {
  let s = localStorage.getItem("ao_stylist_sid");
  if (!s) {
    s = crypto.randomUUID();
    localStorage.setItem("ao_stylist_sid", s);
  }
  return s;
};

function Rich({ text }) {
  const parts = text.replace(/\*\*/g, "").split(/(\[[^\]]+\]\(\/saree\/[^)]+\))/g);
  return parts.map((p, i) => {
    const m = p.match(/^\[([^\]]+)\]\((\/saree\/[^)]+)\)$/);
    return m ? <Link key={i} to={m[2]} className="text-ao-accent-soft underline underline-offset-2">{m[1]}</Link> : <span key={i}>{p}</span>;
  });
}

export function StylistChat() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef(null);

  useEffect(() => {
    if (open && msgs.length === 0) api.get(`/ai/stylist/${sid()}`).then((r) => setMsgs(r.data));
  }, [open]);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);

  if (pathname.startsWith("/admin") || pathname.startsWith("/manufacturer") || pathname === "/login") return null;

  const send = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setBusy(true);
    setMsgs((m) => [...m, { role: "user", text }, { role: "assistant", text: "" }]);
    const append = (t) => setMsgs((m) => [...m.slice(0, -1), { ...m[m.length - 1], text: m[m.length - 1].text + t }]);
    try {
      await streamPost("/ai/stylist", { session_id: sid(), message: text }, append);
    } catch (err) {
      append(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {!open && (
        <button onClick={() => setOpen(true)} className="btn-glow fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full border border-ao-accent/50 bg-ao-raised/90 backdrop-blur-xl px-5 py-3 text-xs uppercase tracking-[0.2em] text-ao-accent-soft" data-testid="stylist-open-button">
          <Sparkles className="h-4 w-4" /> Ask our stylist
        </button>
      )}
      {open && (
        <div className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 sm:w-[380px] h-[70vh] max-h-[560px] flex flex-col rounded-sm border border-ao-accent/30 bg-ao-sunk/95 backdrop-blur-xl fade-up" data-testid="stylist-panel">
          <div className="flex items-center justify-between px-5 py-4 border-b border-ao-accent/15">
            <div>
              <p className="font-display text-sm tracking-[0.2em] text-ao-accent-soft">SAREE STYLIST</p>
              <p className="font-serif-it text-ao-muted text-sm">Tell me the occasion, region or budget.</p>
            </div>
            <button onClick={() => setOpen(false)} className="text-ao-muted hover:text-ao-accent-soft" data-testid="stylist-close-button" aria-label="Close"><X className="h-4 w-4" /></button>
          </div>
          <div className="flex-1 overflow-y-auto scrollbar-thin px-5 py-4 space-y-3" data-testid="stylist-messages">
            {msgs.length === 0 && <p className="font-serif-it text-lg text-ao-faint">"A Kanjeevaram for my sister's wedding under ₹60,000?"</p>}
            {msgs.map((m, i) => (
              <div key={i} className={`text-sm leading-relaxed whitespace-pre-line ${m.role === "user" ? "ml-8 rounded-sm bg-ao-well px-3 py-2 text-ao-ink" : "mr-4 text-ao-muted"}`} data-testid={`stylist-msg-${m.role}`}>
                {m.text ? <Rich text={m.text} /> : <span className="animate-pulse">…</span>}
              </div>
            ))}
            <div ref={end} />
          </div>
          <form onSubmit={send} className="flex gap-2 p-3 border-t border-ao-accent/15">
            <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={600} placeholder="Ask about sarees…" className="flex-1 rounded-full bg-ao-raised border border-ao-accent/20 px-4 py-2 text-sm outline-none focus:border-ao-accent/60" data-testid="stylist-input" />
            <button disabled={busy} className="rounded-full bg-ao-btn p-2.5 text-ao-btn-ink disabled:opacity-40" data-testid="stylist-send-button" aria-label="Send"><Send className="h-4 w-4" /></button>
          </form>
        </div>
      )}
    </>
  );
}
