import { seeded } from "@/components/site/looks";

// The Festive look's backdrop: Diwali night on a river ghat. A moonless violet sky full of
// fireworks, temples and houses on the far bank lit with lamps, steps lined with diyas down to the
// water, diyas floating on the river and every light reflected in it. One SVG, drawn once; its
// fireworks bloom in turn and its flames flicker unless the visitor prefers less motion.

const W = 1600;
const H = 1000;
const BANK = 690; // where the far bank meets the steps
const WATER = 772; // where the steps meet the river
const n = (v) => Math.round(v * 10) / 10;

// Kept to the sides and the top so the middle of the sky stays clear for the shop's words
export const BURSTS = [
  { x: 250, y: 230, r: 110, c: "#FFC53D", d: 0 },
  { x: 600, y: 110, r: 80, c: "#FF5FA2", d: 1.1 },
  { x: 1190, y: 170, r: 118, c: "#4FE3D0", d: 2.2 },
  { x: 1460, y: 300, r: 90, c: "#B98CFF", d: 3.1 },
  { x: 410, y: 450, r: 62, c: "#FF8A3D", d: 1.7 },
  { x: 1260, y: 460, r: 64, c: "#FFE27A", d: 4 },
  { x: 90, y: 430, r: 52, c: "#FF5FA2", d: 2.9 },
];

// The two times of day the scene is drawn at: Diwali night, and the dawn after it. `fire` deepens
// each firework's colour so it shows against a bright sky.
const DAWN_FIRE = { "#FFC53D": "#E08A00", "#FF5FA2": "#D6336C", "#4FE3D0": "#1E9C90", "#B98CFF": "#8A5CD6", "#FF8A3D": "#E0601A", "#FFE27A": "#D99A00" };
const TIMES = {
  night: { fire: (c) => c, sky: ["#0D0A2A", "#251450", "#5A1E5C"], water: ["#1E1240", "#0A0720"], far: "#1A0F33", flag: "#2A1748", steps: ["#2B1A4A", "#24153F"], edge: "#3C2763", spark: "#FFF6D8", glint: "#FFB347", window: "#FFC861", haze: ["#FF8A3D", 0.06] },
  dawn: { fire: (c) => DAWN_FIRE[c], sky: ["#FFE9CF", "#FFDCC0", "#FFC9B4"], water: ["#FFE2C2", "#F9CDB6"], far: "#E6BCBB", flag: "#D98A6A", steps: ["#F6DDBC", "#F2D3AE"], edge: "#E2BC90", spark: "#FFFFFF", glint: "#F29A4A", window: "#FFF3CF", haze: ["#FFF6E0", 0.45] },
};

function burst({ x, y, r, c, d }, rnd, spark) {
  const rays = [];
  const count = 26;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rnd() * 0.08;
    const len = r * (0.82 + rnd() * 0.18);
    const [cx, cy] = [Math.cos(a), Math.sin(a)];
    rays.push(`<path d="M${n(x + cx * r * 0.22)} ${n(y + cy * r * 0.22)}L${n(x + cx * len)} ${n(y + cy * len)}"/>`);
    rays.push(`<circle cx="${n(x + cx * len)}" cy="${n(y + cy * len + 4)}" r="2.6" fill="${c}" stroke="none"/>`);
  }
  const inner = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return `<circle cx="${n(x + Math.cos(a) * r * 0.42)}" cy="${n(y + Math.sin(a) * r * 0.42)}" r="2" fill="${spark}" stroke="none"/>`;
  }).join("");
  return `<g class="burst" style="animation-delay:${d}s"><circle cx="${x}" cy="${y}" r="${n(r * 1.05)}" fill="url(#glow-${c.slice(1)})"/><g stroke="${c}" stroke-width="2.2" stroke-linecap="round">${rays.join("")}</g>${inner}</g>`;
}

// Temples (a curved shikhara with a flag), and houses with lit windows, along the far bank
function skyline(rnd, t) {
  const out = [];
  const lit = [];
  let x = -20;
  while (x < W) {
    const temple = rnd() < 0.28;
    if (temple) {
      const w = 90 + rnd() * 50;
      const h = 150 + rnd() * 90;
      const top = BANK - h;
      out.push(`<path d="M${n(x)} ${BANK}V${n(BANK - h * 0.35)}H${n(x + w * 0.18)}C${n(x + w * 0.2)} ${n(top + h * 0.3)} ${n(x + w * 0.38)} ${n(top + 8)} ${n(x + w / 2)} ${n(top)}C${n(x + w * 0.62)} ${n(top + 8)} ${n(x + w * 0.8)} ${n(top + h * 0.3)} ${n(x + w * 0.82)} ${n(BANK - h * 0.35)}H${n(x + w)}V${BANK}Z"/>`);
      out.push(`<path d="M${n(x + w / 2)} ${n(top)}V${n(top - 26)}l18 6-18 6" fill="none" stroke="${t.flag}" stroke-width="2"/>`);
      lit.push(`<rect x="${n(x + w / 2 - 7)}" y="${n(BANK - 46)}" width="14" height="30" rx="7" fill="${t.window}"/>`);
      x += w + 10 + rnd() * 30;
    } else {
      const w = 60 + rnd() * 70;
      const h = 60 + rnd() * 90;
      out.push(`<rect x="${n(x)}" y="${n(BANK - h)}" width="${n(w)}" height="${n(h)}"/>`);
      for (let wy = BANK - h + 14; wy < BANK - 18; wy += 26) {
        for (let wx = x + 10; wx < x + w - 16; wx += 22) {
          if (rnd() < 0.55) lit.push(`<rect x="${n(wx)}" y="${n(wy)}" width="9" height="12" fill="${rnd() < 0.5 ? t.window : "#FF9F43"}" opacity="${n(0.6 + rnd() * 0.4)}"/>`);
        }
      }
      // a string of lights along the roof
      for (let lx = x + 6; lx < x + w; lx += 12) lit.push(`<circle cx="${n(lx)}" cy="${n(BANK - h - 2)}" r="2" fill="${["#FFD36B", "#FF6FA8", "#6FE3D0"][Math.floor(rnd() * 3)]}"/>`);
      x += w + 4 + rnd() * 16;
    }
  }
  return `<g fill="${t.far}">${out.join("")}</g><g>${lit.join("")}</g>`;
}

function diya(x, y, s, flicker) {
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${s})"><circle cy="-6" r="13" fill="url(#lamp)"/><path class="${flicker ? "flame" : ""}" d="M0 -14C4 -8 4 -3 0 0C-4 -3 -4 -8 0 -14Z" fill="#FFD36B"/><path d="M-9 0Q0 9 9 0Q0 2.5 -9 0Z" fill="#C2592B"/></g>`;
}

// Steps down to the water, every step lined with diyas
function ghat(rnd, t) {
  const steps = [];
  const lamps = [];
  const rows = 4;
  const sh = (WATER - BANK) / rows;
  for (let i = 0; i < rows; i++) {
    const y = BANK + i * sh;
    steps.push(`<rect x="0" y="${n(y)}" width="${W}" height="${n(sh)}" fill="${t.steps[i % 2]}"/><rect x="0" y="${n(y)}" width="${W}" height="2" fill="${t.edge}"/>`);
    for (let lx = 14 + rnd() * 20; lx < W; lx += 34 + rnd() * 26) lamps.push(diya(lx, y + 4, 0.8, rnd() < 0.3));
  }
  return steps.join("") + lamps.join("");
}

// The river: every bright thing above it reflected as a broken column of light
function river(rnd, t) {
  const refl = [];
  BURSTS.forEach((b) => {
    for (let k = 0; k < 10; k++) {
      const y = WATER + 18 + k * 20 + rnd() * 6;
      const w = (b.r * 0.9) * (1 - k * 0.07) * (0.5 + rnd() * 0.5);
      refl.push(`<rect x="${n(b.x - w / 2 + (rnd() - 0.5) * 14)}" y="${n(y)}" width="${n(w)}" height="2.4" rx="1.2" fill="${t.fire(b.c)}" opacity="${n(0.32 - k * 0.025)}"/>`);
    }
  });
  for (let i = 0; i < 70; i++) {
    const x = rnd() * W;
    const y = WATER + 10 + rnd() * (H - WATER - 10);
    refl.push(`<rect x="${n(x)}" y="${n(y)}" width="${n(10 + rnd() * 26)}" height="2" rx="1" fill="${t.glint}" opacity="${n(0.12 + rnd() * 0.2)}"/>`);
  }
  const floating = [];
  for (let i = 0; i < 14; i++) {
    const x = 60 + rnd() * (W - 120);
    const y = WATER + 50 + rnd() * (H - WATER - 80);
    const s = 1 + ((y - WATER) / (H - WATER)) * 1.2;
    floating.push(`<g class="bob" style="animation-delay:${n(rnd() * 3)}s">${diya(x, y, s, true)}<rect x="${n(x - 10 * s)}" y="${n(y + 8 * s)}" width="${n(20 * s)}" height="2" rx="1" fill="#FFB347" opacity=".45"/></g>`);
  }
  return `<rect y="${WATER}" width="${W}" height="${H - WATER}" fill="url(#water)"/>${refl.join("")}${floating.join("")}`;
}

function stars(rnd) {
  return Array.from({ length: 110 }, () => `<circle cx="${n(rnd() * W)}" cy="${n(rnd() * (BANK - 120))}" r="${n(0.6 + rnd() * 1.3)}" fill="#FFF6E0" opacity="${n(0.3 + rnd() * 0.6)}"/>`).join("");
}

export function diwaliScene(time = "night") {
  const rnd = seeded(21);
  const t = TIMES[time];
  const fires = BURSTS.map((b) => ({ ...b, c: t.fire(b.c) }));
  const glows = [...new Set(fires.map((b) => b.c))]
    .map((c) => `<radialGradient id="glow-${c.slice(1)}"><stop offset="0" stop-color="${c}" stop-opacity=".28"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="xMidYMax slice">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.sky[0]}"/><stop offset=".55" stop-color="${t.sky[1]}"/><stop offset="1" stop-color="${t.sky[2]}"/></linearGradient>
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.water[0]}"/><stop offset="1" stop-color="${t.water[1]}"/></linearGradient>
  <radialGradient id="lamp"><stop offset="0" stop-color="#FFB347" stop-opacity=".6"/><stop offset="1" stop-color="#FFB347" stop-opacity="0"/></radialGradient>
  ${glows}
  <style>
    .burst { transform-box: fill-box; transform-origin: center; animation: burst 5.2s ease-out infinite; }
    @keyframes burst { 0% { transform: scale(.15); opacity: 0; } 8% { opacity: 1; } 55% { transform: scale(1); opacity: .95; } 100% { transform: scale(1.12); opacity: 0; } }
    .flame { transform-box: fill-box; transform-origin: 50% 100%; animation: flicker 1.8s ease-in-out infinite; }
    @keyframes flicker { 0%, 100% { transform: scale(1, 1); } 30% { transform: scale(.9, 1.1); } 60% { transform: scale(1.06, .94); } }
    .bob { animation: bob 3.4s ease-in-out infinite; }
    @keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(3px); } }
    @media (prefers-reduced-motion: reduce) { .burst, .flame, .bob { animation: none; } .burst { opacity: .9; } }
  </style>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
${time === "night" ? stars(rnd) : `<circle class="sun" cx="800" cy="${BANK - 70}" r="105" fill="#FFF3D6"/>`}
${fires.map((b) => burst(b, rnd, t.spark)).join("")}
<rect y="${BANK - 160}" width="${W}" height="160" fill="${t.haze[0]}" opacity="${t.haze[1]}"/>
${skyline(rnd, t)}
${ghat(rnd, t)}
${river(rnd, t)}
</svg>`;
}

export const diwaliSrc = (time) => `data:image/svg+xml,${encodeURIComponent(diwaliScene(time))}`;
