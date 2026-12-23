import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { GLIDE, SPRING } from "@/lib/motion";
import { Thumb } from "@/components/site/CategoryTiles";
import { arrange, useCategories } from "@/context/CategoriesContext";

const shelf = (id) => `/shop?category=${id}`;

// The owner's number (24 December 2026). All six always show: where the row is tight, a long name takes two lines
export const SHOWN = 6;

// A name in two halves of about the same length, so that it never takes more than two lines
function Name({ children }) {
  const words = children.split(" ");
  const cuts = words.map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]);
  const [a, b] = cuts.reduce((best, c) => (Math.max(...c.map((x) => x.length)) < Math.max(...best.map((x) => x.length)) ? c : best));
  return <span><span className="whitespace-nowrap">{a}</span>{b && <> <span className="whitespace-nowrap">{b}</span></>}</span>;
}

const sub = "flex items-center gap-2.5 py-1 text-[17px] font-bold leading-snug text-ao-ink hover:text-ao-accent";

// One part of a heading: sub headings with their sub-sub headings under them on a thread, in columns,
// then the sub headings that have nothing under them
function Part({ name, groups, single }) {
  return (
    <section className="mt-6 border-t border-ao-line/60 pt-5" data-testid={`panel-part-${name?.id || "rest"}`}>
      {name && <Link to={shelf(name.id)} className="mb-4 inline-flex items-center gap-3 font-display text-[21px] leading-tight text-ao-accent hover:underline underline-offset-4" data-testid={`panel-cat-${name.id}`}><Thumb of={name} className="h-12 w-12" />{name.name}</Link>}
      {groups.length > 0 && (
        <ul className="columns-2 md:columns-3 lg:columns-4 xl:columns-5 gap-x-8">
          {groups.map((k) => (
            <li key={k.id} className="mb-5 break-inside-avoid">
              <Link to={shelf(k.id)} className={sub} data-testid={`panel-cat-${k.id}`}><Thumb of={k} />{k.name}</Link>
              <ul className="mt-1 border-l border-ao-accent/40 pl-3">
                {k.children.map((g) => (
                  <li key={g.id}><Link to={shelf(g.id)} className="flex items-center gap-2.5 py-[3px] text-[16px] leading-snug text-ao-muted hover:text-ao-accent" data-testid={`panel-cat-${g.id}`}><Thumb of={g} className="h-9 w-9" />{g.name}</Link></li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
      {single.length > 0 && (
        <ul className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-8 gap-y-1 ${groups.length ? "mt-5" : ""}`}>
          {single.map((k) => <li key={k.id}><Link to={shelf(k.id)} className={sub} data-testid={`panel-cat-${k.id}`}><Thumb of={k} />{k.name}</Link></li>)}
        </ul>
      )}
    </section>
  );
}

// The first six top-level categories in the display order (Admin > Categories), in a row under the header. All
// of them, in the same order, are one press away in the menu that `onAll` opens. `lead` is the page link that
// starts the row, `next` the one after the categories, and `tail` the one that ends it.
// Pointing at one (or tapping it) opens a
// panel of everything inside it: the heading, its sub headings, and under each its sub-sub headings.
export function CategoryBar({ lead = null, next = null, tail = null, onAll }) {
  const { roots, byId, path } = useCategories();
  const loc = useLocation();
  const [open, setOpen] = useState(null);
  const hoverAt = useRef(0);
  const timer = useRef(null);
  const buttons = useRef({});

  // The shelf you're on lights up its top-level category
  const current = new URLSearchParams(loc.search).get("category");
  const here = current && byId[current] ? path(current)[0].id : null;

  useEffect(() => setOpen(null), [loc.pathname, loc.search]);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (!roots.length) return null;

  const later = (fn, ms) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(fn, ms);
  };
  const hover = (id) => later(() => {
    hoverAt.current = Date.now();
    setOpen(id);
  }, 120);
  // A click straight after the pointer opened it keeps it open; otherwise a click toggles
  const click = (id) => {
    clearTimeout(timer.current);
    if (open === id && Date.now() - hoverAt.current > 400) setOpen(null);
    else setOpen(id);
  };
  const close = () => {
    const id = open;
    setOpen(null);
    buttons.current[id]?.focus();
  };

  const shown = roots.slice(0, SHOWN);
  const node = open && byId[open];
  return (
    <div
      className="relative border-t border-ao-line/60"
      onMouseLeave={() => later(() => setOpen(null), 180)}
      onKeyDown={(e) => e.key === "Escape" && open && close()}
      data-testid="category-bar"
    >
      <div className="mx-auto max-w-[1520px] px-3 sm:px-8 xl:px-12 h-14 flex items-center gap-3 min-[1160px]:gap-4 min-[1360px]:gap-5 min-[1440px]:gap-7">
        {lead}
        <nav aria-label="Categories" className="min-w-0">
          <ul className="flex h-14 items-center gap-3 min-[1160px]:gap-4 min-[1360px]:gap-5 min-[1440px]:gap-7">
            {shown.map((r) => {
              const on = open === r.id;
              return (
                <li key={r.id}>
                  <button
                    ref={(el) => (buttons.current[r.id] = el)}
                    onMouseEnter={() => hover(r.id)}
                    onClick={() => click(r.id)}
                    aria-expanded={on}
                    aria-controls="category-panel"
                    aria-current={here === r.id ? "true" : undefined}
                    className={`h-14 inline-flex items-center gap-1 text-left text-[14px] leading-[1.15] min-[1160px]:text-[15px] min-[1360px]:text-[16px] min-[1440px]:text-[17px] transition-colors ${on || here === r.id ? "text-ao-accent" : "text-ao-ink-2 hover:text-ao-ink"}`}
                    data-testid={`bar-cat-${r.id}`}
                  >
                    <Name>{r.name}</Name>
                    <ChevronDown aria-hidden className={`h-4 w-4 shrink-0 max-[1179px]:hidden transition-transform duration-200 ${on ? "rotate-180" : ""}`} strokeWidth={1.8} />
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        {next}
        {onAll && <button onClick={onAll} className="h-14 text-left text-[14px] font-bold leading-[1.15] min-[1160px]:text-[15px] min-[1360px]:text-[16px] min-[1440px]:text-[17px] text-ao-ink hover:text-ao-accent" data-testid="nav-all">All categories</button>}
        {tail}
      </div>

      <AnimatePresence>
        {node && (
          <motion.div
            key="panel"
            id="category-panel"
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8, transition: { duration: 0.2, ease: GLIDE } }}
            transition={SPRING}
            onMouseEnter={() => clearTimeout(timer.current)}
            className="absolute inset-x-0 top-full border-y border-ao-line ao-surface shadow-[0_24px_40px_-24px_rgba(3,8,30,0.4)]"
            data-testid="category-panel"
          >
            <div key={node.id} className="ao-arrive mx-auto max-w-[1520px] px-5 sm:px-8 xl:px-12 py-7 max-h-[min(70vh,680px)] overflow-y-auto scrollbar-thin">
              <Link to={shelf(node.id)} className="font-display text-[24px] text-ao-ink hover:text-ao-accent" data-testid="panel-all">
                Everything in {node.name}
              </Link>
              {arrange(node).map((part) => <Part key={part.name?.id || "rest"} {...part} />)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
