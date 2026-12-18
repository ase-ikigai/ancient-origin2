import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { ProductCard } from "@/components/site/ProductCard";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api } from "@/lib/api";
import { CRAFT_COLORS, useCrafts } from "@/lib/crafts";

const SECTIONS = [
  { k: "all", l: "Everything" },
  { k: "fresh", l: "Fresh Arrivals" },
  { k: "clearance", l: "Clearance Sale" },
  { k: "out", l: "Out of Stock" },
  { k: "other", l: "Other" },
];

export default function Store() {
  const [sp, setSp] = useSearchParams();
  const section = sp.get("section") || "all";
  const origin = sp.get("origin") || "";
  const sort = sp.get("sort") || "newest";
  const craft = sp.get("craft") || "";
  const crafts = useCrafts();
  const pickCraft = (slug) => {
    const n = new URLSearchParams(sp);
    slug ? n.set("craft", slug) : n.delete("craft");
    n.delete("origin");
    if (section === "other") n.delete("section");
    setSp(n);
  };
  const [items, setItems] = useState(null);
  const [origins, setOrigins] = useState([]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const set = (k, v) => {
    const n = new URLSearchParams(sp);
    v ? n.set(k, v) : n.delete(k);
    setSp(n);
  };

  useEffect(() => {
    api.get("/origins", { params: { category: craft } }).then((r) => setOrigins(r.data)).catch(() => {});
  }, [craft]);

  useEffect(() => {
    setItems(null);
    setFailed(false);
    const other = section === "other";
    api.get("/products", { params: { section, origin: other ? "" : origin, sort, category: other ? "" : craft } })
      .then((r) => setItems(r.data))
      .catch(() => setFailed(true));
  }, [section, origin, sort, craft, attempt]);

  return (
    <div className="min-h-screen" data-testid="store-page">
      <Header />
      <div className="bg-[radial-gradient(ellipse_at_10%_0%,rgba(51,38,28,0.6),transparent_60%)]">
      <section className="relative pt-40 sm:pt-44 pb-12 px-4 sm:px-8 mx-auto max-w-[1400px]">
        <p className="eyebrow">The collection</p>
        <h1 className="font-display text-[clamp(3rem,6vw,5rem)] leading-[1.02] text-[#F2EDE4] mt-4">Made by hand, across India.</h1>
        <p className="text-[17px] text-[#BDB5A8] leading-relaxed mt-4 max-w-xl">Sarees, handlooms, leather, jackets and blue pottery, straight from the towns that made them famous. Choose a craft, a region, or what just arrived.</p>
        {crafts?.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-2" data-testid="craft-filter">
            <button onClick={() => pickCraft("")} className={`rounded px-4 py-2 text-[15px] border transition-colors ${!craft ? "border-[#C4A574] bg-[#C4A574] text-[#14110D]" : "border-[#35312B] text-[#A8A196] hover:text-[#F2EDE4]"}`} data-testid="craft-filter-all">All crafts</button>
            {crafts.map((c) => (
              <button key={c.slug} onClick={() => pickCraft(c.slug)} className={`rounded px-4 py-2 text-[15px] border transition-colors ${craft === c.slug ? "text-[#F2EDE4]" : "text-[#A8A196] hover:text-[#F2EDE4]"}`} style={{ borderColor: CRAFT_COLORS[c.slug], background: craft === c.slug ? CRAFT_COLORS[c.slug] : "transparent" }} data-testid={`craft-filter-${c.slug}`}>
                {c.name}
              </button>
            ))}
          </div>
        )}
        {craft && <a href={`/crafts/${craft}`} className="link-gold mt-5 inline-block text-[15px]" data-testid="craft-story-link">Read the story behind this craft</a>}
      </section>
      </div>

      <div className="sticky top-20 sm:top-24 z-40 bg-[#100F0D]/90 backdrop-blur-xl border-y border-[#2A2723]">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-8 pt-3 flex flex-col lg:flex-row lg:items-end gap-3 justify-between">
          <div className="flex gap-7 overflow-x-auto scrollbar-thin">
            {SECTIONS.map((s) => (
              <button key={s.k} onClick={() => set("section", s.k === "all" ? "" : s.k)} className={`shrink-0 pb-3.5 pt-2 text-[15px] border-b-2 transition-colors ${section === s.k ? "border-[#C4A574] text-[#F2EDE4]" : "border-transparent text-[#A8A196] hover:text-[#F2EDE4]"}`} data-testid={`filter-${s.k}`}>
                {s.l}
              </button>
            ))}
          </div>
          <Select value={sort} onValueChange={(v) => set("sort", v === "newest" ? "" : v)}>
            <SelectTrigger className="w-full lg:w-60 mb-3 h-11 rounded bg-[#1A1816] border-[#35312B] text-[15px]" data-testid="sort-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-[#181614] border-[#C4A574]/25 text-[#F2EDE4]">
              <SelectItem value="newest" data-testid="sort-newest">Newest first</SelectItem>
              <SelectItem value="price_desc" data-testid="sort-price-desc">Price: High to Low</SelectItem>
              <SelectItem value="price_asc" data-testid="sort-price-asc">Price: Low to High</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {section !== "other" && origins.length > 0 && (
          <div className="mx-auto max-w-[1400px] px-4 sm:px-8 py-3 flex gap-2 overflow-x-auto scrollbar-thin border-t border-[#2A2723]">
            <button onClick={() => set("origin", "")} className={`shrink-0 text-sm rounded px-3.5 py-1.5 border transition-colors ${!origin ? "border-[#C4A574]/70 text-[#F2EDE4]" : "border-[#35312B] text-[#A8A196] hover:text-[#F2EDE4]"}`} data-testid="origin-filter-all">All regions</button>
            {origins.map((o) => (
              <button key={o} onClick={() => set("origin", o)} className={`shrink-0 text-sm rounded px-3.5 py-1.5 border transition-colors ${origin === o ? "border-[#C4A574]/70 text-[#F2EDE4]" : "border-[#35312B] text-[#A8A196] hover:text-[#F2EDE4]"}`} data-testid={`origin-filter-${o.toLowerCase()}`}>
                {o}
              </button>
            ))}
          </div>
        )}
      </div>

      <section className="mx-auto max-w-[1400px] px-4 sm:px-8 py-14">
        {failed ? (
          <p className="text-[#A8A196]" data-testid="store-error">The collection couldn't be loaded. <button onClick={() => setAttempt((n) => n + 1)} className="link-gold">Try again</button></p>
        ) : items === null && <p className="text-[#6F685E]">Unfolding the collection…</p>}
        {origin && items?.length === 0 && <p className="text-[#A8A196] mt-3">Showing {origin} only. <button onClick={() => set("origin", "")} className="link-gold">See all regions</button></p>}
        {items?.length === 0 && <p className="font-display text-3xl text-[#A8A196]" data-testid="store-empty">Nothing on these looms yet. Try another section.</p>}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 sm:gap-x-7 gap-y-14" data-testid="product-grid">
          {items?.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}
        </div>
      </section>
      <Footer />
    </div>
  );
}
