import { Link } from "react-router-dom";
import { CRAFT_COLORS, useCrafts } from "@/lib/crafts";
import { img } from "@/lib/api";

// Five tall panels, one per craft, each lit in the colour of its material.
// The hovered or focused panel widens to show its tagline.
export function CraftsStrip() {
  const crafts = useCrafts();
  if (!crafts?.length) return null;
  return (
    <section id="crafts" className="mx-auto max-w-6xl px-6 py-24" data-testid="crafts-strip">
      <h2 className="font-display text-3xl sm:text-5xl leading-tight max-w-[18ch]">Five crafts of India, made by hand</h2>
      <div className="mt-12 flex flex-col md:flex-row gap-3 md:h-[30rem]">
        {crafts.map((c) => {
          const color = CRAFT_COLORS[c.slug];
          return (
            <Link
              key={c.slug}
              to={`/crafts/${c.slug}`}
              className="group relative overflow-hidden rounded-sm min-h-40 md:min-h-0 md:flex-1 md:hover:flex-[2.2] md:focus-visible:flex-[2.2] transition-[flex] duration-500 motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F3E5AB]"
              style={{ background: `linear-gradient(to top, #0B0907 10%, ${color}cc)` }}
              data-testid={`craft-${c.slug}`}
            >
              {c.hero_image && <img src={img(c.hero_image)} alt="" className="absolute inset-0 h-full w-full object-cover mix-blend-overlay opacity-60" />}
              <div className="absolute inset-x-0 bottom-0 p-5">
                <p className="font-display text-2xl text-[#F5EFE6]">{c.name}</p>
                <p className="font-serif-it text-lg text-[#F3E5AB] md:opacity-0 md:group-hover:opacity-100 md:group-focus-visible:opacity-100 transition-opacity duration-300">{c.tagline}</p>
                <p className="text-xs text-[#D8CFC2]/80 mt-1">{c.region}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
