import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Embers } from "@/components/site/Embers";

const STATUE = "https://static.prod-images.emergentagent.com/jobs/55e8a073-484f-45a0-9ce0-724193ee87a9/images/d28d685fcb6cdf3f7713942eec30af8cf1349fd990dd564d1fe41db2654bd561.jpeg";
const DANCER = "https://static.prod-images.emergentagent.com/jobs/55e8a073-484f-45a0-9ce0-724193ee87a9/images/50224b2b7050c9b5b7f64171c4cf786da7ab46cefb77efae40ccb4bb05349139.jpeg";
const IMG = "https://static.prod-images.emergentagent.com/jobs/55e8a073-484f-45a0-9ce0-724193ee87a9/images/";

const ORIGINS = [
  { name: "Mysore", state: "Karnataka", img: "0dce0d2fb9734988389c078574fe1290216110c699e21dbda12a7d711d19b78f.jpeg" },
  { name: "Banaras", state: "Uttar Pradesh", img: "1ce0404c91c3e6df389cebfd516af16a111b0c8e44e597764487d3f14d34ea9f.jpeg" },
  { name: "Kanchipuram", state: "Tamil Nadu", img: "dabcce0a80c1d3568f7a1a5d33fa8dc03213dd36f478d74a789b81e85f9680ce.jpeg" },
  { name: "Paithan", state: "Maharashtra", img: "2e698f8fbc956c68b5c9b055dd5534ffee4870ebaad97f0b0476791a7bc7a0c5.jpeg" },
  { name: "Bishnupur", state: "West Bengal", img: "7a421613856a290dd64868c65af7422c5c1549d63478232c407ead17cd0b2e06.jpeg" },
  { name: "Kerala", state: "Kerala", img: "3d81d06734a58350ca14e16934c90d3957d28eb2d7d2ae266b890f973a85527f.jpeg" },
];

function ScrollStory() {
  const ref = useRef(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const statueO = useTransform(p, [0, 0.28, 0.42], [1, 1, 0]);
  const statueS = useTransform(p, [0, 0.42], [1, 1.18]);
  const introO = useTransform(p, [0, 0.12, 0.25], [1, 1, 0]);
  const dancerO = useTransform(p, [0.28, 0.45, 0.7, 0.88], [0, 1, 1, 0.45]);
  const dancerS = useTransform(p, [0.28, 1], [1.08, 1]);
  const midO = useTransform(p, [0.42, 0.52, 0.62, 0.68], [0, 1, 1, 0]);
  const titleO = useTransform(p, [0.66, 0.82], [0, 1]);
  const titleY = useTransform(p, [0.66, 0.85], [60, 0]);
  const hintO = useTransform(p, [0, 0.08], [1, 0]);

  return (
    <section ref={ref} className="relative h-[320vh]" data-testid="scroll-story">
      <div className="sticky top-0 h-screen overflow-hidden">
        <motion.img src={STATUE} alt="Ancient temple statue in ruins" style={{ opacity: statueO, scale: statueS }} className="absolute inset-0 h-full w-full object-cover grayscale-[35%]" />
        <motion.img src={DANCER} alt="Classical dancer in pose" style={{ opacity: dancerO, scale: dancerS }} className="absolute inset-0 h-full w-full object-cover object-top md:object-contain" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,#0B0907_85%)]" />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#0B0907] to-transparent" />
        <Embers />

        <motion.div style={{ opacity: introO }} className="absolute inset-x-0 bottom-24 px-6 text-center">
          <p className="text-[11px] uppercase tracking-[0.5em] text-[#A89F91]">Chapter I</p>
          <p className="font-serif-it text-3xl sm:text-5xl text-[#F5EFE6] mt-3">Stone remembers what time forgets.</p>
        </motion.div>
        <motion.div style={{ opacity: midO }} className="absolute left-6 md:left-16 bottom-28 max-w-sm">
          <p className="text-[11px] uppercase tracking-[0.5em] text-[#E06D3B]">Chapter II</p>
          <p className="font-serif-it text-3xl sm:text-4xl mt-3">And then, the stillness began to dance.</p>
        </motion.div>

        <motion.div style={{ opacity: titleO, y: titleY }} className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <p className="text-[11px] uppercase tracking-[0.5em] text-[#D4AF37] mb-6">Ancient Origin</p>
          <h1 className="font-display font-semibold text-4xl sm:text-5xl lg:text-7xl leading-[1.05] max-w-5xl" data-testid="hero-title">
            Tales of Indian <span className="gold-text">heritage</span>,<br /> redefined.
          </h1>
          <p className="font-serif-it text-xl sm:text-2xl text-[#A89F91] mt-6" data-testid="hero-subtitle">Sarees that speak for their own.</p>
          <Link to="/store" className="btn-glow mt-10 inline-flex items-center gap-3 rounded-full bg-[#D4AF37] px-8 py-4 text-sm font-semibold uppercase tracking-[0.2em] text-[#0B0907] hover:bg-[#F3E5AB]" data-testid="explore-store-button">
            Explore our store <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>

        <motion.div style={{ opacity: hintO }} className="absolute bottom-6 inset-x-0 text-center text-[10px] uppercase tracking-[0.4em] text-[#6E6558]">
          Scroll to awaken
        </motion.div>
      </div>
    </section>
  );
}

const INFO = [
  { k: "01", t: "What we do", d: "We bring handwoven silk sarees from India's great weaving towns into one place - Mysore crepe, Banarasi brocade, Kanjeevaram temple borders, Paithani peacocks and more - sourced directly from the looms that made them famous." },
  { k: "02", t: "About us", d: "[placeholder: a short paragraph about the founders, the team and the weaver families Ancient Origin works with.]" },
  { k: "03", t: "Who it's for", d: "For brides and their mothers, for collectors of craft, for the diaspora longing for home, and for anyone who believes a saree should carry a story - not just a pattern." },
  { k: "04", t: "Our history", d: "[placeholder: how Ancient Origin started - the first loom visited, the first saree sold, and the idea of connecting every corner of India through cloth.]" },
];

function Info() {
  return (
    <section id="about" className="mx-auto max-w-6xl px-6 py-28" data-testid="info-section">
      <div className="grid md:grid-cols-12 gap-12">
        <div className="md:col-span-4 md:sticky md:top-28 self-start">
          <p className="text-[11px] uppercase tracking-[0.5em] text-[#D4AF37]">Our story</p>
          <h2 className="font-display text-3xl sm:text-4xl mt-4 leading-tight">One nation.<br /><span className="font-serif-it text-[#E06D3B] normal-case">a thousand looms.</span></h2>
        </div>
        <div className="md:col-span-8 space-y-14">
          {INFO.map((x, i) => (
            <motion.div key={x.k} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.7, delay: i * 0.05 }} className="border-t border-[#D4AF37]/15 pt-8 grid sm:grid-cols-[80px_1fr] gap-4" data-testid={`info-${x.k}`}>
              <span className="font-display text-[#D4AF37]/60">{x.k}</span>
              <div>
                <h3 className="font-display text-xl tracking-wide">{x.t}</h3>
                <p className="mt-3 text-[#A89F91] leading-relaxed">{x.d}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Origins() {
  return (
    <section id="origins" className="py-24" data-testid="origins-strip">
      <div className="mx-auto max-w-6xl px-6 flex items-end justify-between gap-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.5em] text-[#D4AF37]">The origins</p>
          <h2 className="font-display text-3xl sm:text-4xl mt-4">From Mysore to <span className="font-serif-it text-[#E06D3B]">Banaras</span></h2>
        </div>
        <Link to="/store" className="hidden sm:inline text-xs uppercase tracking-[0.3em] text-[#A89F91] hover:text-[#F3E5AB]">All sarees →</Link>
      </div>
      <div className="mt-12 flex gap-5 overflow-x-auto scrollbar-thin px-6 pb-4 snap-x">
        {ORIGINS.map((o) => (
          <Link key={o.name} to={`/store?origin=${o.name}`} className="group relative shrink-0 snap-start w-60 sm:w-72 overflow-hidden rounded-sm" data-testid={`origin-${o.name.toLowerCase()}`}>
            <img src={IMG + o.img} alt={o.name} className="aspect-[3/4] w-full object-cover transition-transform duration-[1.2s] group-hover:scale-110" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0907] via-[#0B0907]/20 to-transparent" />
            <div className="absolute bottom-5 left-5">
              <p className="font-display text-2xl">{o.name}</p>
              <p className="font-serif-it text-[#A89F91]">{o.state}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function Landing() {
  return (
    <div className="bg-[#0B0907]" data-testid="landing-page">
      <Header />
      <ScrollStory />
      <div className="zari-divider mx-auto max-w-4xl" />
      <Info />
      <div className="zari-divider mx-auto max-w-4xl" />
      <Origins />
      <section className="mx-auto max-w-6xl px-6 py-20 text-center">
        <p className="font-serif-it text-3xl sm:text-4xl text-[#F5EFE6]">Every thread carries a village.</p>
        <Link to="/store" className="btn-glow mt-8 inline-flex items-center gap-3 rounded-full border border-[#D4AF37]/50 px-8 py-3.5 text-xs uppercase tracking-[0.25em] text-[#F3E5AB] hover:bg-[#D4AF37] hover:text-[#0B0907]" data-testid="explore-store-button-bottom">
          Explore our store <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
      <Footer />
    </div>
  );
}
