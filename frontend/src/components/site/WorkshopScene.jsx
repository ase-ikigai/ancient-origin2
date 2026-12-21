import { motion, useReducedMotion } from "framer-motion";

// The Handicrafts look's opening picture: a small block-printing workshop. Printed sarees dry on a
// line under the beam, carved blocks wait on a shelf below the window, dye pots stand on the floor,
// and a printer works along the long padded table, stamping a saree. A line of kantha running
// stitch frames it all. Flat and simple.
//
// It plays once as the page opens: the printer stamps four times, moving along the table, and each
// stamp leaves a print. With reduced motion it is simply drawn finished.

const SYAHI = "#2B1A10";
const BEGAR = "#8E2A1E";
const HARDA = "#E2A93B";
const INDIGO = "#24407A";
const COTTON = "#FBF4E4";
const WOOD = "#7A4A22";
const SKIN = "#8A5A3C";
const KURTA = "#F7F1E3";

// One buti, the motif carved on the printer's block
function Buti({ x, y, s = 1, c = BEGAR }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 4.6} cy={Math.sin((a * Math.PI) / 180) * 4.6} r="3" fill={c} />
      ))}
      <circle r="2" fill={SYAHI} />
    </g>
  );
}

// A saree drying on the line: its ground colour, a small repeat printed over it, a border each side
export const DRYING = [
  { k: "indigo", x0: 30, x1: 160, top: [79, 88], bottom: 256, ground: INDIGO, print: COTTON, border: BEGAR },
  { k: "madder", x0: 190, x1: 320, top: [90, 92], bottom: 248, ground: "#A8322A", print: SYAHI, border: HARDA },
  { k: "harda", x0: 350, x1: 470, top: [90, 84], bottom: 232, ground: HARDA, print: BEGAR, border: SYAHI },
];
function Drying({ k, x0, x1, top, bottom, ground, print, border }) {
  const w = x1 - x0;
  const shape = `M${x0} ${top[0]}L${x1} ${top[1]}L${x1 + 2} ${bottom}Q${x0 + w * 0.75} ${bottom + 12} ${x0 + w / 2} ${bottom + 2}Q${x0 + w / 4} ${bottom - 8} ${x0 + 2} ${bottom + 6}Z`;
  const dots = [];
  for (let y = top[0] + 18; y < bottom; y += 22) {
    for (let x = x0 + 22 + ((y / 22) % 2 ? 11 : 0); x < x1 - 14; x += 22) dots.push(<Buti key={`${x}-${y}`} x={x} y={y} s={0.55} c={print} />);
  }
  return (
    <g data-testid={`drying-${k}`}>
      <clipPath id={`drying-${k}`}><path d={shape} /></clipPath>
      <g clipPath={`url(#drying-${k})`}>
        <rect x={x0 - 2} y={top[0] - 10} width={w + 6} height={bottom - top[0] + 30} fill={ground} />
        {dots}
        <rect x={x0 - 2} y={top[0] - 10} width="12" height={bottom - top[0] + 30} fill={border} />
        <rect x={x1 - 10} y={top[0] - 10} width="14" height={bottom - top[0] + 30} fill={border} />
      </g>
      {[x0 + 8, x1 - 8].map((x) => <rect key={x} x={x - 3} y={(x < x0 + w / 2 ? top[0] : top[1]) - 8} width="6" height="12" rx="1.5" fill={WOOD} />)}
    </g>
  );
}

// The stamps of this sequence: where each new print lands on the saree, and how the printer moves
export const STAMPS = [366, 392, 418, 444];
const BLOCK_AT = 470; // where the block hangs with the printer standing at rest
const SEG = 0.7;
const DOWN = 16;
function choreography() {
  const xs = STAMPS.map((x) => x - BLOCK_AT);
  const t = [0];
  const x = [xs[0]];
  const y = [0];
  xs.forEach((dx, i) => {
    const base = i * SEG;
    t.push(base + 0.25, base + 0.4, base + 0.6);
    x.push(dx, dx, dx);
    y.push(0, DOWN, 0);
  });
  const total = STAMPS.length * SEG;
  t.push(total);
  x.push(xs[xs.length - 1]);
  y.push(0);
  return { x, y, times: t.map((v) => v / total), duration: total, last: xs[xs.length - 1] };
}
export const MOVES = choreography();
const START = 0.6;

export function WorkshopScene({ className = "" }) {
  const still = useReducedMotion();
  const walk = still
    ? { initial: false, animate: { x: MOVES.last } }
    : { initial: { x: MOVES.x[0] }, animate: { x: MOVES.x }, transition: { duration: MOVES.duration, times: MOVES.times, delay: START, ease: "easeInOut" } };
  const stamp = still
    ? { initial: false, animate: { x: MOVES.last, y: 0 } }
    : { initial: { x: MOVES.x[0], y: 0 }, animate: { x: MOVES.x, y: MOVES.y }, transition: { duration: MOVES.duration, times: MOVES.times, delay: START, ease: "easeInOut" } };

  const done = [];
  for (let x = 80; x <= 340; x += 26) done.push(<Buti key={`a${x}`} x={x} y={322} s={0.8} />);
  for (let x = 93; x <= 353; x += 26) done.push(<Buti key={`b${x}`} x={x} y={337} s={0.85} />);

  return (
    <svg viewBox="0 0 720 480" className={className} role="img" aria-label="A small block-printing workshop: printed sarees drying on a line, carved blocks on a shelf, dye pots, and a printer stamping a saree on a long table" data-testid="workshop-scene">
      <defs>
        <clipPath id="workshop-frame"><rect width="720" height="480" rx="28" /></clipPath>
      </defs>
      <g clipPath="url(#workshop-frame)">
        {/* the room: lime-washed walls, a beam, a mud floor */}
        <rect width="720" height="480" fill="#F3E3C0" />
        <rect y="292" width="720" height="70" fill="#E7D1A4" />
        <rect width="720" height="26" fill="#6B4423" />
        <rect y="362" width="720" height="118" fill="#D8B57A" />
        <rect y="360" width="720" height="4" fill="#B8935A" />

        {/* the window and the light it lets in */}
        <path d="M540 210V110Q540 60 590 52Q640 60 640 110V210Z" fill="#CFE5EA" stroke="#8A6A45" strokeWidth="6" />
        <path d="M590 56V210M540 130H640M540 170H640" stroke="#8A6A45" strokeWidth="2" />
        <path d="M540 210H640L520 330H380Z" fill="#FFF8E6" opacity=".4" />

        {/* sarees drying on the line */}
        <path d="M0 74Q240 100 500 70" stroke="#6B4423" strokeWidth="2" fill="none" />
        {DRYING.map((d) => <Drying key={d.k} {...d} />)}

        {/* carved blocks on a shelf */}
        <rect x="520" y="250" width="190" height="10" fill={WOOD} />
        {[532, 566, 600, 634, 668].map((x, i) => (
          <g key={x} data-testid="block">
            <rect x={x} y="232" width="28" height="18" rx="2" fill="#A0693A" />
            <rect x={x} y="246" width="28" height="4" fill={[BEGAR, SYAHI, INDIGO, BEGAR, SYAHI][i]} />
            <rect x={x + 10} y="220" width="8" height="12" rx="2" fill="#C08850" />
          </g>
        ))}

        {/* dye pots on the floor */}
        {[[646, 420, 34, 30, INDIGO], [700, 438, 28, 25, BEGAR]].map(([cx, cy, rx, ry, dye]) => (
          <g key={cx}>
            <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#B5562B" />
            <ellipse cx={cx} cy={cy - ry + 4} rx={rx * 0.6} ry="6" fill="#8A3E1C" />
            <ellipse cx={cx} cy={cy - ry + 4} rx={rx * 0.48} ry="4" fill={dye} />
          </g>
        ))}

        {/* the printer, standing behind the table */}
        <motion.g {...walk} data-testid="printer">
          <path d="M400 200Q430 190 460 200L470 320H390Z" fill={KURTA} />
          <path d="M404 206Q392 250 398 300" stroke="#E4DACB" strokeWidth="10" strokeLinecap="round" fill="none" />
          <rect x="423" y="182" width="14" height="14" fill={SKIN} />
          <circle cx="430" cy="172" r="18" fill={SKIN} />
          <path d="M410 170Q412 146 432 144Q452 146 452 168Q440 160 430 162Q418 160 410 170Z" fill="#C0392B" />
          <path d="M450 160Q462 168 458 184" stroke="#C0392B" strokeWidth="6" strokeLinecap="round" fill="none" />
        </motion.g>

        {/* the long padded table and the saree on it */}
        <path d="M40 306H600L620 352H20Z" fill="#EADBC0" />
        <path d="M70 310H560L578 348H52Z" fill={COTTON} />
        <path d="M70 310H560L561 314H69Z" fill={BEGAR} />
        <path d="M54 342H577L578 348H52Z" fill={BEGAR} />
        {done}
        {STAMPS.map((x, i) => (
          <motion.g
            key={x}
            initial={still ? false : { opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25, delay: START + i * SEG + 0.42 }}
            style={{ transformBox: "fill-box", originX: "50%", originY: "50%" }}
            data-testid="new-print"
          >
            <Buti x={x} y={322} s={0.8} />
          </motion.g>
        ))}
        <rect x="20" y="352" width="600" height="12" fill="#6B4423" />
        <rect x="40" y="364" width="14" height="80" fill="#6B4423" />
        <rect x="586" y="364" width="14" height="80" fill="#6B4423" />

        {/* the printing arm and its block, in front of the table */}
        <motion.g {...stamp} data-testid="stamp">
          <path d="M450 204Q484 230 478 262L462 268Q466 238 444 214Z" fill={KURTA} />
          <rect x="466" y="270" width="8" height="14" rx="2" fill="#C08850" />
          <circle cx="470" cy="270" r="7" fill={SKIN} />
          <rect x="452" y="284" width="36" height="16" rx="2" fill="#A0693A" />
          <rect x="452" y="297" width="36" height="3" fill={BEGAR} />
        </motion.g>
      </g>
      {/* a kantha running stitch round the edge */}
      <rect x="10" y="10" width="700" height="460" rx="20" fill="none" stroke={BEGAR} strokeWidth="2.4" strokeDasharray="10 8" strokeLinecap="round" />
    </svg>
  );
}
