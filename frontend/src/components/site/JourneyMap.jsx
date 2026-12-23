import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { Package } from "lucide-react";
import { GLIDE, LAND, SPRING } from "@/lib/motion";

// How a piece gets from its maker to its owner, as a mind map: the piece in the middle, and a branch to
// each of the five steps, clockwise from the top left. The branches grow the first time it is seen,
// then a parcel goes round, lighting each step in turn. After that, pointing at a step lights it.
const RED = "#C2413A";
const STEPS = [
  { t: "Made in one home town", d: "Every piece begins in a single state, in the hands of artisans who grew up with the craft.", c: RED, x: 20, y: 12, art: Loom },
  { t: "Gathered from all over India", d: "We bring pieces together from every corner of the country, each with its own story.", c: "#1F7A8C", x: 80, y: 12, art: India },
  { t: "Kept safe in our warehouse", d: "They rest in our warehouse until somebody falls for them.", c: "#B7791F", x: 84, y: 76, art: Warehouse },
  { t: "Packed and shipped", d: "Yours is wrapped, labelled and sent on its way, and you can follow every step.", c: "#6B4FA0", x: 50, y: 90, art: Truck },
  { t: "Home, with you", d: "It reaches your door, and the rest of its story is yours to write.", c: "#2F855A", x: 16, y: 76, art: Door },
];
// From the middle of the map (590, 360) out to each step, on a 1180 × 720 sheet
const BRANCHES = ["M590 350C470 320 430 110 236 86", "M590 350C710 320 750 110 944 86", "M590 370C740 380 800 530 991 547", "M590 370C606 440 574 540 590 640", "M590 370C440 380 380 530 189 547"];
const STAY = 1500; // how long the parcel waits at each step, in milliseconds

const line = { fill: "none", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" };

function Loom({ c }) {
  return <g {...line} stroke="#4A2A18"><path d="M18 82V18M82 82V18M12 24H88M12 72H88" strokeWidth="5" />{[28, 36, 44, 52, 60, 68].map((x) => <path key={x} d={`M${x} 26V70`} stroke="#D9A24A" strokeWidth="2.4" />)}<path d="M22 58H78V72H22Z" fill={c} stroke="none" /><path d="M24 65l6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5" stroke="#F6D77C" strokeWidth="2.4" /><path d="M34 46Q50 38 66 46Q50 54 34 46Z" fill="#8A4B29" stroke="none" /></g>;
}
// India, loosely, as a kite with its southern point, and a pin in six of its corners
function India({ c }) {
  return <g><path d="M42 8L56 10L58 22L70 30L90 30L88 40L76 42L70 54L60 66L52 92L42 72L36 54L22 52L16 42L30 34L34 20Z" fill={c} fillOpacity=".18" stroke={c} strokeWidth="2.600" strokeLinejoin="round" />{[[46, 20], [28, 44], [48, 40], [78, 35], [60, 54], [50, 76]].map(([x, y]) => <g key={y}><path d={`M${x} ${y + 5}C${x - 7} ${y - 3} ${x - 5} ${y - 10} ${x} ${y - 10}C${x + 5} ${y - 10} ${x + 7} ${y - 3} ${x} ${y + 5}Z`} fill={RED} /><circle cx={x} cy={y - 4.500} r="1.900" fill="#FFF" /></g>)}</g>;
}
function Warehouse({ c }) {
  return <g><path d="M10 42L50 16L90 42V86H10Z" fill={c} fillOpacity=".22" stroke="#4A2A18" strokeWidth="3" strokeLinejoin="round" /><path d="M24 50H76V86H24Z" fill="#FFF8EA" stroke="#4A2A18" strokeWidth="3" />{[[29, 70, 15], [45, 70, 15], [61, 70, 12], [36, 55, 15], [52, 55, 13]].map(([x, y, w]) => <g key={`${x}${y}`}><rect x={x} y={y} width={w} height="14" rx="1.500" fill="#C98A4B" stroke="#7A4522" strokeWidth="1.600" /><path d={`M${x + w / 2} ${y}v14`} stroke="#F6D77C" strokeWidth="2.400" /></g>)}</g>;
}
function Truck({ c }) {
  return <g><path d="M8 30H60V70H8Z" fill={c} stroke="#4A2A18" strokeWidth="3" strokeLinejoin="round" /><path d="M60 42H78L92 56V70H60Z" fill="#FFF8EA" stroke="#4A2A18" strokeWidth="3" strokeLinejoin="round" /><path d="M66 48H76L84 57H66Z" fill="#9AD0DA" /><path d="M34 40Q44 50 34 60Q24 50 34 40Z" fill="#F6D77C" />{[24, 76].map((x) => <g key={x}><circle cx={x} cy="72" r="9" fill="#33211A" /><circle cx={x} cy="72" r="3.600" fill="#F2E6D0" /></g>)}</g>;
}
function Door({ c }) {
  return <g><path d="M24 88V36Q24 12 50 12Q76 12 76 36V88Z" fill={c} stroke="#4A2A18" strokeWidth="3" /><path d="M33 88V40Q33 22 50 22Q67 22 67 40V88" fill="none" stroke="#F6D77C" strokeWidth="2.400" /><circle cx="61" cy="56" r="2.600" fill="#F6D77C" /><rect x="56" y="66" width="30" height="23" rx="2.500" fill="#C98A4B" stroke="#7A4522" strokeWidth="2.400" /><path d="M71 66v23M56 76h30" stroke="#D3143C" strokeWidth="3.200" /><path d="M71 66Q61 54 60 62Q61 67 71 66Q81 67 82 62Q81 54 71 66Z" fill="#D3143C" /><path d="M14 90H90" stroke="#4A2A18" strokeWidth="4" strokeLinecap="round" /></g>;
}

export function JourneyMap({ className = "" }) {
  const still = useReducedMotion();
  const map = useRef(null);
  const seen = useInView(map, { once: true, amount: 0.3 });
  const grown = Boolean(still || seen);
  const [at, setAt] = useState(-1); // where the parcel is
  const [over, setOver] = useState(-1); // the step being pointed at
  const last = STEPS.length - 1;

  useEffect(() => {
    if (still) {
      setAt(last);
      return undefined;
    }
    if (!seen || at >= last) return undefined;
    const t = setTimeout(() => setAt((n) => n + 1), at < 0 ? 1300 : STAY);
    return () => clearTimeout(t);
  }, [seen, still, at, last]);

  const lit = over >= 0 ? over : at;
  const calm = over < 0 && at === last; // the round is over, and every step is lit
  return (
    <section ref={map} className={`mx-auto max-w-[1240px] px-5 sm:px-8 py-24 lg:pt-16 lg:pb-32 ${className}`} data-testid="journey-map">
      <h2 className="text-center text-4xl sm:text-6xl leading-[1.05] text-ao-ink">From their hands <span className="font-serif-it text-ao-pop">to yours</span></h2>
      <p className="mx-auto mt-5 max-w-[46ch] text-center text-[18px] leading-[1.7] text-ao-ink-2">The journey every piece makes before it reaches you.</p>

      <div className="relative mt-14 lg:mt-6 lg:h-[600px]">
        <svg viewBox="0 0 1180 720" preserveAspectRatio="none" className="absolute inset-0 hidden h-full w-full lg:block" aria-hidden>
          {BRANCHES.map((d, i) => (
            <motion.path key={d} d={d} fill="none" stroke={STEPS[i].c} strokeLinecap="round" initial={still ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: grown ? 1 : 0, opacity: grown ? (calm || lit === i ? 1 : 0.45) : 0, strokeWidth: lit === i ? 13 : 8 }} transition={{ pathLength: { duration: 1.1, delay: 0.15 + i * 0.12, ease: GLIDE }, default: { duration: 0.5, ease: GLIDE } }} data-testid={`branch-${i + 1}`} />
          ))}
        </svg>
        <motion.div initial={still ? false : { opacity: 0, scale: 0.8 }} animate={grown ? { opacity: 1, scale: 1 } : {}} transition={LAND} className="jm-hub relative mx-auto grid h-44 w-44 place-items-center rounded-full text-center lg:absolute lg:left-1/2 lg:top-1/2 lg:h-48 lg:w-48 lg:-ml-24 lg:-mt-24">
          <span>
            <Package className="mx-auto h-9 w-9 text-ao-accent" strokeWidth={1.5} aria-hidden />
            <span className="mt-2 block font-heading text-[28px] leading-[1.05] text-ao-ink">One piece's journey</span>
          </span>
        </motion.div>

        <ol className="relative mx-auto mt-8 grid max-w-[560px] gap-5 lg:static lg:m-0 lg:max-w-none">
          {STEPS.map(({ t, d, c, x, y, art: Art }, i) => (
            <motion.li key={t} initial={still ? false : { opacity: 0, y: 24 }} animate={grown ? { opacity: calm || lit === i || at < 0 ? 1 : 0.82, y: 0, scale: lit === i && !calm ? 1.03 : 1 } : {}} transition={{ ...SPRING, delay: at < 0 && over < 0 ? 0.5 + i * 0.12 : 0 }}
              onPointerEnter={() => setOver(i)} onPointerLeave={() => setOver(-1)} className="jm-step relative lg:absolute lg:w-[330px]" style={{ "--x": `${x}%`, "--y": `${y}%`, "--c": c }} data-on={calm || lit === i} data-testid={`journey-${i + 1}`}>
              <div data-glass className="jm-card flex items-center gap-4 rounded-[20px] p-4 lg:p-5">
                <svg viewBox="0 0 100 100" className="jm-art h-[84px] w-[84px] shrink-0 rounded-[16px] p-1.5" aria-hidden><Art c={c} /></svg>
                <div>
                  <h3 className="text-[19px] leading-tight text-ao-ink"><span style={{ color: "rgb(var(--ao-accent))" }}>{i + 1}.</span> {t}</h3>
                  <p className="mt-1.5 text-[16px] leading-snug text-ao-ink-2">{d}</p>
                </div>
              </div>
              {at === i && !still && (
                <motion.span layoutId="parcel" transition={LAND} className="absolute -right-4 -top-5 z-10 grid h-11 w-11 place-items-center rounded-xl bg-ao-btn text-ao-btn-ink shadow-lg" aria-hidden data-testid="parcel"><Package className="h-6 w-6" strokeWidth={1.8} /></motion.span>
              )}
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
