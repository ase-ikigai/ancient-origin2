import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Embers } from "@/components/site/Embers";
import { useBrand } from "@/context/BrandContext";

function Mandala() {
  return (
    <svg viewBox="0 0 400 400" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[120vh] w-[120vh] opacity-[0.10] animate-[spin_120s_linear_infinite]" aria-hidden>
      {[190, 160, 130, 100].map((r, i) => (
        <circle key={r} cx="200" cy="200" r={r} fill="none" style={{ stroke: "rgb(var(--ao-accent))" }} strokeWidth={i % 2 ? 0.6 : 1} strokeDasharray={i % 2 ? "2 6" : "14 4"} />
      ))}
      {Array.from({ length: 24 }, (_, i) => (
        <ellipse key={i} cx="200" cy="55" rx="7" ry="22" fill="none" style={{ stroke: "rgb(var(--ao-pop))" }} strokeWidth="0.7" transform={`rotate(${i * 15} 200 200)`} />
      ))}
    </svg>
  );
}

function SideScript({ side, text }) {
  return (
    <p className={`hidden md:block absolute top-1/2 -translate-y-1/2 ${side === "left" ? "left-8" : "right-8"} font-display text-xs tracking-[0.7em] uppercase text-ao-accent/80`} style={{ writingMode: "vertical-rl", transform: side === "left" ? "translateY(-50%) rotate(180deg)" : undefined }}>
      {text}
    </p>
  );
}

// The three tales are paintings in public/story, served as AVIF with a JPEG for older browsers.
function Still({ name, alt = "", className }) {
  return (
    <picture>
      <source srcSet={`/story/${name}.avif`} type="image/avif" />
      <img src={`/story/${name}.jpg`} alt={alt} className={className} decoding="async" draggable={false} />
    </picture>
  );
}

// A tale fills the screen with no frame or corner of its own. Behind it, the same painting is
// blurred out to cover whatever the viewport leaves around a portrait image; the painting itself
// is feathered at every edge (.story-feather), so it dissolves into its own colours.
function Scene({ o, s, origin = "50% 50%", name, alt, testid }) {
  return (
    <motion.div style={{ opacity: o }} className="absolute inset-0" data-testid={testid}>
      <Still name={name} className="absolute inset-0 h-full w-full object-cover scale-125 blur-3xl opacity-70" />
      <motion.div style={{ scale: s, transformOrigin: origin }} className="absolute inset-0">
        <Still name={name} alt={alt} className="story-feather absolute left-1/2 top-0 h-full w-auto max-w-none -translate-x-1/2" />
      </motion.div>
    </motion.div>
  );
}

function Chapter({ o, num, color = "rgb(var(--ao-accent))", children, className }) {
  return (
    <motion.div style={{ opacity: o }} className={`absolute px-6 drop-shadow-[0_2px_14px_rgba(0,0,0,1)] ${className}`}>
      <p className="text-[11px] uppercase tracking-[0.5em]" style={{ color }}>Chapter {num}</p>
      <p className="font-display italic text-3xl sm:text-5xl text-ao-ink mt-3 leading-tight">{children}</p>
    </motion.div>
  );
}

export function ScrollStory() {
  const { brand } = useBrand();
  const ref = useRef(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const natO = useTransform(p, [0, 0.2, 0.3], [1, 1, 0]);
  const natS = useTransform(p, [0, 0.3], [1, 1.12]);
  const eyeO = useTransform(p, [0.22, 0.32, 0.44, 0.52], [0, 1, 1, 0]);
  const eyeS = useTransform(p, [0.22, 0.52], [1, 1.15]);
  const danO = useTransform(p, [0.44, 0.52, 0.8, 0.92], [0, 1, 1, 0.4]);
  const danS = useTransform(p, [0.46, 0.78], [3.4, 1]);
  const c1 = useTransform(p, [0, 0.12, 0.2], [1, 1, 0]);
  const c2 = useTransform(p, [0.3, 0.36, 0.44, 0.48], [0, 1, 1, 0]);
  const c3 = useTransform(p, [0.62, 0.68, 0.76, 0.8], [0, 1, 1, 0]);
  const titleO = useTransform(p, [0.8, 0.92], [0, 1]);
  const titleY = useTransform(p, [0.8, 0.95], [60, 0]);
  const hintO = useTransform(p, [0, 0.06], [1, 0]);

  return (
    <section ref={ref} className="relative h-[420vh]" data-testid="scroll-story">
      <div className="sticky top-0 h-screen overflow-hidden bg-ao-sunk">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_55%,rgb(var(--ao-raised))_0%,rgb(var(--ao-page))_75%)]" />
        <Mandala />
        <SideScript side="left" text="Tandava · Abhinaya · Nritta" />
        <SideScript side="right" text="Mysore · Banaras · Kanchipuram" />
        <Scene o={natO} s={natS} origin="50% 45%" name="nataraja" alt="Shiva as Nataraja, dancing in a ring of fire above a mountain river" testid="story-nataraja" />
        <Scene o={eyeO} s={eyeS} origin="50% 62%" name="temple" alt="A carved temple doorway opening onto the Ganga at sunrise, a Shiva lingam within" testid="story-creation" />
        <Scene o={danO} s={danS} origin="52% 33%" name="dancer" alt="A Bharatanatyam dancer holding a pose beneath the setting sun" testid="story-dancer" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgb(var(--ao-page))_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ao-sunk to-transparent" />
        <Embers />

        <Chapter o={c1} num="I" className="inset-x-0 bottom-24 text-center">In the beginning, there was the dance.</Chapter>
        <Chapter o={c2} num="II" color="rgb(var(--ao-pop))" className="inset-x-0 bottom-20 text-center">
          Then there was the creation.
          <span className="block font-sans text-base sm:text-xl text-ao-ink/75 mt-3 max-w-2xl mx-auto">Sage Bharata wrote the Natya Shastra, and India carved its first dance into stone.</span>
        </Chapter>
        <Chapter o={c3} num="III" className="left-0 md:left-10 bottom-24 max-w-md">Now, the whole of India dances to this creation.</Chapter>

        <motion.div style={{ opacity: titleO, y: titleY }} className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <p className="text-[11px] uppercase tracking-[0.6em] text-ao-accent mb-6">{brand.name}</p>
          <h1 className="font-display font-medium text-5xl sm:text-6xl lg:text-8xl leading-[0.95] tracking-tight max-w-6xl drop-shadow-[0_6px_30px_rgba(0,0,0,0.9)]" data-testid="hero-title">
            Tales of Indian <span className="italic font-medium gold-text">heritage,</span><br /> redefined.
          </h1>
          <p className="font-serif-it text-2xl sm:text-3xl text-ao-ink/80 mt-6" data-testid="hero-subtitle">Sarees that speak for their own.</p>
          <Link to="/store" className="btn-primary mt-10 min-w-[280px]" data-testid="explore-store-button">
            Explore our store <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>

        <motion.div style={{ opacity: hintO }} className="absolute bottom-6 left-6 md:left-0 md:inset-x-0 md:text-center text-[10px] uppercase tracking-[0.4em] text-ao-muted">
          Scroll to awaken
        </motion.div>
      </div>
    </section>
  );
}
