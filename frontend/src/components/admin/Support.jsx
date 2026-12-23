import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Bot, Headphones, Pencil, Trash2, UserRound } from "lucide-react";
import { api, errMsg } from "@/lib/api";
import { threads } from "@/lib/threads";
import { PhotoField, Photos } from "@/components/site/RequestPhotos";
import { Switch } from "@/components/ui/switch";
import { useAdmins } from "@/components/admin/AdminAccounts";

const field = "w-full rounded-md border border-ao-line bg-ao-sunk px-3 text-[16px] text-ao-ink placeholder:text-ao-faint outline-none focus:border-ao-accent/70";
const label = "block text-[14px] text-ao-muted mb-1.5";
const when = (at) => new Date(at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
// Who is talking, told apart at a glance: each has a colour, a picture and a word. The colours are the
// same in every theme, with dark words on a light label, so they never blend into the page.
const SIDES = {
  customer: { name: "Customer", Icon: UserRound, chip: "border-[#B7791F] bg-[#FFDF8A] text-[#3B2600]", edge: "border-[#E0A526]" },
  assistant: { name: "Assistant", Icon: Bot, chip: "border-[#6B54C6] bg-[#DDD5FA] text-[#2B1B66]", edge: "border-[#8E78E0]" },
  owner: { name: "Support", Icon: Headphones, chip: "border-[#2F7D4F] bg-[#BFEBCF] text-[#0C3B20]", edge: "border-[#3FA468]" },
};

function Speaker({ role, by, at }) {
  const { name, Icon, chip } = SIDES[role];
  return (
    <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[14px] text-ao-muted">
      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[14px] font-bold ${chip}`} data-testid={`speaker-${role}`}><Icon className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden />{name}</span>
      <span>{by && `${by}, `}{when(at)}</span>
    </p>
  );
}
const DAY = 24 * 60 * 60 * 1000; // as on the server: how long a chat that isn't kept lasts
const BEFORE = "This guest asked before notifications were added, so answer them by email or phone.";

// Every chat and item request, looked up again every 25 seconds while the workspace is on screen.
export function useChats() {
  const [chats, setChats] = useState([]);
  const [requests, setRequests] = useState([]);
  const reload = useCallback(() => {
    if (document.visibilityState === "hidden") return;
    api.get("/admin/support/chats").then((r) => setChats(r.data)).catch(() => {});
    api.get("/admin/support/requests").then((r) => setRequests(r.data)).catch(() => {});
  }, []);
  useEffect(() => {
    reload();
    const t = setInterval(reload, 25000);
    return () => clearInterval(t);
  }, [reload]);
  const replace = (c) => setChats((all) => all.map((x) => (x.id === c.id ? c : x)));
  return { chats, requests, reload, replace };
}

const act = async (fn, ok) => {
  try {
    const r = await fn();
    if (ok) toast.success(ok);
    return r.data;
  } catch (e) {
    toast.error(errMsg(e));
    return null;
  }
};

// Whoever wrote: their name if they gave one, or else how they can be reached
const whoIs = (name, contact) => name || contact.email || contact.phone || "A customer";

function Contact({ email, phone, account }) {
  const link = "text-ao-accent underline underline-offset-4 break-all";
  return (
    <>
      {email && <a href={`mailto:${email}`} className={link}>{email}</a>}
      {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={link}>{phone}</a>}
      <span className="text-ao-muted">{account ? "Has an account" : "Guest"}</span>
    </>
  );
}

function Answer({ r, reload }) {
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState([]);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    if (await act(() => api.post(`/admin/support/requests/${r.id}/reply`, { text, photos }), "Sent. They'll see it in their notifications.")) {
      setText("");
      setPhotos([]);
      reload();
    }
    setBusy(false);
  };
  // A guest's request from before replies were shown on the shop: their browser never kept its id
  if (!r.user_id && !r.replies) return <p className="mt-2 text-[15px] text-ao-muted">{BEFORE}</p>;
  return (
    <form onSubmit={send} className="mt-3 max-w-[640px]">
      <label className={label} htmlFor={`answer-${r.id}`}>Your reply. It appears in their notifications on the shop{r.user_id ? "" : ", on the device they asked from"}.</label>
      <textarea id={`answer-${r.id}`} required rows={2} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} className={`${field} py-2`} data-testid={`request-reply-${r.id}`} />
      <div className="mt-2"><PhotoField id={`answer-${r.id}`} to="/upload" photos={photos} onChange={setPhotos} onBusy={setAdding} label="Add a sketch or photo" /></div>
      <button disabled={busy || adding || !text.trim()} className="bq-btn mt-3 !h-10" data-testid={`request-send-${r.id}`}>Send reply</button>
    </form>
  );
}

// What shoppers asked for from a category or state with nothing in it, and who each of them is
function Requests({ requests, reload }) {
  if (!requests.length) return <p className="text-ao-muted">No requests yet. When a shopper asks for something that isn't available, it appears here with their mobile number and email address.</p>;
  const url = (r) => `/admin/support/requests/${r.id}`;
  const mark = async (r) => {
    if (await act(() => api.patch(url(r), { done: !r.done }), r.done ? "Marked as waiting" : "Marked as answered")) reload();
  };
  const remove = async (r) => {
    if (window.confirm("Delete this request?") && (await act(() => api.delete(url(r)), "Request deleted"))) reload();
  };
  return (
    <ul data-testid="request-list">
      {requests.map((r) => (
        <li key={r.id} className="border-b border-ao-line py-4 text-[16px]" data-testid={`request-${r.id}`}>
          <p className="flex flex-wrap gap-x-3"><span className={`flex-1 min-w-[160px] break-words ${r.done ? "" : "font-bold"}`}>{whoIs(r.name, r)}</span><span className={r.done ? "text-ao-muted" : "text-ao-alert"}>{r.done ? "Answered" : "Waiting for you"}</span><span className="text-ao-muted">{when(r.at)}</span></p>
          <p className="mt-1 flex flex-wrap gap-x-4"><Contact email={r.email} phone={r.phone} account={r.user_id} /></p>
          {r.kind === "custom" && <p className="mt-2 text-[16px] font-bold text-ao-accent">Custom made</p>}
          {(r.category || r.state) && <p className="mt-2 text-[15px] text-ao-muted">Looking in {looking(r)}</p>}
          <p className="mt-2 whitespace-pre-line break-words">{r.message}</p>
          <Photos list={r.photos} />
          {!r.emailed && <p className="mt-2 text-[15px] text-ao-alert">This one couldn't be emailed to your support address.</p>}
          {r.replies?.map((x) => (
            <div key={x.id} className={`mt-3 border-l-4 pl-3 ${SIDES[x.role || "owner"].edge}`}>
              <Speaker role={x.role || "owner"} by={x.by} at={x.at} />
              <p className="mt-1 whitespace-pre-line break-words">{x.text}</p>
              <Photos list={x.photos} />
            </div>
          ))}
          <Answer r={r} reload={reload} />
          <p className="mt-2 flex gap-5 text-[15px]">
            <button onClick={() => mark(r)} className="text-ao-accent underline underline-offset-4" data-testid={`request-done-${r.id}`}>{r.done ? "Mark as waiting" : "Mark as answered"}</button>
            <button onClick={() => remove(r)} className="text-ao-muted hover:text-ao-alert" data-testid={`request-delete-${r.id}`}>Delete</button>
          </p>
        </li>
      ))}
    </ul>
  );
}

const looking = (r) => [r.category.replaceAll(" > ", " › "), r.state].filter(Boolean).join(", ");
const titleOf = (i) => (i.kind === "chat" ? "Chat" : [i.kind_of === "custom" ? "Custom order" : "Item request", looking(i)].filter(Boolean).join(": "));

// One chat or item request, inside its customer's thread
function Conversation({ item, reload, replace, removed }) {
  const chat = item.kind === "chat";
  const url = `/admin/support/${chat ? "chats" : "requests"}/${item.id}`;
  const done = async () => {
    const r = await act(() => (chat ? api.post(`${url}/done`) : api.patch(url, { done: true })), "Marked as answered");
    if (r) chat ? replace(r) : reload();
  };
  const keep = async (on) => {
    const r = await act(() => api.post(`${url}/keep`, { keep: on }), on ? "This chat will be kept" : "This chat will be deleted a day after its last message");
    if (r) replace(r);
  };
  const remove = async () => {
    if (!window.confirm(`Delete this ${chat ? "chat" : "request"}? The customer won't be able to see it any more either.`)) return;
    if (await act(() => api.delete(url), chat ? "Chat deleted" : "Request deleted")) {
      reload();
      removed(item.id);
    }
  };
  return (
    <section className="mt-6 border-t border-ao-line pt-5" data-testid={`conversation-${item.id}`}>
      <h3 className="flex flex-wrap gap-x-3 text-[16px]"><span className="flex-1 font-bold">{titleOf(item)}</span>{item.waiting && <span className="text-ao-alert">Waiting for an answer</span>}</h3>
      {chat && item.summary && <div className="mt-3 rounded-md bg-ao-hilite px-4 py-3 text-[16px] whitespace-pre-line" data-testid="support-summary"><p className="font-bold">Summary</p>{item.summary}</div>}
      <ol className="mt-4 space-y-4">
        {item.messages.map((m) => (
          <li key={m.id} className={`border-l-4 pl-3.5 text-[16px] ${SIDES[m.role].edge}`}><Speaker role={m.role} by={m.by} at={m.at} /><p className="mt-1 whitespace-pre-line break-words">{m.text}</p><Photos list={m.photos} /></li>
        ))}
      </ol>
      {!item.canReply && <p className="mt-3 text-[15px] text-ao-muted">{BEFORE}</p>}
      {chat && (
        <div className="mt-4">
          <label className="inline-flex cursor-pointer items-center gap-3 text-[16px]"><Switch checked={Boolean(item.keep)} onCheckedChange={keep} data-testid={`support-keep-${item.id}`} /> Keep chat</label>
          <p className="mt-1 text-[15px] text-ao-muted" data-testid={`support-until-${item.id}`}>{item.keep ? "This chat stays until you delete it." : `This chat is deleted on ${when(new Date(new Date(item.at).getTime() + DAY))}, unless someone writes in it again or you keep it.`}</p>
        </div>
      )}
      <p className="mt-3 flex gap-5 text-[15px]">
        {item.waiting && <button onClick={done} className="text-ao-accent underline underline-offset-4" data-testid={`support-done-${item.id}`}>Mark as answered</button>}
        <button onClick={remove} className="text-ao-muted hover:text-ao-alert" data-testid={`support-delete-${item.id}`}>Delete</button>
      </p>
    </section>
  );
}

// Everything one customer wrote, how to reach them, and one box to answer in
function Thread({ thread, selected, replace, reload, show }) {
  const open = thread.items.filter((i) => i.canReply);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  // Opened from an email, it answers what the email was about; otherwise whatever is waiting
  const [about, setAbout] = useState(() => (open.find((i) => i.id === selected && i.waiting) || open.find((i) => i.waiting) || open[0])?.id);
  const to = open.find((i) => i.id === about) || open[0];
  const unread = thread.items.filter((i) => i.unread).map((i) => i.id).join(" ");
  useEffect(() => {
    if (unread) unread.split(" ").forEach((id) => api.post(`/admin/support/chats/${id}/read`).then((r) => replace(r.data)).catch(() => {}));
  }, [unread]); // eslint-disable-line react-hooks/exhaustive-deps

  // The rest of the thread stays open, unless that was all of it
  const removed = (id) => show(thread.items.find((i) => i.id !== id)?.id);
  const reply = async (e) => {
    e.preventDefault();
    setBusy(true);
    const chat = to.kind === "chat";
    const r = await act(() => api.post(`/admin/support/${chat ? "chats" : "requests"}/${to.id}/reply`, { text }), chat ? "Sent. They'll see it in the chat and their notifications." : "Sent. They'll see it in their notifications.");
    if (r) {
      chat ? replace(r) : reload();
      setText("");
    }
    setBusy(false);
  };
  return (
    <div data-testid="support-chat">
      <button onClick={() => show()} className="text-[15px] text-ao-muted hover:text-ao-ink">Back to all customers</button>
      <h2 className="font-display text-[26px] mt-3">{whoIs(thread.name, thread.contact)}</h2>
      <p className="mt-1 text-[16px] flex flex-wrap gap-x-4" data-testid="support-contact">
        <Contact {...thread.contact} account={thread.account} />
        {!thread.contact.email && !thread.contact.phone && <span className="text-ao-muted">No contact details. You can only reach them here.</span>}
      </p>
      {[...thread.items].reverse().map((i) => <Conversation key={i.id} item={i} replace={replace} reload={reload} removed={removed} />)}
      {to && (
        <form onSubmit={reply} className="mt-8 border-t border-ao-line pt-5">
          {open.length > 1 && (
            <div className="mb-4">
              <label className={label} htmlFor="support-about">Replying to</label>
              <select id="support-about" value={to.id} onChange={(e) => setAbout(e.target.value)} className={`${field} h-10`} data-testid="support-about">
                {open.map((i) => <option key={i.id} value={i.id}>{`${titleOf(i)}, ${when(i.at)}`}</option>)}
              </select>
            </div>
          )}
          <label className={label} htmlFor="support-reply">Your reply. It appears in their notifications on the shop{to.user_id ? "" : ", on the device they wrote from"}.{to.kind === "chat" && " The assistant stays quiet for 10 minutes after you write."}</label>
          <textarea id="support-reply" required rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} className={`${field} py-2`} data-testid="support-reply" />
          <button disabled={busy || !text.trim()} className="bq-btn mt-3" data-testid="support-send">Send reply</button>
        </form>
      )}
    </div>
  );
}

function Customers({ chats, requests, replace, reload, selected, go }) {
  const all = threads(chats, requests);
  const thread = all.find((t) => t.items.some((i) => i.id === selected));
  if (thread) return <Thread key={thread.key} thread={thread} selected={selected} replace={replace} reload={reload} show={(id) => go("support", id ? { chat: id } : {})} />;
  if (!all.length) return <p className="text-ao-muted">No chats yet. When a customer writes on the shop, it appears here.</p>;
  return (
    <>
    <p className="mb-4 max-w-[70ch] text-[16px] text-ao-muted" data-testid="support-life">Chats are deleted one day after their last message. Open one and turn on "Keep chat" to keep it. Special requests are never deleted by themselves.</p>
    <ul data-testid="support-list">
      {all.map((t) => {
        const top = t.items.find((i) => i.waiting) || t.items[0];
        return (
          <li key={t.key} className="border-b border-ao-line">
            <button onClick={() => go("support", { chat: top.id })} className="w-full text-left py-3.5 hover:bg-ao-ink/[0.03]" data-testid={`support-row-${top.id}`}>
              <span className="flex gap-3 text-[16px]"><span className={`flex-1 truncate ${t.unread ? "font-bold" : ""}`}>{whoIs(t.name, t.contact)}{t.items.length > 1 && <span className="font-normal text-ao-muted"> ({t.items.length} conversations)</span>}</span>{t.items.some((i) => i.keep) && <span className="text-ao-muted" data-testid={`support-kept-${top.id}`}>Kept</span>}{t.waiting && <span className="text-ao-alert">Waiting for you</span>}<span className="text-ao-muted">{when(t.at)}</span></span>
              <span className="block mt-0.5 text-[15px] truncate">{[t.name && t.contact.email, (t.name || t.contact.email) && t.contact.phone, t.account ? "Has an account" : "Guest"].filter(Boolean).join(", ")}</span>
              <span className="block mt-0.5 text-[15px] text-ao-muted truncate">{(top.waiting && top.summary) || top.messages[top.messages.length - 1].text}</span>
            </button>
          </li>
        );
      })}
    </ul>
    </>
  );
}

const BLANK = { question: "", answer: "" };

function Entry({ value, save, cancel, id }) {
  const [f, setF] = useState(value);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    if (await save(f)) setF(BLANK);
    setBusy(false);
  };
  return (
    <form onSubmit={submit} className="py-4 space-y-3 max-w-[640px]" data-testid={id}>
      <div><label className={label} htmlFor={`${id}-q`}>Question</label><input id={`${id}-q`} required minLength={3} maxLength={300} value={f.question} onChange={(e) => setF({ ...f, question: e.target.value })} className={`${field} h-10`} /></div>
      <div><label className={label} htmlFor={`${id}-a`}>Answer</label><textarea id={`${id}-a`} required rows={3} maxLength={3000} value={f.answer} onChange={(e) => setF({ ...f, answer: e.target.value })} className={`${field} py-2`} /></div>
      <div className="flex gap-3"><button disabled={busy} className="bq-btn" data-testid={`${id}-save`}>Save answer</button>{cancel && <button type="button" onClick={cancel} className="bq-ghost">Cancel</button>}</div>
    </form>
  );
}

// What the assistant knows, and what it was asked and couldn't answer. Each answer the owner adds
// is used from the next message on.
function Knowledge() {
  const [list, setList] = useState(null);
  const [asked, setAsked] = useState([]);
  const [editing, setEditing] = useState("");
  const reload = () => {
    api.get("/admin/knowledge").then((r) => setList(r.data)).catch((e) => toast.error(errMsg(e)));
    api.get("/admin/support/questions").then((r) => setAsked(r.data)).catch(() => {});
  };
  useEffect(reload, []);
  const run = async (fn, ok) => {
    const r = await act(fn, ok);
    if (r) {
      setEditing("");
      reload();
    }
    return r;
  };
  return (
    <div data-testid="knowledge">
      {asked.length > 0 && (
        <section className="mb-12">
          <h2 className="font-display text-[26px]">Questions it couldn't answer</h2>
          <p className="text-[16px] text-ao-muted mt-1">Answer one and the assistant knows it from then on.</p>
          <ul className="mt-3">
            {asked.map((q) => (
              <li key={q.id} className="border-b border-ao-line py-3" data-testid={`asked-${q.id}`}>
                <div className="flex items-center gap-4 text-[16px]">
                  <span className="flex-1">{q.question}{q.count > 1 && <span className="text-ao-muted">, asked {q.count} times</span>}</span>
                  <button onClick={() => setEditing(q.id)} className="text-ao-accent underline underline-offset-4" data-testid={`answer-${q.id}`}>Answer</button>
                  <button onClick={() => run(() => api.delete(`/admin/support/questions/${q.id}`), "Dismissed")} className="text-ao-muted hover:text-ao-ink" data-testid={`dismiss-${q.id}`}>Dismiss</button>
                </div>
                {editing === q.id && <Entry id="answer-form" value={{ question: q.question, answer: "" }} cancel={() => setEditing("")} save={(f) => run(() => api.post("/admin/knowledge", { ...f, question_id: q.id }), "Saved. The assistant knows this now.")} />}
              </li>
            ))}
          </ul>
        </section>
      )}
      <h2 className="font-display text-[26px]">What it knows</h2>
      <p className="text-[16px] text-ao-muted mt-1 max-w-[64ch]">It also sees every piece on sale, with its price and stock. Add your delivery times and return policy here: it won't guess them.</p>
      <Entry id="knowledge-form" value={BLANK} save={(f) => run(() => api.post("/admin/knowledge", f), "Saved. The assistant knows this now.")} />
      {list === null && <p className="text-ao-muted">Loading…</p>}
      <ul className="mt-4 border-t border-ao-line">
        {list?.map((k) => (
          <li key={k.id} className="border-b border-ao-line py-3.5" data-testid={`knowledge-${k.id}`}>
            {editing === k.id ? <Entry id="edit-form" value={{ question: k.question, answer: k.answer }} cancel={() => setEditing("")} save={(f) => run(() => api.patch(`/admin/knowledge/${k.id}`, f), "Saved")} /> : (
              <div className="flex gap-3 text-[16px]">
                <div className="flex-1 min-w-0"><p className="font-bold">{k.question}</p><p className="mt-1 text-ao-ink-2 whitespace-pre-line max-w-[72ch]">{k.answer}</p></div>
                <button onClick={() => setEditing(k.id)} className="self-start p-2 text-ao-muted hover:text-ao-accent" aria-label={`Edit ${k.question}`} data-testid={`edit-${k.id}`}><Pencil className="h-4 w-4" /></button>
                <button onClick={() => window.confirm(`Delete "${k.question}"?`) && run(() => api.delete(`/admin/knowledge/${k.id}`), "Deleted")} className="self-start p-2 text-ao-muted hover:text-ao-alert" aria-label={`Delete ${k.question}`} data-testid={`delete-${k.id}`}><Trash2 className="h-4 w-4" /></button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Settings() {
  const { me, main } = useAdmins();
  const [s, setS] = useState(null);
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  const show = (d) => {
    setS(d);
    setF({ enabled: d.enabled, notify_email: d.notify_email, api_key: "" });
  };
  useEffect(() => {
    api.get("/admin/support/settings").then((r) => show(r.data)).catch((e) => toast.error(errMsg(e)));
  }, []);
  if (!f) return <p className="text-ao-muted">Loading…</p>;
  const save = async (body, ok) => {
    setBusy(true);
    const d = await act(() => api.put("/admin/support/settings", body), ok);
    if (d) show(d);
    setBusy(false);
  };
  const locked = Boolean(me) && !main;
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(f, "Saved"); }} className="max-w-[560px]" data-testid="support-settings">
      {locked && <p className="mb-5 text-[16px] text-ao-muted">Only the main admin can change these.</p>}
      <fieldset disabled={locked || busy} className="space-y-6">
        <label className="flex items-center gap-3 text-[16px]"><input type="checkbox" checked={f.enabled} onChange={(e) => setF({ ...f, enabled: e.target.checked })} className="h-4 w-4" data-testid="support-enabled" /> Show the chat on the shop</label>
        <div>
          <label className={label} htmlFor="s-key">AI key, from Google Gemini or Claude</label>
          <input id="s-key" type="password" autoComplete="off" disabled={s.key_from_server} value={f.api_key} onChange={(e) => setF({ ...f, api_key: e.target.value })} placeholder={s.ai ? `Saved, ends ${s.key_last4}` : "Paste your key"} className={`${field} h-10`} data-testid="support-key" />
          <p className="text-[15px] text-ao-muted mt-1.5" data-testid="support-ai">
            {s.ai ? `AI is on, with ${s.ai_name}${s.key_from_server ? ", using the key set on the server" : ""}.` : "AI is off. Until you add a key, the assistant only matches words against its saved answers and your items."}
          </p>
          {!s.ai && (
            <div className="mt-4 rounded-md border border-ao-line bg-ao-raised px-4 py-3.5 text-[15px] text-ao-ink-2" data-testid="gemini-steps">
              <p className="font-bold text-ao-ink">Turn AI on for free, with Google Gemini</p>
              <ol className="mt-2 list-decimal pl-5 space-y-1">
                <li>Open <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="link-gold">Google AI Studio</a> and sign in with a Google account.</li>
                <li>Choose Create API key, then copy it. No card is needed.</li>
                <li>Paste it above and choose Save.</li>
              </ol>
              <p className="mt-2 text-ao-muted">It answers a limited number of messages a day. After that, the assistant goes back to matching words until the next day. A Claude key from platform.claude.com works too, but is paid.</p>
            </div>
          )}
          {s.ai_name === "Google Gemini" && <p className="text-[15px] text-ao-muted mt-1.5" data-testid="gemini-note">On the free plan, Google may read chats and use them to improve its products. The shop removes email addresses and phone numbers first, but not what customers write about themselves. Your privacy policy needs to name Google Gemini and say this.</p>}
          {s.ai && !s.key_from_server && <button type="button" onClick={() => save({ ...f, api_key: "", remove_key: true }, "Key removed. AI is off.")} className="mt-1 text-[15px] text-ao-alert underline underline-offset-4" data-testid="support-remove-key">Remove the key</button>}
        </div>
        <div>
          <label className={label} htmlFor="s-mail">Email customers' questions to</label>
          <input id="s-mail" type="email" value={f.notify_email} onChange={(e) => setF({ ...f, notify_email: e.target.value })} placeholder={s.default_email} className={`${field} h-10`} data-testid="support-email" />
          <p className={`text-[15px] mt-1.5 ${s.email_ready ? "text-ao-muted" : "text-ao-alert"}`} data-testid="support-email-state">
            {s.email_ready ? "Each question the assistant can't answer is emailed here straight away, with the customer's contact details. Guests are asked for an email address and a phone number first." : "Email isn't set up on the server yet, so questions only appear here. Add the SMTP settings listed in the README."}
          </p>
        </div>
        <button className="bq-btn min-w-[120px] disabled:opacity-50" data-testid="support-save">{busy ? "Saving…" : "Save"}</button>
      </fieldset>
    </form>
  );
}

const TABS = [["chats", "Customers"], ["requests", "Special requests"], ["knowledge", "Knowledge"], ["settings", "Settings"]];

export function Support({ chats, requests, replace, reload, tab, selected, go }) {
  const on = TABS.some(([k]) => k === tab) ? tab : "chats";
  return (
    <div data-testid="support">
      <h1 className="font-display text-[40px] leading-none">Customer chat</h1>
      <nav className="mt-6 mb-8 flex gap-6 overflow-x-auto whitespace-nowrap border-b border-ao-line" aria-label="Customer chat">
        {TABS.map(([k, l]) => <button key={k} onClick={() => go("support", k === "chats" ? {} : { tab: k })} aria-current={on === k ? "page" : undefined} className={`-mb-px pb-2.5 text-[16px] border-b-2 ${on === k ? "border-ao-accent text-ao-accent" : "border-transparent text-ao-muted hover:text-ao-ink"}`} data-testid={`support-tab-${k}`}>{l}</button>)}
      </nav>
      {on === "chats" && <Customers chats={chats} requests={requests} replace={replace} reload={reload} selected={selected} go={go} />}
      {on === "requests" && <Requests requests={requests} reload={reload} />}
      {on === "knowledge" && <Knowledge />}
      {on === "settings" && <Settings />}
    </div>
  );
}
