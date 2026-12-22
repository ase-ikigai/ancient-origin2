import { motion, useReducedMotion } from "framer-motion";
import { seeded } from "@/components/site/looks";

// The shop's opening picture: looking down into a jewellery drawer pulled out from under a dresser
// with a marigold garland on top. Velvet compartments hold a pair of jhumkas and a nath, a pile
// of bangles, bowls of kumkum and haldi, and a coiled pearl mala with two rings, and flowers spill
// over the drawer front. Flat and simple. The velvet wears the look's colour (--hs-velvet in
// index.css); the wood, gold, flowers and powders keep their own.
//
// It plays once as the page opens: the drawer slides out, the pieces settle into their places and
// the petals drift down last. With reduced motion it is simply drawn finished.

const GOLD = "#E0A72E";
const GOLD_DEEP = "#B9852A";
const KUMKUM = "#C8102E";
const HALDI = "#F2B705";
const WOOD = "#A0693A";
const WOOD_DEEP = "#7A4A22";
const WOOD_LIGHT = "#BF8550";
const PEARL = "#FFFDF5";
const ease = [0.22, 1, 0.36, 1];

function Marigold({ r }) {
  const ring = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    return <circle key={i} cx={Math.cos(a) * r * 0.72} cy={Math.sin(a) * r * 0.72} r={r * 0.42} fill="#F97316" />;
  });
  return (
    <g>
      <circle r={r} fill="#F59E0B" />
      {ring}
      <circle r={r * 0.5} fill="#FBBF24" />
      <circle r={r * 0.22} fill="#EA7A0C" />
    </g>
  );
}

const Petal = ({ c }) => <path d="M0 0C5-6 5-12 0-16C-5-12-5-6 0 0Z" fill={c} />;
const Leaf = () => <path d="M0 0C6-7 18-8 26 0C18 8 6 7 0 0Z" fill="#3F7D4E" />;

function Jhumka() {
  const beads = [PEARL, KUMKUM, "#2F8F5B", KUMKUM, PEARL];
  return (
    <g>
      <circle r="7" fill={GOLD} />
      <circle r="3.4" fill={KUMKUM} />
      <circle cy="11" r="2.6" fill={GOLD} />
      <path d="M-16 42Q-16 17 0 15Q16 17 16 42Z" fill={GOLD} />
      <path d="M-12 28Q0 22 12 28" stroke={GOLD_DEEP} strokeWidth="1.4" fill="none" />
      <ellipse cy="42" rx="17" ry="3.4" fill={GOLD_DEEP} />
      {beads.map((c, i) => (
        <g key={i}>
          <path d={`M${-12 + i * 6} 44V49`} stroke={GOLD_DEEP} strokeWidth="1" />
          <circle cx={-12 + i * 6} cy="51.5" r="2.6" fill={c} stroke={GOLD_DEEP} strokeWidth=".6" />
        </g>
      ))}
    </g>
  );
}

// A nose ring: a gold hoop strung with pearls along its lower curve and a kumkum-red stone
function Nath() {
  const pearls = [200, 225, 250, 275, 300, 325].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return <circle key={deg} cx={Math.cos(a) * -22} cy={Math.sin(a) * -22} r="3.2" fill={PEARL} stroke="#D9D2BE" strokeWidth=".6" />;
  });
  return (
    <g>
      <circle r="22" fill="none" stroke={GOLD} strokeWidth="2.6" />
      {pearls}
      <circle cx="-15" cy="-16" r="5" fill={KUMKUM} stroke={GOLD} strokeWidth="1.6" />
    </g>
  );
}

// Bangles lying in a pile, seen from above
function Bangles() {
  const rings = [[-14, -8, GOLD], [12, 4, KUMKUM], [-6, 12, "#2F8F5B"], [8, -12, GOLD]];
  return (
    <g>
      {rings.map(([x, y, c], i) => (
        <circle key={i} cx={x} cy={y} r="42" fill="none" stroke={c} strokeWidth={c === GOLD ? 6 : 8} />
      ))}
      <path d="M-46-20A42 42 0 0 1-24-46" stroke="#fff" strokeOpacity=".75" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    </g>
  );
}

// A brass bowl of powder, seen from above
function Bowl({ powder, r = 28 }) {
  return (
    <g>
      <circle r={r} fill={GOLD} />
      <circle r={r * 0.82} fill={GOLD_DEEP} />
      <circle r={r * 0.7} fill={powder} />
      <circle cx={-r * 0.2} cy={-r * 0.2} r={r * 0.28} fill="#fff" opacity=".22" />
    </g>
  );
}

// A string of pearls coiled in a spiral, bead touching bead, with a gold pendant at its end
export const MALA = (() => {
  const out = [];
  let a = 0;
  let r = 9;
  while (r < 52) {
    out.push([Math.round(Math.cos(a) * r * 10) / 10, Math.round(Math.sin(a) * r * 10) / 10]);
    const step = 8.6 / r; // one bead's width along the curve
    a += step;
    r += (9.6 / (Math.PI * 2)) * step; // the next coil sits one bead further out
  }
  return out;
})();
function Mala() {
  const [ex, ey] = MALA[MALA.length - 1];
  return (
    <g>
      <path d={`M${MALA.map(([x, y]) => `${x} ${y}`).join("L")}`} stroke="#D9D2BE" strokeWidth="1" fill="none" />
      {MALA.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.2" fill={PEARL} stroke="#D9D2BE" strokeWidth=".7" />)}
      <path d={`M${ex} ${ey}l8 10`} stroke={GOLD} strokeWidth="2" />
      <path d={`M${ex + 8} ${ey + 10}l9 6-6 11-11-6Z`} fill={GOLD} />
      <circle cx={ex + 9} cy={ey + 20} r="3" fill="#2F8F5B" />
    </g>
  );
}

const Ring = ({ stone }) => (
  <g>
    <circle r="11" fill="none" stroke={GOLD} strokeWidth="3.4" />
    <circle cy="-11" r="5" fill={stone} stroke={GOLD} strokeWidth="1.6" />
  </g>
);

// What lies in each compartment, in the order it settles
export const ITEMS = [
  { k: "jhumka-1", x: 126, y: 104, rot: -12, s: 2, el: <Jhumka /> },
  { k: "jhumka-2", x: 190, y: 160, rot: 14, s: 2, el: <Jhumka /> },
  { k: "nath", x: 154, y: 330, rot: 0, s: 1.4, el: <Nath /> },
  { k: "bangles", x: 338, y: 142, rot: 0, s: 1, el: <Bangles /> },
  { k: "kumkum", x: 306, y: 312, rot: 0, s: 1, el: <Bowl powder={KUMKUM} /> },
  { k: "haldi", x: 372, y: 322, rot: 0, s: 1, el: <Bowl powder={HALDI} r={26} /> },
  { k: "mala", x: 500, y: 146, rot: 20, s: 1, el: <Mala /> },
  { k: "ring-1", x: 476, y: 316, rot: -20, s: 1.3, el: <Ring stone={KUMKUM} /> },
  { k: "ring-2", x: 528, y: 340, rot: 30, s: 1.3, el: <Ring stone="#2F8F5B" /> },
];

// Flowers spilled over the drawer front and a few petals that fell inside. Positions come from a
// fixed seed so the picture is the same on every visit.
function spill() {
  const rnd = seeded(31);
  const out = [];
  [[60, 430, 16], [118, 452, 12], [548, 446, 15], [598, 418, 11], [500, 466, 10], [20, 400, 12]].forEach(([x, y, r], i) => out.push({ k: `m${i}`, x, y, rot: 0, el: <Marigold r={r} /> }));
  for (let i = 0; i < 18; i++) {
    const left = rnd() < 0.5;
    out.push({ k: `p${i}`, x: left ? 10 + rnd() * 170 : 460 + rnd() * 175, y: 400 + rnd() * 70, rot: Math.round(rnd() * 360), el: <Petal c={rnd() < 0.6 ? "#E11D48" : "#F43F5E"} /> });
  }
  [[290, 210], [400, 96], [230, 370], [560, 270], [96, 250]].forEach(([x, y], i) => out.push({ k: `in${i}`, x, y, rot: Math.round(rnd() * 360), el: <Petal c="#E11D48" /> }));
  [[150, 470], [590, 470]].forEach(([x, y], i) => out.push({ k: `l${i}`, x, y, rot: i ? 200 : -20, el: <Leaf /> }));
  return out;
}
export const SPILL = spill();

// The marigold garland lying along the top of the dresser
const GARLAND = Array.from({ length: 23 }, (_, i) => ({ x: 34 + i * 26, y: 28 + Math.sin(i * 0.55) * 5 }));

// `rested` draws it finished: it has played on this device lately (lib/useOpening.js)
export function HeroScene({ className = "", rested = false }) {
  const still = useReducedMotion() || rested;
  const play = (from, transition) => (still ? { initial: false } : { initial: from, animate: { opacity: 1, y: 0 }, transition });

  return (
    <svg viewBox="0 0 640 480" className={className} role="img" aria-label="An open jewellery drawer holding jhumkas, a nath, bangles, bowls of kumkum and haldi, a pearl mala and rings, with marigolds and rose petals" data-testid="hero-scene">
      <rect x="20" y="460" width="600" height="14" rx="7" className="hs-ground" />

      {/* the drawer slides out from under the dresser top */}
      <motion.g {...play({ y: -170 }, { duration: 1.1, delay: 0.25, ease })} data-testid="hero-drawer">
        <rect x="50" y="20" width="540" height="390" rx="10" fill={WOOD} />
        <rect x="66" y="36" width="508" height="360" rx="4" className="hs-velvet" />
        <rect x="66" y="36" width="508" height="16" className="hs-velvet-deep" />
        <rect x="66" y="36" width="10" height="360" className="hs-velvet-deep" />
        {/* the dividers between compartments */}
        <rect x="244" y="36" width="10" height="360" fill={WOOD_LIGHT} />
        <rect x="422" y="36" width="10" height="360" fill={WOOD_LIGHT} />
        <rect x="254" y="226" width="168" height="10" fill={WOOD_LIGHT} />
        <rect x="432" y="250" width="142" height="10" fill={WOOD_LIGHT} />

        {ITEMS.map((it, i) => (
          <g key={it.k} transform={`translate(${it.x} ${it.y}) rotate(${it.rot}) scale(${it.s})`}>
            <motion.g {...play({ opacity: 0, y: -28 }, { type: "spring", stiffness: 240, damping: 15, delay: 1.2 + i * 0.09 })} data-testid={`hero-item-${it.k}`}>{it.el}</motion.g>
          </g>
        ))}

        {/* the drawer front, with its brass pull */}
        <rect x="34" y="398" width="572" height="58" rx="8" fill={WOOD_DEEP} />
        <rect x="48" y="408" width="544" height="38" rx="4" fill="none" stroke={WOOD_LIGHT} strokeOpacity=".55" strokeWidth="1.5" />
        <rect x="290" y="414" width="60" height="18" rx="9" fill={GOLD_DEEP} />
        <path d="M300 424Q320 452 340 424" stroke={GOLD} strokeWidth="5" fill="none" strokeLinecap="round" />
      </motion.g>

      {/* the dresser top, with a marigold garland along it */}
      <motion.g {...play({ opacity: 0 }, { duration: 0.6, delay: 0.05 })}>
        <rect x="0" y="0" width="640" height="52" fill={WOOD_LIGHT} />
        <rect x="0" y="44" width="640" height="10" fill={WOOD_DEEP} />
        <path d={`M${GARLAND.map((p) => `${p.x} ${p.y}`).join("L")}`} stroke="#3F7D4E" strokeWidth="1.5" fill="none" />
        {GARLAND.map((p, i) => (
          <g key={i} transform={`translate(${p.x} ${p.y})`}>
            <Marigold r={i % 2 ? 10 : 12} />
          </g>
        ))}
      </motion.g>

      {/* and the flowers drift down last */}
      {SPILL.map((f, i) => (
        <g key={f.k} transform={`translate(${f.x} ${f.y}) rotate(${f.rot})`}>
          <motion.g {...play({ opacity: 0, y: -50 }, { duration: 0.9, delay: 1.9 + (i % 10) * 0.05, ease })} data-testid="hero-flower">{f.el}</motion.g>
        </g>
      ))}
    </svg>
  );
}
