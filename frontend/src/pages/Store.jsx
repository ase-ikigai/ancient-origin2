import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { BoutiqueFooter } from "@/components/site/BoutiqueFooter";
import { ProductCard } from "@/components/site/ProductCard";
import { HeroScene } from "@/components/site/HeroScene";
import { SujaniScene } from "@/components/site/SujaniScene";
import { WorkshopScene } from "@/components/site/WorkshopScene";
import { HandworkArt } from "@/components/site/HandworkArt";
import { PotteryScene } from "@/components/site/PotteryScene";
import { useAuth } from "@/context/AuthContext";
import { useBrand } from "@/context/BrandContext";
import { useMode } from "@/context/ModeContext";
import { Trees } from "@/components/site/LookArt";
import { SANTA_SRC } from "@/components/site/santa";
import { HolidayBanners } from "@/components/site/HolidayBanners";
import { ShortStories } from "@/components/site/ShortStories";
import { GodawanTribute } from "@/components/site/GodawanTribute";
import { CategoryTiles } from "@/components/site/CategoryTiles";
import { useCategories } from "@/context/CategoriesContext";
import { Reviews } from "@/components/site/Reviews";
import { Reveal } from "@/components/site/Reveal";
import { useTop } from "@/lib/useTop";
import { useOpening } from "@/lib/useOpening";
import { recall, remember } from "@/lib/shelf";
import { api } from "@/lib/api";

const ease = [0.22, 1, 0.36, 1];

// A theme is only how the shop looks while you browse, like a season: every theme shows the same
// collection. So the opening words and the button are the same in every theme; only the picture
// beside them changes.
const reveal = (still, d) => ({ initial: still ? false : { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, delay: d, ease } });

function HeroWords({ onShop, still, center = false, glow = false }) {
  const { brand } = useBrand();
  // The company's line in two parts, broken after its first comma when it has one
  const line = brand.tagline || brand.name;
  const cut = line.indexOf(",") + 1;
  const shadow = glow ? "[text-shadow:0_2px_24px_rgb(var(--ao-page)/0.9)]" : "";
  return (
    <>
      <motion.p {...reveal(still, 0.5)} className={`font-heading font-serif-it text-[26px] lg:text-[28px] text-ao-accent ${shadow}`}>Handcrafted in India</motion.p>
      <motion.h1 {...reveal(still, 0.7)} className={`ao-hero-title font-display text-[clamp(2.8rem,5.4vw,5.4rem)] leading-[1.02] tracking-[-0.01em] text-ao-ink mt-3 ${shadow}`} data-testid="hero-title">
        {line.slice(0, cut)}
        <span className="block font-serif-it text-ao-accent">{line.slice(cut).trim()}</span>
      </motion.h1>
      <motion.p {...reveal(still, 0.9)} className={`hidden sm:block text-[19px] lg:text-[20px] leading-[1.7] text-ao-ink-2 mt-6 max-w-[34ch] ${center ? "mx-auto" : ""} ${shadow}`}>
        Sarees, handicrafts and jackets, straight from the towns that made them famous.
      </motion.p>
      <motion.div {...reveal(still, 1.05)}>
        <button onClick={onShop} className="bq-btn mt-8" data-testid="explore-store-button">Shop the collection</button>
      </motion.div>
    </>
  );
}

// The words on one side and a picture on the other, as two columns of one centred row so neither
// drifts to the edge on a wide screen. The picture is the craftsman painting a blue pottery vase
// (PotteryScene.jsx) in the default theme, crafters making sujani jackets (SujaniScene.jsx) in
// Handicrafts, the block-printing workshop (WorkshopScene.jsx) in Block Print, and the open
// jewellery drawer (HeroScene.jsx) otherwise.
const SCENES = {
  pottery: ({ rested }) => <PotteryScene rested={rested} className="w-full max-w-[640px] mx-auto" />,
  sujani: ({ rested }) => <SujaniScene rested={rested} className="w-full max-w-[660px] h-auto mx-auto" />,
  workshop: ({ rested }) => <WorkshopScene rested={rested} className="w-full max-w-[660px] h-auto mx-auto" />,
  drawer: ({ rested }) => <HeroScene rested={rested} className="w-full max-w-[640px] h-auto mx-auto" />,
};

function SceneHero({ onShop, still, scene }) {
  const Picture = SCENES[scene];
  return (
    <section className="relative overflow-hidden border-b border-ao-line bg-ao-sunk/60" data-testid="store-hero">
      <div className="mx-auto max-w-[1520px] px-5 sm:px-8 xl:px-12 pt-10 pb-6 md:py-8 grid md:grid-cols-2 items-center gap-8 lg:gap-14">
        <div className="relative z-10 flex flex-col items-center text-center md:items-start md:text-left">
          <HeroWords onShop={onShop} still={still} />
        </div>
        <Picture rested={still} />
      </div>
    </section>
  );
}

// The Christmas theme's picture: Santa in front of a full moon, waving, with a wrapped gift, behind
// a wood of snowy firs
function ChristmasHero({ onShop, still }) {
  return (
    <section className="relative overflow-hidden" data-testid="christmas-hero">
      <div className="mx-auto max-w-[1520px] px-5 sm:px-8 xl:px-12 pt-10 md:pt-14 grid md:grid-cols-[1.1fr_1fr] items-center gap-6">
        <div className="flex flex-col items-center text-center md:items-start md:text-left md:pb-32">
          <HeroWords onShop={onShop} still={still} />
        </div>
        <motion.div initial={still ? false : { opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.1, delay: 0.3, ease }} className="relative mx-auto w-[min(78vw,400px)] aspect-square">
          <div aria-hidden className="absolute top-[2%] inset-x-[2%] aspect-square rounded-full bg-[radial-gradient(circle_at_40%_38%,#FFF8E1,#F6E7BC_62%,#E9D49A)] shadow-[0_0_80px_10px_rgba(255,240,200,0.35)]" />
          <img src={SANTA_SRC} alt="Santa Claus waving and holding a wrapped gift" className="relative w-[82%] mx-auto pt-[6%]" data-testid="santa" />
        </motion.div>
      </div>
      <Trees className="relative -mt-14 sm:-mt-20" />
    </section>
  );
}

// The Festive theme's picture is the Diwali night behind the page, so the words sit over its sky
function FestiveHero({ onShop, still }) {
  return (
    <section className="ao-night relative z-0" data-testid="festive-hero">
      <div className="mx-auto max-w-[1520px] px-5 sm:px-8 xl:px-12 pt-16 pb-[30vh] sm:pt-24 sm:pb-[34vh] flex flex-col items-center text-center">
        <HeroWords onShop={onShop} still={still} center glow />
      </div>
    </section>
  );
}

// The Hand Work theme's picture runs round all four corners of the banner, so the words take the
// clear space in its middle; on a phone the hands work above and below them
function HandworkHero({ onShop, still }) {
  return (
    <section className="relative overflow-hidden border-b border-ao-line bg-ao-page" data-testid="handwork-hero">
      <HandworkArt rested={still} />
      <div className="relative z-10 mx-auto max-w-[1520px] px-5 py-[calc(33vw+28px)] md:py-0 md:h-[clamp(440px,47vw,800px)] flex flex-col items-center justify-center text-center md:[&_h1]:!text-[clamp(34px,4.4vw,76px)] md:[&_p]:max-w-[27vw]">
        <HeroWords onShop={onShop} still={still} center />
      </div>
    </section>
  );
}

const SCENE = { default: "pottery", handicrafts: "sujani", blockprint: "workshop" };
const HEROES = { christmas: ChristmasHero, festive: FestiveHero, handwork: HandworkHero };

// The theme's picture and the opening words. They play once every two hours on each device.
function Opening({ mode, onShop }) {
  const still = useOpening(mode);
  const Hero = HEROES[mode] || SceneHero;
  return <Hero onShop={onShop} still={still} scene={SCENE[mode] || "drawer"} />;
}

// What the owner has ticked in the workspace, two rows of it at most
const MOST = 8;

function Row({ title, note, section, items, showCategory = false }) {
  const { label } = useCategories();
  if (!items.length) return null;
  return (
    <section className="mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 pt-14 sm:pt-20" data-testid={`home-${section}`}>
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-[34px] sm:text-[44px] leading-[1.1] text-ao-ink">{title}</h2>
          <p className="mt-2 text-[18px] text-ao-muted">{note}</p>
        </div>
        {items.length > MOST && <Link to={`/shop?section=${section}`} className="bq-ghost" data-testid={`home-${section}-all`}>View all</Link>}
      </Reveal>
      <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        {items.slice(0, MOST).map((p, i) => <Reveal key={p.id} i={i % 4}><ProductCard p={p} categoryPath={showCategory ? label(p.category_id) : ""} /></Reveal>)}
      </div>
    </section>
  );
}

// Addresses from before the shop had a page of its own, like /store?category=…, still work
const MOVED = ["category", "section", "origin", "state", "sort"];

// The home page: the theme, Prema's holiday banners, the best-sellers and special deals, then at the foot every
// short story, the Godawan film, a window onto each category and what customers said
export default function Store() {
  const loc = useLocation();
  const old = new URLSearchParams(loc.search);
  if (MOVED.some((k) => old.has(k))) return <Navigate to={`/shop${loc.search}`} replace />;
  return <Home />;
}

function Home() {
  const { mode } = useMode();
  const { user } = useAuth();
  const nav = useNavigate();
  const [all, setAll] = useState(() => recall());
  const [failed, setFailed] = useState(false);
  useTop(useLocation().key);

  useEffect(() => {
    api.get("/products").then((r) => setAll(remember({}, r.data))).catch(() => setFailed(!recall()));
  }, []);

  const onShop = () => nav("/shop");
  const best = (all || []).filter((p) => p.is_best);
  const deals = (all || []).filter((p) => p.is_deal);
  // What the owner ticked themselves, then the shelf in its own order, as on the Hot page
  const hot = (all || []).filter((p) => p.is_hot).sort((a, b) => (a.hot_rank ?? -1) - (b.hot_rank ?? -1));
  return (
    <div className="boutique min-h-screen" data-testid="store-page">
      <BoutiqueHeader />
      <Opening key={mode} mode={mode} onShop={onShop} />
      <HolidayBanners pieces={all || []} />
      {failed && <p className="mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 pt-14 text-ao-muted" data-testid="store-error">Our best-sellers couldn't be loaded. Refresh the page to try again.</p>}
      <Row title="Hot right now" note="Our top picks from across the shop." section="hot" items={hot} showCategory />
      <Row title="Best-sellers" note="The pieces our customers love most." section="best" items={best} />
      <Row title="Special deals" note="Handpicked offers, while they last." section="deals" items={deals} />
      {all && !best.length && !deals.length && !hot.length && user?.role === "admin" && (
        <p className="mx-auto max-w-[1520px] px-4 sm:px-8 xl:px-12 pt-14 text-[18px] text-ao-muted" data-testid="home-hint">
          Only admins see this: nothing is ticked for the home page yet. Tick Hot right now, Best-seller or Special deal beside an item in your <Link to="/admin?view=inventory" className="link-gold">inventory</Link>.
        </p>
      )}
      <ShortStories />
      <GodawanTribute />
      <CategoryTiles pieces={all || []} />
      <Reviews />
      <BoutiqueFooter />
    </div>
  );
}
