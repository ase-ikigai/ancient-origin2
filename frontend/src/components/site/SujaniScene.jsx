import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

// The Handicrafts look's opening picture: sujani jackets being made, in two stages.
//   make:   three crafters sit round a jacket laid out on a mat and piece it together from patches
//           of floral print; the pink embroidered lining, facings and collar go in, and running
//           stitches are sewn along every seam
//   reveal: the work clears away and a rack of finished sujani jackets swings into view, in many
//           colourways, the patchwork one in front
// No words anywhere in the picture, on a clean, colourful ground. It plays once and stays on the
// rack. With reduced motion it is simply the rack.

const INK = "#3B2340";
const SKIN = "#9A6444";
const HAIR = "#2A1A1E";
const WOOD = "#B07A4A";
const BRASS = "#C9A04A";
const LEAF = "#4E9A68";
const TEAL = "#1E8C8C";
const RED = "#D7263D";
const GOLD = "#F2B632";
const STITCH = "#D2405C";
const ease = [0.22, 1, 0.36, 1];

// When each stage starts, in milliseconds from the moment the picture appears
export const STAGES = [
  ["make", 0],
  ["reveal", 5200],
];

// The floral prints the jackets are made of: a ground, a bloom with its heart, and leaves
export const PRINTS = {
  lilac: { ground: "#FFFDF8", bloom: "#B48AD8", heart: "#8657B4", leaf: LEAF },
  rose: { ground: "#FFF2F6", bloom: "#F08BB0", heart: "#C9466F", leaf: LEAF },
  mint: { ground: "#E6F6EF", bloom: "#4FB596", heart: "#24806A", leaf: "#E58A3A" },
  marigold: { ground: "#FFE7A3", bloom: "#E8553D", heart: "#A8301F", leaf: "#3E8E6A" },
  indigo: { ground: "#2E3F8F", bloom: "#FFFFFF", heart: "#F5A8C8", leaf: "#7FD0B5" },
  teal: { ground: TEAL, bloom: "#FFC2D6", heart: "#F2737F", leaf: "#CFF1DC" },
};
const pid = (k) => `sujani-print-${k}`;

function Print({ k }) {
  const { ground, bloom, heart, leaf } = PRINTS[k];
  const flower = (x, y) => (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="-7" cy="5" rx="5" ry="2.4" fill={leaf} transform="rotate(-30 -7 5)" />
      <ellipse cx="7" cy="-5" rx="5" ry="2.4" fill={leaf} transform="rotate(-30 7 -5)" />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 3.6} cy={Math.sin((a * Math.PI) / 180) * 3.6} r="3" fill={bloom} />
      ))}
      <circle r="2.2" fill={heart} />
    </g>
  );
  return (
    <pattern id={pid(k)} width="32" height="32" patternUnits="userSpaceOnUse">
      <rect width="32" height="32" fill={ground} />
      {flower(8, 8)}
      {flower(24, 24)}
      <circle cx="24" cy="8" r="1.4" fill={leaf} />
      <circle cx="8" cy="24" r="1.4" fill={bloom} />
    </pattern>
  );
}

// ---------- the jacket ----------
// Drawn hanging open, the middle of its neck at 0 0: two front panels and two sleeves in the
// print, the embroidered lining showing between the fronts, a facing down each front edge and a
// stand collar.
const OUTER =
  "M-22 0L-62 12L-66 172L-18 174ZM22 0L62 12L66 172L18 174Z" +
  "M-62 12Q-84 18-90 64L-102 148L-76 154L-66 76ZM62 12Q84 18 90 64L102 148L76 154L66 76Z";
const GAP = "M-22 0L22 0L18 174L-18 174Z";
const FACING_L = "M-34 2L-22 0L-18 174L-30 174Z";
const FACING_R = "M34 2L22 0L18 174L30 174Z";
const COLLAR = "M-27-8Q0 0 27-8L25 5Q0 13-25 5Z";

// The patchwork: a grid of patches across the jacket, each in one of the prints
const COLS = [-102, -51, 0, 51];
const ROWS = [-8, 38, 84, 130];
export const PATCHES = ROWS.flatMap((y, r) => COLS.map((x, c) => ({ x, y, k: ["lilac", "rose", "mint", "marigold"][(r + c * 3) % 4] })));
const SEAMS = ["M-102 38H102", "M-102 84H102", "M-102 130H102", "M-51-8V176", "M51-8V176"];

// The embroidery on the lining: a teal vine with leaves, and red and gold flowers
function Vine() {
  return (
    <g>
      <path d="M0 172C-8 130 8 96-2 56C-6 38 2 24 0 14" stroke={TEAL} strokeWidth="2.6" fill="none" />
      {[[-1, 150], [1, 122], [-1, 92], [1, 66]].map(([s, y]) => (
        <ellipse key={y} cx={s * 7} cy={y} rx="6" ry="2.6" fill={TEAL} transform={`rotate(${s * -30} ${s * 7} ${y})`} />
      ))}
      <path d="M-9 40L0 26L9 40L0 48Z" fill={RED} />
      <circle cx="0" cy="36" r="3" fill={GOLD} />
      <path d="M-12 108l6-6 3 8Z" fill={GOLD} />
      <path d="M12 80l-6-6-3 8Z" fill={RED} />
    </g>
  );
}

// A facing's embroidery: a teal zigzag stem with small red flowers
const FacingWork = ({ x0, x1 }) => {
  let d = "";
  for (let y = 8, i = 0; y < 170; y += 14, i++) d += `${i ? "L" : "M"}${i % 2 ? x1 : x0} ${y}`;
  return (
    <g>
      <path d={d} stroke={TEAL} strokeWidth="1.6" fill="none" />
      {[30, 74, 118, 160].map((y) => <circle key={y} cx={(x0 + x1) / 2} cy={y} r="2.4" fill={RED} />)}
    </g>
  );
};

// One jacket. `print` is a print's name, or "patchwork". `lining` is the colour inside.
// While it is made (`making`) the patches land one by one, then the lining, then the seams.
function Jacket({ print, lining, making = false, still = false }) {
  const t = (delay, extra = {}) => (making && !still ? { initial: { opacity: 0, ...extra.from }, animate: { opacity: 1, ...extra.to }, transition: { duration: 0.35, delay, ...extra.tr } } : {});
  return (
    <g>
      <g clipPath="url(#sujani-outer)">
        {print === "patchwork" ? (
          PATCHES.map((p, i) => (
            <motion.rect
              key={`${p.x} ${p.y}`}
              x={p.x}
              y={p.y}
              width="51"
              height="46"
              fill={`url(#${pid(p.k)})`}
              {...t(0.3 + i * 0.11, { from: { scale: 0.4 }, to: { scale: 1 }, tr: { ease } })}
              style={{ transformBox: "fill-box", originX: "50%", originY: "50%" }}
              data-testid={making ? "patch" : undefined}
            />
          ))
        ) : (
          <path d={OUTER} fill={`url(#${pid(print)})`} />
        )}
        {print === "patchwork" && (
          <g stroke={STITCH} strokeWidth="1.6" strokeDasharray="5 4" fill="none">
            {SEAMS.map((d, i) => <motion.path key={d} d={d} {...t(2.9 + i * 0.18)} data-testid={making ? "seam" : undefined} />)}
          </g>
        )}
      </g>
      <path d={OUTER} fill="none" stroke={INK} strokeOpacity=".35" strokeWidth="1.4" />
      <motion.g {...t(2.2)} data-testid={making ? "lining" : undefined}>
        <path d={GAP} fill={lining} />
        <Vine />
        <path d={FACING_L} fill={lining} stroke={INK} strokeOpacity=".25" />
        <path d={FACING_R} fill={lining} stroke={INK} strokeOpacity=".25" />
        <FacingWork x0={-31} x1={-21} />
        <FacingWork x0={31} x1={21} />
        <path d={COLLAR} fill={lining} stroke={INK} strokeOpacity=".3" />
        <path d="M-22-2Q0 5 22-2" stroke={TEAL} strokeWidth="1.4" strokeDasharray="3 3" fill="none" />
      </motion.g>
    </g>
  );
}

// ---------- the crafters ----------
// A woman seated on the floor, drawn facing right with the middle of her seat at 0 0: a spread
// skirt, a kurti, a dupatta over her head, and a sewing arm that pulls the needle through.
function Crafter({ x, y, flip = false, s = 1, kurti, skirt, dupatta, delay, still, sewing }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} data-testid="crafter">
      <path d="M-48 0Q-52-30-24-38L26-38Q52-30 50 0Z" fill={skirt} />
      <path d="M-46-4H48" stroke={GOLD} strokeWidth="3" strokeDasharray="6 5" />
      <path d="M-22-36L-18-96Q0-104 18-96L22-36Z" fill={kurti} />
      <rect x="-6" y="-106" width="12" height="12" fill={SKIN} />
      <circle cy="-120" r="16" fill={SKIN} />
      <circle cx="-13" cy="-128" r="8" fill={HAIR} />
      <path d="M-14-124Q0-138 16-126Q8-130 0-128Q-8-130-14-124Z" fill={HAIR} />
      <circle cx="9" cy="-120" r="1.8" fill={HAIR} />
      <path d="M-20-122Q0-148 20-124L26-58L16-58L12-118Q0-130-12-118L-18-40L-28-40Z" fill={dupatta} />
      <motion.g
        style={{ originX: 0, originY: 0 }}
        initial={false}
        animate={sewing && !still ? { rotate: [0, -16, 0] } : { rotate: 0 }}
        transition={sewing && !still ? { duration: 1.1, delay, repeat: Infinity, ease: "easeInOut" } : { duration: 0.3 }}
        data-testid="sewing-arm"
      >
        <path d="M12-90Q30-70 40-56L62-52" stroke={kurti} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <circle cx="64" cy="-52" r="6" fill={SKIN} />
        <path d="M66-56L78-70" stroke="#8A8A9A" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M78-70Q90-92 70-96" stroke={STITCH} strokeWidth="1.2" fill="none" />
      </motion.g>
    </g>
  );
}

// ---------- the rack ----------
// Back row on the upper rail, front row on the lower; each jacket hangs on a wooden hanger
export const RACK = [
  { k: "rose", x: 112, y: 110, s: 0.78, print: "rose", lining: "#9FDCC7" },
  { k: "indigo", x: 252, y: 110, s: 0.78, print: "indigo", lining: "#F7B84B" },
  { k: "marigold", x: 468, y: 110, s: 0.78, print: "marigold", lining: "#C9A7E8" },
  { k: "teal", x: 608, y: 110, s: 0.78, print: "teal", lining: "#F7C6D8" },
  { k: "lilac", x: 148, y: 252, s: 0.92, print: "lilac", lining: "#E7A3C8" },
  { k: "mint", x: 572, y: 252, s: 0.92, print: "mint", lining: "#F48B7B" },
  { k: "patchwork", x: 360, y: 214, s: 1.12, print: "patchwork", lining: "#E7A3C8" },
];

function Hanger() {
  return (
    <g>
      <path d="M0-10V-22Q0-32 9-32Q17-32 17-24" stroke={BRASS} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M-56 14L0-10L56 14" stroke={WOOD} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </g>
  );
}

function Rail({ y, x0, x1 }) {
  return (
    <g>
      <rect x={x0} y={y - 3} width={x1 - x0} height="6" rx="3" fill={BRASS} />
      <circle cx={x0} cy={y} r="6" fill={BRASS} />
      <circle cx={x1} cy={y} r="6" fill={BRASS} />
    </g>
  );
}

// ---------- the ground ----------
const BUNTING = ["#F06292", "#F7B84B", "#1E9A9A", "#B48AD8", "#F48B7B", "#4FB596", "#5C7CDB", "#F06292", "#F7B84B", "#1E9A9A", "#B48AD8", "#F48B7B"];

function Ground() {
  return (
    <g>
      <rect width="720" height="480" fill="url(#sujani-sky)" />
      <circle cx="90" cy="400" r="150" fill="#FFC9DD" opacity=".45" />
      <circle cx="650" cy="120" r="170" fill="#CDEBFF" opacity=".5" />
      <circle cx="620" cy="440" r="110" fill="#FFE29A" opacity=".45" />
      <circle cx="300" cy="40" r="90" fill="#D9CCFF" opacity=".45" />
      <path d="M0 18Q360 62 720 18" stroke={INK} strokeOpacity=".35" strokeWidth="1.2" fill="none" />
      {BUNTING.map((c, i) => {
        const x = 30 + i * 60;
        const y = 18 + 22 * (1 - ((x - 360) / 360) ** 2);
        return <path key={x} d={`M${x - 14} ${y}L${x + 14} ${y}L${x} ${y + 24}Z`} fill={c} />;
      })}
      <rect y="440" width="720" height="40" fill="#FFFFFF" opacity=".45" />
    </g>
  );
}

export function SujaniScene({ className = "" }) {
  const still = useReducedMotion();
  const [stage, setStage] = useState(still ? "reveal" : "make");
  useEffect(() => {
    if (still) {
      setStage("reveal");
      return undefined;
    }
    const timers = STAGES.slice(1).map(([k, at]) => setTimeout(() => setStage(k), at));
    return () => timers.forEach(clearTimeout);
  }, [still]);
  const making = stage === "make";
  const crafter = { still, sewing: making };

  return (
    <svg viewBox="0 0 720 480" className={className} role="img" aria-label="Crafters piecing together a patchwork sujani jacket, then a rack of colourful sujani jackets" data-testid="sujani-scene" data-stage={stage}>
      <defs>
        <clipPath id="sujani-frame"><rect width="720" height="480" rx="28" /></clipPath>
        <clipPath id="sujani-outer"><path d={OUTER} /></clipPath>
        <linearGradient id="sujani-sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFE3EE" />
          <stop offset=".5" stopColor="#FFF4E0" />
          <stop offset="1" stopColor="#DFF4EE" />
        </linearGradient>
        {Object.keys(PRINTS).map((k) => <Print key={k} k={k} />)}
      </defs>
      <g clipPath="url(#sujani-frame)">
        <Ground />

        {/* the work: three crafters round a jacket laid out on a mat */}
        {!still && (
          <motion.g initial={{ opacity: 1 }} animate={{ opacity: making ? 1 : 0 }} transition={{ duration: 0.5 }} style={{ pointerEvents: making ? "auto" : "none" }} data-testid="workroom">
            <ellipse cx="360" cy="330" rx="290" ry="118" fill="#C9A7E8" opacity=".55" />
            <ellipse cx="360" cy="330" rx="272" ry="104" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeDasharray="9 7" />
            <Crafter x={310} y={215} s={0.82} kurti="#1E9A9A" skirt="#F7B84B" dupatta="#F06292" delay={0.5} {...crafter} />
            <g transform="translate(360 200) scale(1.1)">
              <Jacket print="patchwork" lining="#E7A3C8" making still={still} />
            </g>
            <Crafter x={186} y={420} kurti="#F06292" skirt="#5C7CDB" dupatta="#F7B84B" delay={0} {...crafter} />
            <Crafter x={534} y={420} flip kurti="#F7B84B" skirt="#D7263D" dupatta="#4FB596" delay={0.3} {...crafter} />
          </motion.g>
        )}

        {/* the finished jackets on their rack */}
        {stage === "reveal" && (
          <g data-testid="rack">
            {[[110, 40, 680], [252, 80, 640]].map(([y, x0, x1], i) => (
              <motion.g key={y} initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: 0.2 + i * 0.1 }}>
                <Rail y={y - 32 * (i ? 0.92 : 0.78)} x0={x0} x1={x1} />
              </motion.g>
            ))}
            {RACK.map((j, i) => (
              <g key={j.k} transform={`translate(${j.x} ${j.y}) scale(${j.s})`}>
                <motion.g
                  style={{ originX: "50%", originY: 0 }}
                  initial={still ? false : { y: -60, opacity: 0, rotate: 0 }}
                  animate={{ y: 0, opacity: 1, rotate: still ? 0 : [0, 5, -3.5, 2, -1, 0] }}
                  transition={{
                    y: { type: "spring", stiffness: 120, damping: 14, delay: 0.4 + i * 0.14 },
                    opacity: { duration: 0.3, delay: 0.4 + i * 0.14 },
                    rotate: { duration: 2.4, delay: 0.7 + i * 0.14, ease: "easeOut" },
                  }}
                  data-testid={`jacket-${j.k}`}
                >
                  <Hanger />
                  <Jacket print={j.print} lining={j.lining} still={still} />
                </motion.g>
              </g>
            ))}
          </g>
        )}
      </g>
      {/* a running stitch round the edge */}
      <rect x="10" y="10" width="700" height="460" rx="20" fill="none" stroke={STITCH} strokeWidth="2.4" strokeDasharray="10 8" strokeLinecap="round" />
    </svg>
  );
}
