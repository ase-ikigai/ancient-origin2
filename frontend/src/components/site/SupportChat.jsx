import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { MessageCircle, Send, X } from "lucide-react";
import { api, errMsg, img, priceText } from "@/lib/api";
import { useBrand } from "@/context/BrandContext";
import { CHAT_KEY as KEY, FORGET, LOOK, RESUME, turn } from "@/lib/notices";

// Pages that aren't the shop: the workspace, staff sign-in, the story and the QR sheet
const HIDDEN = /^\/(admin|login|intro|qr)/;
const STARTERS = ["I can't find what I'm looking for", "Where is my order?", "How do I know it's handloom?"];

function Message({ m, close }) {
  const mine = m.role === "customer";
  return (
    <li className={mine ? "pl-10 flex justify-end" : "pr-8"} data-testid={`chat-${m.role}`}>
      <div className={mine ? "rounded-2xl rounded-br-sm bg-ao-btn text-ao-btn-ink px-3.5 py-2" : ""}>
        {m.role === "owner" && <p className="text-[15px] font-bold text-ao-accent">From our support team</p>}
        <p className="text-[17px] leading-relaxed whitespace-pre-line break-words">{m.text}</p>
        {m.items?.length > 0 && (
          <ul className="mt-2 space-y-1.5">
            {m.items.map((i) => (
              <li key={i.id}>
                <Link to={`/saree/${i.id}`} onClick={close} className="flex items-center gap-3 rounded-md border border-ao-line bg-ao-raised p-2 hover:border-ao-accent" data-testid={`chat-item-${i.id}`}>
                  <span className="h-12 w-12 shrink-0 rounded bg-ao-well overflow-hidden">{i.image_url && <img src={img(i.image_url)} alt="" className="h-full w-full object-contain" />}</span>
                  <span className="min-w-0 flex-1 text-[16px]"><span className="block truncate">{i.name}</span><span className="text-ao-muted">{priceText(i.price)}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}

const FIELDS = {
  email: { l: "Email address", type: "email", autoComplete: "email" },
  phone: { l: "Contact number", type: "tel", autoComplete: "tel", minLength: 7 },
};

// A guest's question goes to the support team once they've said how to reach them. Only what is still
// missing is asked for.
function ContactForm({ id, needs, onDone }) {
  const [f, setF] = useState({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    setProblem("");
    try {
      onDone((await api.post(`/support/chat/${id}/contact`, f)).data);
    } catch (err) {
      setProblem(errMsg(err));
      setBusy(false);
    }
  };
  return (
    <form onSubmit={send} className="mt-4 space-y-3 rounded-md border border-ao-line bg-ao-raised p-4" data-testid="chat-contact">
      {needs.map((k) => {
        const { l, ...rest } = FIELDS[k];
        return (
          <label key={k} className="block text-[16px] font-semibold">
            {l}
            <input required maxLength={200} {...rest} value={f[k] || ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="mt-1.5 h-11 w-full rounded-md bg-ao-sunk border border-ao-line px-3 text-[17px] font-normal outline-none focus:border-ao-accent" data-testid={`chat-contact-${k}`} />
          </label>
        );
      })}
      {problem && <p className="text-[16px] text-ao-alert" role="alert" data-testid="chat-contact-problem">{problem}</p>}
      <button disabled={busy} className="bq-btn w-full" data-testid="chat-contact-send">{busy ? "Sending…" : "Send to support"}</button>
    </form>
  );
}

// The chat on every shop page. The conversation lives on the server; this browser keeps only its
// id, so it carries on after a refresh and shows the owner's reply when one comes.
export function SupportChat() {
  const { pathname } = useLocation();
  const { brand } = useBrand();
  const [on, setOn] = useState(false);
  const [ai, setAi] = useState("");
  const [open, setOpen] = useState(false);
  const [chat, setChat] = useState(null);
  const [sending, setSending] = useState("");
  const [error, setError] = useState("");
  const [input, setInput] = useState("");
  const [seen, setSeen] = useState(0);
  const end = useRef(null);
  const box = useRef(null);
  const messages = chat?.messages || [];
  const needs = chat?.needs || [];
  const fromOwner = messages.filter((m) => m.role === "owner").length;

  const load = useCallback(() => {
    const id = localStorage.getItem(KEY);
    if (!id || document.visibilityState === "hidden") return;
    const at = turn.now;
    // A chat the owner has deleted, or that is someone else's, starts afresh; anything else is tried again next time
    api.get(`/support/chat/${id}`).then((r) => at === turn.now && setChat(r.data)).catch((e) => {
      if (e.response?.status !== 404 || at !== turn.now) return;
      localStorage.removeItem(KEY);
      setChat(null);
    });
  }, []);

  useEffect(() => {
    api.get("/support").then((r) => { setOn(r.data.enabled); setAi(r.data.ai); }).catch(() => {});
    load();
    const start = (e) => {
      setOpen(true);
      load();
      if (e.detail) setInput(e.detail);
    };
    // Somebody signed in or out: nothing of the last person's chat stays on the screen
    const clear = () => {
      setChat(null);
      setOpen(false);
      setInput("");
      setSending("");
      setError("");
      setSeen(0);
    };
    window.addEventListener("ao-chat", start);
    window.addEventListener(FORGET, clear);
    window.addEventListener(RESUME, load);
    return () => {
      window.removeEventListener("ao-chat", start);
      window.removeEventListener(FORGET, clear);
      window.removeEventListener(RESUME, load);
    };
  }, [load]);

  // Look for the owner's reply: often while the chat is open, now and then while it's closed
  const started = Boolean(chat);
  useEffect(() => {
    if (!started) return undefined;
    const t = setInterval(load, open ? 8000 : 30000);
    return () => clearInterval(t);
  }, [started, open, load]);

  useEffect(() => {
    if (!open) return;
    setSeen(fromOwner);
    end.current?.scrollIntoView({ block: "end" });
  }, [open, messages.length, needs.length, sending, fromOwner]);
  // Replies read here don't also wait under the bell
  const lastReply = messages.filter((m) => m.role === "owner").pop()?.at;
  const id = chat?.id;
  useEffect(() => {
    if (!open || !lastReply) return;
    api.post("/notifications/read", { chat_ids: [id], upto: lastReply }).then(() => window.dispatchEvent(new CustomEvent(LOOK))).catch(() => {});
  }, [open, id, lastReply]);
  useEffect(() => {
    if (open) box.current?.focus();
  }, [open]);

  if (!on || pathname === "/" || HIDDEN.test(pathname)) return null;

  const send = async (text) => {
    if (!text.trim() || sending) return;
    const at = turn.now;
    setSending(text.trim());
    setInput("");
    setError("");
    try {
      const { data } = await api.post("/support/chat", { chat_id: localStorage.getItem(KEY), message: text.trim() });
      if (at !== turn.now) return;
      localStorage.setItem(KEY, data.id);
      setChat(data);
    } catch (e) {
      if (at !== turn.now) return;
      setInput(text);
      setError(errMsg(e));
    }
    setSending("");
  };

  if (!open) {
    const fresh = fromOwner > seen;
    return (
      <button onClick={() => setOpen(true)} data-glass className="no-print fixed bottom-5 right-4 sm:right-6 z-40 inline-flex items-center gap-2 rounded-full bg-ao-btn text-ao-btn-ink h-12 px-3.5 sm:px-5 text-[17px] font-bold shadow-lg" data-testid="chat-open">
        <MessageCircle className="h-5 w-5" /> {fresh ? "Our team replied" : <span className="max-sm:sr-only">Ask us</span>}
      </button>
    );
  }
  return (
    <section role="dialog" aria-label={`Chat with ${brand.name}`} onKeyDown={(e) => e.key === "Escape" && setOpen(false)} className="ao-panel boutique no-print fixed z-50 inset-x-0 bottom-0 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[400px] h-[85dvh] sm:h-[600px] sm:max-h-[85dvh] flex flex-col rounded-t-xl sm:rounded-xl border border-ao-line !bg-ao-page text-ao-ink shadow-2xl overflow-hidden" data-testid="chat-panel">
      <header className="flex items-start gap-3 px-5 py-4 border-b border-ao-line">
        <div className="flex-1">
          <h2 className="text-[20px] font-bold leading-tight">How can we help?</h2>
          <p className="text-[16px] text-ao-muted mt-1">You're chatting with our automatic assistant. It can pass a message to our support team.</p>
        </div>
        <button onClick={() => setOpen(false)} className="h-9 w-9 -mr-2 grid place-items-center rounded-full text-ao-muted hover:text-ao-ink" aria-label="Close chat" data-testid="chat-close"><X className="h-5 w-5" /></button>
      </header>
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {!messages.length && !sending && (
          <div>
            <p className="text-[17px]">Ask about a piece, your order or a craft. If we don't have what you want, tell us and we'll ask our support team.</p>
            <div className="mt-4 flex flex-col items-start gap-2">
              {STARTERS.map((s) => <button key={s} onClick={() => send(s)} className="rounded-full border border-ao-line px-4 py-2 text-[17px] text-ao-accent text-left hover:border-ao-accent" data-testid="chat-starter">{s}</button>)}
            </div>
          </div>
        )}
        <ol className="space-y-4" role="log" aria-live="polite" data-testid="chat-messages">
          {messages.map((m) => <Message key={m.id} m={m} close={() => setOpen(false)} />)}
          {sending && <Message m={{ role: "customer", text: sending }} />}
          {sending && <li className="text-[17px] text-ao-muted" data-testid="chat-typing">Writing a reply…</li>}
        </ol>
        {needs.length > 0 && !sending && <ContactForm id={chat.id} needs={needs} onDone={setChat} />}
        {chat?.waiting && !sending && !needs.length && messages[messages.length - 1]?.role === "customer" && <p className="mt-4 rounded-md bg-ao-sunk px-3 py-2 text-[16px] text-ao-muted" data-testid="chat-waiting">Our support team has your message. Their reply will appear here and in your notifications.</p>}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="border-t border-ao-line p-3">
        {error && <p className="px-1 pb-2 text-[16px] text-ao-alert" role="alert" data-testid="chat-error">{error}</p>}
        <div className="flex gap-2">
          <input ref={box} value={input} onChange={(e) => setInput(e.target.value)} maxLength={1000} placeholder="Write a message" aria-label="Your message" className="min-w-0 flex-1 h-11 rounded-md bg-ao-sunk border border-ao-line px-3 text-[17px] outline-none focus:border-ao-accent placeholder:text-ao-muted" data-testid="chat-input" />
          <button disabled={Boolean(sending) || !input.trim()} className="h-11 w-11 shrink-0 grid place-items-center rounded-md bg-ao-btn text-ao-btn-ink disabled:opacity-40" aria-label="Send" data-testid="chat-send"><Send className="h-5 w-5" /></button>
        </div>
        <p className="mt-2 px-1 text-[14px] text-ao-muted" data-testid="chat-notice">{ai && `Answers are written by AI (${ai}) and can be wrong. `}{ai === "Google Gemini" && "Google may use chats to improve its products. "}Please don't share passwords or card details here.</p>
      </form>
    </section>
  );
}
