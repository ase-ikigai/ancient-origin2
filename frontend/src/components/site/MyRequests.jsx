import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { PhotoField, Photos } from "@/components/site/RequestPhotos";
import { api, errMsg, fmtDate } from "@/lib/api";
import { asked, FORGET, LOOK, turn } from "@/lib/notices";

const EVERY = 20000;

// One request and the discussion about it, both sides able to add pictures
function Talk({ r, open, toggle, replace }) {
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState([]);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [problem, setProblem] = useState("");
  const replies = r.messages.filter((m) => m.role === "owner");
  const last = replies[replies.length - 1]?.at;
  // Read here, a reply doesn't also wait under the bell
  useEffect(() => {
    if (open && last) api.post("/notifications/read", { request_ids: [r.id], upto: last }).then(() => window.dispatchEvent(new CustomEvent(LOOK))).catch(() => {});
  }, [open, last, r.id]);
  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    setProblem("");
    try {
      replace((await api.post(`/requests/${r.id}/messages`, { text, photos })).data);
      setText("");
      setPhotos([]);
    } catch (err) {
      setProblem(errMsg(err));
    }
    setBusy(false);
  };
  return (
    <li className="border-b border-ao-line" data-testid={`my-request-${r.id}`}>
      <button onClick={toggle} aria-expanded={open} className="flex w-full items-start gap-3 py-4 text-left">
        <span className="min-w-0 flex-1">
          <span className="block break-words text-[19px] font-bold text-ao-ink">{r.title}</span>
          <span className="mt-0.5 block text-[16px] text-ao-muted">{r.kind === "custom" ? "Custom made" : "Item request"}, {fmtDate(r.at)}. {replies.length ? "Our team has replied." : "Waiting for our team."}</span>
        </span>
        <ChevronDown aria-hidden className={`mt-1 h-5 w-5 shrink-0 text-ao-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="pb-7">
          <ol className="space-y-5">
            {r.messages.map((m) => (
              <li key={m.id} className={m.role === "owner" ? "border-l-2 border-ao-accent pl-4" : ""}>
                <p className="text-[15px] text-ao-muted">{m.role === "owner" ? "Our team" : "You"}, {fmtDate(m.at)}</p>
                <p className="mt-0.5 whitespace-pre-line break-words text-[17px] leading-relaxed text-ao-ink">{m.text}</p>
                <Photos list={m.photos} />
              </li>
            ))}
          </ol>
          <form onSubmit={send} className="mt-6 space-y-3">
            <label htmlFor={`say-${r.id}`} className="field-label !mb-2">Add to this, or answer our team</label>
            <textarea id={`say-${r.id}`} required rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} className="field" data-testid={`say-${r.id}`} />
            <PhotoField id={`say-${r.id}`} photos={photos} onChange={setPhotos} onBusy={setAdding} />
            {problem && <p className="text-[16px] text-ao-alert" role="alert">{problem}</p>}
            <button disabled={busy || adding || !text.trim()} className="bq-btn" data-testid={`say-send-${r.id}`}>{busy ? "Sending…" : "Send message"}</button>
          </form>
        </div>
      )}
    </li>
  );
}

// What this shopper has asked for. `chosen` is the one they came to see, from a notification;
// `version` changes when they've just sent another.
export function MyRequests({ chosen, version }) {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(chosen);
  const root = useRef(null);
  const known = user !== null;
  const who = user ? user.id : "";
  const load = useCallback(() => {
    const { request_ids } = asked();
    if (!known || document.visibilityState === "hidden") return;
    if (!who && !request_ids.length) return setList([]);
    const at = turn.now;
    api.post("/requests/mine", { request_ids }).then((r) => at === turn.now && setList(r.data)).catch(() => {});
  }, [known, who]);
  useEffect(() => {
    load();
    const t = setInterval(load, EVERY);
    const clear = () => setList([]);
    window.addEventListener(FORGET, clear);
    return () => {
      clearInterval(t);
      window.removeEventListener(FORGET, clear);
    };
  }, [load, version]);
  useEffect(() => setOpen(chosen), [chosen]);
  const there = list.some((r) => r.id === chosen);
  useEffect(() => {
    if (there) root.current.scrollIntoView({ block: "start" });
  }, [there, chosen]);

  if (!list.length) return null;
  return (
    <section ref={root} className="mt-16 scroll-mt-40" data-testid="my-requests">
      <h2 className="font-display text-[32px] text-ao-ink">Your requests</h2>
      <ul className="mt-3 border-t border-ao-line">
        {list.map((r) => <Talk key={r.id} r={r} open={open === r.id} toggle={() => setOpen(open === r.id ? null : r.id)} replace={(x) => setList((all) => all.map((y) => (y.id === x.id ? x : y)))} />)}
      </ul>
    </section>
  );
}
