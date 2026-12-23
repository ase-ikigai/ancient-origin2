import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useCategories } from "@/context/CategoriesContext";
import { PhotoField } from "@/components/site/RequestPhotos";
import { api, errMsg } from "@/lib/api";
import { rememberRequest } from "@/lib/notices";

const BULK_OVER = 10; // as on the server
export const OTHER = "other";
const pad = (n) => String(n).padStart(2, "0");
export const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// The shop's own categories, then the kinds of item in the one chosen. Either can be "not listed",
// since what someone wants is often what the shop has never had.
function Kind({ f, set, heading }) {
  const { roots, byId, path, subtree } = useCategories();
  const main = byId[f.category] ? path(f.category)[0] : null;
  const inside = main ? subtree(main.id).slice(1) : [];
  const under = (id) => path(id).slice(1).map((n) => n.name).join(" › ");
  const tile = (id, name, on) => (
    <label key={id} className={`flex min-h-11 cursor-pointer items-center rounded-full border px-4 py-1.5 text-[16px] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ao-accent ${on ? "border-ao-btn bg-ao-btn font-semibold text-ao-btn-ink" : "border-ao-line bg-ao-sunk text-ao-ink hover:border-ao-accent"}`}>
      <input type="radio" name="request-kind" required checked={on} onChange={() => set({ category: id })} className="sr-only" data-testid={`request-kind-${id}`} />{name}
    </label>
  );
  return (
    <>
      <fieldset>
        <legend className="field-label">{heading}</legend>
        <div className="flex flex-wrap gap-2.5">
          {roots.map((r) => tile(r.id, r.name, main?.id === r.id))}
          {tile(OTHER, "Something else", f.category === OTHER)}
        </div>
      </fieldset>
      {inside.length > 0 && (
        <div>
          <label htmlFor="request-item" className="field-label">Which kind of {main.name}?</label>
          <select id="request-item" value={f.category} onChange={(e) => set({ category: e.target.value })} className="field" data-testid="request-item">
            <option value={main.id}>Not sure, or not in this list</option>
            {inside.map((id) => <option key={id} value={id}>{under(id)}</option>)}
          </select>
        </div>
      )}
    </>
  );
}

function Sent({ message, user, again }) {
  return (
    <div className="py-10 text-center" role="status" data-testid="request-sent">
      <p className="mx-auto max-w-[640px] font-display text-[28px] sm:text-[32px] leading-snug text-ao-ink">{message}</p>
      <p className="mt-3 text-[17px] text-ao-muted">Their reply will appear under the bell at the top of the page{user ? "" : ", on this device"}. You can add to your request, or discuss it, under Special requests.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={again} className="bq-btn" data-testid="request-again">Make another request</button>
        <Link to="/shop" className="bq-ghost">Show everything</Link>
      </div>
    </div>
  );
}

// Both request forms. `custom` is for something made to the shopper's own design: it asks for the
// design, pictures and a budget, and that they're ready for a minimum quantity and an advance.
// Everyone leaves a mobile number and an email address, so the team can reach them; the reply itself
// comes to their notifications. `product` is a piece they came from, already filled in.
export function RequestForm({ custom = false, category = "", state = "", product = "", onSent = () => {} }) {
  const { user } = useAuth();
  const { byId } = useCategories();
  const blank = { product, quantity: "1", category, custom: "", needed_by: "", budget: "", photos: [], advance: false, discuss: false, email: null, phone: "" };
  const [f, setF] = useState(blank);
  const [sent, setSent] = useState("");
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [problem, setProblem] = useState("");
  const set = (v) => setF((was) => ({ ...was, ...v }));
  const ch = (k) => (e) => set({ [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  // A kind chosen from the list says what it is; anything rarer has to be named
  const email = f.email ?? (user?.role === "customer" ? user.email : ""); // theirs, until they type another
  const listed = byId[f.category]?.parent_id ? byId[f.category].name : "";

  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    setProblem("");
    try {
      const { data } = await api.post("/requests", {
        kind: custom ? "custom" : "item", product: f.product.trim() || listed, quantity: Number(f.quantity), category: f.category === OTHER ? "" : f.category, state,
        custom: f.custom, needed_by: f.needed_by || null, budget: f.budget ? Number(f.budget) : null, photos: f.photos,
        advance: f.advance, discuss: f.discuss, email, phone: f.phone,
      });
      if (!user) rememberRequest(data.id);
      setSent(data.message);
      onSent();
    } catch (err) {
      setProblem(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  if (sent) return <Sent message={sent} user={user} again={() => { setF({ ...blank, product: "", email: f.email, phone: f.phone }); setSent(""); }} />;
  const hint = "mt-2 text-[16px] text-ao-muted";
  const tick = "flex cursor-pointer items-start gap-3 text-[17px] leading-relaxed text-ao-ink";
  const box = "mt-1 h-5 w-5 shrink-0 accent-[rgb(var(--ao-accent))]";
  return (
    <form onSubmit={send} className="space-y-7 text-left" data-testid={custom ? "custom-form" : "request-form"}>
      <Kind f={f} set={set} heading={custom ? "What kind of work is it?" : "What are you looking for?"} />
      <div>
        <label htmlFor="request-product" className="field-label">{custom ? "What should we make?" : listed ? "Which one? (optional)" : "Name the item"}</label>
        <input id="request-product" required={custom || !listed} maxLength={200} placeholder={custom ? "A carved door, a wedding sherwani, a mural" : listed ? "A design, weave or name, if you know it" : "Brass lamp"} value={f.product} onChange={ch("product")} className="field" data-testid="request-product" />
      </div>
      {custom && (
        <div>
          <label htmlFor="request-custom" className="field-label">Describe your design</label>
          <textarea id="request-custom" required maxLength={2000} rows={6} placeholder="Size, material, colours, pattern, and how it will be used" value={f.custom} onChange={ch("custom")} className="field" data-testid="request-custom" />
        </div>
      )}
      <div role="group" aria-labelledby="request-photos-label">
        <p id="request-photos-label" className="field-label">{custom ? "Sketches or photos (optional)" : "A photo of what you mean (optional)"}</p>
        <PhotoField id="request" photos={f.photos} onChange={(photos) => set({ photos })} onBusy={setAdding} />
      </div>
      <div className="grid gap-7 sm:grid-cols-2">
        <div>
          <label htmlFor="request-quantity" className="field-label">How many</label>
          <input id="request-quantity" type="number" inputMode="numeric" required min={1} max={100000} step={1} value={f.quantity} onChange={ch("quantity")} className="field" aria-describedby="request-bulk" data-testid="request-quantity" />
          <p id="request-bulk" role="status" className={hint} data-testid="request-bulk">{Number(f.quantity) > BULK_OVER ? "This is a bulk order." : custom ? "Custom work has a minimum quantity, which we'll confirm with you." : `More than ${BULK_OVER} is a bulk order.`}</p>
        </div>
        <div>
          <label htmlFor="request-date" className="field-label">Needed by (optional)</label>
          <input id="request-date" type="date" min={today()} value={f.needed_by} onChange={ch("needed_by")} className="field" aria-describedby="request-date-why" data-testid="request-date" />
          <p id="request-date-why" className={hint}>Leave it empty if there's no rush.</p>
        </div>
        <div>
          <label htmlFor="request-budget" className="field-label">Budget for each, in ₹ (optional)</label>
          <input id="request-budget" type="number" inputMode="numeric" min={1} max={100000000} step={1} value={f.budget} onChange={ch("budget")} className="field" data-testid="request-budget" />
        </div>
      </div>
      {!custom && (
        <div>
          <label htmlFor="request-custom" className="field-label">Anything else (optional)</label>
          <textarea id="request-custom" maxLength={2000} rows={3} placeholder="Size, colour, engraving or anything you'd like made differently" value={f.custom} onChange={ch("custom")} className="field" data-testid="request-custom" />
        </div>
      )}
      {custom && (
        <div className="space-y-4">
          <label className={tick}><input type="checkbox" required checked={f.advance} onChange={ch("advance")} className={box} data-testid="request-advance" /><span>I'm ready to order the minimum quantity and pay an advance once we've agreed the design and the price.</span></label>
          <label className={tick}><input type="checkbox" checked={f.discuss} onChange={ch("discuss")} className={box} data-testid="request-discuss" /><span>I'd like to discuss the design with the designer or owner first.</span></label>
        </div>
      )}
      <div className="grid gap-7 sm:grid-cols-2">
        <div>
          <label htmlFor="request-phone" className="field-label">Mobile number</label>
          <input id="request-phone" type="tel" required pattern="\+?[\d \(\)\-]{7,25}" title="A mobile number, with the country code if it's outside India" autoComplete="tel" placeholder="+91 98765 43210" value={f.phone} onChange={ch("phone")} className="field" data-testid="request-phone" />
        </div>
        <div>
          <label htmlFor="request-email" className="field-label">Email address</label>
          <input id="request-email" type="email" required maxLength={200} autoComplete="email" placeholder="you@example.com" value={email} onChange={ch("email")} className="field" data-testid="request-email" />
        </div>
      </div>
      <p className="text-[16px] text-ao-muted">
        {user ? "You'll find our reply in your notifications: the bell at the top of the page." : <>You'll find our reply under the bell at the top of the page, on this device. To see it anywhere, <Link to="/account?mode=login&next=/special-requests" className="link-gold">log in</Link> before you send this.</>}
      </p>
      {problem && <p className="text-[16px] text-ao-alert" role="alert" data-testid="request-problem">{problem}</p>}
      <button disabled={busy || adding} className="bq-btn" data-testid="request-send">{busy ? "Sending…" : custom ? "Send my design" : "Send request"}</button>
    </form>
  );
}
