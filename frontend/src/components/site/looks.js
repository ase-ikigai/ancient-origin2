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
export function snow(size, count, [rMin, rMax], seed, kind = "dots") {
  const rnd = seeded(seed);
  const out = [];
  for (let i = 0; i < count; i++) {
    const x = n(rnd() * size);
    const y = n(rnd() * size);
    const r = rMin + rnd() * (rMax - rMin);
    const o = n(0.55 + rnd() * 0.45);
    if (kind === "dots") {
      out.push(`<circle cx="${x}" cy="${y}" r="${n(r)}" fill="#fff" fill-opacity="${o}"/>`);
    } else {
      const arms = [0, 60, 120].map((a) => `<path d="M0 -${n(r)}V${n(r)}M-${n(r * 0.3)} -${n(r * 0.7)}L0 -${n(r * 0.45)}L${n(r * 0.3)} -${n(r * 0.7)}M-${n(r * 0.3)} ${n(r * 0.7)}L0 ${n(r * 0.45)}L${n(r * 0.3)} ${n(r * 0.7)}" transform="rotate(${a})"/>`).join("");
      out.push(`<g transform="translate(${x} ${y}) rotate(${Math.round(rnd() * 60)})" stroke="#fff" stroke-opacity="${o}" stroke-width="1.2" stroke-linecap="round" fill="none">${arms}</g>`);
    }
  }
  return svg(size, size, out.join(""));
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

// Handicrafts: hand block-printed butis in staggered rows, the way a printer walks the block along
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

export const asBackground = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
