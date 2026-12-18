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
  const color = CRAFT_COLORS[slug] || "#C4A574";

  useEffect(() => {
    setCraft(null);
    setMissing(false);
    setItems(null);
    api.get(`/categories/${slug}`).then((r) => setCraft(r.data)).catch(() => setMissing(true));
    api.get("/products", { params: { category: slug } }).then((r) => setItems(r.data)).catch(() => setItems([]));
  }, [slug]);

  return (
    <div className="min-h-screen" data-testid="craft-page">
      <Header />
      {missing && (
        <div className="mx-auto max-w-[1400px] px-4 sm:px-8 pt-44">
          <p className="font-display text-3xl text-[#A8A196]">We couldn't find that craft.</p>
          <Link to="/store" className="link-gold mt-6 inline-block">Browse the whole store</Link>
        </div>
      )}
      {craft && (
        <>
          <section className="relative overflow-hidden pt-40 sm:pt-44 pb-20">
            {craft.hero_image && <img src={img(craft.hero_image)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />}
            <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse at 15% 25%, ${color}66, transparent 55%), linear-gradient(to bottom, transparent 45%, #100F0D)` }} />
            <div className="relative mx-auto max-w-[1400px] px-4 sm:px-8">
              <Link to="/store" className="inline-flex items-center gap-2 text-[15px] text-[#A8A196] hover:text-[#F2EDE4]" data-testid="craft-back"><ArrowLeft className="h-4 w-4" /> All crafts</Link>
              <h1 className="font-display mt-8 leading-[0.9] text-[clamp(4rem,12vw,10rem)] text-[#F2EDE4]" style={{ textShadow: `0 0 70px ${color}` }} data-testid="craft-name">{craft.name}</h1>
              <p className="font-display italic text-3xl mt-4 text-[#E8D5AE]">{craft.tagline}</p>
              <p className="mt-8 max-w-[60ch] text-[19px] leading-relaxed text-[#BDB5A8]" data-testid="craft-intro">{craft.intro}</p>
              <p className="mt-4 text-[15px] text-[#A8A196]">From {craft.region}</p>
            </div>
          </section>

          <section className="mx-auto max-w-[1400px] px-4 sm:px-8 py-16 grid lg:grid-cols-12 gap-12 lg:gap-20" data-testid="craft-story">
            <div className="lg:col-span-7">
              <h2 className="font-display text-4xl text-[#F2EDE4]">How it's made</h2>
              <ol className="mt-8">
                {craft.steps.map((s, i) => (
                  <li key={i} className="grid grid-cols-[4rem_1fr] gap-4 py-6 border-t border-[#35312B]">
                    <span className="font-display text-4xl leading-none" style={{ color }}>{i + 1}</span>
                    <p className="text-[17px] text-[#BDB5A8] leading-relaxed">{s}</p>
                  </li>
                ))}
              </ol>
            </div>
            <div className="lg:col-span-5 space-y-12">
              <div className="rounded-t-[10rem] border p-8 pt-14 text-center" style={{ borderColor: `${color}99`, background: `${color}14` }}>
                <h2 className="font-display text-3xl text-[#F2EDE4]">Motifs and meaning</h2>
                <p className="mt-4 text-[17px] text-[#BDB5A8] leading-relaxed">{craft.motifs}</p>
              </div>
              <div>
                <h2 className="font-display text-3xl text-[#F2EDE4]">Caring for it</h2>
                <p className="mt-3 text-[17px] text-[#A8A196] leading-relaxed">{craft.care}</p>
              </div>
            </div>
          </section>

          <section className="mx-auto max-w-[1400px] px-4 sm:px-8 py-12" data-testid="craft-products">
            <h2 className="font-display text-4xl text-[#F2EDE4]">Shop {craft.name.toLowerCase()}</h2>
            {items === null && <p className="mt-6 text-[#6F685E]">Loading pieces…</p>}
            {items?.length === 0 && <p className="mt-6 font-display text-3xl text-[#A8A196]" data-testid="craft-empty">New pieces are on their way. Explore the other crafts in the meantime.</p>}
            <div className="mt-10 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 sm:gap-x-7 gap-y-14">
              {items?.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}
            </div>
          </section>

          {crafts?.length > 0 && (
            <nav className="mx-auto max-w-[1400px] px-4 sm:px-8 pt-8 flex flex-wrap gap-3" aria-label="Other crafts">
              {crafts.filter((c) => c.slug !== slug).map((c) => (
                <Link key={c.slug} to={`/crafts/${c.slug}`} className="rounded border px-4 py-2 text-[15px] text-[#E8D5AE] hover:bg-white/5" style={{ borderColor: CRAFT_COLORS[c.slug] }}>{c.name}</Link>
              ))}
            </nav>
          )}
        </>
      )}
      <Footer />
    </div>
  );
}
