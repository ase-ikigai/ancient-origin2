// The flowers scattered behind every page: three-petalled blooms in royal blue and teal, with a few
// leafy sprigs, drawn as SVG tiles that the backdrop repeats. Two tiles of different sizes are
// laid over each other so the repeat never lines up into a visible grid.
//
// Each tile is a list of pieces placed in a square of side `size`. A piece that crosses the edge is
// drawn again on the opposite side, so the tiles join without a seam.

// A petal pointing up from the flower's centre: narrow at the heart, broad in the middle, with a
// soft point at the tip. The inner one shades its base so the flower has depth.
const PETAL = "M0 0C-22-8-30-34-14-53C-8-60-3-62 0-66C3-62 8-60 14-53C30-34 22-8 0 0Z";
const INNER = "M0 0C-12-6-16-20-8-30C-4-33 4-33 8-30C16-20 12-6 0 0Z";
const VEINS = "M0-6V-58M0-20-9-38M0-20 9-38M0-34-6-48M0-34 6-48";
const STAMENS = [60, 180, 300].map((a) => `<g transform="rotate(${a})"><path d="M0-4V-17" stroke="#9EC3FF" stroke-width="1.1"/><circle cy="-18" r="1.8" fill="#BFD8FF"/></g>`).join("");
const LEAF = "M0 0C5-6 15-7 22 0C15 7 5 6 0 0Z";

// Petal colours, base to tip
export const TONES = {
  blue: ["#123C9C", "#3F7FE0"],
  teal: ["#164E9E", "#2FA39B"],
  pale: ["#1A4AA6", "#6E9CF0"],
};

const defs = () =>
  "<defs>" +
  Object.entries(TONES)
    .map(([k, [base, tip]]) => `<linearGradient id="p-${k}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${base}"/><stop offset="1" stop-color="${tip}"/></linearGradient>`)
    .join("") +
  '<linearGradient id="leaf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1B6F78"/><stop offset="1" stop-color="#2E9C8C"/></linearGradient>' +
  "</defs>";

function flower({ x, y, s, r, tone }) {
  const petals = [0, 120, 240]
    .map((a) => `<g transform="rotate(${a})"><path d="${PETAL}" fill="url(#p-${tone})"/><path d="${INNER}" fill="#0B2470" fill-opacity=".45"/><path d="${VEINS}" stroke="#A9C8FF" stroke-opacity=".35" stroke-width="1" fill="none"/></g>`)
    .join("");
  return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${petals}${STAMENS}<circle r="4.5" fill="#0A1E5A"/></g>`;
}

// A thin curved twig with leaves along it
function sprig({ x, y, s, r }) {
  const leaves = [
    [14, -6, -40], [26, -14, 30], [38, -16, -30], [50, -22, 35], [60, -24, -10],
  ].map(([lx, ly, la]) => `<path d="${LEAF}" transform="translate(${lx} ${ly}) rotate(${la}) scale(.7)" fill="url(#leaf)"/>`).join("");
  return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0C20-6 40-14 66-26" stroke="#4A7FC8" stroke-opacity=".7" stroke-width="1.2" fill="none"/>${leaves}</g>`;
}

const draw = (p) => (p.sprig ? sprig(p) : flower(p));

// Every piece, again on the far side of any edge it crosses (pieces are at most ~70px across)
function wrapped(pieces, size, reach = 90) {
  const out = [];
  pieces.forEach((p) => {
    const xs = [0, ...(p.x < reach ? [size] : []), ...(p.x > size - reach ? [-size] : [])];
    const ys = [0, ...(p.y < reach ? [size] : []), ...(p.y > size - reach ? [-size] : [])];
    xs.forEach((dx) => ys.forEach((dy) => out.push(draw({ ...p, x: p.x + dx, y: p.y + dy }))));
  });
  return out.join("");
}

export function tile(pieces, size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${defs()}${wrapped(pieces, size)}</svg>`;
}

export const asBackground = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

// The big blooms, spread loosely
export const NEAR = [
  { x: 100, y: 110, s: 1.1, r: 12, tone: "teal" },
  { x: 380, y: 80, s: 0.85, r: 64, tone: "blue" },
  { x: 640, y: 170, s: 1.0, r: -20, tone: "pale" },
  { x: 250, y: 330, s: 1.2, r: 40, tone: "blue" },
  { x: 520, y: 400, s: 0.9, r: -55, tone: "teal" },
  { x: 90, y: 560, s: 0.8, r: -50, tone: "pale" },
  { x: 700, y: 560, s: 1.05, r: 85, tone: "blue" },
  { x: 380, y: 640, s: 1.0, r: 10, tone: "teal" },
  { sprig: true, x: 170, y: 200, s: 1.1, r: -25 },
  { sprig: true, x: 470, y: 230, s: 0.9, r: 150 },
  { sprig: true, x: 300, y: 500, s: 1, r: -70 },
  { sprig: true, x: 20, y: 330, s: 0.85, r: 20 },
  { sprig: true, x: 600, y: 720, s: 0.95, r: -15 },
  { sprig: true, x: 720, y: 330, s: 0.8, r: 100 },
];

// Small buds and sprigs in between, on a tile of a different size
export const FAR = [
  { x: 60, y: 60, s: 0.5, r: 30, tone: "pale" },
  { x: 260, y: 140, s: 0.55, r: -15, tone: "teal" },
  { x: 140, y: 310, s: 0.45, r: 70, tone: "blue" },
  { x: 380, y: 380, s: 0.6, r: 5, tone: "pale" },
  { x: 420, y: 60, s: 0.45, r: 50, tone: "blue" },
  { sprig: true, x: 330, y: 230, s: 0.75, r: 110 },
  { sprig: true, x: 40, y: 190, s: 0.7, r: -40 },
  { sprig: true, x: 210, y: 430, s: 0.7, r: 10 },
];

export const NEAR_SIZE = 780;
export const FAR_SIZE = 490;
