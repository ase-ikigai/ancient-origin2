import { Link } from "react-router-dom";
import { CRAFT_COLORS, useCrafts } from "@/lib/crafts";
import { img } from "@/lib/api";

// Five temple arches, one per craft, each lit in the colour of its material.
// The hovered or focused arch widens to show its tagline.
export function CraftsStrip() {
  const crafts = useCrafts();
  if (!crafts?.length) return null;
  return (
    <section id="crafts" className="mx-auto max-w-6xl px-6 py-24" data-testid="crafts-strip">
      <p className="eyebrow">The crafts</p>
      <h2 className="font-display text-4xl sm:text-6xl mt-4 leading-tight max-w-[16ch] text-[#F2EDE4]">Five crafts of India, made by hand</h2>
      <div className="mt-12 flex flex-col md:flex-row gap-3 md:h-[32rem]">
        {crafts.map((c) => {
          const color = CRAFT_COLORS[c.slug];
          return (
            <Link
              key={c.slug}
              to={`/crafts/${c.slug}`}
              className="group relative overflow-hidden rounded-t-[999px] border p-1.5 min-h-48 md:min-h-0 md:flex-1 md:hover:flex-[2] md:focus-visible:flex-[2] transition-[flex] duration-500 motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E8D5AE]"
              style={{ borderColor: `${color}aa` }}
              data-testid={`craft-${c.slug}`}
            >
              <div className="relative h-full overflow-hidden rounded-t-[999px]" style={{ background: `linear-gradient(to top, #100F0D 12%, ${color}cc)` }}>
                {c.hero_image && <img src={img(c.hero_image)} alt="" className="absolute inset-0 h-full w-full object-cover mix-blend-overlay opacity-70" />}
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <p className="font-display text-3xl text-[#F2EDE4]">{c.name}</p>
                  <p className="font-display italic text-xl text-[#E8D5AE] md:opacity-0 md:group-hover:opacity-100 md:group-focus-visible:opacity-100 transition-opacity duration-300">{c.tagline}</p>
                  <p className="text-[13px] text-[#BDB5A8] mt-1">{c.region}</p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
