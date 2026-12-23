// The holiday banners' pictures: the shop's own peacock, Prema, as she is on the privacy page's door
// (PeacockDoor.jsx), out in five scenes. The words stand on the left, over the page, so that side stays quiet.
import { Peacock } from "../../frontend/src/components/site/PeacockDoor.jsx";

const W = 1600, H = 800;
const GOLD = "#E8B23A", EDGE = "#A8731A", RED = "#C22745", CREAM = "#FFF8EA";

// The same "random" every time, so a picture drawn again is the same picture
function dice(seed) {
  let s = seed;
  return (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * (s / 2147483647); };
}
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const turn = (x, y, a, r) => [x + Math.cos((a * Math.PI) / 180) * r, y + Math.sin((a * Math.PI) / 180) * r];

// Fainter behind the words
const quiet = (x) => (x < 680 ? 0.22 : 1);

const OPEN = [
  ...[-88, -72, -56, -40, -24, -8, 8, 24, 40, 56, 72, 88].map((a) => [a, 212]),
  ...[-80, -64, -48, -32, -16, 0, 16, 32, 48, 64, 80].map((a) => [a, 176]),
  ...[-72, -52, -32, -12, 12, 32, 52, 72].map((a) => [a, 138]),
];
// Her feet stand at (x, y). What she wears or holds is drawn in her own measurements
const Prema = ({ x, y, s = 1.9, children }) => (
  <g transform={`translate(${x - 236 * s} ${y - 431 * s}) scale(${s})`}>
    <Peacock feathers={OPEN} />
    {children}
  </g>
);

const Defs = () => (
  <defs>
    <linearGradient id="pd-neck" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stopColor="#2E5BE0" /><stop offset=".55" stopColor="#1E3FB4" /><stop offset="1" stopColor="#127C8C" /></linearGradient>
    <linearGradient id="pd-plume" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3DBE8B" /><stop offset="1" stopColor="#0E7C74" /></linearGradient>
    <radialGradient id="moon" cx=".4" cy=".36"><stop offset="0" stopColor="#FFFDF0" /><stop offset=".7" stopColor="#FBEBC0" /><stop offset="1" stopColor="#EFD594" /></radialGradient>
    <radialGradient id="glow"><stop offset="0" stopColor="#FFE9A8" stopOpacity=".95" /><stop offset=".35" stopColor="#FFD773" stopOpacity=".4" /><stop offset="1" stopColor="#FFD773" stopOpacity="0" /></radialGradient>
    <radialGradient id="halo"><stop offset="0" stopColor="#FFF3CF" stopOpacity=".75" /><stop offset="1" stopColor="#FFF3CF" stopOpacity="0" /></radialGradient>
    <linearGradient id="snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFFFFF" /><stop offset="1" stopColor="#BFD6EC" /></linearGradient>
    <linearGradient id="brass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#B87F22" /><stop offset=".35" stopColor="#FBE08D" /><stop offset=".7" stopColor="#E0A93A" /><stop offset="1" stopColor="#9C691A" /></linearGradient>
    <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#D9394E" /><stop offset="1" stopColor="#8F1530" /></linearGradient>
    <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14" /></filter>
    <filter id="mist" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40" /></filter>
    <pattern id="buti" width="34" height="34" patternUnits="userSpaceOnUse"><path d="M9 3Q15 10 9 17Q3 10 9 3ZM26 20Q32 27 26 34Q20 27 26 20Z" fill="#fff" fillOpacity=".42" /></pattern>
    <pattern id="dots" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="3.4" fill="#fff" fillOpacity=".55" /><circle cx="20" cy="20" r="3.4" fill="#fff" fillOpacity=".55" /></pattern>
    <pattern id="lehar" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 7H28M0 21H28" stroke="#fff" strokeOpacity=".45" strokeWidth="5" /></pattern>
    <pattern id="jaal" width="38" height="38" patternUnits="userSpaceOnUse"><g fill="#fff" fillOpacity=".5">{[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cx="19" cy="11" rx="3.4" ry="7" transform={`rotate(${a} 19 19)`} />)}</g></pattern>
  </defs>
);

const Sky = ({ id, stops, a = [0, 0, 0, 1] }) => (<><linearGradient id={id} x1={a[0]} y1={a[1]} x2={a[2]} y2={a[3]}>{stops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient><rect width={W} height={H} fill={`url(#${id})`} /></>);
const Stars = ({ n = 90, seed = 7, below = 520 }) => { const r = dice(seed); return <g fill="#FFFDF0">{many(n, (i) => { const x = r(0, W); return <circle key={i} cx={x} cy={r(0, below)} r={r(0.8, 2.6)} opacity={r(0.3, 0.95) * quiet(x)} />; })}</g>; };
const Snowfall = ({ n = 120, seed = 11, from = 0 }) => { const r = dice(seed); return <g fill="#fff">{many(n, (i) => { const big = r() > 0.9, x = r(from, W); return <circle key={i} cx={x} cy={r(0, H)} r={big ? r(6, 10) : r(1.6, 4.6)} opacity={(big ? 0.35 : r(0.45, 0.95)) * quiet(x)} />; })}</g>; };
const Shine = ({ x, y, r }) => <circle cx={x} cy={y} r={r} fill="url(#glow)" />;
const Sparkle = ({ x, y, s = 1, c = "#FFE39A" }) => <path d="M0-16Q2-2 16 0Q2 2 0 16Q-2 2-16 0Q-2-2 0-16Z" fill={c} transform={`translate(${x} ${y}) scale(${s})`} />;

// A wrapped present, its paper printed with one of the block prints above
function Gift({ x, y, w, h, c, d, print = "buti", band = GOLD, a = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      <path d={`M${-w / 2} ${-h}H${w / 2}V0H${-w / 2}Z`} fill={c} /><path d={`M${-w / 2} ${-h}H${w / 2}V0H${-w / 2}Z`} fill={`url(#${print})`} />
      <path d={`M${w * 0.22} ${-h}H${w / 2}V0H${w * 0.22}Z`} fill={d} opacity=".38" />
      <path d={`M-9 ${-h}H9V0H-9Z`} fill={band} /><path d={`M4 ${-h}H9V0H4Z`} fill={EDGE} opacity=".4" />
      <rect x={-w / 2 - 7} y={-h - 6} width={w + 14} height={Math.min(26, h * 0.26)} rx="4" fill={c} /><rect x={-w / 2 - 7} y={-h - 6} width={w + 14} height={Math.min(26, h * 0.26)} rx="4" fill={d} opacity=".28" />
      <rect x="-9" y={-h - 6} width="18" height={Math.min(26, h * 0.26)} fill={band} />
      <g transform={`translate(0 ${-h - 6})`}>
        <path d="M0 0C-12-34 -48-40 -50-18C-51-2 -22 2 0 0ZM0 0C12-34 48-40 50-18C51-2 22 2 0 0Z" fill={band} stroke={EDGE} strokeWidth="2" /><path d="M-6-3C-18-20 -36-24 -38-15M6-3C18-20 36-24 38-15" stroke={EDGE} strokeWidth="2.4" fill="none" opacity=".7" />
        <circle r="9" cy="-3" fill={band} stroke={EDGE} strokeWidth="2" />
      </g>
    </g>
  );
}

function Marigold({ x, y, r, c = "#F59A1E" }) {
  return <g transform={`translate(${x} ${y})`}><circle r={r} fill={c} />{many(9, (i) => { const [px, py] = turn(0, 0, i * 40, r * 0.86); return <circle key={i} cx={px} cy={py} r={r * 0.36} fill={c} stroke="#000" strokeOpacity=".09" />; })}<circle r={r * 0.62} fill="#fff" opacity=".16" /><circle r={r * 0.32} fill="#000" opacity=".1" /></g>;
}
// A string of marigolds, sagging between two points
function Toran({ x1, x2, y, sag, n, r = 15 }) {
  return <g>{many(n + 1, (i) => { const t = i / n; return <Marigold key={i} x={x1 + (x2 - x1) * t} y={y + sag * 4 * t * (1 - t)} r={r} c={i % 3 ? "#F59A1E" : "#FFC93C"} />; })}</g>;
}
const Fall = ({ x, y, n, r = 14 }) => <g>{many(n, (i) => <Marigold key={i} x={x} y={y + i * r * 1.72} r={r} c={i % 4 === 3 ? "#FFF3D2" : i % 2 ? "#F59A1E" : "#FFC93C"} />)}<path d={`M${x - 11} ${y + n * r * 1.72 - 4}Q${x} ${y + n * r * 1.72 - 16} ${x + 11} ${y + n * r * 1.72 - 4}L${x + 8} ${y + n * r * 1.72 + 18}Q${x} ${y + n * r * 1.72 + 26} ${x - 8} ${y + n * r * 1.72 + 18}Z`} fill="url(#brass)" /></g>;

// Fairy lights on a sagging wire
function Lights({ x1, x2, y, sag, n, colours = ["#FFD257", "#FF7A6B", "#6BE0C1", "#FFB3D1"] }) {
  const at = (t) => [x1 + (x2 - x1) * t, y + sag * 4 * t * (1 - t)];
  return (
    <g>
      <path d={`M${x1} ${y}Q${(x1 + x2) / 2} ${y + sag * 2} ${x2} ${y}`} stroke="#10261C" strokeWidth="3" fill="none" />
      {many(n, (i) => { const [x, py] = at((i + 0.5) / n), c = colours[i % colours.length]; return <g key={i}><circle cx={x} cy={py + 16} r="26" fill={c} opacity=".22" /><path d={`M${x} ${py + 4}C${x + 11} ${py + 12} ${x + 9} ${py + 28} ${x} ${py + 32}C${x - 9} ${py + 28} ${x - 11} ${py + 12} ${x} ${py + 4}Z`} fill={c} /><rect x={x - 4} y={py - 1} width="8" height="8" rx="2" fill="#10261C" /></g>; })}
    </g>
  );
}

// A snowy fir, with jhumkas, baubles and lights if it is dressed
function Fir({ x, y, s = 1, dressed = false, c = ["#1F6B4C", "#17573D", "#0F4430"] }) {
  const tiers = [[0, 128, 150], [-92, 162, 178], [-196, 196, 212]];
  const r = dice(31);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-20" y="-40" width="40" height="46" fill="#5E3A20" />
      {[...tiers].reverse().map(([, w, h], i) => {
        const base = -34 - i * 112;
        return (
          <g key={w}>
            <path d={`M0 ${base - h}C${w * 0.28} ${base - h * 0.5} ${w * 0.62} ${base - h * 0.2} ${w} ${base}Q${w * 0.72} ${base + 20} ${w * 0.5} ${base + 2}Q${w * 0.26} ${base + 26} 0 ${base + 4}Q${-w * 0.26} ${base + 26} ${-w * 0.5} ${base + 2}Q${-w * 0.72} ${base + 20} ${-w} ${base}C${-w * 0.62} ${base - h * 0.2} ${-w * 0.28} ${base - h * 0.5} 0 ${base - h}Z`} fill={c[2 - i]} />
            <path d={`M0 ${base - h}C${w * 0.2} ${base - h * 0.62} ${w * 0.4} ${base - h * 0.36} ${w * 0.6} ${base - h * 0.2}Q${w * 0.3} ${base - h * 0.26} ${w * 0.12} ${base - h * 0.42}Q${-w * 0.1} ${base - h * 0.28} ${-w * 0.34} ${base - h * 0.4}C${-w * 0.2} ${base - h * 0.6} ${-w * 0.1} ${base - h * 0.8} 0 ${base - h}Z`} fill="url(#snow)" opacity=".95" />
            {dressed && many(5, (k) => { const t = -0.72 + k * 0.36, px = w * t, py = base - 14 - (1 - Math.abs(t)) * 12; const hue = ["#E0364F", GOLD, "#2E9FD0", "#F27FB0"][(k + i) % 4]; return k % 2 ? <g key={k} transform={`translate(${px} ${py + 10})`}><path d="M-13 18C-13 4-7 0 0 0C7 0 13 4 13 18Z" fill="url(#brass)" stroke={EDGE} />{[-9, -3, 3, 9].map((q) => <circle key={q} cx={q} cy="22" r="3" fill={CREAM} />)}</g> : <g key={k}><Shine x={px} y={py + 18} r={34} /><circle cx={px} cy={py + 18} r="13" fill={hue} /><circle cx={px - 4} cy={py + 13} r="4" fill="#fff" opacity=".75" /></g>; })}
            {dressed && many(4, (k) => <circle key={k} cx={r(-w * 0.5, w * 0.5)} cy={base - h * r(0.16, 0.42)} r="5" fill="#FFE69A" />)}
          </g>
        );
      })}
      {dressed && <g transform="translate(0 -412)"><Shine x={0} y={0} r={90} />{many(8, (i) => <ellipse key={i} cy="-22" rx="7" ry="22" fill={GOLD} stroke={EDGE} transform={`rotate(${i * 45})`} />)}<circle r="13" fill={RED} stroke={GOLD} strokeWidth="4" /></g>}
    </g>
  );
}

// What she puts on. Her head is at (262, 212), looking right, and the tip of her beak at (311, 220)
const SantaHat = () => (
  <g>
    <path d="M231 197C226 160 250 136 278 141C262 124 226 122 206 146C196 158 192 172 190 184C200 176 208 170 214 170C222 172 228 184 233 199Z" fill="#D4213D" />
    <path d="M229 198C224 158 252 134 280 142C296 152 296 176 292 193Z" fill="#E0303A" /><path d="M280 142C262 124 226 122 206 146C197 157 193 170 190 182" stroke="#A8141B" strokeWidth="2" fill="none" />
    <path d="M225 203Q222 192 232 189Q262 178 291 183Q300 186 297 196Q294 202 286 200Q258 196 234 207Q227 209 225 203Z" fill="#FFFDF8" stroke="#E4D8CB" strokeWidth="1.4" /><circle cx="189" cy="190" r="13" fill="#FFFDF8" stroke="#E4D8CB" strokeWidth="1.4" />
  </g>
);
const PartyHat = () => (
  <g transform="rotate(-8 262 195)">
    <path d="M236 198L262 118L290 194Q262 206 236 198Z" fill="#D6336C" /><path d="M242 180L247 164Q264 172 280 166L284 180Q262 188 242 180ZM252 148L257 134Q263 138 268 134L273 148Q262 154 252 148Z" fill={GOLD} />
    {many(7, (i) => <path key={i} d="M0 0L0-20" stroke={i % 2 ? "#FFE39A" : "#6BE0C1"} strokeWidth="4" strokeLinecap="round" transform={`translate(262 119) rotate(${-75 + i * 25})`} />)}<circle cx="262" cy="118" r="6" fill="#FFF3CF" />
  </g>
);
const Scarf = ({ c = "#D4213D", d = "#8F1530" }) => (
  <g>
    <path d="M236 274C222 300 214 326 200 352L226 362C238 336 250 306 256 282Z" fill={c} stroke={d} strokeWidth="1.6" /><path d="M224 299L247 308M216 319L240 328M208 337L232 347" stroke={CREAM} strokeWidth="6" />{many(5, (i) => <path key={i} d={`M${202 + i * 5.4} ${353 + i * 2.2}l-4 11`} stroke={c} strokeWidth="3.4" strokeLinecap="round" />)}
    <path d="M222 252Q246 268 276 250Q284 262 279 276Q250 296 221 279Q214 264 222 252Z" fill={c} stroke={d} strokeWidth="1.6" /><path d="M234 259L231 283M249 263L249 287M264 258L267 281" stroke={CREAM} strokeWidth="6" />
  </g>
);
const EarMuffs = () => <g><path d="M243 211C238 172 284 168 284 200" stroke="#F2C3D4" strokeWidth="7" fill="none" /><circle cx="244" cy="217" r="14.500" fill="#F7A8C4" /><circle cx="244" cy="217" r="14.500" fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="1.500 5" strokeLinecap="round" /></g>;
// Something hanging by a ribbon from her beak
const Holding = ({ len = 40, children }) => <g><path d={`M304 221L303 ${221 + len}`} stroke={GOLD} strokeWidth="2.6" /><g transform={`translate(303 ${221 + len})`}>{children}</g></g>;

const Ground = ({ y = 690, fill = "url(#snow)" }) => <path d={`M0 ${y + 40}C260 ${y - 30} 520 ${y + 30} 800 ${y + 4}C1080 ${y - 26} 1330 ${y + 26} 1600 ${y - 14}V800H0Z`} fill={fill} />;
const Shade = ({ x, y, w }) => <ellipse cx={x} cy={y} rx={w} ry="15" fill="#0B1B3F" opacity=".22" />;

// Small houses with domes and lit windows, for a village far below
function Village({ y, c, lit = "#FFD257", seed = 5, from = 0 }) {
  const r = dice(seed); const out = [];
  for (let x = from; x < W; ) { const w = r(54, 104), h = r(46, 120), dome = r() > 0.45; out.push(<g key={x}><rect x={x} y={y - h} width={w} height={h + 140} fill={c} />{dome && <path d={`M${x + 6} ${y - h}C${x + 2} ${y - h - w * 0.5} ${x + w * 0.42} ${y - h - w * 0.52} ${x + w / 2} ${y - h - w * 0.78}C${x + w * 0.58} ${y - h - w * 0.52} ${x + w - 2} ${y - h - w * 0.5} ${x + w - 6} ${y - h}Z`} fill={c} />}{many(2, (i) => <path key={i} d={`M${x + w * (0.22 + i * 0.36)} ${y - h * 0.34}v-18q8-13 16 0v18Z`} fill={lit} opacity={r() > 0.25 ? 0.95 : 0.25} />)}</g>); x += w + r(-2, 16); }
  return <g>{out}</g>;
}

// 1. Prema's sleigh, drawn by a painted elephant who has borrowed a reindeer's antlers
function Elephant({ x, y, s, a = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
      <path d="M-74-8C-92 14-96 40-88 60" stroke="#7E8FB0" strokeWidth="7" strokeLinecap="round" fill="none" /><path d="M-90 58l-7 16M-88 60l2 17" stroke={RED} strokeWidth="5" strokeLinecap="round" />
      <path d="M-58 40L-78 92L-50 98L-34 52ZM44 44L68 90L94 78L72 34Z" fill="#6E7FA2" />
      <path d="M-78 14C-84-40-38-66 12-62C58-58 82-32 80 10C78 48 40 60 0 58C-44 58-74 48-78 14Z" fill="#8FA1C4" />
      <path d="M-46 46L-50 100L-20 100L-16 50ZM28 48L44 100L74 94L60 40Z" fill="#8FA1C4" /><path d="M-49 92L-50 101H-20V92ZM42 93L45 101L74 95L72 86Z" fill={GOLD} />
      <path d="M-44-54Q0-72 40-54L46 30Q0 46-46 32Z" fill="#C2185B" /><path d="M-44-54Q0-72 40-54L46 30Q0 46-46 32Z" fill="url(#jaal)" /><path d="M-46 32Q0 46 46 30L45 16Q0 32-45 18Z" fill={GOLD} />{many(8, (i) => <circle key={i} cx={-40 + i * 11.500} cy={39 + Math.sin((i / 7) * Math.PI) * 5} r="4" fill="#FFF3CF" />)}
      <path d="M58-22C58-66 92-84 122-70C146-58 150-30 142-6C136 14 140 28 156 32C168 34 176 26 174 16" fill="#8FA1C4" />
      <path d="M134-26C146 8 138 40 162 46C184 50 192 30 184 14" stroke="#8FA1C4" strokeWidth="24" strokeLinecap="round" fill="none" />
      <path d="M145 2l22-2M144 16l22 2M150 32l17-12" stroke="#7E8FB0" strokeWidth="3" strokeLinecap="round" />
      <path d="M126 4C132 22 146 28 160 22" stroke={CREAM} strokeWidth="9" strokeLinecap="round" fill="none" />
      <path d="M62-44C34-52 22-20 34 8C44 28 70 24 78 0C84-20 80-38 62-44Z" fill="#A9B9D8" stroke="#7E8FB0" strokeWidth="2.4" /><path d="M58-28C46-30 40-12 46 2" stroke="#F2A7BE" strokeWidth="9" strokeLinecap="round" fill="none" />
      <path d="M86-74Q112-90 134-60L118-38Q100-46 86-74Z" fill={GOLD} /><circle cx="112" cy="-60" r="8" fill={RED} />
      <circle cx="118" cy="-26" r="6.500" fill="#14143A" /><circle cx="120.500" cy="-28.500" r="2.200" fill="#fff" /><path d="M106-36q10-8 20 0" stroke="#4E5D80" strokeWidth="3" fill="none" strokeLinecap="round" />
      <g stroke="#7A4A26" strokeWidth="7" strokeLinecap="round" fill="none"><path d="M96-74C92-98 78-108 78-124M90-96C80-98 70-94 62-100M112-76C116-100 132-106 134-122M119-97C128-96 138-90 146-94" /></g>
    </g>
  );
}

function Sleigh() {
  const r = dice(21);
  return (
    <>
      <Sky id="s1" stops={[[0, "#0A1640"], [0.5, "#1D3F7C"], [1, "#4E7FB0"]]} />
      <Stars />
      <circle cx="1120" cy="350" r="430" fill="url(#halo)" /><circle cx="1120" cy="350" r="304" fill="url(#moon)" /><g fill="#E6CB8B" opacity=".45"><circle cx="1290" cy="230" r="34" /><circle cx="1330" cy="430" r="22" /><circle cx="960" cy="500" r="28" /></g>
      <g fill="#fff"><g opacity=".35" filter="url(#soft)"><ellipse cx="1500" cy="560" rx="190" ry="36" /><ellipse cx="820" cy="600" rx="230" ry="34" /></g></g>
      <Village y={730} c="#16305E" seed={9} /><Village y={780} c="#0C1F45" seed={4} />
      <path d="M0 768Q400 742 800 766T1600 760V800H0Z" fill="#DCEAF7" />
      {many(26, (i) => <Sparkle key={i} x={860 - i * 17 + r(-8, 8)} y={560 + i * 5 + r(-26, 26)} s={r(0.25, 0.9)} />)}
      <g transform="rotate(-7 1120 480)">
        <path d="M1150 520C1210 500 1260 498 1318 474M1150 548C1220 532 1270 528 1330 500" stroke={GOLD} strokeWidth="5" fill="none" />
        {many(5, (i) => <g key={i} transform={`translate(${1172 + i * 32} ${516 - i * 8})`}><path d="M-8 12C-8 2-4 0 0 0C4 0 8 2 8 12Z" fill="url(#brass)" /><circle cy="14" r="3" fill={EDGE} /></g>)}
        <Prema x={985} y={606} s={1.36}><SantaHat /></Prema>
        <Gift x={852} y={530} w={92} h={84} c="#0E7F6E" d="#07463D" print="lehar" a={-9} /><Gift x={1112} y={528} w={72} h={62} c="#E88A1A" d="#9C5208" print="dots" band={RED} a={8} />
        <path d="M764 430C742 418 722 436 734 456C740 520 772 596 846 600H1092C1140 598 1168 560 1172 508C1174 482 1204 484 1202 508C1200 520 1190 524 1184 518C1150 544 1128 534 1098 516H880C826 512 796 484 764 430Z" fill="url(#wood)" stroke="#6E0F22" strokeWidth="3" />
        <path d="M798 520C822 566 852 582 884 582H1080C1112 580 1134 560 1144 540" stroke={GOLD} strokeWidth="6" fill="none" strokeLinecap="round" /><g>{many(6, (i) => <g key={i} transform={`translate(${890 + i * 38} 550)`}>{many(6, (k) => <ellipse key={k} cy="-9" rx="4.500" ry="9" fill={GOLD} transform={`rotate(${k * 60})`} />)}<circle r="4.500" fill={CREAM} /></g>)}</g>
        <path d="M740 648H1150C1206 646 1230 610 1206 588C1194 580 1182 592 1190 602M850 602L836 646M1080 602L1096 646M965 602V646" stroke="url(#brass)" strokeWidth="11" fill="none" strokeLinecap="round" /><path d="M740 648H1150C1206 646 1230 610 1206 588" stroke="#C98F2A" strokeWidth="10" fill="none" strokeLinecap="round" />
      </g>
      <Elephant x={1400} y={430} s={0.98} a={-9} />
      <Snowfall n={130} />
    </>
  );
}

// 2. Under the moon with a bauble for the tree
function Tree() {
  return (
    <>
      <Sky id="s2" stops={[[0, "#0B2B33"], [0.55, "#155052"], [1, "#3C8C80"]]} />
      <Stars seed={19} n={70} />
      <g filter="url(#mist)" opacity=".5"><path d="M700 160Q1000 40 1300 170T1700 120V260Q1300 300 1000 220T700 260Z" fill="#7BE0B8" /></g>
      <circle cx="1060" cy="410" r="430" fill="url(#halo)" opacity=".55" />
      <path d="M0 640C240 540 420 620 640 590C900 548 1200 600 1600 540V800H0Z" fill="#2F7A78" /><path d="M0 690C300 620 560 680 860 640C1160 610 1380 660 1600 620V800H0Z" fill="#8FC4C4" />
      {[[70, 676, 0.34], [180, 690, 0.46], [310, 680, 0.3], [560, 676, 0.36], [670, 670, 0.27]].map(([x, y, s]) => <Fir key={x} x={x} y={y} s={s} c={["#2B7763", "#22665A", "#1B574F"]} />)}
      <Ground y={704} />
      <Fir x={1420} y={742} s={1.18} dressed />
      <Shade x={1030} y={744} w={190} />
      <Prema x={1010} y={744} s={1.72}><SantaHat /><Scarf c="#E88A1A" d="#9C5208" /><Holding len={26}><circle cy="24" r="24" fill="#D4213D" /><path d="M-24 24Q0 38 24 24Q22 14 24 24Q0 10-24 24Z" fill={GOLD} /><circle cx="-8" cy="14" r="6" fill="#fff" opacity=".75" /><rect x="-6" y="-5" width="12" height="8" rx="2" fill={GOLD} /></Holding></Prema>
      <Gift x={1262} y={762} w={104} h={84} c="#C2185B" d="#6B0B32" print="buti" /><Gift x={1590} y={770} w={130} h={110} c="#1F3FA6" d="#0B1B55" print="jaal" /><Gift x={1352} y={778} w={78} h={56} c="#F2C94C" d="#A8731A" print="dots" band={RED} a={-4} />
      <Snowfall n={120} seed={23} />
    </>
  );
}

// 3. In a palace window hung with marigolds, among presents wrapped in block prints
function Gifts() {
  const r = dice(41);
  const arch = "M770 800V372C770 330 792 314 816 310C806 262 842 222 892 232C896 178 952 150 1002 172C1030 126 1108 116 1150 70C1192 116 1270 126 1298 172C1348 150 1404 178 1408 232C1458 222 1494 262 1484 310C1508 314 1530 330 1530 372V800Z";
  return (
    <>
      <Sky id="s3" stops={[[0, "#8E1145"], [0.6, "#B8174F"], [1, "#6B0B32"]]} a={[0, 0, 1, 1]} /><rect width={W} height={H} fill="url(#jaal)" opacity=".13" />
      <radialGradient id="room" cx=".5" cy=".42" r=".75"><stop offset="0" stopColor="#FFF1C9" /><stop offset=".55" stopColor="#FBC66B" /><stop offset="1" stopColor="#EE9A3E" /></radialGradient>
      <path d={arch} fill="none" stroke="#5E0A2B" strokeWidth="46" opacity=".5" /><path d={arch} fill="url(#room)" stroke="url(#brass)" strokeWidth="26" /><path d={arch} fill="none" stroke="#8E1145" strokeWidth="4" strokeDasharray="2 14" strokeLinecap="round" />
      <path d="M0 736H1600V800H0Z" fill="#5E0A2B" /><path d="M0 736H1600" stroke={GOLD} strokeWidth="5" />
      <Shade x={1150} y={746} w={230} />
      <Gift x={868} y={746} w={150} h={132} c="#0E7F6E" d="#063C34" print="jaal" /><Gift x={862} y={608} w={104} h={78} c="#F2C94C" d="#A8731A" print="buti" band={RED} a={-3} />
      <Gift x={1446} y={746} w={166} h={118} c="#1F3FA6" d="#0B1B55" print="dots" /><Gift x={1456} y={622} w={116} h={92} c="#D6336C" d="#7A0F38" print="lehar" a={3} />
      <Prema x={1160} y={746} s={1.62}><g transform="translate(252 268)"><path d="M0 0C-14-26-46-26-46-4C-46 16-18 14 0 0ZM0 0C14-26 46-26 46-4C46 16 18 14 0 0Z" fill="#D4213D" stroke="#8F1530" strokeWidth="2" /><path d="M-4 4L-22 44L-8 38L0 48L6 6Z" fill="#D4213D" stroke="#8F1530" strokeWidth="2" /><circle r="9" fill="#E8475C" stroke="#8F1530" strokeWidth="2" /></g><Holding len={18}><g transform="translate(0 52) scale(.62)"><Gift x={0} y={0} w={66} h={58} c="#7B3FA0" d="#3E1A56" print="dots" /></g></Holding></Prema>
      <Gift x={990} y={778} w={100} h={62} c="#E88A1A" d="#9C5208" print="lehar" band={CREAM} a={-2} /><Gift x={1330} y={780} w={86} h={74} c="#2E9FD0" d="#125576" print="buti" band={CREAM} />
      <Toran x1={-20} x2={410} y={-6} sag={46} n={26} /><Toran x1={410} x2={840} y={-6} sag={46} n={26} /><Toran x1={840} x2={1230} y={-6} sag={34} n={24} /><Toran x1={1230} x2={1630} y={-6} sag={34} n={24} />
      <Fall x={410} y={0} n={5} /><Fall x={1568} y={0} n={15} /><Fall x={724} y={0} n={12} />
      {many(46, (i) => <rect key={i} x={r(700, 1580)} y={r(80, 560)} width="9" height="14" rx="2" fill={["#FFE39A", "#6BE0C1", "#FFFFFF", "#FF8FB5"][i % 4]} opacity=".9" transform={`rotate(${r(0, 180)} ${r(700, 1580)} ${r(80, 560)})`} />)}
    </>
  );
}

// 4. New year by the lake palace
function Burst({ x, y, r, c, d = "#FFF6DC", n = 26 }) {
  return <g>{<circle cx={x} cy={y} r={r * 1.15} fill={c} opacity=".16" filter="url(#soft)" />}{many(n, (i) => { const a = (i * 360) / n, [x1, y1] = turn(x, y, a, r * 0.24), [x2, y2] = turn(x, y, a, r * (i % 2 ? 1 : 0.76)); return <g key={i}><path d={`M${x1} ${y1}L${x2} ${y2}`} stroke={i % 2 ? c : d} strokeWidth="4" strokeLinecap="round" opacity=".9" /><circle cx={x2} cy={y2} r="5" fill={d} /></g>; })}</g>;
}
function Palace({ c, lit }) {
  const dome = (x, y, w) => <path key={`${x}${y}`} d={`M${x - w / 2} ${y}C${x - w * 0.66} ${y - w * 0.56} ${x - w * 0.12} ${y - w * 0.62} ${x} ${y - w}C${x + w * 0.12} ${y - w * 0.62} ${x + w * 0.66} ${y - w * 0.56} ${x + w / 2} ${y}Z`} fill={c} />;
  return (
    <g>
      <rect x="560" y="500" width="1040" height="80" fill={c} /><rect x="690" y="440" width="760" height="70" fill={c} /><rect x="900" y="372" width="340" height="80" fill={c} />
      {[600, 730, 870, 1270, 1410, 1540].map((x, i) => <g key={x}><rect x={x - 26} y={i % 5 ? 410 : 470} width="52" height="140" fill={c} />{dome(x, i % 5 ? 412 : 472, 66)}</g>)}{dome(1070, 376, 190)}{dome(940, 376, 70)}{dome(1200, 376, 70)}
      {many(21, (i) => <path key={i} d={`M${584 + i * 49} 566v-26q11-18 22 0v26Z`} fill={lit} />)}{many(14, (i) => <path key={i} d={`M${716 + i * 53} 496v-20q9-15 18 0v20Z`} fill={lit} opacity=".9" />)}{many(6, (i) => <path key={i} d={`M${926 + i * 50} 432v-20q9-15 18 0v20Z`} fill={lit} />)}
    </g>
  );
}
function SkyLantern({ x, y, s }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}><circle r="70" fill="url(#glow)" /><path d="M-22 26C-34 0-30-34 0-36C30-34 34 0 22 26Z" fill="#FFB14A" /><path d="M-12 26C-18 0-14-30 0-34C14-30 18 0 12 26Z" fill="#FFE39A" /><path d="M-22 26H22" stroke="#C9701A" strokeWidth="4" /></g>;
}
function NewYear() {
  return (
    <>
      <Sky id="s4" stops={[[0, "#1A0E3C"], [0.55, "#4B1F6E"], [0.72, "#B0437E"], [1, "#2A1450"]]} />
      <Stars seed={3} n={110} below={400} />
      <Burst x={1410} y={170} r={140} c="#FF7AA8" /><Burst x={860} y={150} r={112} c="#6BE0C1" /><Burst x={1160} y={88} r={86} c="#FFC93C" n={22} /><Burst x={1560} y={360} r={72} c="#8FB4FF" n={20} />
      <Palace c="#2B1150" lit="#FFD773" />
      <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8E3A7E" /><stop offset="1" stopColor="#23104A" /></linearGradient>
      <rect y="580" width={W} height="220" fill="url(#lake)" /><g fill="#FFD773">{(() => { const r = dice(77); return many(70, (i) => <rect key={i} x={r(560, 1580)} y={r(590, 780)} width={r(16, 62)} height="4" rx="2" opacity={r(0.15, 0.6)} />); })()}</g>
      <path d="M800 742Q1130 712 1600 736V800H770Z" fill="#7A2D55" /><path d="M800 742Q1130 712 1600 736" stroke={GOLD} strokeWidth="5" fill="none" />
      <SkyLantern x={690} y={300} s={0.8} /><SkyLantern x={1500} y={520} s={0.7} /><SkyLantern x={740} y={470} s={0.5} /><SkyLantern x={520} y={210} s={0.42} /><SkyLantern x={1010} y={250} s={0.5} />
      <Prema x={1160} y={752} s={1.66}>
        <PartyHat />
        <path d="M310 214L352 208L352 228L310 224Z" fill="#6BE0C1" /><path d="M318 213V225M330 211V226M342 210V227" stroke="#D6336C" strokeWidth="5" /><path d="M352 218C392 214 420 206 430 216C438 226 424 236 418 228" stroke="#FFC93C" strokeWidth="13" fill="none" strokeLinecap="round" /><path d="M360 218C392 214 420 206 430 216" stroke="#D6336C" strokeWidth="13" strokeDasharray="7 15" fill="none" />
        <path d="M226 262Q248 292 276 268" stroke={GOLD} strokeWidth="4" fill="none" />{[[232, 272], [243, 280], [256, 281], [268, 275]].map(([x, y]) => <Sparkle key={x} x={x} y={y} s={0.5} c="#FFF3CF" />)}
      </Prema>
      {[850, 910, 1440, 1510, 1570].map((x) => <g key={x} transform={`translate(${x} 768)`}><Shine x={0} y={-16} r={54} /><path d="M-24-8Q0 24 24-8Q0 2-24-8Z" fill="#B5532A" /><path d="M0-34C9-20 9-8 0-6C-9-8-9-20 0-34Z" fill="#FFE39A" /></g>)}
    </>
  );
}

// 5. A cold evening in, with chai
function Chai() {
  const quilt = (y, c, print, w = 300) => <g key={y}><rect x={1330 - w / 2 + 70} y={y} width={w} height="42" rx="21" fill={c} /><rect x={1330 - w / 2 + 70} y={y} width={w} height="42" rx="21" fill={`url(#${print})`} /></g>;
  return (
    <>
      <Sky id="s5" stops={[[0, "#5A2417"], [1, "#8A3B22"]]} /><rect width={W} height={H} fill="url(#jaal)" opacity=".08" />
      <circle cx="1180" cy="430" r="560" fill="#FFC27A" opacity=".2" filter="url(#mist)" />
      <g><path d="M850 610V230Q850 60 1080 60Q1310 60 1310 230V610Z" fill="#3E1A10" /><path d="M870 600V232Q870 82 1080 82Q1290 82 1290 232V600Z" fill="#234A86" /><clipPath id="pane"><path d="M870 600V232Q870 82 1080 82Q1290 82 1290 232V600Z" /></clipPath><g clipPath="url(#pane)"><circle cx="1210" cy="180" r="44" fill="url(#moon)" /><path d="M860 500Q960 430 1080 480T1300 450V620H860Z" fill="#7FA5CC" /><Fir x={930} y={560} s={0.42} /><Fir x={1240} y={570} s={0.5} /><path d="M860 560Q1080 520 1300 556V620H860Z" fill="#fff" /><Snowfall n={260} seed={5} from={840} /></g><path d="M1080 82V600M870 330H1290" stroke="#6B3A20" strokeWidth="12" /><path d="M870 600V232Q870 82 1080 82Q1290 82 1290 232V600" stroke="#7A4022" strokeWidth="16" fill="none" /><path d="M836 606H1324V630H836Z" fill="#7A4022" /></g>
      <Lights x1={690} x2={1160} y={34} sag={36} n={11} /><Lights x1={1160} x2={1640} y={34} sag={36} n={11} />
      <path d="M0 720H1600V800H0Z" fill="#43180E" /><path d="M720 748Q1120 706 1560 748L1600 800H680Z" fill="#B0243C" /><path d="M752 752Q1120 716 1530 752" stroke={GOLD} strokeWidth="6" fill="none" strokeDasharray="16 9" />
      {quilt(690, "#1F3FA6", "buti", 330)}{quilt(648, "#F7E7C6", "jaal", 312)}{quilt(606, "#C2185B", "dots", 322)}{quilt(564, "#0E7F6E", "lehar", 300)}<path d="M1262 564V732M1540 564V732" stroke={GOLD} strokeWidth="7" opacity=".85" />
      <g transform="translate(1482 566)"><Shine x={0} y={-70} r={170} /><path d="M-40 0H40L34-14H-34Z" fill="url(#brass)" /><path d="M-32-14V-104Q0-140 32-104V-14Z" fill="#FFE39A" stroke="url(#brass)" strokeWidth="7" /><path d="M-11-14V-122M11-14V-122" stroke="#C98F2A" strokeWidth="4" /><path d="M0-68C12-46 12-32 0-28C-12-32-12-46 0-68Z" fill="#FF9A2E" /><circle cy="-142" r="13" fill="none" stroke="url(#brass)" strokeWidth="5" /></g>
      <Shade x={1050} y={752} w={200} />
      <Prema x={1050} y={756} s={1.66}><EarMuffs /><Scarf /></Prema>
      <g transform="translate(866 764)"><path d="M-34-70H34L26 0H-26Z" fill="#C4703C" /><path d="M-34-70H34L32-54H-32Z" fill="#A85527" /><ellipse cy="-70" rx="34" ry="9" fill="#E2B07A" /><path d="M-27-36Q0-28 28-36" stroke="#F0C9A0" strokeWidth="4" fill="none" /><g stroke="#fff" strokeOpacity=".8" strokeWidth="7" strokeLinecap="round" fill="none"><path d="M-12-92Q-26-112-12-130T-14-168M12-90Q26-112 12-132T16-178" /></g></g>
      <g transform="translate(766 768)"><ellipse rx="54" ry="13" fill="url(#brass)" /><circle cx="-20" cy="-16" r="17" fill="#E2A05A" /><circle cx="16" cy="-16" r="17" fill="#E2A05A" /><circle cx="-2" cy="-38" r="17" fill="#EDB06A" /><circle cx="-2" cy="-52" r="4" fill="#3E7A3A" /></g>
    </>
  );
}

const SCENES = { sleigh: Sleigh, tree: Tree, gifts: Gifts, newyear: NewYear, chai: Chai };
export function Scene({ name }) {
  const Draw = SCENES[name];
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ display: "block" }}><Defs /><Draw /></svg>;
}
