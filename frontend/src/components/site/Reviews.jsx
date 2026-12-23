import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { Reveal } from "@/components/site/Reveal";
import { useAuth } from "@/context/AuthContext";
import { api, errMsg } from "@/lib/api";

const SHOWN = 6;

// Only an admin is ever shown these, marked as samples, to see how the section will look. They must
// never reach shoppers: a made-up review shown as a real one is against consumer law.
export const SAMPLES = [
  { id: "s1", name: "Sample customer", stars: 5, text: "A longer review sits like this. It might describe the weave, the colour against the photographs, and how the parcel was packed.", product_name: "Banarasi Silk Saree" },
  { id: "s2", name: "Sample customer", stars: 4, text: "A shorter one sits like this.", product_name: "Neel Floral Vase" },
  { id: "s3", name: "Sample customer", stars: 5, text: "And one of middling length, perhaps about a gift and what the person who got it said.", product_name: "Gulab Jhumkas" },
];

export function Stars({ n }) {
  return (
    <span role="img" aria-label={`${n} out of 5 stars`} className="inline-flex gap-0.5 text-ao-accent">
      {[1, 2, 3, 4, 5].map((s) => <Star key={s} aria-hidden className={`h-5 w-5 ${s > n ? "opacity-35" : ""}`} fill={s > n ? "none" : "currentColor"} strokeWidth={1.5} />)}
    </span>
  );
}

// What customers said, about everything or about one `product`. Nothing is shown until somebody has.
export function Reviews({ product = "" }) {
  const { user } = useAuth();
  const [list, setList] = useState(null);
  const [all, setAll] = useState(false);
  useEffect(() => {
    api.get("/reviews", { params: product ? { product } : {} }).then((r) => setList(r.data)).catch(() => {});
  }, [product]);

  const admin = user?.role === "admin";
  if (!list) return null;
  if (!list.length && !admin) {
    if (!product) return null;
    return (
      <section className="mx-auto max-w-[1320px] px-4 pt-14 sm:px-8 sm:pt-20" aria-labelledby="reviews-title" data-testid="reviews">
        <Reveal className="text-center">
          <h2 id="reviews-title" className="font-display text-[34px] leading-[1.1] text-ao-ink sm:text-[44px]">What our customers say</h2>
          <p className="mx-auto mt-3 max-w-[60ch] text-[18px] text-ao-muted" data-testid="reviews-empty">No reviews yet. Every review here comes from a customer it was delivered to — so be the first once yours arrives.</p>
        </Reveal>
      </section>
    );
  }
  const sample = !list.length;
  const said = sample ? SAMPLES : list;
  const average = (said.reduce((sum, r) => sum + r.stars, 0) / said.length).toFixed(1);
  const remove = async (r) => {
    if (!window.confirm(`Remove ${r.name}'s review? It can't be brought back.`)) return;
    try {
      await api.delete(`/admin/reviews/${r.id}`);
      setList((l) => l.filter((x) => x.id !== r.id));
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  return (
    <section className="mx-auto max-w-[1320px] px-4 pt-14 sm:px-8 sm:pt-20" aria-labelledby="reviews-title" data-testid="reviews">
      <Reveal className="text-center">
        <h2 id="reviews-title" className="font-display text-[34px] leading-[1.1] text-ao-ink sm:text-[44px]">What our customers say</h2>
        {sample
          ? <p className="mx-auto mt-3 max-w-[64ch] rounded-md border border-dashed border-ao-accent px-4 py-3 text-[17px] text-ao-ink-2" data-testid="reviews-sample">Only admins see this. These are samples of the layout; shoppers see nothing here until a customer reviews an item that was delivered to them.</p>
          : <p className="mt-2 text-[18px] text-ao-muted" data-testid="reviews-average">{average} out of 5, from {list.length} {list.length === 1 ? "review" : "reviews"}</p>}
      </Reveal>
      <ul className="mt-8 columns-1 gap-5 sm:columns-2 lg:columns-3">
        {(all ? said : said.slice(0, SHOWN)).map((r, i) => (
          <li key={r.id} className="mb-5 break-inside-avoid">
            <Reveal i={i % 3} className="rounded-[18px] border border-ao-line-strong bg-ao-raised p-6">
              <Stars n={r.stars} />
              <p className="mt-3 whitespace-pre-line break-words text-[17px] leading-relaxed text-ao-ink">{r.text}</p>
              <p className="mt-4 text-[17px] font-bold text-ao-ink">{r.name}</p>
              {!product && <p className="text-[16px] text-ao-muted">{r.product_id ? <Link to={`/saree/${r.product_id}`} className="underline underline-offset-4 hover:text-ao-ink">{r.product_name}</Link> : r.product_name}</p>}
              {admin && !sample && <button onClick={() => remove(r)} className="mt-3 text-[15px] text-ao-alert underline underline-offset-4" data-testid={`review-remove-${r.id}`}>Remove</button>}
            </Reveal>
          </li>
        ))}
      </ul>
      {said.length > SHOWN && !all && <p className="mt-3 text-center"><button onClick={() => setAll(true)} className="bq-ghost" data-testid="reviews-all">Show all {said.length} reviews</button></p>}
    </section>
  );
}

// Under each item of a delivered order: how many stars, and a few words
export function WriteReview({ order, item, done }) {
  const [sent, setSent] = useState(Boolean(done));
  const [open, setOpen] = useState(false);
  const [stars, setStars] = useState(0);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const at = `${order}-${item.product_id}`;
  if (sent) return <p className="mt-3 text-[16px] text-ao-muted" data-testid={`reviewed-${at}`}>Thank you for reviewing {item.name}.</p>;
  if (!open) return <button onClick={() => setOpen(true)} className="mt-3 block text-left text-[17px] text-ao-accent underline underline-offset-4" data-testid={`review-${at}`}>Review {item.name}</button>;
  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    setProblem("");
    try {
      await api.post(`/my/orders/${order}/reviews`, { product_id: item.product_id, stars, text });
      setSent(true);
    } catch (err) {
      setProblem(errMsg(err));
      setBusy(false);
    }
  };
  return (
    <form onSubmit={send} className="ao-arrive mt-4 rounded-md border border-ao-line p-4">
      <fieldset>
        <legend className="text-[17px] font-semibold text-ao-ink">How is {item.name}?</legend>
        <div className="mt-2 flex">
          {[1, 2, 3, 4, 5].map((s) => (
            <label key={s} className="grid h-11 w-11 cursor-pointer place-items-center rounded-md text-ao-accent focus-within:outline focus-within:outline-2 focus-within:outline-ao-pop">
              <input type="radio" name={`stars-${at}`} required checked={stars === s} onChange={() => setStars(s)} className="sr-only" aria-label={`${s} ${s === 1 ? "star" : "stars"}`} />
              <Star aria-hidden className="h-7 w-7" fill={s <= stars ? "currentColor" : "none"} strokeWidth={1.5} />
            </label>
          ))}
        </div>
      </fieldset>
      <label htmlFor={`words-${at}`} className="field-label mt-3 !mb-2">Your review</label>
      <textarea id={`words-${at}`} required rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} className="field" />
      <p className="mt-2 text-[15px] text-ao-muted">Shown on the shop with your first name.</p>
      {problem && <p className="mt-2 text-[16px] text-ao-alert" role="alert">{problem}</p>}
      <button disabled={busy || !stars || !text.trim()} className="bq-btn mt-3 !h-11 w-full" data-testid={`review-send-${at}`}>{busy ? "Sending…" : "Send review"}</button>
    </form>
  );
}
