import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Reveal } from "@/components/site/Reveal";
import { useCategories } from "@/context/CategoriesContext";
import { off } from "@/lib/api";
import { GLIDE } from "@/lib/motion";

// Prema's holiday banners on the home page: five pictures, drawn by scripts/holiday-pictures, that
// dissolve from one to the next. They come down by themselves once the season is over.
export const OVER = new Date("2027-01-07T00:00:00+05:30");
export const STAY = 7000; // milliseconds each is shown

// `shelf` is the category its button opens, by name; without one, or if the owner has renamed it, the whole shop
export const BANNERS = [
  { k: "sleigh", title: "Prema is on her way", line: "With a sleigh full of sarees, toys and blue pottery, and an elephant who insisted on the antlers.", button: "See what's on board", tone: "#132B5E", alt: "Prema the peacock in a Santa hat, riding a red sleigh of presents past the full moon. A painted elephant wearing antlers pulls it over a sleeping town." },
  { k: "tree", title: "Deck the halls, desi style", line: "Torans, lanterns and brass for a home that's ready for company.", button: "Dress your home", shelf: "Home Décor/Linen", tone: "#134648", alt: "Prema the peacock in a Santa hat and scarf, carrying a red bauble to a snowy fir tree hung with jhumkas." },
  { k: "gifts", title: "Gifts with a story inside", line: "Pick one for each person on your list, and one for yourself. We won't tell.", button: "Find a gift", to: "/shop?section=hot", tone: "#7D0F3C", alt: "Prema the peacock with a big red bow, under a golden palace arch hung with marigolds, among presents wrapped in block prints." },
  { k: "newyear", title: "Ring it in with colour", line: "Sarees and drapes that are ready to dance until midnight.", button: "Dress for the party", shelf: "Sarees", tone: "#371761", alt: "Prema the peacock in a party hat, blowing a party horn by a lake palace as fireworks and sky lanterns light up the night." },
  { k: "chai", title: "Quilts, chai, repeat", line: "For cold evenings with nowhere to be. The laddoos are Prema's, but she might share.", button: "Get cosy", shelf: "Home Décor/Linen", tone: "#642A1A", alt: "Prema the peacock in earmuffs and a striped scarf by a snowy window, with a stack of quilts, a lantern, laddoos and a steaming cup of chai." },
];

// What is really taken off: only pieces that can be bought today, for less than their own price
export function saleLine(pieces) {
  const priced = pieces.filter((p) => p.price && p.in_stock);
  const cut = priced.filter((p) => p.sale_price && p.sale_price < p.price && off(p) > 0);
  const cuts = cut.map(off);
  if (!cuts.length) return null;
  const most = Math.max(...cuts);
  // The server ends the holiday prices with the season; a sale of the owner's own has no date to give
  const until = cut.every((p) => p.holiday_sale === p.sale_price) ? " until 6 January" : "";
  return (cuts.length === priced.length && cuts.every((n) => n === most) ? `${most}% off everything` : `Up to ${most}% off`) + until;
}

export function HolidayBanners({ pieces }) {
  const { flat } = useCategories();
  const still = useReducedMotion();
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false); // by its button
  const [held, setHeld] = useState(false); // while someone is reading or using it
  const from = useRef(null);
  const [up] = useState(() => Date.now() < OVER.getTime());
  const moving = up && !still && !paused && !held;

  useEffect(() => {
    if (!moving) return undefined;
    const t = setTimeout(() => setAt((n) => (n + 1) % BANNERS.length), STAY);
    return () => clearTimeout(t);
  }, [moving, at]);

  if (!up) return null;
  const go = (n) => setAt((n + BANNERS.length) % BANNERS.length);
  const swiped = (e) => {
    const by = e.changedTouches[0].clientX - from.current;
    if (Math.abs(by) > 45) go(at + (by < 0 ? 1 : -1));
  };
  const link = ({ to, shelf }) => {
    const found = shelf && flat.find((c) => c.name === shelf);
    return to || (found ? `/shop?category=${found.id}` : "/shop");
  };
  const sale = saleLine(pieces);
  const round = "grid h-11 w-11 place-items-center rounded-full text-white transition-colors hover:bg-black/50";
  return (
    <Reveal className="mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 pt-8 sm:pt-12">
      <section
        aria-roledescription="carousel" aria-label={sale ? "Holiday sale" : "Holiday specials"} data-testid="holiday-banners"
        className="relative isolate grid overflow-hidden rounded-[24px] text-white shadow-[0_30px_60px_-34px_rgb(0_0_0/0.6)]"
        onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}
        onTouchStart={(e) => { from.current = e.touches[0].clientX; }} onTouchEnd={swiped}
      >
        {BANNERS.map((b, i) => {
          const on = i === at;
          return (
            <motion.div
              key={b.k} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${BANNERS.length}`} aria-hidden={!on} data-testid={`holiday-${b.k}`}
              initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: still ? 0 : 0.8, ease: GLIDE }}
              className={`[grid-area:1/1] flex flex-col md:block md:h-[clamp(400px,40vw,620px)] ${on ? "z-10" : "pointer-events-none"}`} style={{ backgroundColor: b.tone }}
            >
              <img src={`/holiday/${b.k}.webp`} alt={b.alt} width="1600" height="800" loading="lazy" className="aspect-[4/3] w-full object-cover object-right md:absolute md:inset-0 md:aspect-auto md:h-full md:object-[100%_78%]" />
              <div className="flex flex-1 flex-col items-start px-6 pb-24 pt-6 md:absolute md:inset-y-0 md:left-0 md:w-[43%] md:justify-center md:pb-14 md:pt-0 md:pl-[4.5%] md:pr-4">
                <p className="rounded-full bg-[#FFE39A] px-4 py-1.5 text-[16px] font-bold text-[#4A1020]" data-testid={on ? "holiday-offer" : undefined}>{sale ? `Holiday sale: ${sale}` : "Holiday specials"}</p>
                <h2 className="mt-4 text-balance font-display text-[34px] leading-[1.06] text-white md:text-[clamp(32px,3.9vw,60px)]">{b.title}</h2>
                <p className="mt-3 max-w-[36ch] text-[17px] leading-relaxed text-white/95 lg:text-[19px]">{b.line}</p>
                <Link to={link(b)} tabIndex={on ? 0 : -1} className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-[#FFF8EA] px-6 text-[17px] font-bold text-[#4A1020] transition-colors hover:bg-white">{b.button} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
              </div>
            </motion.div>
          );
        })}
        <div className="absolute bottom-4 left-4 z-20 flex items-center rounded-full bg-black/45 p-0.5 md:left-[4%]">
          <button onClick={() => go(at - 1)} className={round} aria-label="Previous banner"><ChevronLeft className="h-5 w-5" aria-hidden /></button>
          <div className="flex">
            {BANNERS.map((b, i) => (
              <button key={b.k} onClick={() => go(i)} className="grid h-11 w-7 place-items-center" aria-label={`Banner ${i + 1}: ${b.title}`} aria-current={i === at || undefined}>
                <span className={`h-2.5 w-2.5 rounded-full transition-[transform,background-color] ${i === at ? "scale-125 bg-[#FFE39A]" : "bg-white/60"}`} />
              </button>
            ))}
          </div>
          <button onClick={() => go(at + 1)} className={round} aria-label="Next banner"><ChevronRight className="h-5 w-5" aria-hidden /></button>
          {!still && <button onClick={() => setPaused((p) => !p)} className={round} aria-label={paused ? "Play the banners" : "Pause the banners"}>{paused ? <Play className="h-4 w-4" aria-hidden /> : <Pause className="h-4 w-4" aria-hidden />}</button>}
        </div>
      </section>
    </Reveal>
  );
}
