import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

// The default theme's opening picture tells how a piece of Jaipur blue pottery is made, in four
// stages:
//   paint:  a Rajasthani craftsman sits at a turntable painting a glaze-white vase; the cobalt and turquoise
//           bands and flowers appear one after another under his brush while the vase turns
//   carry:  he gets up and carries the vase across to a brick kiln, and sets it inside
//   fire:   he steps back, the kiln door closes and the fire glows through it
//   reveal: the door opens, the fired vase comes out and bursts into a whole collection of blue
//           pottery (a surahi, a plate, a bowl, a ginger jar, a tile and a bud vase), each named on
//           a thin leader line, while the workshop fades into a faint drafting grid
// It plays once and stays on the collection. With reduced motion it is simply the collection.
// The names would be too small to read on phones and tablets, so they show from laptop width up.

const COBALT = "#1F3FA6";
const COBALT_DEEP = "#14237A";
const TURQUOISE = "#1E9AA0";
const GLAZE = "#F8F7F1";
const GLAZE_SHADE = "#E4E6EE";
const CORAL = "#B03C2A";
const SKIN = "#A86B45";
const SKIN_DEEP = "#8E5634";
const KURTA = "#F1E8D4";
const SEAM = "#CDBE9C";
const PAGADI = "#D8382B";
const PAGADI_DEEP = "#A3231F";
const SAFFRON = "#F39A1E";
const GOLD = "#F2C66D";
const HAIR = "#2A1E18";
const SADRI = "#1E8088";
const WOOD = "#8A5A36";
const WOOD_DEEP = "#6A4226";
const BRICK = "#B5603A";
const BRICK_DEEP = "#8A4128";
const MORTAR = "#D99A72";
const FIRE = "#FFB347";
// The names, their lines and the grid are drawn on the page itself, so they follow light and dark
const LINE = "rgb(var(--ao-accent))";
const LABEL = "rgb(var(--ao-ink))";
const ease = [0.22, 1, 0.36, 1];

// When each stage starts, in milliseconds from the moment the picture appears
export const STAGES = [
  ["paint", 0],
  ["carry", 3400],
  ["fire", 5800],
  ["reveal", 7800],
];

// The vase while it is made is drawn at this size, small enough to fit in the kiln
const SMALL = 0.55;
// Where its foot stands: on the wheel, inside the kiln, and where it bursts into the collection
const ON_WHEEL = { x: 450, y: 404 };
const IN_KILN = { x: 622, y: 492 };
const BURST = { x: 360, y: 470 };
// Where the craftsman stands as he picks it up, at the kiln, and after he steps back
const CARRIER = { from: 358, to: 500, back: 430 };

// The vase's outline, with its foot at 0 0: a flared foot, a full round belly, a narrow neck and a
// flared lip, the shape of a Jaipur surahi.
const VASE =
  "M-40 0C-46-6-44-14-50-22C-100-50-114-120-78-168C-58-196-30-200-28-222L-28-240C-28-250-44-254-48-262" +
  "L48-262C44-254 28-250 28-240L28-222C30-200 58-196 78-168C114-120 100-50 50-22C44-14 46-6 40 0Z";
const JAR = "M-40 0C-72-20-74-98-34-118L34-118C74-98 72-20 40 0Z";
const BOWL = "M-72-56L72-56C66-16 40-4 24 0L-24 0C-40-4-66-16-72-56Z";
const BUD = "M-16 0C-36-20-36-62-10-82L-8-100L-15-110L15-110L8-100L10-82C36-62 36-20 16 0Z";

// The kiln: a brick dome with a chimney, an arched mouth and a door that closes over it
const KILN = "M530 500V300C530 232 572 196 622 196C672 196 714 232 714 300V500Z";
const MOUTH = "M554 500V352C554 332 582 320 622 320C662 320 690 332 690 352V500Z";
const DOOR = "M548 500V350C548 326 580 314 622 314C664 314 696 326 696 350V500Z";
const BRICKS = (() => {
  let d = "";
  for (let r = 0, y = 218; y < 500; r++, y += 22) {
    d += `M530 ${y}H714`;
    for (let x = 530 + (r % 2 ? 22 : 0); x < 714; x += 44) d += `M${x} ${y}V${y + 22}`;
  }
  return d;
})();

// A cobalt flower seen face on: five round petals around a turquoise heart
function Flower({ x, y, r = 13 }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy={-r * 0.62} rx={r * 0.42} ry={r * 0.62} fill={COBALT} transform={`rotate(${a})`} />
      ))}
      <circle r={r * 0.3} fill={TURQUOISE} />
    </g>
  );
}
const Leaf = ({ x, y, rot }) => <path d="M0 0C5-6 14-7 20 0C14 7 5 6 0 0Z" fill={TURQUOISE} transform={`translate(${x} ${y}) rotate(${rot})`} />;

// The belly's frieze of flowers and leaves, one repeat every FRIEZE_STEP; it is drawn wider than
// the vase so that it can slide sideways while the vase turns on the wheel.
const FRIEZE_STEP = 64;
export const FRIEZE = Array.from({ length: 8 }, (_, i) => -224 + i * FRIEZE_STEP);

// What is painted on the vase, in the order the brush puts it on
export const STROKES = [
  { k: "lip", el: <rect x="-50" y="-264" width="100" height="12" fill={COBALT} /> },
  { k: "neck", el: <g><rect x="-30" y="-236" width="60" height="6" fill={COBALT} /><rect x="-30" y="-226" width="60" height="2.5" fill={TURQUOISE} /></g> },
  { k: "shoulder", el: <path d="M-90-176H90M-100-166H100" stroke={TURQUOISE} strokeWidth="3" /> },
  {
    k: "frieze",
    slides: true,
    el: (
      <g>
        {FRIEZE.map((x) => (
          <g key={x}>
            <Flower x={x} y={-112} />
            <Leaf x={x + 18} y={-126} rot={-30} />
            <Leaf x={x + 14} y={-96} rot={28} />
            <circle cx={x + 32} cy={-140} r="3" fill={COBALT} />
            <circle cx={x + 32} cy={-84} r="3" fill={COBALT} />
          </g>
        ))}
      </g>
    ),
  },
  { k: "belt", el: <path d="M-110-60H110" stroke={COBALT} strokeWidth="5" /> },
  { k: "scallops", el: <path d={`M-100-48${"q10 16 20 0".repeat(10)}`} stroke={COBALT} strokeWidth="3" fill="none" /> },
  { k: "foot", el: <rect x="-52" y="-24" width="104" height="8" fill={COBALT_DEEP} /> },
];

// The vase itself. While it is painted the strokes appear one by one and the frieze slides as the
// wheel turns it; drawn finished (in the collection) it is simply all there.
function Surahi({ still, painting = false, finished = false }) {
  return (
    <g>
      <path d={VASE} fill="url(#pottery-shade)" />
      <g clipPath="url(#pottery-vase-clip)">
        {STROKES.map((s, i) =>
          finished ? (
            <g key={s.k}>{s.el}</g>
          ) : (
            <motion.g
              key={s.k}
              initial={still ? false : { opacity: 0 }}
              animate={{ opacity: 1, x: s.slides && painting ? [0, -FRIEZE_STEP] : 0 }}
              transition={{
                opacity: { duration: 0.4, delay: still ? 0 : 0.5 + i * 0.38 },
                x: s.slides && painting ? { duration: 2.6, repeat: Infinity, ease: "linear" } : { duration: 0.6, ease },
              }}
              data-testid={`stroke-${s.k}`}
            >
              {s.el}
            </motion.g>
          ),
        )}
        {/* the glaze's shine down the left of the belly */}
        <path d="M-74-150C-92-118-92-74-70-44" stroke="#fff" strokeOpacity=".75" strokeWidth="7" strokeLinecap="round" fill="none" />
      </g>
      <path d={VASE} fill="none" stroke={COBALT_DEEP} strokeOpacity=".5" strokeWidth="1.5" />
    </g>
  );
}

// ---------- the collection that comes out of the kiln ----------
// Each piece is drawn with the middle of its foot at 0 0.

const Shadow = ({ rx }) => <ellipse cy="2" rx={rx} ry="6" fill={COBALT} fillOpacity=".1" />;

// A plate standing upright on a small wooden stand, seen face on
function Plate() {
  return (
    <g>
      <Shadow rx={60} />
      <path d="M-34 0L-12-46M34 0L12-46" stroke={WOOD_DEEP} strokeWidth="6" strokeLinecap="round" />
      <g transform="translate(0 -88)">
        <circle r="82" fill="url(#pottery-shade)" stroke={COBALT_DEEP} strokeOpacity=".4" strokeWidth="1.5" />
        <circle r="74" fill="none" stroke={COBALT} strokeWidth="9" />
        <circle r="60" fill="none" stroke={TURQUOISE} strokeWidth="3" />
        {Array.from({ length: 8 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 45})`}>
            <ellipse cy="-40" rx="8" ry="15" fill={COBALT} />
            <Leaf x={14} y={-50} rot={-20} />
          </g>
        ))}
        <Flower x={0} y={0} r={20} />
        <path d="M-50-40A64 64 0 0 1-20-60" stroke="#fff" strokeOpacity=".8" strokeWidth="5" strokeLinecap="round" fill="none" />
      </g>
    </g>
  );
}

// A square tile with a Persian star, propped on a little easel
function Tile() {
  return (
    <g>
      <Shadow rx={56} />
      <path d="M-40 0L-22-40M40 0L22-40" stroke={WOOD_DEEP} strokeWidth="5" strokeLinecap="round" />
      <g transform="translate(0 -70)">
        <rect x="-55" y="-55" width="110" height="110" rx="3" fill="url(#pottery-shade)" stroke={COBALT_DEEP} strokeOpacity=".4" strokeWidth="1.5" />
        <rect x="-47" y="-47" width="94" height="94" fill="none" stroke={COBALT} strokeWidth="5" />
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => (
          <circle key={`${sx}${sy}`} cx={sx * 44} cy={sy * 44} r="14" fill={TURQUOISE} clipPath="url(#pottery-tile-clip)" />
        ))}
        <rect x="-24" y="-24" width="48" height="48" fill={COBALT} />
        <rect x="-24" y="-24" width="48" height="48" fill={COBALT} transform="rotate(45)" />
        <circle r="13" fill={TURQUOISE} />
        <circle r="5" fill={GLAZE} />
      </g>
    </g>
  );
}

// A round ginger jar with a cobalt lid
function GingerJar() {
  return (
    <g>
      <Shadow rx={52} />
      <path d={JAR} fill="url(#pottery-shade)" />
      <g clipPath="url(#pottery-jar-clip)">
        <path d="M-80-106H80" stroke={COBALT} strokeWidth="9" />
        <path d="M-80-92H80" stroke={TURQUOISE} strokeWidth="3" />
        {[-36, 0, 36].map((x) => <Flower key={x} x={x} y={x ? -58 : -54} r={14} />)}
        <Leaf x={-20} y={-34} rot={20} />
        <Leaf x={16} y={-74} rot={-24} />
        <path d="M-80-14H80" stroke={COBALT} strokeWidth="6" />
        <path d="M-50-90C-62-70-62-40-48-22" stroke="#fff" strokeOpacity=".75" strokeWidth="5" strokeLinecap="round" fill="none" />
      </g>
      <path d={JAR} fill="none" stroke={COBALT_DEEP} strokeOpacity=".5" strokeWidth="1.5" />
      <path d="M-38-118C-38-146 38-146 38-118Z" fill={COBALT} />
      <path d="M-36-124H36" stroke={TURQUOISE} strokeWidth="3" />
      <circle cy="-146" r="8" fill={COBALT_DEEP} />
    </g>
  );
}

// A wide bowl seen from the side, turquoise inside
function Bowl() {
  return (
    <g>
      <Shadow rx={56} />
      <path d={BOWL} fill="url(#pottery-shade)" />
      <g clipPath="url(#pottery-bowl-clip)">
        <path d="M-80-48H80" stroke={COBALT} strokeWidth="7" />
        {[-36, 0, 36].map((x) => <Flower key={x} x={x} y={-26} r={11} />)}
        <path d="M-80-3H80" stroke={COBALT_DEEP} strokeWidth="6" />
      </g>
      <path d={BOWL} fill="none" stroke={COBALT_DEEP} strokeOpacity=".5" strokeWidth="1.5" />
      <ellipse cy="-56" rx="72" ry="11" fill="#CFE7E6" stroke={COBALT} strokeWidth="3" />
      <ellipse cy="-55" rx="52" ry="6" fill="none" stroke={TURQUOISE} strokeWidth="2" />
    </g>
  );
}

// A slim bud vase
function BudVase() {
  return (
    <g>
      <Shadow rx={26} />
      <path d={BUD} fill="url(#pottery-shade)" />
      <g clipPath="url(#pottery-bud-clip)">
        <path d="M-40-104H40" stroke={COBALT} strokeWidth="10" />
        <path d="M-40-80H40" stroke={TURQUOISE} strokeWidth="3" />
        <Flower x={0} y={-42} r={12} />
        <Leaf x={8} y={-22} rot={20} />
        <path d="M-40-6H40" stroke={COBALT_DEEP} strokeWidth="6" />
      </g>
      <path d={BUD} fill="none" stroke={COBALT_DEEP} strokeOpacity=".5" strokeWidth="1.5" />
    </g>
  );
}

// The collection, back row first, each with where its foot stands
export const PIECES = [
  { k: "plate", x: 215, y: 404, el: <Plate /> },
  { k: "tile", x: 575, y: 404, el: <Tile /> },
  { k: "bowl", x: 178, y: 498, el: <Bowl /> },
  { k: "surahi", x: 360, y: 486, el: <g transform="scale(0.9)"><Surahi finished /></g> },
  { k: "jar", x: 505, y: 490, el: <GingerJar /> },
  { k: "bud", x: 640, y: 498, el: <BudVase /> },
];

// Each piece's name on a leader line: from a point on the piece to an elbow, then along a rule
// that ends at `end`, with the name above the rule
export const TAGS = [
  { k: "plate", name: "PLATE", dot: [159, 258], elbow: [120, 150], end: 24 },
  { k: "surahi", name: "SURAHI", dot: [388, 258], elbow: [420, 130], end: 540 },
  { k: "tile", name: "TILE", dot: [612, 300], elbow: [646, 200], end: 712 },
  { k: "bowl", name: "BOWL", dot: [130, 470], elbow: [100, 540], end: 20 },
  { k: "jar", name: "GINGER JAR", dot: [540, 440], elbow: [504, 540], end: 384 },
  { k: "bud", name: "BUD VASE", dot: [656, 452], elbow: [684, 540], end: 588 },
];

function Tag({ tag, i, still }) {
  const [dx, dy] = tag.dot;
  const [ex, ey] = tag.elbow;
  const delay = still ? 0 : 2.8 + i * 0.15;
  const show = (d) => (still ? { initial: false } : { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.5, delay: delay + d } });
  return (
    <g className="max-lg:hidden" data-testid={`tag-${tag.k}`}>
      <motion.path
        d={`M${dx} ${dy}L${ex} ${ey}L${tag.end} ${ey}`}
        fill="none"
        stroke={LINE}
        strokeWidth="1.3"
        {...(still ? { initial: false } : { initial: { pathLength: 0, opacity: 0 }, animate: { pathLength: 1, opacity: 1 }, transition: { duration: 0.8, delay, ease } })}
      />
      <motion.g {...show(0)}>
        <circle cx={dx} cy={dy} r="9" fill="none" stroke={CORAL} strokeOpacity=".45" strokeWidth="1.2" />
        <circle cx={dx} cy={dy} r="4" fill={CORAL} />
      </motion.g>
      <motion.text {...show(0.4)} x={Math.min(ex, tag.end) + 2} y={ey - 9} fontSize="17" fontWeight="700" letterSpacing=".05em" fill={LABEL}>
        {tag.name}
      </motion.text>
    </g>
  );
}

// The drafting grid the collection stands on
function Grid() {
  const xs = Array.from({ length: 19 }, (_, i) => i * 40);
  const ys = Array.from({ length: 14 }, (_, i) => 20 + i * 40);
  return (
    <g stroke={LINE} strokeWidth="1">
      {xs.map((x) => <path key={`x${x}`} d={`M${x} 20V540`} strokeOpacity=".07" />)}
      {ys.map((y) => <path key={`y${y}`} d={`M0 ${y}H720`} strokeOpacity=".07" />)}
      <rect x="1" y="20" width="718" height="520" fill="none" strokeOpacity=".22" />
    </g>
  );
}

// ---------- the workshop ----------

// The craftsman's head, centred on 0 0: a Rajasthani potter in a big red and saffron pagadi, its
// cloth twisted round and round and dotted with bandhani, a pleated turra standing up from it and
// its tail down his back; a thick moustache curled up at both ends, a tilak and a gold ear stud.
// He is clean-shaven under the moustache. The block printer (WorkshopScene.jsx) wears the same.
export function Head() {
  return (
    <g data-testid="craftsman-head">
      <path d="M-26-10Q-42 14-34 46" stroke={PAGADI_DEEP} strokeWidth="13" strokeLinecap="round" fill="none" />
      <path d="M-27-8Q-41 14-34 44" stroke={PAGADI} strokeWidth="8" strokeLinecap="round" fill="none" />
      <path d="M-40 38l12 3" stroke={GOLD} strokeWidth="3" />
      <circle r="26" fill={SKIN} />
      <path d="M24-3l9 8-9 4" fill={SKIN} />
      <path d="M-24-4q-2 10 3 14l5-14Z" fill={HAIR} />
      <ellipse cx="-10" cy="4" rx="5" ry="7" fill={SKIN_DEEP} />
      <circle cx="-10" cy="11" r="2.8" fill={GOLD} />
      <path d="M8-11q6-4 12-1" stroke={HAIR} strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <circle cx="14" cy="-4" r="2.6" fill={HAIR} />
      <path d="M13 19q5 2 9-1" stroke={SKIN_DEEP} strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <g fill={HAIR} data-testid="moustache">
        <path d="M22 8C14 7 7 17-1 13C-6 10-5 3 0 3C-2 7 1 9 4 7C10 2 18 3 22 8Z" />
        <path d="M22 8C26 6 29 14 35 11C39 8 38 2 34 2C36 6 33 8 31 6C28 3 24 4 22 8Z" />
      </g>
      <g data-testid="pagadi">
        <path d="M-12-46C-22-66-14-76-4-72C0-80 12-78 12-68C18-66 16-54 8-46Z" fill={SAFFRON} />
        <path d="M-5-46L-10-68M0-46L0-73M4-46L10-68" stroke={PAGADI_DEEP} strokeWidth="1.8" />
        <path d="M-34-10C-46-34-28-54 0-54C28-54 44-36 34-14C14-22-14-22-34-10Z" fill={PAGADI} />
        <path d="M-37-20C-20-34 16-38 37-26" stroke={SAFFRON} strokeWidth="8" fill="none" />
        <path d="M-31-38C-14-50 14-50 29-41" stroke={SAFFRON} strokeWidth="6" fill="none" />
        <path d="M-37-28C-18-42 18-45 36-33M-35-14C-14-27 14-28 36-18M-24-46C-8-56 10-55 22-49" stroke={PAGADI_DEEP} strokeWidth="1.8" fill="none" />
        <path d="M-18-19L-2-51M-28-15L-22-46" stroke={PAGADI_DEEP} strokeWidth="1.4" strokeOpacity=".6" />
        {[[-24, -34], [-10, -40], [6, -41], [22, -38], [-8, -24], [8, -25], [24, -22]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.6" fill={GLAZE} />)}
      </g>
      <path d="M21-18v7" stroke={PAGADI} strokeWidth="2.6" strokeLinecap="round" />
    </g>
  );
}

const Limb = ({ d, w = 20 }) => (
  <>
    <path d={d} stroke={SEAM} strokeWidth={w + 4} strokeLinecap="round" fill="none" />
    <path d={d} stroke={KURTA} strokeWidth={w} strokeLinecap="round" fill="none" />
  </>
);

// Seated cross-legged on a mat, in a white kurta and teal sadri, painting the vase on the wheel.
// His painting arm moves in short strokes from the shoulder.
function Painter({ still, painting }) {
  return (
    <g data-testid="craftsman">
      <rect x="110" y="494" width="270" height="10" rx="3" fill={CORAL} opacity=".85" />
      <path d="M118 497h254" stroke="#F2C66D" strokeWidth="2" strokeDasharray="10 8" />
      <path d="M150 494C152 456 196 446 238 448L316 452C344 456 350 476 346 494Z" fill={KURTA} stroke={SEAM} strokeWidth="2" />
      <ellipse cx="342" cy="490" rx="14" ry="6" fill={SKIN} />
      <Limb d="M222 340Q234 410 300 448" />
      <circle cx="304" cy="450" r="9" fill={SKIN_DEEP} />
      <path d="M182 456C176 400 186 352 212 330L262 324C286 340 294 400 286 456Z" fill={KURTA} stroke={SEAM} strokeWidth="2" />
      <path d="M190 452C186 402 196 360 216 334L236 330L238 452Z" fill={SADRI} />
      <rect x="230" y="298" width="18" height="30" fill={SKIN_DEEP} />
      <g transform="translate(240 282)"><Head /></g>
      <motion.g
        style={{ originX: 0.04, originY: 0.1 }}
        animate={still || !painting ? { rotate: 0 } : { rotate: [0, -3.5, 1.5, -2.5, 0] }}
        transition={still || !painting ? { duration: 0.4 } : { duration: 1.3, repeat: Infinity, ease: "easeInOut" }}
        data-testid="painting-arm"
      >
        <Limb d="M250 338Q290 400 350 366" />
        <circle cx="356" cy="362" r="10" fill={SKIN} />
        <path d="M352 368L384 348" stroke={WOOD} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M384 348l7-4" stroke={COBALT_DEEP} strokeWidth="5" strokeLinecap="round" />
      </motion.g>
    </g>
  );
}

// The same craftsman standing, drawn with his feet at x 0 on the floor, holding the vase out in
// front of him. While he walks his legs swing and he bobs; once the vase is in the kiln his arms drop.
function Carrier({ walking, holding }) {
  const swing = (dir) => ({
    style: { originX: 0.5, originY: 0 },
    animate: { rotate: walking ? [0, 14 * dir, -14 * dir, 14 * dir, -14 * dir, 0] : 0 },
    transition: { duration: walking ? 1.65 : 0.3, ease: "easeInOut" },
  });
  return (
    <motion.g animate={{ y: walking ? [0, -4, 0, -4, 0, -4, 0] : 0 }} transition={{ duration: walking ? 1.65 : 0.3 }}>
      <motion.g {...swing(1)}>
        <path d="M-14 420L-16 494L2 494L4 420Z" fill={KURTA} stroke={SEAM} strokeWidth="2" />
        <ellipse cx="-4" cy="496" rx="12" ry="5" fill={SKIN_DEEP} />
      </motion.g>
      <motion.g {...swing(-1)}>
        <path d="M-2 420L0 494L18 494L16 420Z" fill={KURTA} stroke={SEAM} strokeWidth="2" />
        <ellipse cx="12" cy="496" rx="12" ry="5" fill={SKIN} />
      </motion.g>
      <path d="M-26 304C-36 350-36 420-30 452L28 452C34 420 32 350 22 304Z" fill={KURTA} stroke={SEAM} strokeWidth="2" />
      <path d="M-24 308C-32 350-32 400-28 420L0 420L2 308Z" fill={SADRI} />
      <rect x="-4" y="282" width="18" height="26" fill={SKIN_DEEP} />
      <g transform="translate(6 262)"><Head /></g>
      <motion.g style={{ originX: 0, originY: 0 }} animate={{ rotate: holding ? 0 : 58 }} transition={{ duration: 0.6, ease }}>
        <Limb d="M-10 316Q10 352 34 350" w={18} />
        <Limb d="M8 318Q24 356 40 348" w={18} />
        <circle cx="34" cy="352" r="8" fill={SKIN_DEEP} />
        <circle cx="40" cy="348" r="9" fill={SKIN} />
      </motion.g>
    </motion.g>
  );
}

// The banding wheel: a wooden stand with a disc on top, and a tick on the disc's rim that runs
// round while it spins
function Wheel({ spinning }) {
  const { x, y } = ON_WHEEL;
  return (
    <g data-testid="wheel">
      <path d={`M${x - 40} ${y + 6}h80l16 88h-112Z`} fill={WOOD} />
      <rect x={x - 62} y={y + 88} width="124" height="10" rx="3" fill={WOOD_DEEP} />
      <ellipse cx={x} cy={y + 4} rx="66" ry="11" fill={WOOD_DEEP} />
      <ellipse cx={x} cy={y} rx="66" ry="11" fill={WOOD} />
      <motion.rect
        y={y + 7}
        width="9"
        height="4"
        fill="#C89A6A"
        initial={{ x: x - 54 }}
        animate={spinning ? { x: [x - 54, x + 46], opacity: [0, 1, 1, 0] } : { x: x - 54, opacity: 0 }}
        transition={spinning ? { duration: 1.1, repeat: Infinity, ease: "linear" } : { duration: 0.3 }}
      />
    </g>
  );
}

// The brick kiln. A low fire glows in its mouth while it waits; firing, the glow pulses, the vents
// on the dome light up and heat shimmers above the chimney.
function Kiln({ firing }) {
  const pulse = (lo, hi) => (firing ? { animate: { opacity: [lo, hi, lo + 0.2, hi, lo] }, transition: { duration: 1.4, repeat: Infinity } } : { animate: { opacity: lo }, transition: { duration: 0.5 } });
  return (
    <g data-testid="kiln">
      <rect x="598" y="150" width="48" height="10" rx="2" fill={BRICK_DEEP} />
      <rect x="604" y="156" width="36" height="48" fill={BRICK_DEEP} />
      <path d={KILN} fill={BRICK} />
      <path d={BRICKS} stroke={MORTAR} strokeOpacity=".55" strokeWidth="1.5" clipPath="url(#pottery-kiln-clip)" />
      <path d={KILN} fill="none" stroke={BRICK_DEEP} strokeWidth="3" />
      <path d={MOUTH} fill="#2B1710" stroke={BRICK_DEEP} strokeWidth="6" />
      <motion.path d={MOUTH} fill="url(#pottery-fire)" initial={{ opacity: 0.3 }} {...pulse(0.3, 0.9)} />
      {[[588, 252], [622, 238], [656, 252]].map(([cx, cy]) => (
        <g key={cx}>
          <circle cx={cx} cy={cy} r="6" fill="#2B1710" />
          <motion.circle cx={cx} cy={cy} r="5" fill={FIRE} initial={{ opacity: 0 }} {...pulse(firing ? 0.3 : 0, 1)} />
        </g>
      ))}
      {[606, 622, 638].map((x, i) => (
        <motion.path
          key={x}
          d={`M${x} 140q-6-10 0-20q6-10 0-20`}
          stroke={FIRE}
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
          initial={{ opacity: 0 }}
          animate={firing ? { opacity: [0, 0.8, 0], y: [0, -24] } : { opacity: 0 }}
          transition={firing ? { duration: 1.3, delay: i * 0.3, repeat: Infinity } : { duration: 0.3 }}
        />
      ))}
    </g>
  );
}

// `rested` draws it finished: it has played on this device lately (lib/useOpening.js)
export function PotteryScene({ className = "", rested = false }) {
  const still = useReducedMotion() || rested;
  const [stage, setStage] = useState(still ? "reveal" : "paint");
  useEffect(() => {
    if (still) {
      setStage("reveal");
      return undefined;
    }
    const timers = STAGES.slice(1).map(([k, at]) => setTimeout(() => setStage(k), at));
    return () => timers.forEach(clearTimeout);
  }, [still]);
  const painting = stage === "paint";
  const firing = stage === "fire";
  const reveal = stage === "reveal";
  const show = (on, delay = 0, duration = 0.6) => ({ initial: still ? false : { opacity: 0 }, animate: { opacity: on ? 1 : 0 }, transition: { duration, delay } });

  // The vase moves from the wheel, in his hands to the kiln, and out again to where it bursts.
  // Every stage names its opacity: a value a stage leaves out would fade back to its initial one.
  const vase = {
    paint: { animate: { x: ON_WHEEL.x, y: ON_WHEEL.y, opacity: 1 }, transition: { opacity: { duration: 0.6, delay: 0.2 } } },
    carry: { animate: { x: [ON_WHEEL.x, CARRIER.to + 92, IN_KILN.x], y: [ON_WHEEL.y, ON_WHEEL.y, IN_KILN.y], opacity: 1 }, transition: { duration: 2.2, times: [0, 0.75, 1], ease: "easeInOut" } },
    fire: { animate: { x: IN_KILN.x, y: IN_KILN.y, opacity: 1 } },
    reveal: {
      animate: { x: [IN_KILN.x, IN_KILN.x, BURST.x], y: [IN_KILN.y, IN_KILN.y, BURST.y], opacity: 0 },
      transition: { x: { duration: 1.5, times: [0, 0.25, 1], ease }, y: { duration: 1.5, times: [0, 0.25, 1], ease }, opacity: { delay: 1.6, duration: 0.35 } },
    },
  }[stage];
  const carrier = {
    paint: { animate: { x: CARRIER.from, opacity: 0 } },
    carry: { animate: { x: [CARRIER.from, CARRIER.to, CARRIER.to], opacity: 1 }, transition: { x: { duration: 2.2, times: [0, 0.75, 1], ease: "easeInOut" }, opacity: { duration: 0.4 } } },
    fire: { animate: { x: CARRIER.back, opacity: 1 }, transition: { duration: 0.8, ease } },
    reveal: { animate: { x: CARRIER.back, opacity: 0 }, transition: { opacity: { delay: 0.1, duration: 0.4 } } },
  }[stage];

  return (
    <figure className={`m-0 ${className}`} data-testid="pottery-scene" data-stage={stage}>
      <svg viewBox="0 0 720 560" className="w-full h-auto" role="img" aria-label="A Rajasthani craftsman in a pagadi painting a Jaipur blue pottery vase and firing it in a kiln, from which comes a collection of blue pottery: a surahi, a plate, a bowl, a ginger jar, a tile and a bud vase">
        <defs>
          <clipPath id="pottery-vase-clip"><path d={VASE} /></clipPath>
          <clipPath id="pottery-jar-clip"><path d={JAR} /></clipPath>
          <clipPath id="pottery-bowl-clip"><path d={BOWL} /></clipPath>
          <clipPath id="pottery-bud-clip"><path d={BUD} /></clipPath>
          <clipPath id="pottery-tile-clip"><rect x="-47" y="-47" width="94" height="94" /></clipPath>
          <clipPath id="pottery-kiln-clip"><path d={KILN} /></clipPath>
          <linearGradient id="pottery-shade" x1="0" x2="1">
            <stop offset="0" stopColor={GLAZE_SHADE} />
            <stop offset=".38" stopColor={GLAZE} />
            <stop offset="1" stopColor="#D3D7E4" />
          </linearGradient>
          <radialGradient id="pottery-fire" cx=".5" cy="1" r=".9">
            <stop offset="0" stopColor="#FFE08A" />
            <stop offset=".45" stopColor="#FF8A2B" />
            <stop offset="1" stopColor="#B3261E" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* the drafting grid the collection stands on, which comes in as the workshop goes */}
        <motion.g {...show(reveal, 1.4, 0.8)} data-testid="pottery-grid">
          <Grid />
          <text x="22" y="48" fontSize="14" fontWeight="700" letterSpacing=".08em" fill={LABEL}>BLUE POTTERY · JAIPUR, RAJASTHAN</text>
        </motion.g>

        {!still && (
          <>
            {/* the workshop: the floor, the kiln and the wheel, gone once the pieces are out */}
            <motion.g initial={{ opacity: 1 }} animate={{ opacity: reveal ? 0 : 1 }} transition={{ delay: reveal ? 1.1 : 0, duration: 0.7 }} style={{ pointerEvents: "none" }}>
              <rect x="0" y="504" width="720" height="10" rx="5" fill={COBALT} opacity=".08" />
              <Kiln firing={firing} />
              <Wheel spinning={painting} />
            </motion.g>

            <motion.g initial={{ opacity: 1 }} animate={{ opacity: painting ? 1 : 0 }} transition={{ duration: 0.5 }}>
              <Painter still={still} painting={painting} />
            </motion.g>

            <motion.g initial={{ x: CARRIER.from, opacity: 0 }} {...carrier} data-testid="carrier">
              <Carrier walking={stage === "carry"} holding={stage === "carry"} />
            </motion.g>

            {/* the vase being made */}
            <motion.g initial={{ x: ON_WHEEL.x, y: ON_WHEEL.y, opacity: 0 }} {...vase} data-testid="vase">
              <g transform={`scale(${SMALL})`}><Surahi still={still} painting={painting} /></g>
            </motion.g>

            {/* the kiln door, which closes over the vase while it fires */}
            <motion.g
              initial={{ opacity: 0, x: -40 }}
              animate={firing ? { opacity: 1, x: 0 } : { opacity: 0, x: -40 }}
              transition={{ duration: 0.5, delay: firing ? 0.2 : 0 }}
              data-testid="kiln-door"
            >
              <path d={DOOR} fill="#9A5636" stroke={BRICK_DEEP} strokeWidth="3" />
              <path d="M560 380H684M556 420H688M556 460H688" stroke={MORTAR} strokeOpacity=".5" strokeWidth="1.5" />
              <rect x="608" y="396" width="28" height="9" rx="4" fill="#2B1710" />
              <motion.path d={DOOR} fill="none" stroke={FIRE} strokeWidth="4" initial={{ opacity: 0 }} animate={firing ? { opacity: [0.2, 1, 0.4, 1, 0.3] } : { opacity: 0 }} transition={firing ? { duration: 1.4, repeat: Infinity } : { duration: 0.3 }} />
            </motion.g>
          </>
        )}

        {/* out of the kiln, the vase bursts into the collection */}
        {reveal &&
          PIECES.map((p, i) => (
            <g key={p.k} transform={`translate(${p.x} ${p.y})`}>
              <motion.g
                style={{ originY: 1 }}
                initial={still ? false : { x: BURST.x - p.x, y: BURST.y - p.y, scale: 0.2, opacity: 0 }}
                animate={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 110, damping: 15, delay: 1.6 + i * 0.1, opacity: { duration: 0.25, delay: 1.6 + i * 0.1 } }}
                data-testid={`piece-${p.k}`}
              >
                {p.el}
              </motion.g>
            </g>
          ))}
        {reveal && TAGS.map((t, i) => <Tag key={t.k} tag={t} i={i} still={still} />)}
      </svg>
    </figure>
  );
}
