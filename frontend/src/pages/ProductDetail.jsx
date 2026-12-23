import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Star } from "lucide-react";
import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { BoutiqueFooter } from "@/components/site/BoutiqueFooter";
import { HeartButton } from "@/components/site/HeartButton";
import { QtyStepper as Stepper } from "@/components/site/QtyStepper";
import { Gallery } from "@/components/site/Gallery";
import { Reviews } from "@/components/site/Reviews";
import { Reveal } from "@/components/site/Reveal";
import { RichText } from "@/components/site/RichText";
import { Off, ProductCard, ShippingNote } from "@/components/site/ProductCard";
import { ShopMark } from "@/components/site/TrialOrReal";
import { useForSale } from "@/context/RealContext";
import { useBrand } from "@/context/BrandContext";
import { useCart } from "@/context/CartContext";
import { api, askFor, inr, off, place, priceOf, priceText } from "@/lib/api";
import { useCategories } from "@/context/CategoriesContext";

// Care follows what the piece is made of, read from its name and then its place in the tree (the first
// rule that fits). How a piece was made is for its description to say: not all of them are made by hand.
const CARE = [
  [/jewel|bangle|earring|necklace|bracelet/i, "Keep dry and store in the pouch. Polish gently with a soft cloth."],
  [/pottery|ceramic/i, "Wipe gently with a soft cloth. Not for the dishwasher or microwave."],
  [/meenakari/i, "Wipe with a soft dry cloth. Don't scrub or polish the coloured part."],
  [/metal|bidri|brass/i, "Wipe with a dry cloth. Polish with tamarind or lemon to restore the shine."],
  [/leather/i, "Keep away from water. Condition with leather balm twice a year."],
  [/wood|lacquer|toy|channapatna/i, "Dust with a soft dry cloth. Keep away from damp and direct heat."],
  [/stone|marble/i, "Wipe with a damp cloth. Avoid acids and harsh cleaners."],
  [/perfum|agarbathi/i, "Store sealed, away from heat and sunlight."],
  [/bead|sequin|embroider|appliqu|mirror/i, "Dry clean, or wipe only the mark with a damp cloth. Store flat, away from direct sun."],
  [/silk|zari|brocade|kanjeevaram|banaras|paithani/i, "Dry clean only. Store folded in muslin, away from direct sun."],
  [/textile|linen|cotton|d[eé]cor|razai|dupatta|salwar|blouse|dhoti|pavadai|lehenga|jacket/i, "Wash cold and separately, by hand. Dry in shade."],
  [/saree/i, "Dry clean only. Store folded in muslin, away from direct sun."],
];
const careFor = (text) => (CARE.find(([re]) => re.test(text)) || [null, "Handle with care and keep away from damp."])[1];

// Each item is a page of its own, begun afresh
export default function ProductDetail() {
  const { id } = useParams();
  return <Piece key={id} id={id} />;
}

function Piece({ id }) {
  // Opened from a card, what the card knew is shown at once and brought up to date in a moment
  const given = useLocation().state?.piece;
  const [p, setP] = useState(given?.id === id ? given : null);
  const [missing, setMissing] = useState(false);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [related, setRelated] = useState([]);
  const { add, items: bag, remove } = useCart();
  const inBag = bag.find((i) => i.id === id)?.qty || 0;
  const { brand } = useBrand();
  const { path } = useCategories();

  useEffect(() => {
    window.scrollTo(0, 0);
    api.get(`/products/${id}`).then((r) => setP(r.data)).catch(() => {
      setP(null);
      setMissing(true);
    });
  }, [id]);

  useEffect(() => {
    if (!p) return;
    const pickFrom = (list) => list.filter((x) => x.id !== p.id && x.in_stock).slice(0, 3);
    api.get("/products", { params: p.category_id ? { category: p.category_id } : {} })
      .then(async (r) => {
        let list = pickFrom(r.data);
        if (list.length < 3) {
          const all = await api.get("/products").then((x) => x.data).catch(() => []);
          list = [...list, ...pickFrom(all).filter((x) => !list.some((y) => y.id === x.id))].slice(0, 3);
        }
        setRelated(list);
      })
      .catch(() => setRelated([]));
  }, [p?.id, p?.category_id]); // eslint-disable-line react-hooks/exhaustive-deps

  const trail = p?.category_id ? path(p.category_id) : [];
  const care = careFor([p?.name || "", ...trail.map((n) => n.name).reverse()].join(" "));
  const priced = Boolean(p && priceOf(p));
  const buyable = useForSale(p) && priced;

  const addToBag = () => {
    add(p, qty, { open: false });
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <div className="boutique min-h-screen" data-testid="product-detail-page">
      <BoutiqueHeader />
      <div className="mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 pt-7">
        <nav className="text-[17px] text-ao-muted flex flex-wrap gap-1.5" aria-label="Breadcrumb">
          <Link to="/store" className="hover:text-ao-ink" data-testid="back-to-store">Home</Link>/
          <Link to="/shop" className="hover:text-ao-ink">Shop</Link>
          {trail.map((n) => <span key={n.id} className="contents">/<Link to={`/shop?category=${n.id}`} className="hover:text-ao-ink">{n.name}</Link></span>)}
          {p && <>/<span className="text-ao-ink">{p.name}</span></>}
        </nav>

        {missing && (
          <div className="py-20">
            <p className="font-display text-4xl text-ao-ink">This piece isn't in the collection any more.</p>
            <Link to="/shop" className="bq-btn mt-8">Browse the collection</Link>
          </div>
        )}

        {!p && !missing && (
          <div className="grid grid-cols-1 md:grid-cols-[1.1fr_1fr] gap-10 lg:gap-14 mt-7">
            <div className="aspect-square rounded-[22px] bg-ao-well animate-pulse" />
            <div className="space-y-4 pt-4"><div className="h-4 w-28 rounded bg-ao-well" /><div className="h-10 w-72 rounded bg-ao-well" /><div className="h-6 w-24 rounded bg-ao-well" /></div>
          </div>
        )}

        {p && (
          <div className="grid grid-cols-1 md:grid-cols-[1.1fr_1fr] gap-8 lg:gap-14 mt-7">
            <motion.div initial={{ opacity: 0, scale: 0.985 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
              <Gallery key={p.id} p={p} />
            </motion.div>
            <div className="md:pt-2 max-w-[620px]">
              <p className="text-[17px] text-ao-accent">{[place(p), trail.length ? trail[trail.length - 1].name : null].filter(Boolean).join(", ")}</p>
              <h1 className="font-display text-[40px] sm:text-[48px] leading-[1.05] text-ao-ink mt-2" data-testid="product-name">{p.name}</h1>
              <ShopMark p={p} className="mt-4" />
              <div className="flex flex-wrap items-center gap-3 mt-4">
                {priced && p.sale_price && <span className="text-[19px] text-ao-faint line-through">{inr(p.price)}</span>}
                <span className="text-[30px] font-extrabold leading-none text-ao-ink" data-testid="product-price">{priceText(priceOf(p))}</span>
                {priced && p.sale_price && off(p) > 0 && <Off p={p} />}
              </div>

              {!priced && <p className="mt-3 text-[17px] leading-relaxed text-ao-muted" data-testid="on-request">We're still settling the price and the finer details of this piece. Ask for it, and our team will write back to you.</p>}

              {priced && !buyable && p.in_stock && <p className="mt-3 text-[17px] leading-relaxed text-ao-muted" data-testid="not-yet">This piece isn't on sale yet. Ask for it, and our team will write back to you.</p>}

              <div className="mt-7">
                {buyable && p.in_stock && (
                  <div>
                    <p className="mb-2 text-[17px] text-ao-ink">Quantity</p>
                    <Stepper qty={qty} setQty={setQty} />
                  </div>
                )}
                <div className="mt-6">
                  {brand.shipping_note && <ShippingNote>{brand.shipping_note}</ShippingNote>}
                  <div className="flex gap-3">
                    {!buyable && p.in_stock ? (
                      <Link to={askFor(p)} className="bq-btn flex-1 !h-[62px] !rounded-none !text-[19px]" data-testid="ask-for-piece">Ask for this piece</Link>
                    ) : p.in_stock ? (
                      <button onClick={addToBag} className="bq-btn flex-1 !h-[62px] !rounded-none !text-[19px] overflow-hidden" data-testid="add-to-cart-button">
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.span key={String(added)} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }} transition={{ duration: 0.2 }} className="inline-flex items-center gap-2">
                            {added ? <><Check className="h-5 w-5" strokeWidth={2.2} /> Added to bag</> : "Add to bag"}
                          </motion.span>
                        </AnimatePresence>
                      </button>
                    ) : (
                      <p className="flex-1 h-[62px] grid place-items-center bg-ao-well text-[19px] font-bold text-ao-muted" data-testid="out-of-stock-label">Sold out</p>
                    )}
                    <HeartButton p={p} size="h-6 w-6" className="relative h-[62px] w-[62px] !rounded-none border border-ao-line-strong hover:border-ao-accent" testid="product-wish" />
                  </div>
                </div>
                {inBag > 0 && (
                  <p className="mt-4 flex flex-wrap items-center gap-x-4 text-[17px] text-ao-muted" data-testid="in-bag">
                    {inBag} in your bag
                    <button onClick={() => remove([id])} className="h-9 text-ao-ink underline underline-offset-4 hover:text-ao-alert" aria-label={`Take ${p.name} out of the bag`} data-testid="in-bag-remove">Remove from bag</button>
                  </p>
                )}
                {p.highlights?.length > 0 && (
                  <ul className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[17px] font-semibold text-ao-ink" data-testid="product-highlights">
                    {p.highlights.map((h) => <li key={h} className="flex items-center gap-2"><Star className="h-[18px] w-[18px] text-ao-accent" fill="currentColor" strokeWidth={0} aria-hidden /> {h}</li>)}
                  </ul>
                )}
              </div>

              <RichText text={p.description} className="text-[18px] text-ao-ink-2 leading-[1.8] mt-8" testid="product-description" />

              <div className="border-y border-ao-line py-5 mt-8">
                <p className="text-[17px] font-semibold text-ao-ink">Care</p>
                <p className="text-[17px] text-ao-muted leading-[1.8] mt-2" data-testid="product-care">{care}</p>
              </div>
            </div>
          </div>
        )}

        {related.length > 0 && (
          <section className="mt-20" data-testid="related">
            <h2 className="font-display text-[28px] text-ao-ink">You may also like</h2>
            <div className="mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3 sm:gap-x-6 gap-y-9">
              {related.map((r, i) => <Reveal key={r.id} i={i}><ProductCard p={r} /></Reveal>)}
            </div>
          </section>
        )}
      </div>
      {p && <Reviews product={p.id} />}
      <BoutiqueFooter />
    </div>
  );
}
