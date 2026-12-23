import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { X } from "lucide-react";
import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { BoutiqueFooter } from "@/components/site/BoutiqueFooter";
import { ProductCard } from "@/components/site/ProductCard";
import { RequestPiece } from "@/components/site/RequestPiece";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCategories } from "@/context/CategoriesContext";
import { breakable, Jharokha, PhotoCredits, Thumb, usePictures } from "@/components/site/CategoryTiles";
import { Photo } from "@/components/site/Photo";
import { Reveal } from "@/components/site/Reveal";
import { useTop } from "@/lib/useTop";
import { recall, remember } from "@/lib/shelf";
import { api } from "@/lib/api";

const SECTIONS = [
  { k: "all", l: "Everything" },
  { k: "fresh", l: "New arrivals" },
  { k: "best", l: "Best-sellers" },
  { k: "deals", l: "Special deals" },
  { k: "clearance", l: "Clearance sale" },
  { k: "out", l: "Out of stock" },
];

const pill = "inline-flex items-center shrink-0 rounded-full border px-4 py-2 sm:px-3.5 sm:py-1.5 text-[17px]";
// A row of them: on a phone one line that slides sideways to the edges of the screen, or they would fill it
const pills = "flex gap-2 sm:flex-wrap max-sm:-mx-4 max-sm:overflow-x-auto max-sm:whitespace-nowrap max-sm:px-4 max-sm:pb-1 max-sm:[scrollbar-width:none]";

// Where you are in the tree. With no category chosen, the top-level ones that have pieces, `counted`
// where everything in them is shown
function Shelf({ id, set, counted }) {
  const { path, roots } = useCategories();
  const trail = path(id);
  const kids = id ? [] : roots.filter((k) => k.total > 0);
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
        <div className={`mt-4 ${pills}`} data-testid="top-shelves">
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
    <nav aria-label={`Kinds of ${byId[here.parent_id].name}`} data-testid="kind-tabs">
      <div className={`mt-7 ${pills}`}>
      {beside.map((k) => (
        <Link key={k.id} to={`/shop?category=${k.id}`} aria-current={k.id === id ? "page" : undefined} className={`${pill} ${k.id === id ? "border-ao-btn bg-ao-btn font-semibold text-ao-btn-ink" : "border-ao-line bg-ao-raised text-ao-ink-2 hover:border-ao-accent/60 hover:text-ao-ink"}`} data-testid={`kind-${k.id}`}><Thumb of={k} className="-ml-2 mr-2 h-8 w-8 !rounded-full" />{k.name}</Link>
      ))}
      </div>
      <PhotoCredits of={beside} />
    </nav>
  );
}

// Pieces of one sub-category, as wide as they are many, so that small ones stand side by side.
const WIDTH = ["", "lg:col-span-1", "lg:col-span-2", "lg:col-span-3", "lg:col-span-4"];
const INSIDE = ["", "lg:grid-cols-1", "lg:grid-cols-2", "lg:grid-cols-3", "lg:grid-cols-4"];

function Group({ kind, pieces, under, to = `/shop?category=${kind.id}` }) {
  const wide = Math.min(4, pieces.length);
  const Name = under ? "h3" : "h2";
  return (
    <section className={`row-span-2 grid grid-rows-subgrid gap-y-4 ${pieces.length > 1 ? "col-span-2" : "col-span-1"} ${WIDTH[wide]}`} aria-label={kind.name} data-testid={`kind-of-${kind.id}`}>
      <Name className="self-end border-b border-ao-line-strong pb-2 text-[18px] font-bold leading-tight text-ao-ink sm:text-[21px]">
        {kind.more ? kind.name : <Link to={to} className="underline-offset-4 hover:underline">{kind.name}</Link>}
      </Name>
      <div className={`mb-7 grid gap-3 sm:gap-6 ${pieces.length > 1 ? "grid-cols-2" : "grid-cols-1"} ${INSIDE[wide]}`}>
        {pieces.map((p, i) => <Reveal key={p.id} i={i % 4}><ProductCard p={p} /></Reveal>)}
      </div>
    </section>
  );
}

const Plain = ({ pieces }) => <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3 xl:grid-cols-5">{pieces.map((p, i) => <Reveal key={p.id} i={i % 5}><ProductCard p={p} /></Reveal>)}</div>;

// Everything in one category under the names of its sub-categories, in the order of the menu. What is
// filed in the category itself comes last, or fills the whole of it if there are no sub-categories in use.
function Kept({ category, pieces, under = false }) {
  const { path } = useCategories();
  const depth = path(category.id).length;
  const inside = (id) => pieces.filter((p) => path(p.category_id)[depth]?.id === id);
  const groups = (category.children || []).map((kind) => ({ kind, items: inside(kind.id) })).filter((g) => g.items.length);
  const own = inside(undefined);
  if (!groups.length) return <Plain pieces={own} />;
  if (own.length) groups.push({ kind: { id: `more-${category.id}`, name: `More in ${category.name}`, more: true }, items: own });
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-6 lg:grid-cols-4" data-testid="kept">
      {groups.map(({ kind, items }) => <Group key={kind.id} kind={kind} pieces={items} under={under} />)}
    </div>
  );
}

// One category or state of the whole shop: its name, how many pieces it has, and the pieces
function Row({ id, name, to, count, children }) {
  return (
    <section className="mb-16 sm:mb-24" aria-label={name} data-testid={`shelf-${id}`}>
      <Reveal className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3 sm:mb-7">
        <h2 className="font-display text-[28px] sm:text-[36px] leading-[1.15] text-ao-ink">{to ? <Link to={to} className="hover:underline underline-offset-8 decoration-1">{name}</Link> : name}</h2>
        <p className="text-[17px] text-ao-muted">{count} {count === 1 ? "piece" : "pieces"}</p>
      </Reveal>
      {children}
    </section>
  );
}

// The whole shop, category by category in the order of the menu. A piece under no category comes last.
function ByCategory({ items }) {
  const { roots, path } = useCategories();
  const rows = [...roots, { name: "More from the shop" }].map((top) => ({ top, pieces: items.filter((p) => path(p.category_id)[0]?.id === top.id) })).filter((r) => r.pieces.length);
  return rows.map(({ top, pieces }) => (
    <Row key={top.id || "more"} id={top.id || "more"} name={top.name} to={top.id && `/shop?category=${top.id}`} count={pieces.length}>
      <Kept category={top} pieces={pieces} under />
    </Row>
  ));
}

// The same pieces, state by state from A to Z, each state's under the headings of the menu. Inside one
// category they need no headings. A piece under no state comes last.
function ByState({ items, category }) {
  const { roots, path } = useCategories();
  const names = [...new Set(items.map((p) => p.state).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const shelf = (state) => `/shop?state=${encodeURIComponent(state)}${category ? `&category=${category}` : ""}`;
  const rows = [...names, ""].map((state) => ({ state, pieces: items.filter((p) => (p.state || "") === state) })).filter((r) => r.pieces.length);
  return (
    <>
      {names.length > 1 && (
        <nav aria-label="States" className={`mb-10 ${pills}`} data-testid="state-pills">
          {names.map((n) => <Link key={n} to={shelf(n)} className={`${pill} border-ao-line bg-ao-raised text-ao-ink-2 hover:border-ao-accent/60 hover:text-ao-ink`}>{n}</Link>)}
        </nav>
      )}
      {rows.map(({ state, pieces }) => {
        const groups = category ? [] : roots.map((kind) => ({ kind, here: pieces.filter((p) => path(p.category_id)[0]?.id === kind.id) })).filter((g) => g.here.length);
        const rest = pieces.filter((p) => !groups.some((g) => g.here.includes(p)));
        return (
          <Row key={state} id={state || "no-state"} name={state || "Under no state yet"} to={state && shelf(state)} count={pieces.length}>
            {groups.length > 0 && (
              <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-6 lg:grid-cols-4">
                {groups.map(({ kind, here }) => <Group key={kind.id} kind={kind} pieces={here} under to={state ? `${shelf(state)}&category=${kind.id}` : undefined} />)}
              </div>
            )}
            {rest.length > 0 && <Plain pieces={rest} />}
          </Row>
        );
      })}
    </>
  );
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
  const { byId, flat, loaded } = useCategories();
  // An address from before a shelf was taken away opens the whole shop
  const section = SECTIONS.find((s) => s.k === sp.get("section"))?.k || "all";
  const origin = sp.get("origin") || "";
  // The whole shop, or a category, is set out by category and sub-category. A shelf like New arrivals isn't
  const usual = section === "all" ? "category" : "newest";
  const sort = sp.get("sort") || usual;
  const byState = sort === "state";
  const arranged = sort === "category" || byState;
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
    const shelf = { section, origin, category, state, sort: arranged ? "newest" : sort };
    setItems(recall(shelf));
    setFailed(false);
    api.get("/products", { params: shelf })
      .then((r) => remember(shelf, r.data) && !gone && setItems(r.data))
      .catch(() => !gone && setFailed(!recall(shelf)));
    return () => {
      gone = true;
    };
  }, [section, origin, category, state, sort, arranged, attempt]);

  // Pieces of one kind stand together, in the order of the menu
  const turn = arranged ? new Map(flat.map((c, i) => [c.id, i])) : null;
  const inOrder = turn && [...(items || [])].sort((a, b) => (turn.get(a.category_id) ?? 0) - (turn.get(b.category_id) ?? 0));
  const from = state ? `Crafts of ${state}` : origin && `From ${origin}`;
  const waiting = !failed && (items === null || (arranged && !loaded));
  // The whole of a category or state, with nothing in it to buy: an offer to take a request instead
  const nothing = Boolean(category || state) && section === "all" && !origin && Boolean(items) && items.every((p) => !p.in_stock);
  const title = byId[category]?.name || (section !== "all" && SECTIONS.find((s) => s.k === section)?.l) || from || "Everything in the shop";

  return (
    <div className="boutique min-h-screen" data-testid="shop-page">
      <BoutiqueHeader />
      <section className="mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 pt-10 sm:pt-14">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="min-w-0">
            <h1 className="font-display text-[34px] sm:text-[48px] leading-[1.1] text-ao-ink" data-testid="shop-title">{title}</h1>
            <Shelf id={category} set={set} counted={section === "all"} />
            {state && (
              <p className="mt-3 flex flex-wrap items-center gap-2 text-[17px] text-ao-muted" data-testid="state-shelf">
                Crafts of <span className="text-ao-accent">{state}</span>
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
            <Select value={sort} onValueChange={(v) => set("sort", v === usual ? "" : v)}>
              <SelectTrigger className={trigger} aria-label="Sort" data-testid="sort-select"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-ao-raised border-ao-line text-ao-ink">
                <SelectItem value="category" data-testid="sort-category">By category</SelectItem>
                <SelectItem value="state" data-testid="sort-state">By state</SelectItem>
                <SelectItem value="newest" data-testid="sort-newest">Newest first</SelectItem>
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
              <p className="text-ao-muted mt-3">{from || category ? "Nothing matches these filters right now." : "This shelf is empty for now."}</p>
              {(from || category || section !== "all") && <Link to="/shop" className="bq-ghost mt-6">Show everything</Link>}
            </div>
          )}
          {!waiting && items?.length > 0 && arranged && <div key={sp.toString()} data-testid="arranged">{byState ? <ByState items={inOrder} category={byId[category] ? category : ""} /> : byId[category] ? <Kept category={byId[category]} pieces={inOrder} /> : <ByCategory items={inOrder} />}</div>}
          {(waiting || !arranged) && <div key={sp.toString()} className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6" data-testid="product-grid">
            {waiting && <Fetching />}
            {!waiting && items?.map((p, i) => <Reveal key={p.id} i={i % 8}><ProductCard p={p} /></Reveal>)}
          </div>}
        </div>
      </section>
      <BoutiqueFooter />
    </div>
  );
}
