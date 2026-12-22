import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Search as SearchIcon, X } from "lucide-react";
import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { BoutiqueFooter } from "@/components/site/BoutiqueFooter";
import { ProductCard } from "@/components/site/ProductCard";
import { api } from "@/lib/api";
import { openChat } from "@/lib/chat";
import { useCategories } from "@/context/CategoriesContext";

const norm = (s) => String(s || "").toLowerCase();

// Every word typed must appear somewhere in the piece's name, town, categories or description
const matches = (p, words, label) => {
  const hay = [p.name, p.origin, p.category_id && label(p.category_id), p.description].map(norm).join(" ");
  return words.every((w) => hay.includes(w));
};

export default function Search() {
  const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState(sp.get("q") || "");
  // The header can send a search into one category
  const [cat, setCat] = useState(sp.get("category") || "");
  const [all, setAll] = useState(null);
  const [failed, setFailed] = useState(false);
  const input = useRef(null);
  const { label, byId, subtree } = useCategories();

  useEffect(() => {
    input.current?.focus();
    api.get("/products")
      .then((r) => setAll(r.data))
      .catch(() => setFailed(true));
  }, []);

  // Keep the query in the address so a search can be shared or reopened with the back button
  useEffect(() => {
    const t = setTimeout(() => setSp({ ...(q.trim() ? { q: q.trim() } : {}), ...(cat ? { category: cat } : {}) }, { replace: true }), 250);
    return () => clearTimeout(t);
  }, [q, cat, setSp]);

  const words = norm(q).split(/\s+/).filter(Boolean);
  const within = byId[cat];
  const results = useMemo(() => {
    if (!all) return null;
    const ids = within && subtree(cat);
    return all.filter((p) => (!ids || ids.includes(p.category_id)) && matches(p, words, label));
  }, [all, q, cat, label]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="boutique min-h-screen" data-testid="search-page">
      <BoutiqueHeader />
      <div className="mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 pt-10 sm:pt-14">
        <h1 className="font-display text-[36px] sm:text-[48px] leading-none text-ao-ink">Search the collection</h1>
        <form onSubmit={(e) => { e.preventDefault(); input.current?.blur(); }} role="search" className="mt-7 relative max-w-[820px]">
          <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-ao-muted" strokeWidth={1.6} />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Try Banarasi, Mysore silk or red"
            aria-label="Search by name, town, craft or material"
            className="w-full h-[52px] rounded-md bg-ao-sunk border border-ao-line pl-12 pr-12 text-[17px] text-ao-ink placeholder:text-ao-faint outline-none focus:border-ao-accent/70 transition-colors"
            data-testid="search-input"
          />
          {q && (
            <button type="button" onClick={() => { setQ(""); input.current?.focus(); }} className="absolute right-2 top-1/2 -translate-y-1/2 h-9 w-9 grid place-items-center rounded-full text-ao-muted hover:text-ao-ink hover:bg-ao-ink/5" aria-label="Clear search" data-testid="search-clear">
              <X className="h-4 w-4" />
            </button>
          )}
        </form>

        {within && (
          <button onClick={() => setCat("")} className="mt-4 inline-flex items-center gap-2 rounded-full border border-ao-accent/60 pl-4 pr-3 py-1.5 text-[17px] text-ao-accent hover:bg-ao-btn/10" data-testid="search-category">
            In {within.name} <X className="h-4 w-4" aria-hidden /><span className="sr-only">, search every category instead</span>
          </button>
        )}

        <p className="text-[17px] text-ao-muted mt-5 h-5" aria-live="polite" data-testid="search-count">
          {failed ? "The collection couldn't be loaded. Refresh the page to try again." :
            results === null ? "Loading the collection…" :
            !words.length ? (results.length === 1 ? "1 piece" : `All ${results.length} pieces`) :
            results.length ? `${results.length} ${results.length === 1 ? "piece matches" : "pieces match"} “${q.trim()}”` : ""}
        </p>

        {results?.length === 0 && words.length > 0 && (
          <div className="py-10" data-testid="search-empty">
            <p className="font-display text-3xl text-ao-ink">Nothing matches “{q.trim()}”.</p>
            <p className="text-ao-muted mt-3">Check the spelling, or search by a town such as Kanchipuram or a material such as silk.</p>
            <button onClick={() => openChat(`I'm looking for ${q.trim()}. Can you help me find it?`)} className="bq-ghost mt-6" data-testid="search-ask">Ask us to find it</button>
          </div>
        )}

        <motion.div layout className="mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3 sm:gap-x-6 gap-y-9">
          <AnimatePresence initial={false} mode="popLayout">
            {results?.map((p) => (
              <motion.div key={p.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.25 }}>
                <ProductCard p={p} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>
      <BoutiqueFooter />
    </div>
  );
}
