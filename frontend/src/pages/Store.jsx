import { useEffect, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { Check, X } from "lucide-react";
import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { BoutiqueFooter } from "@/components/site/BoutiqueFooter";
import { ProductCard } from "@/components/site/ProductCard";
import { BlendedPhoto } from "@/components/site/BlendedPhoto";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCategories } from "@/context/CategoriesContext";
import { useMode } from "@/context/ModeContext";
import { SANTA_SRC } from "@/components/site/santa";
import { api, img } from "@/lib/api";

const SECTIONS = [
  { k: "all", l: "Everything" },
  { k: "fresh", l: "New arrivals" },
  { k: "clearance", l: "Clearance sale" },
  { k: "out", l: "Out of stock" },
];

const ease = [0.22, 1, 0.36, 1];

// The page's one staged moment: the still life settles into place as the words arrive, then a
// cool pool of light follows the pointer. The photo has no edge; it dissolves into the page.
function StillLifeHero({ onShop }) {
  const ref = useRef(null);
  const still = useReducedMotion();
  const mx = useMotionValue(0.62);
  const my = useMotionValue(0.35);
  const sx = useSpring(mx, { stiffness: 60, damping: 18 });
  const sy = useSpring(my, { stiffness: 60, damping: 18 });
  const lx = useTransform(sx, (v) => `${v * 100}%`);
  const ly = useTransform(sy, (v) => `${v * 100}%`);
  const px = useTransform(sx, [0, 1], [10, -10]);
  const py = useTransform(sy, [0, 1], [6, -6]);

  const move = (e) => {
    if (still || e.pointerType === "touch") return;
    const r = ref.current.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width);
    my.set((e.clientY - r.top) / r.height);
  };

  const line = (d) => ({ initial: still ? false : { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, delay: d, ease } });

  return (
    <section ref={ref} onPointerMove={move} className="relative overflow-hidden flex flex-col md:block md:h-[clamp(460px,64vh,660px)]" data-testid="store-hero">
      <div className="relative md:absolute md:inset-0 order-2">
        <div className="relative h-full aspect-[4/3] md:aspect-auto overflow-hidden">
          <motion.div
            className="absolute -inset-4"
            style={still ? undefined : { x: px, y: py }}
            initial={still ? false : { scale: 1.08, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 2.2, ease }}
          >
            <BlendedPhoto
              src="/store/still-life.jpg"
              alt="A blue-and-white floral vase, a brass urli of marigolds and folded block-print quilts on a carved table, in late sun"
              fit="object-[72%_50%] md:object-[70%_50%]"
              priority
              className="h-full w-full [--by:48%] [--ry:46%] [--oy:58%] md:[--bx:70%] md:[--by:46%] md:[--rx:42%] md:[--ry:44%] md:[--ox:58%] md:[--oy:56%]"
            />
          </motion.div>
          <motion.div className="bq-light" style={{ "--lx": lx, "--ly": ly }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 2, delay: 1 }} />
        </div>
      </div>

      <div className="order-1 relative z-10 w-full mx-auto max-w-[1240px] md:h-full px-5 sm:px-8 pt-10 pb-6 md:py-0 flex flex-col justify-center items-center text-center md:items-start md:text-left">
        <motion.p {...line(0.5)} className="font-serif-it text-lg text-ao-accent">Handcrafted in India</motion.p>
        <motion.h1 {...line(0.7)} className="ao-hero-title font-display text-[clamp(2.6rem,5.6vw,4.6rem)] leading-[1.02] tracking-[-0.01em] text-ao-ink mt-3" data-testid="hero-title">
          Wear a story,
          <span className="block font-serif-it text-ao-accent">carry a legacy.</span>
        </motion.h1>
        <motion.p {...line(0.9)} className="hidden sm:block text-[16px] leading-[1.75] text-ao-ink-2 mt-5 max-w-[38ch]">
          Sarees, jewellery and pieces for the home, straight from the towns that made them famous.
        </motion.p>
        <motion.div {...line(1.05)}>
          <button onClick={onShop} className="bq-btn mt-7" data-testid="explore-store-button">Shop the collection</button>
        </motion.div>
      </div>
    </section>
  );
}

// The Christmas look's hero: Santa in front of a full moon, waving, with a gift from the shop
function ChristmasHero({ onShop }) {
  const still = useReducedMotion();
  const line = (d) => ({ initial: still ? false : { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, delay: d, ease } });
  return (
    <section className="relative overflow-hidden" data-testid="christmas-hero">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8 pt-10 pb-4 md:py-14 grid md:grid-cols-[1.1fr_1fr] items-center gap-6">
        <div className="text-center md:text-left">
          <motion.h1 {...line(0.2)} className="font-display text-[clamp(2.5rem,5.4vw,4.4rem)] leading-[1.08] text-ao-ink" data-testid="hero-title">
            Gifts made by hand, wrapped for Christmas
          </motion.h1>
          <motion.p {...line(0.4)} className="text-[16px] leading-[1.75] text-ao-ink-2 mt-5 max-w-[40ch] mx-auto md:mx-0">
            Sarees, jewellery and pieces for the home, made by hand in India's craft towns.
          </motion.p>
          <motion.div {...line(0.55)}>
            <button onClick={onShop} className="bq-btn !rounded-full !px-8 mt-8" data-testid="explore-store-button">Shop Christmas gifts</button>
          </motion.div>
        </div>
        <motion.div initial={still ? false : { opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.1, delay: 0.3, ease }} className="relative mx-auto w-[min(78vw,400px)] aspect-square">
          <div aria-hidden className="absolute inset-[4%] rounded-full bg-[radial-gradient(circle_at_40%_38%,#FFF8E1,#F6E7BC_62%,#E9D49A)] shadow-[0_0_80px_10px_rgba(255,240,200,0.35)]" />
          <img src={SANTA_SRC} alt="Santa Claus waving and holding a wrapped gift" className="relative w-[82%] mx-auto pt-[6%]" data-testid="santa" />
        </motion.div>
      </div>
    </section>
  );
}

// The Festive look's hero: no photograph, the Diwali night behind the page is the picture
function FestiveHero({ onShop }) {
  const still = useReducedMotion();
  const line = (d) => ({ initial: still ? false : { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, delay: d, ease } });
  return (
    <section className="relative" data-testid="festive-hero">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8 pt-16 pb-[34vh] sm:pt-24 sm:pb-[38vh] text-center">
        <motion.h1 {...line(0.2)} className="font-display text-[clamp(2.6rem,6vw,5rem)] leading-[1.08] text-ao-ink [text-shadow:0_2px_24px_rgba(13,10,42,0.9)] max-w-[16ch] mx-auto" data-testid="hero-title">
          Light up Diwali with something made by hand
        </motion.h1>
        <motion.div {...line(0.45)}>
          <button onClick={onShop} className="bq-btn !rounded-full !px-8 mt-9" data-testid="explore-store-button">Shop Diwali gifts</button>
        </motion.div>
      </div>
    </section>
  );
}

// The arches are the top-level categories that have pieces in them; each wears the photograph of
// one of its own pieces.
function Categories({ active, onPick, covers }) {
  const { roots, subtree, path } = useCategories();
  const shown = roots.filter((c) => c.total > 0);
  if (!shown.length) return null;
  const top = active ? path(active)[0]?.id : null;
  const cover = (id) => subtree(id).map((x) => covers[x]).find(Boolean);
  return (
    <section className="mx-auto max-w-[1240px] px-4 sm:px-8 pt-14 sm:pt-20" data-testid="category-strip">
      <h2 className="diamond-rule font-display text-[28px] sm:text-[34px] text-ao-ink">Shop by category</h2>
      <div className={`mt-9 grid grid-cols-3 gap-3 sm:gap-6 ${shown.length > 3 ? "md:grid-cols-6" : ""}`}>
        {shown.map((c) => {
          const on = top === c.id;
          const src = cover(c.id);
          return (
            <button key={c.id} onClick={() => onPick(on ? "" : c.id)} aria-pressed={on} className="group text-center" data-testid={`category-${c.id}`}>
              <span className={`relative block rounded-t-full p-1 border transition-colors duration-300 ${on ? "border-ao-accent" : "border-ao-line-strong group-hover:border-ao-accent/70"}`}>
                <span className="block overflow-hidden rounded-t-full bg-ao-well aspect-[5/6]">
                  {src ? <img src={src} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]" /> : <span className="h-full w-full grid place-items-center font-display text-4xl text-ao-accent/70">{c.name[0]}</span>}
                </span>
                {on && (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute top-2 right-2 h-6 w-6 rounded-full bg-ao-btn text-ao-btn-ink grid place-items-center">
                    <Check className="h-3.5 w-3.5" strokeWidth={2.4} />
                  </motion.span>
                )}
              </span>
              <span className={`block mt-2.5 font-display text-[16px] sm:text-[19px] leading-tight transition-colors ${on ? "text-ao-accent" : "text-ao-ink"}`}>{c.name}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

// Where you are in the tree, and the next level down to narrow it further
function Shelf({ id, set }) {
  const { path, byId } = useCategories();
  const trail = path(id);
  if (!trail.length) return null;
  const kids = (byId[id]?.children || []).filter((k) => k.total > 0);
  return (
    <div className="mt-3" data-testid="shelf">
      <nav aria-label="Category" className="flex flex-wrap items-center gap-1.5 text-[13px] text-ao-muted">
        {trail.map((n, i) => (
          <span key={n.id} className="inline-flex items-center gap-1.5">
            {i > 0 && <span aria-hidden>›</span>}
            {i < trail.length - 1 ? <button onClick={() => set("category", n.id)} className="hover:text-ao-ink">{n.name}</button> : <span className="text-ao-accent">{n.name}</span>}
          </span>
        ))}
        <button onClick={() => set("category", "")} className="ml-2 inline-flex items-center gap-1 rounded-full border border-ao-accent/60 pl-2.5 pr-1.5 py-0.5 text-[12px] text-ao-accent hover:bg-ao-btn/10" data-testid="category-clear">
          Clear <X className="h-3 w-3" aria-hidden />
        </button>
      </nav>
      {kids.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {kids.map((k) => (
            <button key={k.id} onClick={() => set("category", k.id)} className="rounded-full border border-ao-line px-3.5 py-1.5 text-[13px] text-ao-ink-2 hover:border-ao-accent/60 hover:text-ao-ink" data-testid={`subcategory-${k.id}`}>
              {k.name} <span className="text-ao-faint tabular-nums">{k.total}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const trigger = "h-10 rounded-md bg-transparent border-ao-line text-[14px] text-ao-ink focus:ring-ao-accent/50";

export default function Store() {
  const { mode } = useMode();
  const [sp, setSp] = useSearchParams();
  const loc = useLocation();
  const section = sp.get("section") || "all";
  const origin = sp.get("origin") || "";
  const sort = sp.get("sort") || "newest";
  const category = sp.get("category") || "";
  const state = sp.get("state") || "";
  const [items, setItems] = useState(null);
  const [origins, setOrigins] = useState([]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const collection = useRef(null);

  const set = (k, v) => {
    const n = new URLSearchParams(sp);
    v ? n.set(k, v) : n.delete(k);
    setSp(n, { replace: true, preventScrollReset: true });
  };
  const toCollection = () => collection.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const [covers, setCovers] = useState({});

  useEffect(() => {
    api.get("/origins").then((r) => setOrigins(r.data)).catch(() => {});
    // One photograph per category, for the arches
    api.get("/products").then((r) => {
      const c = {};
      r.data.forEach((p) => {
        if (p.category_id && !c[p.category_id] && p.image_url) c[p.category_id] = img(p.image_url);
      });
      setCovers(c);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    setItems(null);
    setFailed(false);
    setExpanded(false);
    api.get("/products", { params: { section, origin, category, state, sort } })
      .then((r) => setItems(r.data))
      .catch(() => setFailed(true));
  }, [section, origin, category, state, sort, attempt]);

  useEffect(() => {
    if (loc.hash === "#collection") setTimeout(toCollection, 60);
  }, [loc.hash, loc.search]);

  const pickCategory = (c) => {
    set("category", c);
    setTimeout(toCollection, 60);
  };

  const hidden = items ? Math.max(items.length - 4, 0) : 0;

  return (
    <div className="boutique min-h-screen" data-testid="store-page">
      <BoutiqueHeader />
      {mode === "christmas" ? <ChristmasHero onShop={toCollection} /> : mode === "festive" ? <FestiveHero onShop={toCollection} /> : <StillLifeHero onShop={toCollection} />}
      <Categories active={category} onPick={pickCategory} covers={covers} />

      <section id="collection" ref={collection} className="mx-auto max-w-[1240px] px-4 sm:px-8 pt-16 scroll-mt-32">
        <div className="border-t border-ao-line pt-10 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div>
            <h2 className="font-display text-[34px] sm:text-[40px] leading-none text-ao-ink">The collection</h2>
            {category && <Shelf id={category} set={set} />}
            {state && (
              <p className="mt-3 flex flex-wrap items-center gap-2 text-[13px] text-ao-muted" data-testid="state-shelf">
                From <span className="text-ao-accent">{state}</span>
                <button onClick={() => set("state", "")} className="ml-1 inline-flex items-center gap-1 rounded-full border border-ao-accent/60 pl-2.5 pr-1.5 py-0.5 text-[12px] text-ao-accent hover:bg-ao-btn/10" data-testid="state-clear">
                  Clear <X className="h-3 w-3" aria-hidden />
                </button>
              </p>
            )}
          </div>
          <div className={`grid gap-3 ${origins.length ? "grid-cols-2 sm:grid-cols-3 sm:w-[540px]" : "grid-cols-2 sm:w-[380px]"}`}>
            {origins.length > 0 && (
              <Select value={origin || "__all"} onValueChange={(v) => set("origin", v === "__all" ? "" : v)}>
                <SelectTrigger className={`${trigger} col-span-2 sm:col-span-1`} aria-label="Region" data-testid="origin-select"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-ao-raised border-ao-line text-ao-ink">
                  <SelectItem value="__all" data-testid="origin-filter-all">All regions</SelectItem>
                  {origins.map((o) => <SelectItem key={o} value={o} data-testid={`origin-filter-${o.toLowerCase()}`}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
            <Select value={section} onValueChange={(v) => set("section", v === "all" ? "" : v)}>
              <SelectTrigger className={trigger} aria-label="Show" data-testid="section-select"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-ao-raised border-ao-line text-ao-ink">
                {SECTIONS.map((s) => <SelectItem key={s.k} value={s.k} data-testid={`filter-${s.k}`}>{s.l}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={(v) => set("sort", v === "newest" ? "" : v)}>
              <SelectTrigger className={trigger} aria-label="Sort" data-testid="sort-select"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-ao-raised border-ao-line text-ao-ink">
                <SelectItem value="newest" data-testid="sort-newest">Newest first</SelectItem>
                <SelectItem value="price_desc" data-testid="sort-price-desc">Price: high to low</SelectItem>
                <SelectItem value="price_asc" data-testid="sort-price-asc">Price: low to high</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-9">
          {failed && (
            <p className="text-ao-muted" data-testid="store-error">The collection couldn't be loaded. <button onClick={() => setAttempt((n) => n + 1)} className="text-ao-accent underline underline-offset-4">Try again</button></p>
          )}
          {items?.length === 0 && (
            <div className="py-16 text-center" data-testid="store-empty">
              <p className="font-display text-3xl text-ao-ink">Nothing here yet.</p>
              <p className="text-ao-muted mt-3">{origin || category || state ? "Nothing matches these filters right now." : "This shelf is empty for now."}</p>
              {(origin || category || state || section !== "all") && <button onClick={() => setSp({}, { replace: true, preventScrollReset: true })} className="bq-ghost mt-6">Show the whole collection</button>}
            </div>
          )}
          <motion.div key={`${section}-${origin}-${state}-${sort}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 sm:gap-x-6 gap-y-9 sm:gap-y-12" data-testid="product-grid">
            {items === null && !failed &&
              Array.from({ length: 8 }, (_, i) => (
                <div key={i} className={i >= 4 ? "hidden sm:block" : ""}>
                  <div className="aspect-square rounded-md bg-ao-well animate-pulse" />
                  <div className="mt-3 h-3 w-16 rounded bg-ao-well" />
                  <div className="mt-2 h-4 w-32 rounded bg-ao-well" />
                </div>
              ))}
            {items?.map((p, i) => (
              <div key={p.id} className={i >= 4 && !expanded ? "hidden sm:block" : ""}>
                <ProductCard p={p} />
              </div>
            ))}
          </motion.div>
          {hidden > 0 && !expanded && (
            <button onClick={() => setExpanded(true)} className="bq-ghost w-full mt-8 sm:hidden" data-testid="show-more">
              Show {hidden} more {hidden === 1 ? "piece" : "pieces"}
            </button>
          )}
        </div>
      </section>
      <BoutiqueFooter />
    </div>
  );
}
