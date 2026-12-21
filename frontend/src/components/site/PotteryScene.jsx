import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

// The default theme's opening picture, in two parts.
//
// First a craftsman sits at a turntable painting a Jaipur blue pottery vase: the glaze-white body
// turns while the cobalt and turquoise bands and flowers appear one after another under his brush.
// Then the workshop fades away, the finished vase moves to the middle of a faint drafting grid,
// and thin leader lines draw out from points on it to short labels naming what it is made of and
// how, like a technical study sheet.
//
// It plays once and stays on the study. With reduced motion it is simply drawn as the study.
// Below laptop width the labels would be too small to read inside the picture, so the picture
// keeps only numbered points and the labels are listed under it as text.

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
const WOOD = "#8A5A36";
const WOOD_DEEP = "#6A4226";
const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";
const ease = [0.22, 1, 0.36, 1];

// How long the craftsman paints before the picture becomes the study, in milliseconds
export const MAKE_MS = 5200;

// Where the vase stands (its foot) while it is painted, and in the study
const AT_WHEEL = { x: 480, y: 452 };
const IN_STUDY = { x: 360, y: 478 };

// The vase's outline, with its foot at 0 0: a flared foot, a full round belly, a narrow neck and a
// flared lip, the shape of a Jaipur surahi.
const VASE =
  "M-40 0C-46-6-44-14-50-22C-100-50-114-120-78-168C-58-196-30-200-28-222L-28-240C-28-250-44-254-48-262" +
  "L48-262C44-254 28-250 28-240L28-222C30-200 58-196 78-168C114-120 100-50 50-22C44-14 46-6 40 0Z";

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

// What is painted, in the order the brush puts it on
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
  {
    k: "scallops",
    el: <path d={`M-100-48${"q10 16 20 0".repeat(10)}`} stroke={COBALT} strokeWidth="3" fill="none" />,
  },
  { k: "foot", el: <rect x="-52" y="-24" width="104" height="8" fill={COBALT_DEEP} /> },
];

// The notes in the study: where each leader line starts on the vase (relative to its foot in the
// study), and where its label sits. Three on each side, numbered top to bottom, left then right.
export const NOTES = [
  { n: "01", side: "left", at: [-22, -232], y: 186, title: "HAND-PAINTED" },
  { n: "02", side: "left", at: [-32, -112], y: 318, title: "COBALT OXIDE" },
  { n: "03", side: "left", at: [-34, -12], y: 438, title: "QUARTZ BODY" },
  { n: "04", side: "right", at: [64, -178], y: 222, title: "GLASS GLAZE" },
  { n: "05", side: "right", at: [54, -92], y: 344, title: "COPPER OXIDE" },
  { n: "06", side: "right", at: [70, -48], y: 452, title: "FIRED ONCE" },
];

// The label column on each side, and where its rule ends nearest the vase
const COL = { left: { x: 22, end: 238 }, right: { x: 486, end: 482 } };

function Note({ note, i, still }) {
  const [ax, ay] = [IN_STUDY.x + note.at[0], IN_STUDY.y + note.at[1]];
  const left = note.side === "left";
  const col = COL[note.side];
  const outer = left ? col.x : 698;
  const delay = still ? 0 : 0.9 + i * 0.28;
  const draw = still ? { initial: false } : { initial: { pathLength: 0, opacity: 0 }, animate: { pathLength: 1, opacity: 1 }, transition: { duration: 0.9, delay, ease } };
  const show = (d) => (still ? { initial: false } : { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.6, delay: delay + d } });
  return (
    <g data-testid={`note-${note.n}`}>
      {/* from the point on the vase to the end of the rule, then along under the label */}
      <motion.path d={`M${ax} ${ay}L${col.end} ${note.y}L${outer} ${note.y}`} fill="none" stroke={COBALT} strokeWidth="1.3" {...draw} />
      <motion.g {...show(0)}>
        <circle cx={ax} cy={ay} r="9" fill="none" stroke={CORAL} strokeOpacity=".45" strokeWidth="1.2" />
        <circle cx={ax} cy={ay} r="4" fill={CORAL} />
      </motion.g>
      {/* the number alone at the end of the rule, for phones and tablets */}
      <motion.g {...show(0.4)} className="lg:hidden">
        <circle cx={left ? outer + 22 : outer - 22} cy={note.y} r="20" fill={COBALT} />
        <text x={left ? outer + 22 : outer - 22} y={note.y + 9} textAnchor="middle" fontFamily={MONO} fontSize="26" fontWeight="700" fill="#fff">{Number(note.n)}</text>
      </motion.g>
      <motion.g {...show(0.5)} className="max-lg:hidden">
        <text x={col.x} y={note.y - 10} fontFamily={MONO} fontSize="19" fontWeight="700" letterSpacing=".05em" fill={COBALT_DEEP}>
          <tspan fill={CORAL}>{note.n}</tspan> {note.title}
        </text>
      </motion.g>
    </g>
  );
}

// The drafting grid behind the study, with a fine tick every half square along the left edge
function Grid() {
  const xs = Array.from({ length: 19 }, (_, i) => i * 40);
  const ys = Array.from({ length: 14 }, (_, i) => 20 + i * 40);
  return (
    <g stroke={COBALT} strokeWidth="1">
      {xs.map((x) => <path key={`x${x}`} d={`M${x} 20V540`} strokeOpacity=".07" />)}
      {ys.map((y) => <path key={`y${y}`} d={`M0 ${y}H720`} strokeOpacity=".07" />)}
      <rect x="1" y="20" width="718" height="520" fill="none" strokeOpacity=".22" />
    </g>
  );
}

// A seated craftsman in a white kurta, a teal sadri and a coral safa, leaning to the wheel with a
// brush. His painting arm moves in short strokes from the shoulder.
function Craftsman({ still, making }) {
  return (
    <g data-testid="craftsman">
      {/* the mat, and his crossed legs */}
      <rect x="110" y="494" width="270" height="10" rx="3" fill={CORAL} opacity=".85" />
      <path d="M118 497h254" stroke="#F2C66D" strokeWidth="2" strokeDasharray="10 8" />
      <path d="M150 494C152 456 196 446 238 448L316 452C344 456 350 476 346 494Z" fill={KURTA} stroke={SEAM} strokeWidth="2" />
      <path d="M238 448L316 452C344 456 350 476 346 494" fill="none" stroke="#D9CCAE" strokeWidth="2" />
      <ellipse cx="342" cy="490" rx="14" ry="6" fill={SKIN} />
      {/* the back arm, resting on his knee */}
      <path d="M222 340Q234 410 300 448" stroke={SEAM} strokeWidth="24" strokeLinecap="round" fill="none" />
      <path d="M222 340Q234 410 300 448" stroke={KURTA} strokeWidth="20" strokeLinecap="round" fill="none" />
      <circle cx="304" cy="450" r="9" fill={SKIN_DEEP} />
      {/* body, sadri, neck and head */}
      <path d="M182 456C176 400 186 352 212 330L262 324C286 340 294 400 286 456Z" fill={KURTA} stroke={SEAM} strokeWidth="2" />
      <path d="M190 452C186 402 196 360 216 334L236 330L238 452Z" fill="#1E8088" />
      <rect x="230" y="298" width="18" height="30" fill={SKIN_DEEP} />
      <circle cx="240" cy="282" r="26" fill={SKIN} />
      <path d="M264 280l8 7-8 3" fill={SKIN} />
      <circle cx="254" cy="276" r="2.6" fill="#2A1E18" />
      <path d="M248 296q8 5 16 0" stroke="#2A1E18" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <path d="M218 292q6 22 28 18" stroke="#2A1E18" strokeWidth="3" fill="none" opacity=".55" />
      {/* the safa, wound round his head with an ochre fold, and its tail behind */}
      <path d="M210 276C206 246 232 236 258 244C274 250 272 266 268 270C250 262 228 262 210 276Z" fill={CORAL} />
      <path d="M214 266C230 256 252 256 268 262" stroke="#F2C66D" strokeWidth="3" fill="none" />
      <path d="M212 270Q196 292 204 318" stroke={CORAL} strokeWidth="9" strokeLinecap="round" fill="none" />
      {/* the painting arm, holding the brush to the vase */}
      <motion.g
        style={{ originX: 0.04, originY: 0.1 }}
        animate={still || !making ? { rotate: 0 } : { rotate: [0, -3.5, 1.5, -2.5, 0] }}
        transition={still || !making ? { duration: 0.4 } : { duration: 1.3, repeat: Infinity, ease: "easeInOut" }}
        data-testid="painting-arm"
      >
        <path d="M250 338Q290 400 350 366" stroke={SEAM} strokeWidth="24" strokeLinecap="round" fill="none" />
        <path d="M250 338Q290 400 350 366" stroke={KURTA} strokeWidth="20" strokeLinecap="round" fill="none" />
        <circle cx="356" cy="362" r="10" fill={SKIN} />
        <path d="M352 368L384 348" stroke={WOOD} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M384 348l7-4" stroke={COBALT_DEEP} strokeWidth="5" strokeLinecap="round" />
      </motion.g>
    </g>
  );
}

// The banding wheel the vase turns on: a low wooden stand with a disc on top, and a tick on the
// disc's rim that runs round while it spins
function Wheel({ still, making }) {
  return (
    <g data-testid="wheel">
      <path d={`M${AT_WHEEL.x - 50} ${AT_WHEEL.y + 6}h100l14 46h-128Z`} fill={WOOD} />
      <rect x={AT_WHEEL.x - 70} y={AT_WHEEL.y + 46} width="140" height="10" rx="3" fill={WOOD_DEEP} />
      <ellipse cx={AT_WHEEL.x} cy={AT_WHEEL.y + 4} rx="86" ry="14" fill={WOOD_DEEP} />
      <ellipse cx={AT_WHEEL.x} cy={AT_WHEEL.y} rx="86" ry="14" fill={WOOD} />
      <motion.rect
        y={AT_WHEEL.y + 9}
        width="10"
        height="5"
        fill="#C89A6A"
        initial={{ x: AT_WHEEL.x - 70 }}
        animate={still || !making ? { x: AT_WHEEL.x - 70, opacity: 0 } : { x: [AT_WHEEL.x - 70, AT_WHEEL.x + 60], opacity: [0, 1, 1, 0] }}
        transition={still || !making ? { duration: 0.3 } : { duration: 1.1, repeat: Infinity, ease: "linear" }}
      />
    </g>
  );
}

export function PotteryScene({ className = "" }) {
  const still = useReducedMotion();
  const [study, setStudy] = useState(!!still);
  useEffect(() => {
    if (still) {
      setStudy(true);
      return undefined;
    }
    const t = setTimeout(() => setStudy(true), MAKE_MS);
    return () => clearTimeout(t);
  }, [still]);
  const making = !study;
  const at = study ? IN_STUDY : AT_WHEEL;
  const fade = (on, d = 0) => ({ initial: still ? false : { opacity: on ? 0 : 1 }, animate: { opacity: on ? 1 : 0 }, transition: { duration: 0.8, delay: d } });

  return (
    <figure className={`m-0 ${className}`} data-testid="pottery-scene" data-stage={study ? "study" : "making"}>
      <svg viewBox="0 0 720 560" className="w-full h-auto" role="img" aria-label="A craftsman painting a Jaipur blue pottery vase on a turntable, which becomes a study of the vase with labelled notes on how it is made">
        <defs>
          <clipPath id="pottery-vase-clip"><path d={VASE} /></clipPath>
          <linearGradient id="pottery-shade" x1="0" x2="1">
            <stop offset="0" stopColor={GLAZE_SHADE} />
            <stop offset=".38" stopColor={GLAZE} />
            <stop offset="1" stopColor="#D3D7E4" />
          </linearGradient>
        </defs>

        {/* the study's grid and heading, which come in as the workshop goes */}
        <motion.g {...fade(study)} data-testid="study-grid">
          <Grid />
          <text x="22" y="48" fontFamily={MONO} fontSize="14" fontWeight="700" letterSpacing=".08em" fill={COBALT_DEEP}>BLUE POTTERY · JAIPUR, RAJASTHAN</text>
          <text x="698" y="48" textAnchor="end" fontFamily={MONO} fontSize="14" letterSpacing=".08em" fill={CORAL}>STUDY 01</text>
          {/* the vase's axis, and the path the wheel turned it round */}
          <path d={`M${IN_STUDY.x} 80V530`} stroke={COBALT} strokeOpacity=".35" strokeDasharray="5 6" />
          <ellipse cx={IN_STUDY.x} cy={IN_STUDY.y - 112} rx="150" ry="30" fill="none" stroke={COBALT} strokeOpacity=".35" strokeDasharray="5 6" />
          <ellipse cx={IN_STUDY.x} cy={IN_STUDY.y} rx="86" ry="12" fill={COBALT} fillOpacity=".08" />
        </motion.g>

        {/* the workshop: the wheel and the craftsman at it */}
        <motion.g {...fade(making)} style={{ pointerEvents: "none" }}>
          <rect x="0" y="504" width="720" height="10" rx="5" fill={COBALT} opacity=".08" />
          <Wheel still={still} making={making} />
          <Craftsman still={still} making={making} />
        </motion.g>

        {/* the vase, which moves from the wheel to the middle of the study */}
        <motion.g
          initial={still ? false : { x: AT_WHEEL.x, y: AT_WHEEL.y, opacity: 0 }}
          animate={{ x: at.x, y: at.y, opacity: 1 }}
          transition={{ x: { duration: 1.1, ease }, y: { duration: 1.1, ease }, opacity: { duration: 0.6, delay: 0.2 } }}
          data-testid="vase"
        >
          <path d={VASE} fill="url(#pottery-shade)" />
          <g clipPath="url(#pottery-vase-clip)">
            {STROKES.map((s, i) => (
              <motion.g
                key={s.k}
                initial={still ? false : { opacity: 0 }}
                animate={{ opacity: 1, x: s.slides && making ? [0, -FRIEZE_STEP] : 0 }}
                transition={{
                  opacity: { duration: 0.5, delay: still ? 0 : 0.7 + i * 0.55 },
                  x: s.slides && making ? { duration: 2.6, repeat: Infinity, ease: "linear" } : { duration: 0.6, ease },
                }}
                data-testid={`stroke-${s.k}`}
              >
                {s.el}
              </motion.g>
            ))}
            {/* the glaze's shine down the left of the belly */}
            <path d="M-74-150C-92-118-92-74-70-44" stroke="#fff" strokeOpacity=".75" strokeWidth="7" strokeLinecap="round" fill="none" />
          </g>
          <path d={VASE} fill="none" stroke={COBALT_DEEP} strokeOpacity=".5" strokeWidth="1.5" />
        </motion.g>

        {/* and the notes draw out once it stands in the study */}
        {study && NOTES.map((n, i) => <Note key={n.n} note={n} i={i} still={still} />)}
      </svg>

      {study && (
        <motion.ol {...fade(true, still ? 0 : 1.2)} className="lg:hidden mt-4 grid grid-cols-2 gap-x-5 gap-y-3 text-left" data-testid="pottery-notes">
          {NOTES.map((n) => (
            <li key={n.n} className="flex items-center gap-3">
              <span className="shrink-0 h-7 w-7 rounded-full bg-[#1F3FA6] text-white text-[14px] font-bold grid place-items-center">{Number(n.n)}</span>
              <span className="font-mono text-[15px] font-bold tracking-[0.05em] text-ao-ink">{n.title}</span>
            </li>
          ))}
        </motion.ol>
      )}
    </figure>
  );
}
