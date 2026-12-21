import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { BoutiqueFooter } from "@/components/site/BoutiqueFooter";
import { HeartButton } from "@/components/site/HeartButton";
import { QtyStepper as Stepper } from "@/components/site/QtyStepper";
import { ProductCard } from "@/components/site/ProductCard";
import { useCart } from "@/context/CartContext";
import { api, img, inr, place } from "@/lib/api";
import { useCategories } from "@/context/CategoriesContext";

// Care follows what the piece is made of, read from its place in the tree (most specific rule first)
const CARE = [
  [/jewel|bangle|earring|necklace|bracelet/i, "Handcrafted", "Keep dry and store in the pouch. Polish gently with a soft cloth."],
  [/pottery|ceramic/i, "Hand-painted", "Wipe gently with a soft cloth. Not for the dishwasher or microwave."],
  [/metal|bidri|brass|meenakari/i, "Hand-cast", "Wipe with a dry cloth. Polish with tamarind or lemon to restore the shine."],
  [/leather/i, "Hand-tooled", "Keep away from water. Condition with leather balm twice a year."],
  [/wood|lacquer|toy|channapatna/i, "Hand-carved", "Dust with a soft dry cloth. Keep away from damp and direct heat."],
  [/stone|marble/i, "Hand-carved", "Wipe with a damp cloth. Avoid acids and harsh cleaners."],
  [/perfum|agarbathi/i, "Hand-rolled", "Store sealed, away from heat and sunlight."],
  [/saree|silk|kanjeevaram|banaras|paithani/i, "Handwoven", "Dry clean only. Store folded in muslin, away from direct sun."],
  [/textile|linen|cotton|d[eé]cor|razai|dupatta|salwar|blouse|dhoti|pavadai|lehenga|jacket/i, "Handmade", "Wash cold and separately, by hand. Dry in shade."],
];
const careFor = (text) => CARE.find(([re]) => re.test(text)) || [null, "Handmade", "Handle with care and keep away from damp."];


// The photograph follows the pointer like a loupe, so the weave can be read up close
function Loupe({ p }) {
  const [at, setAt] = useState(null);
  const still = useReducedMotion();
  const box = useRef(null);
  const move = (e) => {
    if (still || e.pointerType === "touch") return;
    const r = box.current.getBoundingClientRect();
    setAt({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };
  return (
    <div ref={box} onPointerMove={move} onPointerLeave={() => setAt(null)} className="relative overflow-hidden rounded-md bg-[#142659] aspect-square cursor-zoom-in">
      <img
        src={img(p.image_url)}
        alt={p.name}
        className={`h-full w-full object-cover transition-transform duration-300 ease-out ${p.in_stock ? "" : "grayscale"}`}
        style={at ? { transform: "scale(1.9)", transformOrigin: `${at.x}% ${at.y}%` } : undefined}
      />
    </div>
  );
}

export default function ProductDetail() {
  const { id } = useParams();
  const [p, setP] = useState(null);
  const [missing, setMissing] = useState(false);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [related, setRelated] = useState([]);
  const { add } = useCart();
  const { path } = useCategories();

  useEffect(() => {
    setP(null);
    setMissing(false);
    setQty(1);
    window.scrollTo(0, 0);
    api.get(`/products/${id}`).then((r) => setP(r.data)).catch(() => setMissing(true));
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
  }, [p]);

  const trail = p?.category_id ? path(p.category_id) : [];
  const care = careFor([...trail.map((n) => n.name), p?.name || ""].reverse().join(" "));

  const addToBag = () => {
    add(p, qty, { open: false });
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <div className="boutique min-h-screen" data-testid="product-detail-page">
      <BoutiqueHeader />
      <div className="mx-auto max-w-[1240px] px-4 sm:px-8 pt-7">
        <nav className="text-[13px] text-[#A3B2D6] flex flex-wrap gap-1.5" aria-label="Breadcrumb">
          <Link to="/store" className="hover:text-[#EEF3FC]" data-testid="back-to-store">Home</Link>/
          <Link to="/store#collection" className="hover:text-[#EEF3FC]">Shop</Link>
          {trail.map((n) => <span key={n.id} className="contents">/<Link to={`/store?category=${n.id}#collection`} className="hover:text-[#EEF3FC]">{n.name}</Link></span>)}
          {p && <>/<span className="text-[#EEF3FC]">{p.name}</span></>}
        </nav>

        {missing && (
          <div className="py-20">
            <p className="font-display text-4xl text-[#EEF3FC]">This piece isn't in the collection any more.</p>
            <Link to="/store#collection" className="bq-btn mt-8">Browse the collection</Link>
          </div>
        )}

        {!p && !missing && (
          <div className="grid md:grid-cols-2 gap-10 lg:gap-16 mt-7">
            <div className="aspect-square rounded-md bg-[#142659] animate-pulse" />
            <div className="space-y-4 pt-4"><div className="h-4 w-28 rounded bg-[#142659]" /><div className="h-10 w-72 rounded bg-[#142659]" /><div className="h-6 w-24 rounded bg-[#142659]" /></div>
          </div>
        )}

        {p && (
          <div className="grid md:grid-cols-2 gap-8 lg:gap-16 mt-7">
            <motion.div initial={{ opacity: 0, scale: 0.985 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
              <Loupe p={p} />
            </motion.div>
            <div className="md:pt-4 max-w-[480px]">
              <p className="text-[13px] text-[#3FA172]">{[place(p), trail.length ? trail[trail.length - 1].name : null].filter(Boolean).join(", ") || "Handmade in India"}</p>
              <h1 className="font-display text-[40px] sm:text-[48px] leading-[1.05] text-[#EEF3FC] mt-2" data-testid="product-name">{p.name}</h1>
              <div className="flex items-baseline gap-3 mt-3">
                <span className="text-[22px] text-[#3FA172]" data-testid="product-price">{inr(p.sale_price || p.price)}</span>
                {p.sale_price && <span className="text-[#7486B5] line-through">{inr(p.price)}</span>}
                {p.sale_price && <span className="text-[11px] font-medium bg-[#2B4FD8] text-white px-2 py-0.5 rounded-sm">Clearance</span>}
              </div>
              <p className="text-[15px] text-[#C9D4EE] leading-[1.8] mt-5 whitespace-pre-line" data-testid="product-description">{p.description}</p>

              <div className="border-t border-[#26407F] mt-7 pt-5">
                {p.in_stock ? (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-[14px] text-[#EEF3FC]">Quantity</span>
                      <Stepper qty={qty} setQty={setQty} />
                    </div>
                    <div className="flex gap-3 mt-5">
                      <button onClick={addToBag} className="bq-btn flex-1 overflow-hidden" data-testid="add-to-cart-button">
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.span key={String(added)} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }} transition={{ duration: 0.2 }} className="inline-flex items-center gap-2">
                            {added ? <><Check className="h-4 w-4" strokeWidth={2.2} /> Added to bag</> : "Add to bag"}
                          </motion.span>
                        </AnimatePresence>
                      </button>
                      <HeartButton p={p} size="h-5 w-5" className="relative h-12 w-12 !rounded-md border border-[#26407F] hover:border-[#3FA172]/60" testid="product-wish" />
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-3">
                    <p className="flex-1 font-display text-2xl text-[#7486B5]" data-testid="out-of-stock-label">Out of stock</p>
                    <HeartButton p={p} size="h-5 w-5" className="relative h-12 w-12 !rounded-md border border-[#26407F]" testid="product-wish" />
                  </div>
                )}
              </div>

              <div className="border-b border-[#26407F] pb-5 mt-7">
                <p className="text-[14px] font-semibold text-[#EEF3FC]">Material &amp; care</p>
                <p className="text-[13px] text-[#A3B2D6] leading-[1.8] mt-2">
                  {care[1]}{p.origin ? ` in ${p.origin}` : ""}. Small irregularities are the mark of the hand that made it.<br />
                  {care[2]}
                </p>
              </div>
            </div>
          </div>
        )}

        {related.length > 0 && (
          <section className="mt-20" data-testid="related">
            <h2 className="font-display text-[28px] text-[#EEF3FC]">You may also like</h2>
            <div className="mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3 sm:gap-x-6 gap-y-9">
              {related.map((r) => <ProductCard key={r.id} p={r} />)}
            </div>
          </section>
        )}
      </div>
      <BoutiqueFooter />
    </div>
  );
}
