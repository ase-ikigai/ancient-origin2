import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Pencil, Trash2 } from "lucide-react";
import { api, errMsg } from "@/lib/api";
import { useAdmins } from "@/components/admin/AdminAccounts";

const field = "w-full rounded-md border border-ao-line bg-ao-sunk px-3 text-[16px] text-ao-ink placeholder:text-ao-faint outline-none focus:border-ao-accent/70";
const label = "block text-[14px] text-ao-muted mb-1.5";
const when = (at) => new Date(at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const NAMES = { customer: "Customer", owner: "You", assistant: "Assistant" };

// Every chat, looked up again every 25 seconds. While the workspace is on screen this also tells
// the shop the owner is here, so a waiting customer isn't sent to email straight away.
export function useChats() {
  const [chats, setChats] = useState([]);
  const reload = useCallback(() => {
    if (document.visibilityState === "hidden") return;
    api.get("/admin/support/chats", { params: { here: true } }).then((r) => setChats(r.data)).catch(() => {});
  }, []);
  useEffect(() => {
    reload();
    const t = setInterval(reload, 25000);
    return () => clearInterval(t);
  }, [reload]);
  const replace = (c) => setChats((all) => all.map((x) => (x.id === c.id ? c : x)));
  return { chats, reload, replace };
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

function Chat({ chat, replace, reload, back }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const url = `/admin/support/chats/${chat.id}`;
  useEffect(() => {
    if (chat.unread) api.post(`${url}/read`).then((r) => replace(r.data)).catch(() => {});
  }, [chat.unread]); // eslint-disable-line react-hooks/exhaustive-deps

  const reply = async (e) => {
    e.preventDefault();
    setBusy(true);
    const c = await act(() => api.post(`${url}/reply`, { text }), "Sent. They'll see it in the chat.");
    if (c) {
      replace(c);
      setText("");
    }
    setBusy(false);
  };
  const done = async () => {
    const c = await act(() => api.post(`${url}/done`), "Marked as answered");
    if (c) replace(c);
  };
  const remove = async () => {
    if (!window.confirm("Delete this chat? The customer won't be able to see it any more either.")) return;
    if (await act(() => api.delete(url), "Chat deleted")) {
      reload();
      back();
    }
  };
  return (
    <div data-testid="support-chat">
      <button onClick={back} className="text-[15px] text-ao-muted hover:text-ao-ink">Back to all chats</button>
      <h2 className="font-display text-[26px] mt-3">{chat.name || "A customer"}</h2>
      <p className="mt-1 text-[16px] flex flex-wrap gap-x-4">
        {chat.contact.email && <a href={`mailto:${chat.contact.email}`} className="text-ao-accent underline underline-offset-4">{chat.contact.email}</a>}
        {chat.contact.phone && <a href={`tel:${chat.contact.phone.replace(/[^\d+]/g, "")}`} className="text-ao-accent underline underline-offset-4">{chat.contact.phone}</a>}
        {!chat.contact.email && !chat.contact.phone && <span className="text-ao-muted">No contact details yet. You can only reach them in this chat.</span>}
      </p>
      {chat.summary && <div className="mt-5 rounded-md bg-ao-hilite px-4 py-3 text-[16px] whitespace-pre-line" data-testid="support-summary"><p className="font-bold">Summary</p>{chat.summary}</div>}
      <ol className="mt-5 space-y-4">
        {chat.messages.map((m) => (
          <li key={m.id} className="text-[16px]"><p className="text-[14px] text-ao-muted">{NAMES[m.role]}, {when(m.at)}</p><p className="whitespace-pre-line break-words">{m.text}</p></li>
        ))}
      </ol>
      <form onSubmit={reply} className="mt-6">
        <label className={label} htmlFor="support-reply">Your reply. The assistant stays quiet for 10 minutes after you write.</label>
        <textarea id="support-reply" required rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} className={`${field} py-2`} data-testid="support-reply" />
        <div className="mt-3 flex flex-wrap gap-3">
          <button disabled={busy || !text.trim()} className="bq-btn" data-testid="support-send">Send reply</button>
          {chat.waiting && <button type="button" onClick={done} className="bq-ghost" data-testid="support-done">Mark as answered</button>}
          <button type="button" onClick={remove} className="px-3 text-[15px] text-ao-muted hover:text-ao-alert" data-testid="support-delete">Delete chat</button>
        </div>
      </form>
    </div>
  );
}

function Chats({ chats, replace, reload, selected, go }) {
  const chat = chats.find((c) => c.id === selected);
  if (chat) return <Chat key={chat.id} chat={chat} replace={replace} reload={reload} back={() => go("support")} />;
  if (!chats.length) return <p className="text-ao-muted">No chats yet. When a customer writes on the shop, it appears here.</p>;
  return (
    <ul data-testid="support-list">
      {chats.map((c) => (
        <li key={c.id} className="border-b border-ao-line">
          <button onClick={() => go("support", { chat: c.id })} className="w-full text-left py-3.5 hover:bg-ao-ink/[0.03]" data-testid={`support-row-${c.id}`}>
            <span className="flex gap-3 text-[16px]"><span className={`flex-1 truncate ${c.unread ? "font-bold" : ""}`}>{c.name || "A customer"}</span>{c.waiting && <span className="text-ao-alert">Waiting for you</span>}<span className="text-ao-muted">{when(c.updated_at)}</span></span>
            <span className="block mt-0.5 text-[15px] text-ao-muted truncate">{(c.waiting && c.summary) || c.messages[c.messages.length - 1].text}</span>
          </button>
        </li>
      ))}
    </ul>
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
          <label className={label} htmlFor="s-mail">Email requests to</label>
          <input id="s-mail" type="email" value={f.notify_email} onChange={(e) => setF({ ...f, notify_email: e.target.value })} placeholder={s.default_email} className={`${field} h-10`} data-testid="support-email" />
          <p className={`text-[15px] mt-1.5 ${s.email_ready ? "text-ao-muted" : "text-ao-alert"}`} data-testid="support-email-state">
            {s.email_ready ? "If your workspace isn't open, a waiting customer is emailed to you straight away. If it is, you have 5 minutes to reply first." : "Email isn't set up on the server yet, so requests only appear here. Add the SMTP settings listed in the README."}
          </p>
        </div>
        <button className="bq-btn min-w-[120px] disabled:opacity-50" data-testid="support-save">{busy ? "Saving…" : "Save"}</button>
      </fieldset>
    </form>
  );
}

const TABS = [["chats", "Chats"], ["knowledge", "Knowledge"], ["settings", "Settings"]];

export function Support({ chats, replace, reload, tab, selected, go }) {
  const on = TABS.some(([k]) => k === tab) ? tab : "chats";
  return (
    <div data-testid="support">
      <h1 className="font-display text-[40px] leading-none">Customer chat</h1>
      <nav className="mt-6 mb-8 flex gap-6 border-b border-ao-line" aria-label="Customer chat">
        {TABS.map(([k, l]) => <button key={k} onClick={() => go("support", k === "chats" ? {} : { tab: k })} aria-current={on === k ? "page" : undefined} className={`-mb-px pb-2.5 text-[16px] border-b-2 ${on === k ? "border-ao-accent text-ao-accent" : "border-transparent text-ao-muted hover:text-ao-ink"}`} data-testid={`support-tab-${k}`}>{l}</button>)}
      </nav>
      {on === "chats" && <Chats chats={chats} replace={replace} reload={reload} selected={selected} go={go} />}
      {on === "knowledge" && <Knowledge />}
      {on === "settings" && <Settings />}
    </div>
  );
}
