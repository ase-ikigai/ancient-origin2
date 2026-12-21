import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useCategories } from "@/context/CategoriesContext";

const shelf = (id) => `/store?category=${id}#collection`;

// The top-level categories in a row under the header. Pointing at one (or tapping it) opens a
// panel of everything inside it, in columns; a subcategory with types of its own heads a group of
// them, so Sarees reads as one block of Kanjeevaram, Banaras and the rest.
export function CategoryBar() {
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

  const node = open && byId[open];
  return (
    <div
      className="relative border-t border-ao-line/60"
      onMouseLeave={() => later(() => setOpen(null), 180)}
      onKeyDown={(e) => e.key === "Escape" && open && close()}
      data-testid="category-bar"
    >
      <nav aria-label="Categories" className="mx-auto max-w-[1520px] px-3 sm:px-8 xl:px-12">
        <ul className="flex justify-[safe_center] gap-1 overflow-x-auto scrollbar-thin py-1.5 [mask-image:linear-gradient(to_right,transparent,#000_16px,#000_calc(100%-24px),transparent)]">
          {roots.map((r) => {
            const on = open === r.id;
            return (
              <li key={r.id} className="shrink-0">
                <button
                  ref={(el) => (buttons.current[r.id] = el)}
                  onMouseEnter={() => hover(r.id)}
                  onClick={() => click(r.id)}
                  aria-expanded={on}
                  aria-controls="category-panel"
                  aria-current={here === r.id ? "true" : undefined}
                  className={`h-9 px-4 rounded-full text-[16px] whitespace-nowrap transition-colors ${on ? "bg-ao-pop-fill text-ao-pop-ink" : here === r.id ? "text-ao-accent" : "text-ao-ink-2 hover:text-ao-ink"}`}
                  data-testid={`bar-cat-${r.id}`}
                >
                  {r.name}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <AnimatePresence>
        {node && (
          <motion.div
            key="panel"
            id="category-panel"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onMouseEnter={() => clearTimeout(timer.current)}
            className="absolute inset-x-0 top-full border-y border-ao-line ao-surface shadow-[0_24px_48px_-24px_rgba(3,8,30,0.9)]"
            data-testid="category-panel"
          >
            <div className="mx-auto max-w-[1520px] px-5 sm:px-8 xl:px-12 py-7 max-h-[min(62vh,560px)] overflow-y-auto scrollbar-thin">
              <Link to={shelf(node.id)} className="font-display text-[24px] text-ao-ink hover:text-ao-accent" data-testid="panel-all">
                Everything in {node.name}
              </Link>
              {node.children.length > 0 && (
                <ul className="mt-5 columns-2 md:columns-3 lg:columns-4 gap-x-10">
                  {node.children.map((k) =>
                    k.children.length ? (
                      <li key={k.id} className="mb-4">
                        <Link to={shelf(k.id)} className="block py-1 font-display text-[24px] text-ao-ink hover:text-ao-accent break-after-avoid" data-testid={`panel-cat-${k.id}`}>{k.name}</Link>
                        <ul>
                          {k.children.map((g) => (
                            <li key={g.id}><Link to={shelf(g.id)} className="block py-1 text-[16px] text-ao-muted hover:text-ao-accent" data-testid={`panel-cat-${g.id}`}>{g.name}</Link></li>
                          ))}
                        </ul>
                      </li>
                    ) : (
                      <li key={k.id} className="break-inside-avoid">
                        <Link to={shelf(k.id)} className="block py-1.5 text-[17px] text-ao-ink-2 hover:text-ao-accent" data-testid={`panel-cat-${k.id}`}>{k.name}</Link>
                      </li>
                    ),
                  )}
                </ul>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
