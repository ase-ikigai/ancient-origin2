import { motion, useReducedMotion } from "framer-motion";
import { TOOLS } from "@/components/site/handTools";

// The Hand Work look's opening picture: an artisans' table seen from above, with hands reaching in
// from its four corners, each pair at a craft the shop sells, and the shop's words in the clear
// space between them:
//   print:     a carved block stamped along a length of cotton
//   embroider: a flower stitched in a hoop, the thread drawn through
//   paint:     a blue pottery plate, its last petals going on
//   throw:     a clay pot rising between two palms on the wheel
// Each corner is its own drawing, held to its corner of the banner, so the middle stays clear at
// any width. The hands work for a few seconds and then rest; with reduced motion they are at rest.

const INK = "#34201A";
const COTTON = "#FFF6EA";
const MADDER = "#B0402A";
const COBALT = "#2F49AE";
const TURQUOISE = "#2B8F93";
const WOOD = "#A8683A";
const WOOD_DEEP = "#7C4722";
const CLAY = "#C66F43";
const CLAY_DEEP = "#9C4F2B";
const SKINS = {
  wheat: { skin: "#D9925F", line: "#A9643A", nail: "#F3C6A2" },
  teak: { skin: "#B56A3F", line: "#824523", nail: "#E3AC86" },
  clove: { skin: "#8C4C2E", line: "#5E2E19", nail: "#C98D6C" },
};
const ease = "easeInOut";

const Tool = ({ k, x, y, r = 0, s = 1 }) => <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} dangerouslySetInnerHTML={{ __html: TOOLS[k] }} />;

// One hand and its forearm: thick rounded strokes for the arm and fingers, joined by a palm. Each
// finger is edged as it is laid down, so it reads apart from the one before it, and the palm goes
// on last to hide where they meet. `tips` are the nails: x, y and the way the finger points.
// `joined` is for a thumb drawn apart from its hand, over what it holds: no edge where they meet.
function Hand({ tone, arm, width = 54, palm, fingers, tips = [], size = 17, joined = false }) {
  const { skin, line, nail } = SKINS[tone];
  const stroke = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };
  const [px, py, pr] = palm;
  return (
    <g>
      {!joined && <path d={arm} {...stroke} stroke={line} strokeWidth={width + 3} />}
      {!joined && <circle cx={px} cy={py} r={pr + 1.5} fill={line} />}
      {fingers.map((d) => (
        <g key={d}>
          <path d={d} {...stroke} stroke={line} strokeWidth={size + 3} />
          <path d={d} {...stroke} stroke={skin} strokeWidth={size} />
        </g>
      ))}
      <path d={arm} {...stroke} stroke={skin} strokeWidth={width} />
      <circle cx={px} cy={py} r={pr} fill={skin} />
      {tips.map(([x, y, a]) => <ellipse key={`${x} ${y}`} cx={x} cy={y} rx="5.4" ry="4" fill={nail} transform={`rotate(${a} ${x} ${y})`} />)}
    </g>
  );
}

// ---------- block printing ----------
const Buti = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-8" rx="4.4" ry="7" fill={MADDER} transform={`rotate(${a})`} />)}
    <circle r="3" fill={COBALT} />
    <path d="M0 14C-7 16-9 22-8 26C-2 25 1 21 0 14C5 16 8 21 7 26" fill="#6E7A2C" />
  </g>
);
export const STAMPS = [0, 52, 104];
const PRESS = 1.1; // seconds from one stamp to the next

function Print({ still }) {
  const total = STAMPS.length * PRESS;
  const last = STAMPS[STAMPS.length - 1];
  // over the spot, down, up, and along to the next
  const x = STAMPS.flatMap((s) => [s, s, s]);
  const y = STAMPS.flatMap(() => [-16, 0, -16]);
  const times = STAMPS.flatMap((_, i) => [(i * PRESS + 0.35) / total, (i * PRESS + 0.6) / total, (i * PRESS + 0.85) / total]);
  return (
    <g>
      <g transform="rotate(-6 235 170)">
        <rect x="70" y="72" width="330" height="190" rx="3" fill={COTTON} />
        <path d="M70 84H400M70 250H400" stroke={MADDER} strokeWidth="7" />
        <path d="M70 94H400M70 240H400" stroke={COBALT} strokeWidth="2" strokeDasharray="7 5" />
        {[118, 170, 222, 274, 326, 378].map((bx) => <Buti key={bx} x={bx} y={122} />)}
        {STAMPS.map((s, i) => (
          <motion.g key={s} initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15, delay: i * PRESS + 0.7 }} data-testid="hand-print">
            <Buti x={170 + s} y={190} />
          </motion.g>
        ))}
        <Buti x={118} y={190} />
        <motion.g initial={still ? { x: last, y: -16 } : { x: STAMPS[0], y: -16 }} animate={still ? { x: last, y: -16 } : { x, y }} transition={{ duration: total, times, ease }} data-testid="hands-print">
          <rect x="134" y="176" width="72" height="26" rx="3" fill={WOOD_DEEP} />
          <rect x="134" y="162" width="72" height="26" rx="3" fill={WOOD} />
          <path d="M142 170H198M142 179H190" stroke={WOOD_DEEP} strokeWidth="1.6" strokeLinecap="round" />
          <rect x="158" y="136" width="24" height="30" rx="8" fill={WOOD_DEEP} />
          <Hand tone="teak" arm="M262-70L200 88" palm={[188, 112, 29]} fingers={["M172 104Q150 118 152 144", "M206 120Q206 146 198 158", "M196 124Q190 150 184 160", "M184 124Q172 148 170 158"]} tips={[[152, 145, 90], [198, 158, 100], [184, 160, 100], [170, 157, 100]]} />
        </motion.g>
      </g>
      <Hand tone="teak" arm="M-50 214L52 210" palm={[72, 206, 30]} fingers={["M76 188Q92 160 104 150", "M88 194L142 180", "M94 206L152 202", "M92 218L146 224", "M84 228L128 242"]} tips={[[104, 150, -45], [143, 180, -14], [153, 202, -4], [147, 224, 6], [129, 242, 18]]} />
      <Tool k="spool" x={440} y={52} r={14} />
      <Tool k="button" x={414} y={272} />
      <Tool k="pot" x={34} y={118} s={1.3} />
      <Tool k="marigold" x={300} y={288} s={0.9} />
    </g>
  );
}

// ---------- embroidery ----------
const HOOP = [218, 172];
const IN = [262, 150]; // where the needle goes into the cloth
const PULLS = 4;

function Embroider({ still }) {
  const out = [34, -40];
  const pull = still ? { x: 0, y: 0 } : { x: [0, out[0], out[0], 0], y: [0, out[1], out[1], 0] };
  const beat = { duration: 1.5, times: [0, 0.45, 0.6, 1], repeat: PULLS - 1, ease };
  const eye = [IN[0] + 22, IN[1] - 26];
  const [hx, hy] = HOOP;
  return (
    <g>
      <path d="M96 60Q150 22 214 40Q300 22 340 88Q372 170 330 250Q290 312 206 296Q110 310 92 232Q58 150 96 60Z" fill={COTTON} />
      <path d="M96 60Q112 96 100 130M340 88Q322 116 334 140M206 296Q214 280 200 268" stroke="#E4CDB6" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Hand tone="wheat" arm="M540 284L374 262" palm={[352, 258, 31]} fingers={["M338 240Q318 224 300 226", "M334 252Q312 240 296 244", "M334 266Q314 260 298 262"]} />
      <circle cx={hx} cy={hy} r="96" fill={COTTON} stroke={WOOD_DEEP} strokeWidth="13" />
      <circle cx={hx} cy={hy} r="96" fill="none" stroke="#D99A5B" strokeWidth="9" />
      <rect x={hx - 9} y={hy - 116} width="18" height="17" rx="3" fill="#C9A04A" stroke={WOOD_DEEP} strokeWidth="1.5" />
      {/* the stitching: a lotus, its stem and leaves, and mirrors round it */}
      <path d={`M${hx - 6} ${hy + 70}C${hx - 12} ${hy + 46} ${hx - 4} ${hy + 30} ${hx - 2} ${hy + 14}`} stroke="#6E7A2C" strokeWidth="5" fill="none" strokeDasharray="8 2.5" />
      {[[-34, 40, 28], [24, 48, -30]].map(([lx, ly, a]) => <path key={lx} d="M0 0C-11-12-11-28 0-38C11-28 11-12 0 0Z" transform={`translate(${hx + lx + 6} ${hy + ly + 14}) rotate(${a - (lx < 0 ? 70 : -70)})`} fill="#8D9A3B" stroke="#5B6522" strokeWidth="1.6" strokeDasharray="4 2" />)}
      {[-64, -32, 0, 32, 64].map((a, i) => <path key={a} d="M0 0C-15-16-14-42 0-56C14-42 15-16 0 0Z" transform={`translate(${hx - 2} ${hy + 16}) rotate(${a})`} fill={i % 2 ? "#D65A83" : "#B23A6B"} stroke="#7E1F48" strokeWidth="1.5" strokeDasharray="4 2" />)}
      <Tool k="mirror" x={hx - 58} y={hy - 34} s={0.75} />
      <Tool k="mirror" x={hx + 58} y={hy + 44} s={0.75} />
      <Tool k="mirror" x={hx} y={hy - 66} s={0.75} />
      {/* the thumb over the hoop's edge */}
      <Hand joined tone="wheat" arm="M352 256L350 256" width={30} palm={[348, 250, 16]} fingers={["M344 240Q326 208 302 204"]} tips={[[302, 204, 10]]} size={19} />
      <motion.line x1={IN[0]} y1={IN[1]} initial={{ x2: eye[0], y2: eye[1] }} animate={still ? { x2: eye[0], y2: eye[1] } : { x2: pull.x.map((v) => eye[0] + v), y2: pull.y.map((v) => eye[1] + v) }} transition={beat} stroke="#B23A6B" strokeWidth="2" data-testid="hand-thread" />
      <motion.g initial={{ x: 0, y: 0 }} animate={pull} transition={beat} data-testid="hands-embroider">
        <path d={`M${IN[0]} ${IN[1]}L${eye[0] + 3} ${eye[1] - 4}`} stroke="#6B7683" strokeWidth="3" strokeLinecap="round" />
        <Hand tone="wheat" arm="M452-70L366 52" palm={[350, 76, 29]} fingers={["M362 96Q356 126 340 134", "M350 100Q340 126 324 130", "M334 92Q308 104 290 118", "M330 72Q300 86 283 112"]} tips={[[340, 134, 150], [324, 130, 150], [290, 118, 135], [283, 112, 118]]} />
      </motion.g>
      <Tool k="scissors" x={436} y={186} r={-28} />
      <Tool k="yarn" x={52} y={40} s={1.05} />
      <Tool k="button" x={120} y={24} s={0.9} />
      <Tool k="bangles" x={46} y={268} s={0.95} />
    </g>
  );
}

// ---------- blue pottery ----------
// The painter's hands: broader than the others, drawn from life. The left one holds the plate, its
// four fingers over the rim and its thumb underneath; the right one holds the brush as a pen is held.
const { skin: SKIN, line: EDGE, nail: NAIL } = SKINS.clove;
const ROUND = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };

function Limb({ d, w, tip }) {
  return (
    <g data-testid={tip ? "painter-finger" : undefined}>
      <path d={d} {...ROUND} stroke={EDGE} strokeWidth={w + 3} />
      <path d={d} {...ROUND} stroke={SKIN} strokeWidth={w} />
      {tip && <rect x={tip[0] - 6} y={tip[1] - 5.5} width="12" height="11" rx="4.5" fill={NAIL} stroke={EDGE} transform={`rotate(${tip[2]} ${tip[0]} ${tip[1]})`} data-testid="painter-nail" />}
    </g>
  );
}
const Back = ({ d }) => <path d={d} fill={SKIN} stroke={EDGE} strokeWidth="3" strokeLinejoin="round" />;
const Knuckles = ({ d }) => <path d={d} {...ROUND} stroke={EDGE} strokeWidth="2" />;
const Cuff = ({ x, y, a }) => (
  <g transform={`translate(${x} ${y}) rotate(${a})`}>
    <path d="M-150-46H0Q8 0 0 46H-150Z" fill="#F3E4CF" stroke="#CDB08E" strokeWidth="3" />
    <path d="M-14-44Q-6 0-14 44" fill="none" stroke={MADDER} strokeWidth="4" />
  </g>
);

const LEFT_ARM = "M-60 350L36 284";
const LEFT_FINGERS = [
  { d: "M92 208Q112 190 134 184", w: 20, tip: [137, 183, -14] },
  { d: "M108 222Q134 200 160 194", w: 23, tip: [163, 193, -14] },
  { d: "M124 240Q152 220 180 214", w: 24, tip: [183, 213, -12] },
  { d: "M138 260Q164 244 190 238", w: 23, tip: [193, 237, -12] },
];
const LeftHand = () => (
  <g data-testid="hand-holding">
    <Limb d={LEFT_ARM} w={66} />
    <Back d="M1 268C28 246 58 208 86 197C102 190 118 196 124 208C138 214 146 226 148 238C160 246 164 262 156 272C140 292 116 304 90 309C68 314 54 310 38 322Z" />
    <path d={LEFT_ARM} {...ROUND} stroke={SKIN} strokeWidth="66" />
    {LEFT_FINGERS.map((x) => <Limb key={x.d} {...x} />)}
    {/* the back of the hand runs into the fingers, so no edge shows where they start */}
    <path d="M40 262C60 236 76 216 92 206C100 210 104 218 108 222C116 226 120 234 124 240C132 246 136 254 138 260C124 280 100 294 70 300Z" fill={SKIN} />
    <Knuckles d="M84 214Q90 206 99 208M100 230Q104 220 115 221M116 248Q120 238 131 239M130 268Q134 258 145 258" />
    <Cuff x={14} y={298} a={-34.5} />
  </g>
);

// Drawn with the brush's tip at 0,0
const RIGHT_ARM = "M262 236L176 118";
const HANDLE = "M80 59.4L152 113";
const RightHand = () => (
  <g data-testid="hand-painting">
    <Limb d={RIGHT_ARM} w={66} />
    <Limb d="M186 66Q160 26 122 36" w={20} />
    <Limb d="M168 58Q138 14 100 28" w={23} />
    <Limb d="M150 56Q114 4 74 24" w={24} />
    <Back d="M215 115C206 100 212 76 196 60C176 40 146 40 124 58C112 68 104 84 103 100C104 128 140 130 161 153Z" />
    <path d={RIGHT_ARM} {...ROUND} stroke={SKIN} strokeWidth="66" />
    <path d="M20 15L90 67" stroke={EDGE} strokeWidth="10" />
    <path d="M20 15L90 67" stroke={MADDER} strokeWidth="7.5" />
    <path d="M20 15L34 25" stroke="#C9D0D8" strokeWidth="8.5" />
    <path d="M0 0Q6 14 17 20L24 11Q14 2 0 0Z" fill={COBALT} />
    <Limb d="M130 66Q92 14 46 28" w={24} tip={[42, 30, 155]} />
    <Limb d="M118 116Q82 104 60 56" w={26} tip={[57, 51, 68]} />
    <path d="M124 62C138 42 168 36 191 58C200 80 186 120 150 134Q134 134 124 128L106 108L106 97Q105 85 119 72Z" fill={SKIN} />
    <path d="M118 73Q104 85 105.5 97" {...ROUND} stroke={EDGE} strokeWidth="2.5" />
    {/* the handle rests between the thumb and the first finger */}
    <path d={HANDLE} stroke={EDGE} strokeWidth="10" />
    <path d={HANDLE} stroke={MADDER} strokeWidth="7.5" />
    <path d="M149.6 116.2A4 4 0 0 0 154.4 109.8" fill={MADDER} stroke={EDGE} strokeWidth="1.5" />
    <Knuckles d="M140 48Q150 44 156 52M164 46Q173 45 177 54M184 55Q192 57 193 66" />
    <Cuff x={196} y={146} a={-126} />
  </g>
);

const PLATE = [226, 156];
const PETALS = [0, 45, 90, 135, 180, 225, 270, 315];
export const PAINTED = 3; // how many petals go on while we watch
const PETAL = 0.9;

function Paint({ still }) {
  const [px, py] = PLATE;
  const done = PETALS.length - PAINTED;
  // the brush's tip touches each new petal in turn, so the hand follows it round
  const spots = PETALS.slice(done).map((a) => [Math.sin((a * Math.PI) / 180) * 36, -Math.cos((a * Math.PI) / 180) * 36]);
  const home = spots[spots.length - 1];
  const x = spots.flatMap(([sx]) => [sx, sx + 4]);
  const y = spots.flatMap(([, sy]) => [sy, sy + 5]);
  return (
    <g>
      <Limb d="M96 272Q142 292 184 254" w={26} />
      <circle cx={px} cy={py + 5} r="100" fill="#D9A98C" opacity=".6" />
      <circle cx={px} cy={py} r="100" fill={COTTON} />
      <circle cx={px} cy={py} r="92" fill="none" stroke={COBALT} strokeWidth="10" />
      <circle cx={px} cy={py} r="80" fill="none" stroke={TURQUOISE} strokeWidth="3" />
      {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={px} cy={py - 69} r="4" fill={i % 2 ? TURQUOISE : COBALT} transform={`rotate(${i * 22.5} ${px} ${py})`} />)}
      {PETALS.map((a, i) => (
        <motion.path
          key={a}
          d="M0-13C-13-24-12-44 0-56C12-44 13-24 0-13Z"
          transform={`translate(${px} ${py}) rotate(${a})`}
          fill={i % 2 ? "#4C6AD0" : COBALT}
          initial={still || i < done ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: i < done ? 0 : (i - done) * PETAL + 0.2 }}
          data-testid="hand-petal"
        />
      ))}
      <circle cx={px} cy={py} r="11" fill="#E9A92F" stroke={COBALT} strokeWidth="3" />
      <LeftHand />
      <motion.g initial={still ? { x: home[0], y: home[1] } : { x: x[0], y: y[0] }} animate={still ? { x: home[0], y: home[1] } : { x, y }} transition={{ duration: PAINTED * PETAL, ease }} data-testid="hands-paint">
        <g transform={`translate(${px} ${py})`}><RightHand /></g>
      </motion.g>
      <Tool k="pot" x={418} y={70} s={1.5} />
      <Tool k="pot" x={372} y={40} s={1.2} />
      <Tool k="brush" x={54} y={104} r={-38} />
      <Tool k="beads" x={66} y={40} r={-12} />
    </g>
  );
}

// ---------- the potter's wheel ----------
function Throw({ still }) {
  const rise = (from, to) => ({ initial: still ? false : from, animate: to, transition: { duration: 4.5, delay: 0.3, ease } });
  return (
    <g>
      <ellipse cx="236" cy="268" rx="142" ry="36" fill={WOOD_DEEP} />
      <ellipse cx="236" cy="260" rx="142" ry="36" fill={WOOD} />
      <ellipse cx="236" cy="260" rx="104" ry="25" fill="none" stroke={WOOD_DEEP} strokeWidth="2" strokeDasharray="60 14" />
      <motion.g {...rise({ scaleY: 0.72 }, { scaleY: 1 })} style={{ transformBox: "fill-box", originX: "50%", originY: "100%" }} data-testid="hand-pot">
        <path d="M186 262C176 242 148 214 152 176C156 142 194 134 196 112C197 102 188 98 186 90H286C284 98 275 102 276 112C278 134 316 142 320 176C324 214 296 242 286 262Q236 274 186 262Z" fill={CLAY} />
        <ellipse cx="236" cy="90" rx="50" ry="13" fill="#D98455" />
        <ellipse cx="236" cy="91" rx="39" ry="9" fill={CLAY_DEEP} />
        <path d="M160 160Q236 178 312 160M153 184Q236 204 319 184M162 212Q236 230 310 212M198 116Q236 126 274 116" stroke={CLAY_DEEP} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      </motion.g>
      <motion.g {...rise({ y: 30 }, { y: 0 })} data-testid="hands-throw">
        <Hand tone="teak" arm="M66 400L108 220" palm={[112, 190, 31]} fingers={["M116 172Q128 142 152 128", "M126 176Q158 162 184 164", "M130 188Q164 178 192 182", "M130 202Q160 196 186 200", "M122 212Q148 214 172 218"]} tips={[[153, 128, -30], [185, 164, 4], [193, 182, 6], [187, 200, 8], [173, 218, 10]]} />
        <Hand tone="teak" arm="M530 300L382 206" palm={[360, 188, 31]} fingers={["M356 170Q344 140 320 126", "M346 174Q314 160 288 162", "M342 186Q308 176 280 180", "M342 200Q312 194 286 198", "M350 210Q324 212 300 216"]} tips={[[319, 126, 30], [287, 162, -4], [279, 180, -6], [285, 198, -8], [299, 216, -10]]} />
      </motion.g>
      <Tool k="marigold" x={432} y={92} />
      <Tool k="mirror" x={386} y={52} />
      <Tool k="spool" x={62} y={104} r={-18} s={0.95} />
      <Tool k="button" x={120} y={58} />
    </g>
  );
}

// Where each corner's drawing is held, from phones (four across the top and foot) to wide screens
export const CORNERS = [
  { k: "print", at: "left-0 top-0", Art: Print },
  { k: "embroider", at: "right-0 top-0", Art: Embroider },
  { k: "paint", at: "left-0 bottom-0", Art: Paint },
  { k: "throw", at: "right-0 bottom-0", Art: Throw },
];

// `rested` draws them at rest: they have worked on this device lately (lib/useOpening.js)
export function HandworkArt({ rested = false }) {
  const still = useReducedMotion() || rested;
  return (
    <div role="img" aria-label="An artisans' table seen from above: hands block printing cotton, embroidering a lotus in a hoop, painting a blue pottery plate and shaping a clay pot" data-testid="handwork-art">
      {CORNERS.map(({ k, at, Art }) => (
        <svg key={k} viewBox="0 0 480 320" aria-hidden className={`absolute ${at} w-1/2 md:w-[30%] lg:w-[35%] max-w-[600px] h-auto overflow-visible`} data-testid={`corner-${k}`}>
          <Art still={still} />
        </svg>
      ))}
    </div>
  );
}
