import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { X } from "lucide-react";
import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { BoutiqueFooter } from "@/components/site/BoutiqueFooter";
import { ProductCard } from "@/components/site/ProductCard";
import { RequestPiece } from "@/components/site/RequestPiece";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCategories } from "@/context/CategoriesContext";
import { breakable, Jharokha, PhotoCredits, usePictures } from "@/components/site/CategoryTiles";
import { Photo } from "@/components/site/Photo";
import { Reveal } from "@/components/site/Reveal";
import { useTop } from "@/lib/useTop";
import { recall, remember } from "@/lib/shelf";
import { api } from "@/lib/api";

const SECTIONS = [
  { k: "all", l: "Everything" },
  { k: "fresh", l: "New arrivals" },
  { k: "hot", l: "Hot right now" },
  { k: "best", l: "Best-sellers" },
  { k: "deals", l: "Special deals" },
  { k: "clearance", l: "Clearance sale" },
  { k: "out", l: "Out of stock" },
];

const pill = "rounded-full border px-3.5 py-1.5 text-[17px]";

// Where you are in the tree. With no category chosen, the top-level ones that have pieces, `counted`
// where everything in them is shown, and only those with something `among` the pieces if given any
function Shelf({ id, set, counted, among }) {
  const { path, roots } = useCategories();
  const trail = path(id);
  const kids = id ? [] : roots.filter((k) => k.total > 0 && (!among || among.some((p) => path(p.category_id)[0]?.id === k.id)));
  if (!trail.length && !kids.length) return null;
  return (
    <div className="mt-3" data-testid="shelf">
      {trail.length > 0 && <nav aria-label="Category" className="flex flex-wrap items-center gap-1.5 text-[17px] text-ao-muted">
        {trail.map((n, i) => (
          <span key={n.id} className="inline-flex items-center gap-1.5">
            {i > 0 && <span aria-hidden>›</span>}
            {i < trail.length - 1 ? <button onClick={() => set("category", n.id)} className="hover:text-ao-ink">{n.name}</button> : <span className="text-ao-accent">{n.name}</span>}
          </span>
        ))}
        <button onClick={() => set("category", "")} className="ml-2 inline-flex items-center gap-1 rounded-full border border-ao-accent/60 pl-2.5 pr-1.5 py-0.5 text-[16px] text-ao-accent hover:bg-ao-btn/10" data-testid="category-clear">
          Clear <X className="h-3 w-3" aria-hidden />
        </button>
      </nav>}
      {kids.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {kids.map((k) => (
            <button key={k.id} onClick={() => set("category", k.id)} className={`${pill} border-ao-line bg-ao-raised text-ao-ink-2 hover:border-ao-accent/60 hover:text-ao-ink`} data-testid={`subcategory-${k.id}`}>
              {k.name}{counted && <> <span className="text-ao-faint tabular-nums">{k.total}</span></>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// The way on from a category's page. Sarees shows a window for each kind, Kanjeevaram one for each
// type, and the last level (All Kanjeevaram, Pure Zari…) its neighbours as tabs, with its own lit.
// Those with nothing in them yet are here too: their pages offer to take a request.
function Kinds({ id, pieces }) {
  const { byId } = useCategories();
  const pictureFor = usePictures(pieces);
  const here = byId[id];
  if (!here) return null;
  if (here.children.length)
    return (
      <nav aria-label={`Kinds of ${here.name}`} className="mt-8" data-testid="kinds">
        <Jharokha />
        <ul className="scrollbar-thin flex snap-x gap-4 overflow-x-auto pb-3 pt-2">
          {here.children.map((k) => {
            const src = pictureFor(k);
            return (
              <li key={k.id} className="w-[138px] shrink-0 snap-start sm:w-[164px]">
                <Link to={`/shop?category=${k.id}`} className="jh-tile block" data-testid={`subcategory-${k.id}`}>
                  <span className="jh-frame block aspect-[4/5]">
                    <span className="jh-view relative block h-full w-full bg-ao-well">
                      {src && <Photo src={src} alt="" loading="lazy" className="h-full w-full object-cover" />}
                      <span className="jh-name absolute inset-x-0 bottom-[9%] grid min-h-[52px] place-items-center px-2 py-1.5 text-center text-[16px] font-bold leading-tight text-ao-ink"><span>{breakable(k.name)}</span></span>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <PhotoCredits of={here.children} />
      </nav>
    );
  const beside = byId[here.parent_id]?.children || [];
  if (beside.length < 2) return null;
  return (
    <nav aria-label={`Kinds of ${byId[here.parent_id].name}`} className="mt-7 flex flex-wrap gap-2" data-testid="kind-tabs">
      {beside.map((k) => (
        <Link key={k.id} to={`/shop?category=${k.id}`} aria-current={k.id === id ? "page" : undefined} className={`${pill} ${k.id === id ? "border-ao-btn bg-ao-btn font-semibold text-ao-btn-ink" : "border-ao-line bg-ao-raised text-ao-ink-2 hover:border-ao-accent/60 hover:text-ao-ink"}`} data-testid={`kind-${k.id}`}>{k.name}</Link>
      ))}
    </nav>
  );
}

// The Hot page: the picks of each category under its name, in the order of the menu, with the way on
// to the rest of it. A piece filed under no category comes last.
function HotByCategory({ items }) {
  const { roots, path, label } = useCategories();
  const under = (id) => items.filter((p) => path(p.category_id)[0]?.id === id);
  const rows = [...roots, { name: "More of our picks" }].map((top) => ({ top, pieces: under(top.id) })).filter((r) => r.pieces.length);
  return rows.map(({ top, pieces }) => (
    <section key={top.id || "more"} className="mb-14 sm:mb-20" aria-label={top.name} data-testid={`hot-${top.id || "more"}`}>
      <Reveal className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <h2 className="font-display text-[28px] sm:text-[36px] leading-[1.15] text-ao-ink">{top.id ? <Link to={`/shop?category=${top.id}`} className="hover:underline underline-offset-8 decoration-1">{top.name}</Link> : top.name}</h2>
        {top.id && <Link to={`/shop?category=${top.id}`} className="bq-ghost" aria-label={`See all of ${top.name}`} data-testid={`hot-all-${top.id}`}>See all {top.total}</Link>}
      </Reveal>
      <div className="mt-6 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-6">
        {pieces.map((p, i) => <Reveal key={p.id} i={i % 5}><ProductCard p={p} categoryPath={label(p.category_id)} /></Reveal>)}
      </div>
    </section>
  ));
}

// Card-shaped places for the pieces while they are fetched, and a word if that takes a while
function Fetching() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 3500);
    return () => clearTimeout(t);
  }, []);
  return (
    <>
      <p role="status" className={`col-span-full text-[17px] text-ao-muted ${slow ? "" : "sr-only"}`} data-testid="fetching">{slow ? "Our pieces are taking longer than usual to load. Still trying…" : "Loading the pieces"}</p>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} aria-hidden className="overflow-hidden rounded-[18px] border border-ao-line-strong bg-ao-raised" data-testid="fetching-card">
          <div className="animate-pulse">
            <div className="aspect-square bg-ao-ink/10" />
            <div className="mx-auto mt-5 h-4 w-32 rounded bg-ao-ink/15" />
            <div className="mx-auto mt-2.5 h-4 w-16 rounded bg-ao-ink/15" />
            <div className="mx-4 mt-5 mb-4 h-11 rounded bg-ao-ink/10" />
          </div>
        </div>
      ))}
    </>
  );
}

const trigger = "h-11 rounded-md bg-ao-raised border-ao-line text-[17px] text-ao-ink focus:ring-ao-accent/50";

// One page for whatever was chosen (a category, a state, new arrivals, or everything), named for it
export default function Shop() {
  const [sp, setSp] = useSearchParams();
  const { byId, label, loaded } = useCategories();
  const section = sp.get("section") || "all";
  const origin = sp.get("origin") || "";
  const sort = sp.get("sort") || "newest";
  const category = sp.get("category") || "";
  const state = sp.get("state") || "";
  const [items, setItems] = useState(null);
  const [origins, setOrigins] = useState([]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useTop([category, state, section, origin].join("|"));

  const set = (k, v) => {
    const n = new URLSearchParams(sp);
    v ? n.set(k, v) : n.delete(k);
    setSp(n);
  };

  useEffect(() => {
    api.get("/origins").then((r) => setOrigins(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    let gone = false; // a slower answer for the shelf before this one is ignored
    const shelf = { section, origin, category, state, sort };
    setItems(recall(shelf));
    setFailed(false);
    api.get("/products", { params: shelf })
      .then((r) => remember(shelf, r.data) && !gone && setItems(r.data))
      .catch(() => !gone && setFailed(!recall(shelf)));
    return () => {
      gone = true;
    };
  }, [section, origin, category, state, sort, attempt]);

  const place = state || origin;
  const byCategory = section === "hot" && !category;
  const waiting = !failed && (items === null || (byCategory && !loaded));
  // The whole of a category or state, with nothing in it to buy: an offer to take a request instead
  const nothing = Boolean(category || state) && section === "all" && !origin && Boolean(items) && items.every((p) => !p.in_stock);
  const title = byId[category]?.name || (section !== "all" && SECTIONS.find((s) => s.k === section)?.l) || (place ? `From ${place}` : "Everything in the shop");

  return (
    <div className="boutique min-h-screen" data-testid="shop-page">
      <BoutiqueHeader />
      <section className="mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 pt-10 sm:pt-14">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <h1 className="font-display text-[36px] sm:text-[48px] leading-[1.1] text-ao-ink" data-testid="shop-title">{title}</h1>
            <Shelf id={category} set={set} counted={section === "all"} among={section === "hot" ? items || [] : null} />
            {state && (
              <p className="mt-3 flex flex-wrap items-center gap-2 text-[17px] text-ao-muted" data-testid="state-shelf">
                From <span className="text-ao-accent">{state}</span>
                <button onClick={() => set("state", "")} className="ml-1 inline-flex items-center gap-1 rounded-full border border-ao-accent/60 pl-2.5 pr-1.5 py-0.5 text-[16px] text-ao-accent hover:bg-ao-btn/10" data-testid="state-clear">
                  Clear <X className="h-3 w-3" aria-hidden />
                </button>
              </p>
            )}
          </div>
          <div className={`grid gap-3 ${origins.length ? "grid-cols-2 sm:grid-cols-3 sm:w-[600px] shrink-0" : "grid-cols-2 sm:w-[400px] shrink-0"}`}>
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
                <SelectItem value="newest" data-testid="sort-newest">{section === "hot" ? "Our picks first" : "Newest first"}</SelectItem>
                <SelectItem value="price_desc" data-testid="sort-price-desc">Price: high to low</SelectItem>
                <SelectItem value="price_asc" data-testid="sort-price-asc">Price: low to high</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Kinds id={category} pieces={items || []} />

        <div className="mt-9">
          {failed && (
            <p className="text-ao-muted" data-testid="store-error">These pieces couldn't be loaded. <button onClick={() => setAttempt((n) => n + 1)} className="text-ao-accent underline underline-offset-4">Try again</button></p>
          )}
          {nothing && <RequestPiece key={`${category}|${state}`} category={category} state={state} className={items.length ? "mb-12" : ""} />}
          {items?.length === 0 && !nothing && (
            <div className="py-16 text-center" data-testid="store-empty">
              <p className="font-display text-3xl text-ao-ink">Nothing here yet.</p>
              <p className="text-ao-muted mt-3">{place || category ? "Nothing matches these filters right now." : "This shelf is empty for now."}</p>
              {(place || category || section !== "all") && <Link to="/shop" className="bq-ghost mt-6">Show everything</Link>}
            </div>
          )}
          {byCategory && !waiting && items && <div key={sp.toString()}><HotByCategory items={items} /></div>}
          {(!byCategory || waiting) && <div key={sp.toString()} className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6" data-testid="product-grid">
            {waiting && <Fetching />}
            {!byCategory && items?.map((p, i) => <Reveal key={p.id} i={i % 8}><ProductCard p={p} categoryPath={section === "hot" ? label(p.category_id) : ""} /></Reveal>)}
          </div>}
        </div>
      </section>
      <BoutiqueFooter />
    </div>
  );
}
