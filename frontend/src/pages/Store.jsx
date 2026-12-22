import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Check, X } from "lucide-react";
import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { BoutiqueFooter } from "@/components/site/BoutiqueFooter";
import { ProductCard } from "@/components/site/ProductCard";
import { ArchFrame, ArchShape } from "@/components/site/ArchFrame";
import { SlideRow } from "@/components/site/SlideRow";
import { HeroScene } from "@/components/site/HeroScene";
import { SujaniScene } from "@/components/site/SujaniScene";
import { WorkshopScene } from "@/components/site/WorkshopScene";
import { HandworkArt } from "@/components/site/HandworkArt";
import { PotteryScene } from "@/components/site/PotteryScene";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useBrand } from "@/context/BrandContext";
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

// A theme is only how the shop looks while you browse, like a season: every theme shows the same
// collection. So the opening words and the button are the same in every theme; only the picture
// beside them changes.
const reveal = (still, d) => ({ initial: still ? false : { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, delay: d, ease } });

function HeroWords({ onShop, center = false, glow = false }) {
  const { brand } = useBrand();
  // The company's line in two parts, broken after its first comma when it has one
  const line = brand.tagline || brand.name;
  const cut = line.indexOf(",") + 1;
  const still = useReducedMotion();
  const shadow = glow ? "[text-shadow:0_2px_24px_rgba(13,10,42,0.9)]" : "";
  return (
    <>
      <motion.p {...reveal(still, 0.5)} className={`font-serif-it text-[26px] lg:text-[28px] text-ao-accent ${shadow}`}>Handcrafted in India</motion.p>
      <motion.h1 {...reveal(still, 0.7)} className={`ao-hero-title font-display text-[clamp(2.8rem,5.4vw,5.4rem)] leading-[1.02] tracking-[-0.01em] text-ao-ink mt-3 ${shadow}`} data-testid="hero-title">
        {line.slice(0, cut)}
        <span className="block font-serif-it text-ao-accent">{line.slice(cut).trim()}</span>
      </motion.h1>
      <motion.p {...reveal(still, 0.9)} className={`hidden sm:block text-[19px] lg:text-[20px] leading-[1.7] text-ao-ink-2 mt-6 max-w-[34ch] ${center ? "mx-auto" : ""} ${shadow}`}>
        Sarees, jewellery and pieces for the home, straight from the towns that made them famous.
      </motion.p>
      <motion.div {...reveal(still, 1.05)}>
        <button onClick={onShop} className="bq-btn mt-8" data-testid="explore-store-button">Shop the collection</button>
      </motion.div>
    </>
  );
}

// The words on one side and a picture on the other, as two columns of one centred row so neither
// drifts to the edge on a wide screen. The picture is the craftsman painting a blue pottery vase
// (PotteryScene.jsx) in the default theme, crafters making sujani jackets (SujaniScene.jsx) in
// Handicrafts, the block-printing workshop (WorkshopScene.jsx) in Block Print, and the open
// jewellery drawer (HeroScene.jsx) otherwise.
const SCENES = {
  pottery: () => <PotteryScene className="w-full max-w-[640px] mx-auto" />,
  sujani: () => <SujaniScene className="w-full max-w-[660px] h-auto mx-auto" />,
  workshop: () => <WorkshopScene className="w-full max-w-[660px] h-auto mx-auto" />,
  drawer: () => <HeroScene className="w-full max-w-[640px] h-auto mx-auto" />,
};

function SceneHero({ onShop, scene }) {
  const Picture = SCENES[scene];
  return (
    <section className="relative overflow-hidden border-b border-ao-line bg-ao-sunk/60" data-testid="store-hero">
      <div className="mx-auto max-w-[1520px] px-5 sm:px-8 xl:px-12 pt-10 pb-6 md:py-8 grid md:grid-cols-2 items-center gap-8 lg:gap-14">
        <div className="relative z-10 flex flex-col items-center text-center md:items-start md:text-left">
          <HeroWords onShop={onShop} />
        </div>
        <Picture />
      </div>
    </section>
  );
}

// The Christmas theme's picture: Santa in front of a full moon, waving, with a wrapped gift
function ChristmasHero({ onShop }) {
  const still = useReducedMotion();
  return (
    <section className="relative overflow-hidden" data-testid="christmas-hero">
      <div className="mx-auto max-w-[1520px] px-5 sm:px-8 xl:px-12 pt-10 pb-4 md:py-14 grid md:grid-cols-[1.1fr_1fr] items-center gap-6">
        <div className="flex flex-col items-center text-center md:items-start md:text-left">
          <HeroWords onShop={onShop} />
        </div>
        <motion.div initial={still ? false : { opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.1, delay: 0.3, ease }} className="relative mx-auto w-[min(78vw,400px)] aspect-square">
          <div aria-hidden className="absolute inset-[4%] rounded-full bg-[radial-gradient(circle_at_40%_38%,#FFF8E1,#F6E7BC_62%,#E9D49A)] shadow-[0_0_80px_10px_rgba(255,240,200,0.35)]" />
          <img src={SANTA_SRC} alt="Santa Claus waving and holding a wrapped gift" className="relative w-[82%] mx-auto pt-[6%]" data-testid="santa" />
        </motion.div>
      </div>
    </section>
  );
}

// The Festive theme's picture is the Diwali night behind the page, so the words sit over its sky
function FestiveHero({ onShop }) {
  return (
    <section className="relative" data-testid="festive-hero">
      <div className="mx-auto max-w-[1520px] px-5 sm:px-8 xl:px-12 pt-16 pb-[30vh] sm:pt-24 sm:pb-[34vh] flex flex-col items-center text-center">
        <HeroWords onShop={onShop} center glow />
      </div>
    </section>
  );
}

// The Hand Work theme's picture runs round all four corners of the banner, so the words take the
// clear space in its middle; on a phone the hands work above and below them
function HandworkHero({ onShop }) {
  return (
    <section className="relative overflow-hidden border-b border-ao-line bg-ao-page" data-testid="handwork-hero">
      <HandworkArt />
      <div className="relative z-10 mx-auto max-w-[1520px] px-5 py-[calc(33vw+28px)] md:py-0 md:h-[clamp(440px,47vw,800px)] flex flex-col items-center justify-center text-center">
        <HeroWords onShop={onShop} center />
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
    <section className="mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 pt-12 sm:pt-16" data-testid="category-strip">
      <ArchShape />
      <h2 className="font-display text-[32px] sm:text-[40px] leading-[1.1] text-center text-ao-ink">Shop by category</h2>
      <div className={`mt-8 grid grid-cols-3 gap-x-4 gap-y-7 sm:gap-x-8 ${shown.length > 3 ? "md:grid-cols-6" : "max-w-[720px] mx-auto"}`}>
        {shown.map((c) => {
          const on = top === c.id;
          const src = cover(c.id);
          return (
            <button key={c.id} onClick={() => onPick(on ? "" : c.id)} aria-pressed={on} className="group text-center self-start" data-testid={`category-${c.id}`}>
              <ArchFrame on={on}>
                {src ? <img src={src} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]" /> : <span className="h-full w-full grid place-items-center font-display text-4xl text-ao-accent/70">{c.name[0]}</span>}
              </ArchFrame>
              <span className={`mt-3 flex items-center justify-center gap-1.5 text-[14px] sm:text-[15px] lg:text-[18px] leading-tight font-bold transition-colors ${on ? "text-ao-accent" : "text-ao-ink group-hover:text-ao-accent"}`}>
                {on && <Check aria-hidden className="h-4 w-4 shrink-0" strokeWidth={2.6} />}
                {c.name}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

// A row or two of tiles looks unfinished, so each of these waits until there is enough to fill it
const ENOUGH = 3;

// The newest pieces in a row, with the words beside them
function Fresh({ pieces }) {
  const fresh = pieces.filter((p) => p.is_new && p.in_stock).slice(0, 8);
  if (fresh.length < ENOUGH) return null;
  return (
    <SlideRow side title="New arrivals" note="The latest pieces to reach us from the makers." action={<Link to="/store?section=fresh#collection" className="bq-btn" data-testid="fresh-all">View all</Link>} testId="fresh">
      {fresh.map((p) => <div key={p.id} className="snap-start shrink-0 w-[62vw] sm:w-[236px]"><ProductCard p={p} /></div>)}
    </SlideRow>
  );
}

// The towns the pieces come from, each wearing a photograph of something made there
function Towns({ pieces }) {
  const towns = {};
  pieces.forEach((p) => {
    if (p.origin && p.image_url) (towns[p.origin] = towns[p.origin] || []).push(p);
  });
  const names = Object.keys(towns).sort((a, b) => towns[b].length - towns[a].length);
  if (names.length < ENOUGH) return null;
  return (
    <SlideRow title="Shop by town" note="Every craft has a home. Start from the place it was made." testId="towns">
      {names.map((t) => (
        <Link key={t} to={`/store?origin=${encodeURIComponent(t)}#collection`} className="group relative snap-start shrink-0 lg:shrink w-[58vw] sm:w-[250px] lg:flex-1 lg:min-w-[220px] overflow-hidden rounded-md bg-ao-well" data-testid={`town-${t.toLowerCase()}`}>
          {/* the last piece, so a town doesn't repeat the photograph its category wears */}
          <img src={img(towns[t][towns[t].length - 1].image_url)} alt="" loading="lazy" className="aspect-[3/4] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
          <span className="absolute inset-x-0 bottom-0 pt-24 pb-5 px-5 bg-gradient-to-t from-black/75 to-transparent text-white">
            <span className="block font-display text-[28px] leading-tight">{t}</span>
            <span className="block text-[15px]">{towns[t].length} {towns[t].length === 1 ? "piece" : "pieces"}</span>
          </span>
        </Link>
      ))}
    </SlideRow>
  );
}

// Who we are, for a shopper who has reached the end of the collection
function StoryBand() {
  return (
    <section className="mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 pt-20 sm:pt-28" data-testid="story-band">
      <div className="grid md:grid-cols-2 overflow-hidden rounded-md bg-ao-sunk border border-ao-line">
        <img src="/story/temple.jpg" alt="A carved sandstone temple gateway at sunrise" loading="lazy" className="h-[280px] md:h-[440px] w-full object-cover object-[50%_12%]" />
        <div className="px-6 py-10 sm:px-12 lg:px-16 self-center">
          <h2 className="font-display text-[32px] sm:text-[44px] leading-[1.1] text-ao-ink">Every thread carries a village.</h2>
          <p className="mt-5 max-w-[46ch] text-[17px] leading-[1.75] text-ao-ink-2">We bring handmade work from India's craft towns into one place, sourced directly from the people who made them famous.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/home" className="bq-btn">Read our story</Link>
            <Link to="/intro" className="bq-ghost">Watch it</Link>
          </div>
        </div>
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
      <nav aria-label="Category" className="flex flex-wrap items-center gap-1.5 text-[15px] text-ao-muted">
        {trail.map((n, i) => (
          <span key={n.id} className="inline-flex items-center gap-1.5">
            {i > 0 && <span aria-hidden>›</span>}
            {i < trail.length - 1 ? <button onClick={() => set("category", n.id)} className="hover:text-ao-ink">{n.name}</button> : <span className="text-ao-accent">{n.name}</span>}
          </span>
        ))}
        <button onClick={() => set("category", "")} className="ml-2 inline-flex items-center gap-1 rounded-full border border-ao-accent/60 pl-2.5 pr-1.5 py-0.5 text-[14px] text-ao-accent hover:bg-ao-btn/10" data-testid="category-clear">
          Clear <X className="h-3 w-3" aria-hidden />
        </button>
      </nav>
      {kids.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {kids.map((k) => (
            <button key={k.id} onClick={() => set("category", k.id)} className="rounded-full border border-ao-line px-3.5 py-1.5 text-[15px] text-ao-ink-2 hover:border-ao-accent/60 hover:text-ao-ink" data-testid={`subcategory-${k.id}`}>
              {k.name} <span className="text-ao-faint tabular-nums">{k.total}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const trigger = "h-10 rounded-md bg-transparent border-ao-line text-[16px] text-ao-ink focus:ring-ao-accent/50";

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
  const [pieces, setPieces] = useState([]);
  // Someone who has narrowed the collection wants the results, not the rows that lead into it
  const browsing = !category && !origin && !state && section === "all";

  useEffect(() => {
    api.get("/origins").then((r) => setOrigins(r.data)).catch(() => {});
    // Everything, for the rows above the collection, and one photograph per category for the arches
    api.get("/products").then((r) => {
      setPieces(r.data);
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
      {mode === "christmas" ? <ChristmasHero onShop={toCollection} /> : mode === "festive" ? <FestiveHero onShop={toCollection} /> : mode === "handwork" ? <HandworkHero onShop={toCollection} /> : <SceneHero onShop={toCollection} scene={mode === "default" ? "pottery" : mode === "handicrafts" ? "sujani" : mode === "blockprint" ? "workshop" : "drawer"} />}
      <Categories active={category} onPick={pickCategory} covers={covers} />
      {browsing && <Fresh pieces={pieces} />}
      {browsing && <Towns pieces={pieces} />}

      <section id="collection" ref={collection} className="mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 pt-14 sm:pt-20 scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div>
            <h2 className="font-display text-[32px] sm:text-[40px] leading-[1.1] text-ao-ink">The collection</h2>
            {category && <Shelf id={category} set={set} />}
            {state && (
              <p className="mt-3 flex flex-wrap items-center gap-2 text-[15px] text-ao-muted" data-testid="state-shelf">
                From <span className="text-ao-accent">{state}</span>
                <button onClick={() => set("state", "")} className="ml-1 inline-flex items-center gap-1 rounded-full border border-ao-accent/60 pl-2.5 pr-1.5 py-0.5 text-[14px] text-ao-accent hover:bg-ao-btn/10" data-testid="state-clear">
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
                  <div className="aspect-[4/5] rounded-md bg-ao-well animate-pulse" />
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
            // hidden by its wrapper: .bq-ghost sets its own display, which would win over sm:hidden
            <div className="sm:hidden mt-8">
              <button onClick={() => setExpanded(true)} className="bq-ghost w-full" data-testid="show-more">
                Show {hidden} more {hidden === 1 ? "piece" : "pieces"}
              </button>
            </div>
          )}
        </div>
      </section>
      {browsing && <StoryBand />}
      <BoutiqueFooter />
    </div>
  );
}
