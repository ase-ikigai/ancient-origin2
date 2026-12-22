import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

// The Handicrafts look's opening picture: how a village jacket is made, step by step.
//   bring:  two women walk in from the village with baskets of cloth patches on their heads, and
//           the patches go down one by one into a jacket drawn in chalk on a durrie
//   stitch: the women go back, and the two crafters seated at the durrie sew the patches together
//           by hand, one hand holding the cloth while the other pushes the needle in and draws the
//           thread up and out; the seams fill in stitch by stitch and the lining goes in
//   mirror: round mirrors are laid on and each is stitched down with a ring of thread
//   zari:   gold zari is couched along every edge and flowers are embroidered between the mirrors,
//           petal by petal
//   reveal: the durrie clears and a rack of finished jackets swings in: Ajrak, Sujani and
//           Rajasthani, the patchwork one in front
// No words anywhere, on a clean and colourful ground. It plays once and stays on the rack. With
// reduced motion it is simply the rack.

const INK = "#3B2340";
const SKIN = "#9A6444";
const SKIN_DEEP = "#86553A";
const HAIR = "#2A1A1E";
const WOOD = "#B07A4A";
const BRASS = "#C9A04A";
const LEAF = "#4E9A68";
const TEAL = "#1E8C8C";
const RED = "#D7263D";
const GOLD = "#F2B632";
const ZARI = "#E3AE2A";
const STITCH = "#D2405C";
const ease = [0.22, 1, 0.36, 1];

// When each stage starts, in milliseconds from the moment the picture appears
export const STAGES = [
  ["bring", 0],
  ["stitch", 2800],
  ["mirror", 5400],
  ["zari", 7400],
  ["reveal", 9600],
];
const ORDER = STAGES.map(([k]) => k);

// ---------- the cloth ----------
// Each print is a small repeating tile
const flower = (x, y, bloom, heart, leaf) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx="-7" cy="5" rx="5" ry="2.4" fill={leaf} transform="rotate(-30 -7 5)" />
    <ellipse cx="7" cy="-5" rx="5" ry="2.4" fill={leaf} transform="rotate(-30 7 -5)" />
    {[0, 60, 120, 180, 240, 300].map((a) => (
      <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 3.6} cy={Math.sin((a * Math.PI) / 180) * 3.6} r="3" fill={bloom} />
    ))}
    <circle r="2.2" fill={heart} />
  </g>
);
const floral = (ground, bloom, heart, leaf = LEAF) => (
  <>
    <rect width="32" height="32" fill={ground} />
    {flower(8, 8, bloom, heart, leaf)}
    {flower(24, 24, bloom, heart, leaf)}
    <circle cx="24" cy="8" r="1.4" fill={leaf} />
    <circle cx="8" cy="24" r="1.4" fill={bloom} />
  </>
);
// Ajrak: a block-printed star in a diamond on indigo or madder, edged in black, with white dots
const ajrak = (ground, star) => (
  <>
    <rect width="32" height="32" fill={ground} />
    <path d="M16 3L29 16L16 29L3 16Z" fill="none" stroke="#141414" strokeWidth="1.4" />
    <rect x="11" y="11" width="10" height="10" fill={star} />
    <rect x="11" y="11" width="10" height="10" fill={star} transform="rotate(45 16 16)" />
    <circle cx="16" cy="16" r="2" fill="#FFFFFF" />
    {[[0, 0], [32, 0], [0, 32], [32, 32]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" fill="#FFFFFF" />)}
  </>
);
export const PRINTS = {
  lilac: floral("#FFFDF8", "#B48AD8", "#8657B4"),
  rose: floral("#FFF2F6", "#F08BB0", "#C9466F"),
  mint: floral("#E6F6EF", "#4FB596", "#24806A", "#E58A3A"),
  marigold: floral("#FFE7A3", "#E8553D", "#A8301F", "#3E8E6A"),
  ajrakIndigo: ajrak("#1D2B6B", "#B3242C"),
  ajrakMadder: ajrak("#9A1E26", "#1D2B6B"),
  // Bandhani: tie-dye dots in little squares of four on rani pink
  bandhani: (
    <>
      <rect width="32" height="32" fill="#D6336C" />
      {[[8, 8], [24, 24]].map(([x, y]) => (
        <g key={x} fill="#FFFFFF">
          {[[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]].map(([dx, dy]) => <circle key={`${dx}${dy}`} cx={x + dx} cy={y + dy} r="1.5" />)}
        </g>
      ))}
      <circle cx="24" cy="8" r="2" fill={GOLD} />
      <circle cx="8" cy="24" r="2" fill={GOLD} />
    </>
  ),
  // Leheriya: waves of saffron, pink and green dyed on the diagonal
  leheriya: (
    <>
      <rect width="32" height="32" fill="#FFB84D" />
      <path d="M-8 8L8-8M-8 24L24-8M0 32L32 0M8 40L40 8M24 40L40 24" stroke="#F06292" strokeWidth="4" />
      <path d="M-8 16L16-8M8 32L32 8M24 40L40 24" stroke="#3FB37F" strokeWidth="1.6" />
    </>
  ),
};
const pid = (k) => `jacket-print-${k}`;

// ---------- the jacket ----------
// Drawn open, the middle of its neck at 0 0: two front panels and two sleeves in the cloth, the
// lining showing between the fronts, a facing down each front edge and a stand collar.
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
const PATCH_PRINTS = ["rose", "leheriya", "ajrakIndigo", "marigold", "bandhani", "mint"];
export const PATCHES = ROWS.flatMap((y, r) => COLS.map((x, c) => ({ x, y, k: PATCH_PRINTS[(r * 4 + c * 5) % PATCH_PRINTS.length] })));
// The seams, sewn as running stitch: each stitch is a short dash, in the order the needle makes
// them. The crosswise seams are sewn from both outer edges in towards the opening at once.
const STEP = 9;
const DASH = 5;
export const SEAM_STITCHES = [];
[38, 84, 130].forEach((y, seam) => {
  for (let j = 0, x = -100; x + DASH <= -26; j++, x += STEP) {
    SEAM_STITCHES.push({ x1: x, y1: y, x2: x + DASH, y2: y, at: seam * 0.42 + j * 0.04 });
    SEAM_STITCHES.push({ x1: -x - DASH, y1: y, x2: -x, y2: y, at: seam * 0.42 + j * 0.04 });
  }
});
[-51, 51].forEach((x, side) => {
  for (let j = 0, y = -6; y + DASH <= 176; j++, y += STEP) SEAM_STITCHES.push({ x1: x, y1: y, x2: x, y2: y + DASH, at: 1.3 + j * 0.04 + side * 0.02 });
});

// Mirror work: where each mirror is set, and the embroidered flowers between them
export const MIRRORS = [[-44, 30], [-44, 92], [-44, 150], [44, 30], [44, 92], [44, 150], [-80, 100], [80, 100], [-90, 136], [90, 136]];
const BLOOMS = [[-44, 61], [-44, 121], [44, 61], [44, 121], [-76, 60], [76, 60]];
// Zari: gold along the hem, both front edges, the cuffs, the collar and the shoulders
export const ZARI_LINES = ["M-66 171L-18 173M18 173L66 171", "M-34 2L-30 174M34 2L30 174", "M-102 147L-76 153M102 147L76 153", "M-27-8Q0 0 27-8", "M-62 12L-22 0M62 12L22 0"];

// A mirror (shisha): the round glass is laid on, then stitched down with a ring of thread and
// short stitches out from it all round. While it is made, `when` is when the glass goes down.
const SPOKES = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);
function Mirror({ x, y, when }) {
  const making = when !== undefined;
  const after = (d, more = {}) => (making ? { initial: { opacity: 0, ...more.from }, animate: { opacity: 1, ...more.to }, transition: { duration: more.dur || 0.3, delay: when + d, ease } } : {});
  return (
    <g transform={`translate(${x} ${y})`}>
      <motion.g {...after(0, { from: { scale: 0.4 }, to: { scale: 1 } })} style={{ transformBox: "fill-box", originX: "50%", originY: "50%" }}>
        <circle r="5.6" fill="url(#jacket-glass)" stroke="#8C97A8" strokeWidth=".6" />
        <circle cx="-1.8" cy="-1.8" r="1.6" fill="#FFFFFF" />
      </motion.g>
      <motion.circle r="7" fill="none" stroke={GOLD} strokeWidth="2.2" {...after(0.25, { from: { pathLength: 0 }, to: { pathLength: 1 }, dur: 0.6 })} data-testid={making ? "mirror-ring" : undefined} />
      <motion.g {...after(0.85)} stroke={GOLD} strokeWidth="1.2" strokeLinecap="round">
        {SPOKES.map((a) => <path key={a} d={`M${(Math.cos(a) * 8.2).toFixed(2)} ${(Math.sin(a) * 8.2).toFixed(2)}L${(Math.cos(a) * 10.6).toFixed(2)} ${(Math.sin(a) * 10.6).toFixed(2)}`} />)}
      </motion.g>
    </g>
  );
}

// An embroidered flower: five petals in outline, stitched one after another, and a gold knot
function Bloom({ x, y, c, when }) {
  const making = when !== undefined;
  return (
    <g transform={`translate(${x} ${y})`} fill="none" stroke={c} strokeWidth="1.5">
      {[0, 72, 144, 216, 288].map((a, p) => (
        <motion.ellipse
          key={a}
          cy="-4"
          rx="2.2"
          ry="3.6"
          transform={`rotate(${a})`}
          {...(making ? { initial: { pathLength: 0, opacity: 0 }, animate: { pathLength: 1, opacity: 1 }, transition: { duration: 0.25, delay: when + p * 0.12 } } : {})}
          data-testid={making ? "petal" : undefined}
        />
      ))}
      <motion.circle r="1.4" fill={GOLD} stroke="none" {...(making ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { delay: when + 0.65 } } : {})} />
    </g>
  );
}

// The embroidery on the lining: a teal vine with leaves and a red and gold flower
function Vine() {
  return (
    <g>
      <path d="M0 172C-8 130 8 96-2 56C-6 38 2 24 0 14" stroke={TEAL} strokeWidth="2.6" fill="none" />
      {[[-1, 150], [1, 122], [-1, 92], [1, 66]].map(([s, y]) => (
        <ellipse key={y} cx={s * 7} cy={y} rx="6" ry="2.6" fill={TEAL} transform={`rotate(${s * -30} ${s * 7} ${y})`} />
      ))}
      <path d="M-9 40L0 26L9 40L0 48Z" fill={RED} />
      <circle cx="0" cy="36" r="3" fill={GOLD} />
    </g>
  );
}

const FacingWork = ({ x0, x1 }) => {
  let d = "";
  for (let y = 8, i = 0; y < 170; y += 14, i++) d += `${i ? "L" : "M"}${i % 2 ? x1 : x0} ${y}`;
  return <path d={d} stroke={TEAL} strokeWidth="1.6" fill="none" />;
};

// One jacket. `print` is a print's name or "patchwork"; `mirrors` adds mirror work and
// embroidered flowers; `zari` gold edges. While it is made, `step` says how far it has got and
// each part comes in at its own step; finished, everything is simply there.
function Jacket({ print, lining, mirrors = false, zari = false, step }) {
  const making = step !== undefined;
  const at = (k) => !making || ORDER.indexOf(step) >= ORDER.indexOf(k);
  const fade = (k, delay = 0) => (making ? { initial: { opacity: 0 }, animate: { opacity: at(k) ? 1 : 0 }, transition: { duration: 0.4, delay: at(k) ? delay : 0 } } : {});
  return (
    <g>
      {making && <path d={OUTER} fill="none" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="6 5" data-testid="chalk" />}
      <motion.g {...fade("stitch")} data-testid={making ? "lining" : undefined}>
        <path d={GAP} fill={lining} />
        <Vine />
        <path d={FACING_L} fill={lining} stroke={INK} strokeOpacity=".25" />
        <path d={FACING_R} fill={lining} stroke={INK} strokeOpacity=".25" />
        <FacingWork x0={-31} x1={-21} />
        <FacingWork x0={31} x1={21} />
        <path d={COLLAR} fill={lining} stroke={INK} strokeOpacity=".3" />
      </motion.g>
      <g clipPath="url(#jacket-outer)">
        {print === "patchwork" ? (
          PATCHES.map((p, i) => (
            <motion.rect
              key={`${p.x} ${p.y}`}
              x={p.x}
              y={p.y}
              width="51"
              height="46"
              fill={`url(#${pid(p.k)})`}
              {...(making
                ? {
                    // each patch drops from the basket on the side it lands on
                    initial: { opacity: 0, x: (p.x < 0 ? -120 : 120) - p.x * 0.3, y: -190, scale: 0.35 },
                    animate: { opacity: 1, x: 0, y: 0, scale: 1 },
                    transition: { duration: 0.6, delay: 1.5 + i * 0.07, ease },
                  }
                : {})}
              style={{ transformBox: "fill-box", originX: "50%", originY: "50%" }}
              data-testid={making ? "patch" : undefined}
            />
          ))
        ) : (
          <path d={OUTER} fill={`url(#${pid(print)})`} />
        )}
        {print === "patchwork" && (
          <g stroke={STITCH} strokeWidth="1.6" strokeLinecap="round">
            {SEAM_STITCHES.map((t) => (
              <motion.path key={`${t.x1} ${t.y1} ${t.x2} ${t.y2}`} d={`M${t.x1} ${t.y1}L${t.x2} ${t.y2}`} {...fade("stitch", 0.3 + t.at)} data-testid={making ? "seam-stitch" : undefined} />
            ))}
          </g>
        )}
      </g>
      <path d={OUTER} fill="none" stroke={INK} strokeOpacity=".35" strokeWidth="1.4" />
      {mirrors && (
        <g>
          {BLOOMS.map(([x, y], i) =>
            making && !at("zari") ? null : (
              <g key={`${x} ${y}`} data-testid={making ? "bloom" : undefined}>
                <Bloom x={x} y={y} c={[RED, TEAL, "#7C5CD6"][i % 3]} when={making ? 0.6 + i * 0.22 : undefined} />
              </g>
            ),
          )}
          {MIRRORS.map(([x, y], i) =>
            making && !at("mirror") ? null : (
              <g key={`${x} ${y}`} data-testid={making ? "mirror" : undefined}>
                <Mirror x={x} y={y} when={making ? 0.1 + i * 0.17 : undefined} />
              </g>
            ),
          )}
          {/* each mirror catches the light once it is stitched down */}
          {making &&
            at("mirror") &&
            MIRRORS.map(([x, y], i) => (
              <motion.path
                key={`glint ${x} ${y}`}
                d={`M${x + 6} ${y - 16}l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z`}
                fill="#FFFFFF"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 0] }}
                transition={{ duration: 0.6, delay: 1.1 + i * 0.17 }}
              />
            ))}
        </g>
      )}
      {zari &&
        ZARI_LINES.map((d, i) => (
          <motion.path
            key={d}
            d={d}
            stroke={ZARI}
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
            {...(making
              ? {
                  initial: { pathLength: 0, opacity: 0 },
                  animate: at("zari") ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 },
                  transition: { duration: 0.9, delay: at("zari") ? i * 0.2 : 0, ease },
                }
              : {})}
            data-testid={making ? "zari" : undefined}
          />
        ))}
    </g>
  );
}

// ---------- the people ----------
// A woman seated on the floor sewing, drawn facing right with the middle of her seat at 0 0. Her
// far hand holds the cloth flat; her near hand pushes the needle in at the work and then draws
// the thread up and out to arm's length, and back down for the next stitch. The thread runs from
// the cloth to the needle the whole time.
const WORK = [80, -72]; // where the needle goes into the cloth
const SHOULDER = [14, -90];
// The near hand's path through one stitch: in, a little push, up and out, a pause, back down
const HAND = { x: [76, 78, 58, 58, 76], y: [-70, -66, -142, -142, -70] };
const ELBOW = { x: [44, 46, 46, 46, 44], y: [-60, -58, -96, -96, -60] };
const STITCH_TIMES = [0, 0.15, 0.55, 0.7, 1];
const armAt = (i) => `M${SHOULDER[0]} ${SHOULDER[1]}L${ELBOW.x[i]} ${ELBOW.y[i]}L${HAND.x[i]} ${HAND.y[i]}`;
export const SEWING = { HAND, ELBOW, WORK, times: STITCH_TIMES };

function Crafter({ x, y, flip = false, kurti, skirt, dupatta, delay, sewing, thread }) {
  const loop = (values) => (sewing ? { animate: values, transition: { duration: 1.6, delay, repeat: Infinity, ease: "easeInOut", times: STITCH_TIMES } } : { animate: {}, transition: {} });
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`} data-testid="crafter">
      {/* the far arm, reaching under to hold the cloth flat */}
      <path d="M-4-86Q30-52 72-58L90-62" stroke={kurti} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity=".85" />
      <circle cx="92" cy="-62" r="5.5" fill={SKIN_DEEP} data-testid="holding-hand" />
      <path d="M-48 0Q-52-30-24-38L26-38Q52-30 50 0Z" fill={skirt} />
      <path d="M-46-4H48" stroke={GOLD} strokeWidth="3" strokeDasharray="6 5" />
      <path d="M-22-36L-18-96Q0-104 18-96L22-36Z" fill={kurti} />
      <rect x="-6" y="-106" width="12" height="12" fill={SKIN} />
      <circle cy="-120" r="16" fill={SKIN} />
      <circle cx="-13" cy="-128" r="8" fill={HAIR} />
      <path d="M-14-124Q0-138 16-126Q8-130 0-128Q-8-130-14-124Z" fill={HAIR} />
      <circle cx="9" cy="-116" r="1.8" fill={HAIR} />
      <path d="M-20-122Q0-148 20-124L26-58L16-58L12-118Q0-130-12-118L-18-40L-28-40Z" fill={dupatta} />
      {/* the thread, from the cloth to the needle in her hand */}
      <motion.line
        x1={WORK[0]}
        y1={WORK[1]}
        initial={{ x2: HAND.x[0] + 4, y2: HAND.y[0] - 2 }}
        {...loop({ x2: HAND.x.map((v) => v + 4), y2: HAND.y.map((v) => v - 2) })}
        stroke={thread}
        strokeWidth="1.1"
        data-testid="thread"
      />
      {/* the near arm, drawing the needle */}
      <motion.path
        d={armAt(0)}
        initial={{ d: armAt(0) }}
        {...loop({ d: HAND.x.map((_, i) => armAt(i)) })}
        stroke={kurti}
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        data-testid="sewing-arm"
      />
      <motion.g initial={{ x: 0, y: 0 }} {...loop({ x: HAND.x.map((v) => v - HAND.x[0]), y: HAND.y.map((v) => v - HAND.y[0]) })} data-testid="needle-hand">
        <circle cx={HAND.x[0]} cy={HAND.y[0]} r="6" fill={SKIN} />
        <path d={`M${HAND.x[0] + 4} ${HAND.y[0] - 2}L${HAND.x[0] + 7} ${HAND.y[0] + 9}`} stroke="#8A8A9A" strokeWidth="1.5" strokeLinecap="round" />
      </motion.g>
    </g>
  );
}

// A woman walking in from the village with a basket of patches on her head, both hands steadying
// it. Drawn with her feet at 0 0.
function Bearer({ kurti, skirt, odhni, full }) {
  return (
    <g>
      <path d="M-30 0Q-26-50-16-84L16-84Q26-50 30 0Z" fill={skirt} />
      <path d="M-28-6H28" stroke={GOLD} strokeWidth="3" strokeDasharray="5 4" />
      <path d="M-16-84L-14-128Q0-134 14-128L16-84Z" fill={kurti} />
      <rect x="-5" y="-138" width="10" height="10" fill={SKIN} />
      <circle cy="-150" r="14" fill={SKIN} />
      <path d="M-18-150Q-16-170 0-170Q16-170 18-150L22-92L12-92L10-148Q0-158-10-148L-14-96L-24-96Z" fill={odhni} />
      <path d="M-14-126L-26-150L-22-170M14-126L26-150L22-170" stroke={kurti} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M-34-166H34L28-180H-28Z" fill="#C8955A" />
      <path d="M-30-172H30" stroke="#9C6B36" strokeWidth="1.4" />
      <motion.g initial={false} animate={{ opacity: full ? 1 : 0 }} transition={{ duration: 0.4, delay: full ? 0 : 0 }} data-testid="basket-patches">
        {["#F06292", "#FFB84D", "#1D2B6B", "#3FB37F", "#D6336C"].map((c, i) => (
          <rect key={c} x={-26 + i * 10} y={-192 + (i % 2) * 3} width="14" height="14" rx="1.5" fill={c} transform={`rotate(${(i - 2) * 8} ${-19 + i * 10} -185)`} />
        ))}
      </motion.g>
    </g>
  );
}

// ---------- the rack ----------
// Back row on the upper rail, front row on the lower; each jacket hangs on a wooden hanger
export const RACK = [
  { k: "ajrak-indigo", x: 112, y: 110, s: 0.78, print: "ajrakIndigo", lining: "#B3242C", zari: true },
  { k: "sujani-lilac", x: 252, y: 110, s: 0.78, print: "lilac", lining: "#E7A3C8" },
  { k: "rajasthani-bandhani", x: 468, y: 110, s: 0.78, print: "bandhani", lining: "#FFB84D", mirrors: true, zari: true },
  { k: "ajrak-madder", x: 608, y: 110, s: 0.78, print: "ajrakMadder", lining: "#1D2B6B", zari: true },
  { k: "sujani-mint", x: 148, y: 252, s: 0.92, print: "mint", lining: "#F48B7B" },
  { k: "rajasthani-leheriya", x: 572, y: 252, s: 0.92, print: "leheriya", lining: "#14A3A3", mirrors: true, zari: true },
  { k: "patchwork", x: 360, y: 214, s: 1.12, print: "patchwork", lining: "#E7A3C8", mirrors: true, zari: true },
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
// A clean wash of colour with a few big soft spots of colour, and a toran of marigolds and mango
// leaves across the top
function Ground() {
  const toran = [];
  for (let i = 0, x = 24; x < 720; i++, x += 36) {
    const y = 10 + 14 * (1 - ((x - 360) / 360) ** 2);
    toran.push(
      i % 2 ? (
        <path key={x} d={`M${x} ${y}c-6 8-6 18 0 24c6-6 6-16 0-24Z`} fill={LEAF} />
      ) : (
        <g key={x}>
          <circle cx={x} cy={y + 8} r="8" fill={i % 4 ? "#FF8A1E" : "#FFC42E"} />
          <circle cx={x} cy={y + 8} r="3.4" fill={i % 4 ? "#E86A10" : "#F2A20C"} />
        </g>
      ),
    );
  }
  return (
    <g>
      <rect width="720" height="480" fill="url(#jacket-ground)" />
      <circle cx="60" cy="430" r="120" fill="#FFD3E2" opacity=".5" />
      <circle cx="680" cy="150" r="140" fill="#CDEFE7" opacity=".55" />
      <circle cx="560" cy="470" r="90" fill="#FFE6A6" opacity=".5" />
      <path d="M0 10Q360 38 720 10" stroke="#9C6B36" strokeWidth="1.4" fill="none" />
      {toran}
    </g>
  );
}

// The durrie the jacket is laid out on, striped at both ends
function Durrie() {
  return (
    <g>
      <rect x="120" y="206" width="480" height="238" rx="14" fill="#FFE3EC" />
      {[132, 146, 564, 578].map((x, i) => <rect key={x} x={x} y="206" width="10" height="238" fill={["#14A3A3", "#FFB84D", "#FFB84D", "#14A3A3"][i]} />)}
      <rect x="120" y="206" width="480" height="238" rx="14" fill="none" stroke="#F06292" strokeWidth="2" strokeDasharray="8 6" />
    </g>
  );
}

const JACKET_AT = { x: 360, y: 230, s: 0.95 };

export function SujaniScene({ className = "" }) {
  const still = useReducedMotion();
  const [stage, setStage] = useState(still ? "reveal" : "bring");
  useEffect(() => {
    if (still) {
      setStage("reveal");
      return undefined;
    }
    const timers = STAGES.slice(1).map(([k, at]) => setTimeout(() => setStage(k), at));
    return () => timers.forEach(clearTimeout);
  }, [still]);
  const making = stage !== "reveal";
  const sewing = ["stitch", "mirror", "zari"].includes(stage);
  const bringing = stage === "bring";
  // The women walk in, wait while the patches go down, then walk back out
  const walk = (from, to) => ({
    initial: { x: from },
    animate: bringing ? { x: to, y: [0, -4, 0, -4, 0, -4, 0] } : { x: from, opacity: 0 },
    transition: bringing ? { x: { duration: 1.4, ease: "easeOut" }, y: { duration: 1.4 } } : { duration: 1.2, ease: "easeIn" },
  });

  return (
    <svg
      viewBox="0 0 720 480"
      className={className}
      role="img"
      aria-label="Village women bring patches, crafters stitch them into a patchwork jacket with mirror work, zari and embroidery, then a rack of Ajrak, Sujani and Rajasthani jackets"
      data-testid="sujani-scene"
      data-stage={stage}
    >
      <defs>
        <clipPath id="jacket-frame"><rect width="720" height="480" rx="28" /></clipPath>
        <clipPath id="jacket-outer"><path d={OUTER} /></clipPath>
        <linearGradient id="jacket-ground" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFF1F6" />
          <stop offset=".55" stopColor="#FFF8EC" />
          <stop offset="1" stopColor="#E8F7F2" />
        </linearGradient>
        <radialGradient id="jacket-glass" cx=".35" cy=".35" r=".8">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".6" stopColor="#D6DEE8" />
          <stop offset="1" stopColor="#9AA7B8" />
        </radialGradient>
        {Object.entries(PRINTS).map(([k, tile]) => (
          <pattern key={k} id={pid(k)} width="32" height="32" patternUnits="userSpaceOnUse">{tile}</pattern>
        ))}
      </defs>
      <g clipPath="url(#jacket-frame)">
        <Ground />

        {making && (
          <g data-testid="workroom">
            <motion.g {...walk(-90, 250)} data-testid="bearer">
              <g transform="translate(0 222)"><Bearer kurti="#14A3A3" skirt="#F06292" odhni="#FFB84D" full={bringing} /></g>
            </motion.g>
            <motion.g {...walk(810, 470)} data-testid="bearer">
              <g transform="translate(0 222) scale(-1 1)"><Bearer kurti="#FFB84D" skirt="#7C5CD6" odhni="#3FB37F" full={bringing} /></g>
            </motion.g>
            <Durrie />
            <g transform={`translate(${JACKET_AT.x} ${JACKET_AT.y}) scale(${JACKET_AT.s})`}>
              <Jacket print="patchwork" lining="#E7A3C8" mirrors zari step={stage} />
            </g>
            <Crafter x={196} y={430} kurti="#F06292" skirt="#1D2B6B" dupatta="#FFB84D" delay={0} sewing={sewing} thread={stage === "stitch" ? STITCH : ZARI} />
            <Crafter x={524} y={430} flip kurti="#FFB84D" skirt="#D7263D" dupatta="#14A3A3" delay={0.5} sewing={sewing} thread={stage === "stitch" ? STITCH : ZARI} />
          </g>
        )}

        {!making && (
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
                  <Jacket print={j.print} lining={j.lining} mirrors={j.mirrors} zari={j.zari} />
                </motion.g>
              </g>
            ))}
          </g>
        )}
      </g>
      <rect x="10" y="10" width="700" height="460" rx="20" fill="none" stroke="#F06292" strokeWidth="2.4" strokeDasharray="10 8" strokeLinecap="round" />
    </svg>
  );
}
