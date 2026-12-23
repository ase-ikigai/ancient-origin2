import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bell, X } from "lucide-react";
import { Delivery, PostwomanFace } from "@/components/site/Postwoman";
import { SPRING } from "@/lib/motion";
import { useAuth } from "@/context/AuthContext";
import { asked, CHAT_KEY, FORGET, LOOK, OPEN, turn } from "@/lib/notices";
import { api, fmtDate, inr } from "@/lib/api";

const EVERY = 30000;

// For an admin: somebody has ordered something
function OrderPlaced({ n, fresh, close }) {
  return (
    <li className={`border-t border-ao-line px-5 py-4 ${fresh ? "bg-ao-ink/10" : ""}`} data-testid={`notification-${n.id}`}>
      <p className="flex justify-between gap-3 text-[16px] font-bold"><span className="min-w-0 break-words">{n.who} placed an order{fresh && <span className="ml-2 font-semibold text-ao-accent">New</span>}</span><span className="tabular-nums">{inr(n.total)}</span></p>
      <p className="mt-1 text-[17px] leading-relaxed line-clamp-2 break-words">{n.text}</p>
      <p className="mt-2 flex justify-between gap-4 text-[15px] text-ao-ink-2">
        {fmtDate(n.at)}
        <Link to={`/admin?view=orders&order=${n.source}`} onClick={close} className="text-ao-accent underline underline-offset-4" data-testid={`notification-order-${n.id}`}>Open {n.about}</Link>
      </p>
    </li>
  );
}

// The bell in the header and the box under it: the support team's replies to what this shopper asked,
// in the chat or as a request, and for an admin the orders placed too. Prema brings them: pressing the
// bell shows her posting them first (Postwoman.jsx), unless less motion is preferred. Opening the box
// marks them read; the ones that were new stay marked until it is closed.
export function Notifications({ className }) {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [coming, setComing] = useState(false); // Prema is on her way with them
  const still = useReducedMotion();
  const [fresh, setFresh] = useState([]);
  const root = useRef(null);
  const known = user !== null;
  const who = user ? user.id : "";
  const admin = Boolean(user) && user.role === "admin";

  const look = useCallback(() => {
    const mine = asked();
    if (!known || document.visibilityState === "hidden") return;
    if (!who && !mine.chat_ids.length && !mine.request_ids.length) {
      setList([]);
      return;
    }
    const at = turn.now;
    api.post("/notifications", mine).then((r) => at === turn.now && setList(r.data)).catch(() => {});
  }, [known, who]);

  const ring = useCallback(() => (still ? setOpen(true) : setComing(true)), [still]);
  const arrived = () => {
    setComing(false);
    setOpen(true);
  };

  useEffect(() => {
    look();
    const t = setInterval(look, EVERY);
    const clear = () => setList([]);
    window.addEventListener(FORGET, clear);
    window.addEventListener(LOOK, look);
    window.addEventListener(OPEN, ring);
    return () => {
      clearInterval(t);
      window.removeEventListener(FORGET, clear);
      window.removeEventListener(LOOK, look);
      window.removeEventListener(OPEN, ring);
    };
  }, [look, ring]);

  const unread = list.filter((n) => !n.read);
  useEffect(() => {
    if (!open || !unread.length) return;
    const from = (kind) => [...new Set(unread.filter((n) => n.kind === kind).map((n) => n.source))];
    setFresh((ids) => [...ids, ...unread.map((n) => n.id)]);
    setList((all) => all.map((n) => ({ ...n, read: true })));
    api.post("/notifications/read", { chat_ids: from("chat"), request_ids: from("request"), upto: unread[0].at, ...(from("order").length ? { orders: true } : {}) }).catch(() => {});
  }, [open, unread]);

  useEffect(() => {
    if (!open) {
      setFresh([]);
      return undefined;
    }
    const away = (e) => !root.current.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const toChat = (n) => {
    // The same conversation, even if it was started on another device
    localStorage.setItem(CHAT_KEY, n.source);
    setOpen(false);
    window.dispatchEvent(new CustomEvent("ao-chat"));
  };

  return (
    <div ref={root} className="sm:relative">
      <button onClick={() => (open ? setOpen(false) : ring())} className={className} aria-expanded={open} aria-label={unread.length ? `Notifications, ${unread.length} new` : "Notifications"} data-testid="nav-notifications">
        <Bell className="h-[22px] w-[22px]" strokeWidth={1.6} />
        {unread.length > 0 && <span className="absolute top-0.5 right-0 h-4 min-w-4 px-1 rounded-full bg-ao-btn text-[12px] font-bold text-ao-btn-ink grid place-items-center" data-testid="notifications-count">{unread.length}</span>}
      </button>
      {coming && <Delivery onDone={arrived} />}
      <AnimatePresence>
      {open && (
        <motion.section key="box" initial={still ? false : { opacity: 0, scale: 0.86, y: -10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.16 } }} transition={SPRING} role="dialog" aria-label="Notifications" className="ao-surface absolute z-50 top-full mt-2 inset-x-3 sm:inset-x-auto sm:right-0 sm:w-[400px] max-h-[70dvh] origin-top sm:origin-top-right overflow-y-auto rounded-[20px] border border-ao-line-strong shadow-2xl text-ao-ink" data-testid="notifications-box">
          <header className="flex items-center gap-3 px-5 pt-4 pb-3">
            <PostwomanFace className="h-14 w-14 shrink-0 rounded-full bg-[#FBE3BD]" />
            <h2 className="flex-1 text-[26px] leading-none">Notifications</h2>
            <button onClick={() => setOpen(false)} className="h-9 w-9 -mr-2 grid place-items-center rounded-full text-ao-muted hover:text-ao-ink" aria-label="Close notifications"><X className="h-5 w-5" /></button>
          </header>
          {!list.length && <p className="px-5 pb-6 text-[17px] text-ao-muted">{admin ? "No notifications yet. When somebody places an order, you'll read it here." : "No notifications yet. When our support team replies to a question or request, you'll read it here."}</p>}
          <ul>
            {list.map((n) => n.kind === "order" ? <OrderPlaced key={n.id} n={n} fresh={fresh.includes(n.id)} close={() => setOpen(false)} /> : (
              <li key={n.id} className={`border-t border-ao-line px-5 py-4 ${fresh.includes(n.id) ? "bg-ao-ink/10" : ""}`} data-testid={`notification-${n.id}`}>
                <p className="text-[16px] font-bold">Our support team replied{fresh.includes(n.id) && <span className="ml-2 font-semibold text-ao-accent">New</span>}</p>
                <p className="mt-0.5 text-[15px] text-ao-ink-2 line-clamp-2 break-words">You asked: {n.about}</p>
                <p className="mt-2 text-[17px] leading-relaxed whitespace-pre-line break-words">{n.text}</p>
                <p className="mt-2 flex justify-between gap-4 text-[15px] text-ao-ink-2">
                  {fmtDate(n.at)}
                  {n.kind === "chat" && <button onClick={() => toChat(n)} className="text-ao-accent underline underline-offset-4" data-testid={`notification-chat-${n.id}`}>Continue the chat</button>}
                  {n.kind === "request" && <Link to={`/special-requests?request=${n.source}`} onClick={() => setOpen(false)} className="text-ao-accent underline underline-offset-4" data-testid={`notification-request-${n.id}`}>Reply or discuss</Link>}
                </p>
              </li>
            ))}
          </ul>
        </motion.section>
      )}
      </AnimatePresence>
    </div>
  );
}
