import { TOOLS } from "@/components/site/handTools";

// Repeating tiles for each look's backdrop, drawn as SVG and used as CSS backgrounds. Positions
// come from a fixed seed, so a look is the same on every visit and every device.

export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const n = (v) => Math.round(v * 10) / 10;

// Default: the fine crazing in a porcelain glaze. Short jagged cracks that branch now and then.
export function crackle(size = 320, seed = 7) {
  const rnd = seeded(seed);
  const paths = [];
  for (let i = 0; i < 16; i++) {
    let x = rnd() * size;
    let y = rnd() * size;
    let a = rnd() * Math.PI * 2;
    let d = `M${n(x)} ${n(y)}`;
    const steps = 4 + Math.floor(rnd() * 5);
    for (let k = 0; k < steps; k++) {
      a += (rnd() - 0.5) * 1.1;
      x += Math.cos(a) * (14 + rnd() * 22);
      y += Math.sin(a) * (14 + rnd() * 22);
      d += `L${n(x)} ${n(y)}`;
    }
    paths.push(`<path d="${d}"/>`);
  }
  return svg(size, size, `<g fill="none" stroke="#3B4C86" stroke-width=".6" stroke-linejoin="round">${paths.join("")}</g>`);
}

// Christmas: snow. `kind` "dots" is round flakes; "flakes" draws six-armed snowflakes.
export function snow(size, count, [rMin, rMax], seed, kind = "dots", color = "#fff") {
  const rnd = seeded(seed);
  const out = [];
  for (let i = 0; i < count; i++) {
    const x = n(rnd() * size);
    const y = n(rnd() * size);
    const r = rMin + rnd() * (rMax - rMin);
    const o = n(0.55 + rnd() * 0.45);
    if (kind === "dots") {
      out.push(`<circle cx="${x}" cy="${y}" r="${n(r)}" fill="${color}" fill-opacity="${o}"/>`);
    } else {
      const arms = [0, 60, 120].map((a) => `<path d="M0 -${n(r)}V${n(r)}M-${n(r * 0.3)} -${n(r * 0.7)}L0 -${n(r * 0.45)}L${n(r * 0.3)} -${n(r * 0.7)}M-${n(r * 0.3)} ${n(r * 0.7)}L0 ${n(r * 0.45)}L${n(r * 0.3)} ${n(r * 0.7)}" transform="rotate(${a})"/>`).join("");
      out.push(`<g transform="translate(${x} ${y}) rotate(${Math.round(rnd() * 60)})" stroke="${color}" stroke-opacity="${o}" stroke-width="1.2" stroke-linecap="round" fill="none">${arms}</g>`);
    }
  }
  return svg(size, size, out.join(""));
}

// Christmas: a wood of snowy firs, [x, height, shade of green], back row then front row
export const WOOD_SIZE = [1200, 200];
export const TREES = [
  [20, 120, 3], [105, 138, 3], [195, 112, 3], [285, 130, 3], [372, 118, 3], [462, 140, 3], [548, 114, 3], [640, 134, 3], [728, 120, 3], [815, 142, 3], [905, 116, 3], [992, 136, 3], [1080, 122, 3], [1160, 132, 3],
  [62, 150, 1], [150, 118, 0], [242, 168, 2], [330, 126, 1], [420, 156, 0], [508, 122, 2], [596, 172, 1], [686, 128, 0], [774, 152, 2], [862, 120, 1], [950, 166, 0], [1038, 126, 2], [1122, 154, 1],
];
const FIRS = ["#0F3B22", "#17502F", "#1F6139", "#3C7A58"];
const BAUBLES = ["#F6C744", "#D7263D", "#FFF4D6"];

// A whole fir: a trunk, four layers of branches that overlap and widen on the way down, and snow
// lying along the edge of each. The front row wears baubles and a star.
function fir([x, h, shade], base) {
  const front = shade < 3;
  const top = base - h;
  const body = h * 0.9; // the rest is trunk
  const layers = [0, 1, 2, 3].map((i) => {
    const y0 = top + body * 0.2 * i;
    const y1 = top + body * (0.34 + 0.22 * i);
    const w = h * (0.13 + 0.065 * i);
    const branch = `M${n(x)} ${n(y0)}Q${n(x + w * 0.45)} ${n(y0 + (y1 - y0) * 0.62)} ${n(x + w)} ${n(y1)}Q${n(x + w * 0.5)} ${n(y1 + h * 0.035)} ${n(x)} ${n(y1 + h * 0.02)}Q${n(x - w * 0.5)} ${n(y1 + h * 0.035)} ${n(x - w)} ${n(y1)}Q${n(x - w * 0.45)} ${n(y0 + (y1 - y0) * 0.62)} ${n(x)} ${n(y0)}Z`;
    const snowy = `M${n(x - w)} ${n(y1)}Q${n(x - w * 0.6)} ${n(y1 - h * 0.05)} ${n(x - w * 0.36)} ${n(y1 - h * 0.015)}Q${n(x - w * 0.1)} ${n(y1 - h * 0.045)} ${n(x + w * 0.16)} ${n(y1 - h * 0.012)}Q${n(x + w * 0.55)} ${n(y1 - h * 0.05)} ${n(x + w)} ${n(y1)}Q${n(x + w * 0.5)} ${n(y1 + h * 0.035)} ${n(x)} ${n(y1 + h * 0.02)}Q${n(x - w * 0.5)} ${n(y1 + h * 0.035)} ${n(x - w)} ${n(y1)}Z`;
    const ball = front && i ? `<circle cx="${n(x + w * (i % 2 ? 0.34 : -0.3))}" cy="${n(y1 - h * 0.085)}" r="3" fill="${BAUBLES[(i + shade) % 3]}"/>` : "";
    return `<path d="${branch}" fill="${FIRS[shade]}"/><path d="${snowy}" fill="#fff" fill-opacity="${front ? 0.95 : 0.7}"/>${ball}`;
  });
  // The lowest layer first, so each one above lies over it
  const star = front ? `<path d="M0-7L1.9-2.2L7-2.2L2.9 1L4.4 6L0 3L-4.4 6L-2.9 1L-7-2.2L-1.9-2.2Z" transform="translate(${n(x)} ${n(top)})" fill="#F6C744"/>` : "";
  return `<g class="fir"><rect x="${n(x - h * 0.035)}" y="${n(base - h * 0.14)}" width="${n(h * 0.07)}" height="${n(h * 0.16)}" fill="#4A2E1C"/>${layers.reverse().join("")}${star}</g>`;
}

// The strip repeats sideways, so a tree over one edge is drawn again over the other
export function wood() {
  const [w, h] = WOOD_SIZE;
  const row = (trees, base) => trees.flatMap(([x, ...t]) => [0, x < 60 ? w : x > w - 60 ? -w : 0].filter((d, i) => !i || d).map((d) => fir([x + d, ...t], base))).join("");
  // A bank of snow for them to stand in, soft along the top and the bottom
  const drift = (y, o) => `<path d="M0 ${y}Q150 ${y - 12} 300 ${y}T600 ${y}T900 ${y}T1200 ${y}V${h - 5}Q1050 ${h + 3} 900 ${h - 5}T600 ${h - 5}T300 ${h - 5}T0 ${h - 5}Z" fill="#fff" fill-opacity="${o}"/>`;
  return svg(w, h, row(TREES.filter((t) => t[2] === 3), 176) + drift(172, 0.75) + row(TREES.filter((t) => t[2] < 3), 188) + drift(187, 1));
}

// Fun: sprinkles. Mostly round hundreds-and-thousands, with a few long sprinkles mixed in.
export const SPRINKLES = ["#FFD23F", "#FF8A3D", "#E8453C", "#3FC1C9", "#3A86FF", "#FFFFFF", "#7BD389"];
export function sprinkles(size = 380, seed = 5, count = 110) {
  const rnd = seeded(seed);
  const out = [];
  for (let i = 0; i < count; i++) {
    const c = SPRINKLES[Math.floor(rnd() * SPRINKLES.length)];
    const x = n(rnd() * size);
    const y = n(rnd() * size);
    if (rnd() < 0.82) {
      const r = n(2.2 + rnd() * 2.6);
      out.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${n(x - r * 0.35)}" cy="${n(y - r * 0.35)}" r="${n(r * 0.35)}" fill="#fff" fill-opacity=".55"/>`);
    } else {
      out.push(`<rect x="-6" y="-1.8" width="12" height="3.6" rx="1.8" fill="${c}" transform="translate(${x} ${y}) rotate(${Math.round(rnd() * 180)})"/>`);
    }
  }
  return svg(size, size, out.join(""));
}

// Handicrafts: a light, playful scatter of the things on a sujani or mirror-work jacket: round
// mirrors in a stitched ring, little embroidered flowers, tiny patches with running-stitch edges
// and dots, in bright colours. One motif to a cell, nudged off the grid so it never looks ruled,
// and some cells left empty so it stays clean.
export const CRAFT_COLOURS = ["#F06292", "#FFB84D", "#14A3A3", "#7C5CD6", "#FF7A59", "#3FB37F"];
export const MIRROR_CELLS = 5;
export function mirrorwork(size = 460, seed = 11) {
  const rnd = seeded(seed);
  const pick = () => CRAFT_COLOURS[Math.floor(rnd() * CRAFT_COLOURS.length)];
  const cell = size / MIRROR_CELLS;
  const out = [];
  for (let r = 0; r < MIRROR_CELLS; r++) {
    for (let c = 0; c < MIRROR_CELLS; c++) {
      const kind = rnd();
      const x = n(c * cell + cell / 2 + (rnd() - 0.5) * cell * 0.6);
      const y = n(r * cell + cell / 2 + (rnd() - 0.5) * cell * 0.6);
      const col = pick();
      const at = `transform="translate(${x} ${y}) rotate(${Math.round(rnd() * 90)}) scale(${n(1.2 + rnd() * 0.9)})"`;
      if (kind < 0.25) {
        out.push(`<g ${at} class="mirror"><circle r="7" fill="#EEF3F8" stroke="${col}" stroke-width="2.4" stroke-dasharray="2 1.6"/><circle cx="-2" cy="-2" r="2" fill="#fff"/></g>`);
      } else if (kind < 0.5) {
        const petals = [0, 72, 144, 216, 288].map((a) => `<ellipse cy="-5" rx="2.6" ry="4.4" transform="rotate(${a})"/>`).join("");
        out.push(`<g ${at} class="flower" fill="${col}">${petals}<circle r="2.2" fill="${pick()}"/></g>`);
      } else if (kind < 0.7) {
        out.push(`<g ${at} class="patch"><rect x="-8" y="-8" width="16" height="16" rx="2" fill="${col}"/><rect x="-5.5" y="-5.5" width="11" height="11" fill="none" stroke="#fff" stroke-width="1.2" stroke-dasharray="2.4 2"/></g>`);
      } else if (kind < 0.8) {
        out.push(`<g ${at} class="dots" fill="${col}"><circle cx="-5" r="2"/><circle cx="0" cy="-4" r="2"/><circle cx="5" r="2"/></g>`);
      }
    }
  }
  return svg(size, size, out.join(""));
}

// Block Print: hand block-printed butis in staggered rows, the way a printer walks the block along
// the cloth, crossed by wavy lines of kantha running stitch. Madder flowers and syahi-black leaves.
export function blockPrint(size = 240) {
  const flower = (x, y) =>
    `<g transform="translate(${x} ${y})" fill="#8E2A1E">${[0, 60, 120, 180, 240, 300]
      .map((a) => `<circle cx="${n(Math.cos((a * Math.PI) / 180) * 6)}" cy="${n(Math.sin((a * Math.PI) / 180) * 6)}" r="3.6"/>`)
      .join("")}<circle r="2.6" fill="#2B1A10"/></g>`;
  const leaf = (x, y, a) => `<path d="M0 -9C5 -4 5 4 0 9C-5 4 -5 -4 0 -9Z" fill="#2B1A10" transform="translate(${x} ${y}) rotate(${a})"/>`;
  const step = size / 4;
  const out = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const x = c * step + (r % 2 ? step / 2 : 0) + step / 4;
      const y = r * step + step / 4;
      out.push((r + c) % 2 ? leaf(x, y, r % 2 ? 30 : -30) : flower(x, y));
    }
  }
  const kantha = [step * 0.75, step * 2.75].map((y) => `<path d="M0 ${y}q${size / 8} -10 ${size / 4} 0t${size / 4} 0t${size / 4} 0t${size / 4} 0" stroke="#1F3F7A" stroke-width="1.6" stroke-dasharray="6 5" fill="none"/>`).join("");
  return svg(size, size, kantha + out.join(""));
}

// Hand Work: an artisan's tools left about the table, one to a cell, turned every which way
export const TABLE_CELLS = 4;
export function handTable(size = 560, seed = 23) {
  const rnd = seeded(seed);
  const names = Object.keys(TOOLS);
  const cell = size / TABLE_CELLS;
  let out = "";
  for (let i = 0; i < TABLE_CELLS ** 2; i++) {
    const x = n((i % TABLE_CELLS) * cell + cell / 2 + (rnd() - 0.5) * cell * 0.4);
    const y = n(Math.floor(i / TABLE_CELLS) * cell + cell / 2 + (rnd() - 0.5) * cell * 0.4);
    // stepping by 3 through the 10 tools brings every one out before any repeats
    out += `<g transform="translate(${x} ${y}) rotate(${Math.round(rnd() * 360)}) scale(${n(0.7 + rnd() * 0.3)})">${TOOLS[names[(i * 3) % names.length]]}</g>`;
  }
  return svg(size, size, out);
}

export const asBackground = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
