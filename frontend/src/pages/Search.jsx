import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Search as SearchIcon, X } from "lucide-react";
import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { BoutiqueFooter } from "@/components/site/BoutiqueFooter";
import { ProductCard } from "@/components/site/ProductCard";
import { api } from "@/lib/api";

const norm = (s) => String(s || "").toLowerCase();

// Every word typed must appear somewhere in the piece's name, town, category or description
const matches = (p, words) => {
  const hay = [p.name, p.origin, p.category, p.description].map(norm).join(" ");
  return words.every((w) => hay.includes(w));
};

export default function Search() {
  const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState(sp.get("q") || "");
  const [all, setAll] = useState(null);
  const [failed, setFailed] = useState(false);
  const input = useRef(null);

  useEffect(() => {
    input.current?.focus();
    Promise.all([api.get("/products"), api.get("/products", { params: { section: "other" } }).catch(() => ({ data: [] }))])
      .then(([a, b]) => setAll([...a.data, ...b.data.filter((x) => !a.data.some((y) => y.id === x.id))]))
      .catch(() => setFailed(true));
  }, []);

  // Keep the query in the address so a search can be shared or reopened with the back button
  useEffect(() => {
    const t = setTimeout(() => setSp(q.trim() ? { q: q.trim() } : {}, { replace: true }), 250);
    return () => clearTimeout(t);
  }, [q, setSp]);

  const words = norm(q).split(/\s+/).filter(Boolean);
  const results = useMemo(() => (all ? (words.length ? all.filter((p) => matches(p, words)) : all) : null), [all, q]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="boutique min-h-screen" data-testid="search-page">
      <BoutiqueHeader />
      <div className="mx-auto max-w-[1240px] px-4 sm:px-8 pt-10 sm:pt-14">
        <h1 className="font-display text-[36px] sm:text-[48px] leading-none text-[#F3E6D3]">Search the collection</h1>
        <form onSubmit={(e) => { e.preventDefault(); input.current?.blur(); }} role="search" className="mt-7 relative max-w-[820px]">
          <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-[#BFA58A]" strokeWidth={1.6} />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Try Banarasi, Mysore silk or red"
            aria-label="Search by name, town, craft or material"
            className="w-full h-[52px] rounded-md bg-[#1C100B] border border-[#4A3226] pl-12 pr-12 text-[16px] text-[#F3E6D3] placeholder:text-[#8F7A66] outline-none focus:border-[#E9C48C]/70 transition-colors"
            data-testid="search-input"
          />
          {q && (
            <button type="button" onClick={() => { setQ(""); input.current?.focus(); }} className="absolute right-2 top-1/2 -translate-y-1/2 h-9 w-9 grid place-items-center rounded-full text-[#BFA58A] hover:text-[#F3E6D3] hover:bg-white/5" aria-label="Clear search" data-testid="search-clear">
              <X className="h-4 w-4" />
            </button>
          )}
        </form>

        <p className="text-[14px] text-[#BFA58A] mt-5 h-5" aria-live="polite" data-testid="search-count">
          {failed ? "The collection couldn't be loaded. Refresh the page to try again." :
            results === null ? "Loading the collection…" :
            !words.length ? `All ${results.length} pieces` :
            results.length ? `${results.length} ${results.length === 1 ? "piece matches" : "pieces match"} “${q.trim()}”` : ""}
        </p>

        {results?.length === 0 && words.length > 0 && (
          <div className="py-10" data-testid="search-empty">
            <p className="font-display text-3xl text-[#F3E6D3]">Nothing matches “{q.trim()}”.</p>
            <p className="text-[#BFA58A] mt-3">Check the spelling, or search by a town such as Kanchipuram or a material such as silk.</p>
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
