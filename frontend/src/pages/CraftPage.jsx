import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { ProductCard } from "@/components/site/ProductCard";
import { CRAFT_COLORS, useCrafts } from "@/lib/crafts";
import { api, img } from "@/lib/api";

export default function CraftPage() {
  const { slug } = useParams();
  const [craft, setCraft] = useState(null);
  const [missing, setMissing] = useState(false);
  const [items, setItems] = useState(null);
  const crafts = useCrafts();
  const color = CRAFT_COLORS[slug] || "#D4AF37";

  useEffect(() => {
    setCraft(null);
    setMissing(false);
    setItems(null);
    api.get(`/categories/${slug}`).then((r) => setCraft(r.data)).catch(() => setMissing(true));
    api.get("/products", { params: { category: slug } }).then((r) => setItems(r.data)).catch(() => setItems([]));
  }, [slug]);

  return (
    <div className="min-h-screen" style={{ "--craft": color }} data-testid="craft-page">
      <Header />
      {missing && (
        <div className="mx-auto max-w-6xl px-6 pt-40">
          <p className="font-serif-it text-2xl text-[#A89F91]">We couldn't find that craft.</p>
          <Link to="/store" className="mt-6 inline-flex items-center gap-2 text-sm text-[#F3E5AB] underline underline-offset-4">Browse the whole store</Link>
        </div>
      )}
      {craft && (
        <>
          <section className="relative overflow-hidden pt-36 pb-20">
            {craft.hero_image && <img src={img(craft.hero_image)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />}
            <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse at 20% 30%, ${color}55, transparent 60%), linear-gradient(to bottom, transparent 40%, #0B0907)` }} />
            <div className="relative mx-auto max-w-6xl px-6">
              <Link to="/store" className="inline-flex items-center gap-2 text-sm text-[#A89F91] hover:text-[#F3E5AB]" data-testid="craft-back"><ArrowLeft className="h-4 w-4" /> All crafts</Link>
              <h1 className="font-display mt-8 leading-[0.9] text-[clamp(3.5rem,11vw,9rem)]" style={{ color: "#F5EFE6", textShadow: `0 0 60px ${color}` }} data-testid="craft-name">{craft.name}</h1>
              <p className="font-serif-it text-2xl sm:text-3xl mt-4 text-[#F3E5AB]">{craft.tagline}</p>
              <p className="mt-8 max-w-[60ch] text-lg leading-relaxed text-[#D8CFC2]" data-testid="craft-intro">{craft.intro}</p>
              <p className="mt-4 text-sm text-[#A89F91]">From {craft.region}</p>
            </div>
          </section>

          <section className="mx-auto max-w-6xl px-6 py-16 grid lg:grid-cols-12 gap-12" data-testid="craft-story">
            <div className="lg:col-span-7">
              <h2 className="font-display text-3xl">How it's made</h2>
              <ol className="mt-8 space-y-0">
                {craft.steps.map((s, i) => (
                  <li key={i} className="grid grid-cols-[3.5rem_1fr] gap-4 py-5 border-t" style={{ borderColor: `${color}55` }}>
                    <span className="font-display text-3xl leading-none" style={{ color }}>{i + 1}</span>
                    <p className="text-[#D8CFC2] leading-relaxed">{s}</p>
                  </li>
                ))}
              </ol>
            </div>
            <div className="lg:col-span-5 space-y-10">
              <div className="rounded-sm p-6" style={{ background: `${color}1A`, borderLeft: `3px solid ${color}` }}>
                <h2 className="font-display text-2xl">Motifs and meaning</h2>
                <p className="mt-3 text-[#D8CFC2] leading-relaxed">{craft.motifs}</p>
              </div>
              <div>
                <h2 className="font-display text-2xl">Caring for it</h2>
                <p className="mt-3 text-[#A89F91] leading-relaxed">{craft.care}</p>
              </div>
            </div>
          </section>

          <section className="mx-auto max-w-6xl px-6 py-12" data-testid="craft-products">
            <h2 className="font-display text-3xl">Shop {craft.name.toLowerCase()}</h2>
            {items === null && <p className="mt-6 text-[#6E6558]">Loading pieces…</p>}
            {items?.length === 0 && (
              <p className="mt-6 font-serif-it text-2xl text-[#A89F91]" data-testid="craft-empty">New pieces are on their way. Explore the other crafts in the meantime.</p>
            )}
            <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-10">
              {items?.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}
            </div>
          </section>

          {crafts?.length > 0 && (
            <nav className="mx-auto max-w-6xl px-6 pt-8 flex flex-wrap gap-3" aria-label="Other crafts">
              {crafts.filter((c) => c.slug !== slug).map((c) => (
                <Link key={c.slug} to={`/crafts/${c.slug}`} className="rounded-full border px-4 py-2 text-sm text-[#F3E5AB] hover:bg-white/5" style={{ borderColor: CRAFT_COLORS[c.slug] }}>{c.name}</Link>
              ))}
            </nav>
          )}
        </>
      )}
      <Footer />
    </div>
  );
}
