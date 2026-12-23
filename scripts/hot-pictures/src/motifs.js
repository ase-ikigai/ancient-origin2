// The ornament: petals, paisleys, vines, lotuses, peacocks and elephants, drawn once and used on cloth, tile, enamel and leather
import { TAU, PI, sin, cos, min, max, floor, rng } from "./core.js";
const at = (g, x, y, r, s, f) => {
  g.save();
  g.translate(x, y);
  g.rotate(r);
  g.scale(s, s);
  f();
  g.restore();
};
export const dot = (g, x, y, r, c) => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
};
export const petal = (g, len, wid, c) => {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(wid, -len * 0.25, wid * 0.9, -len * 0.85, 0, -len);
  g.bezierCurveTo(-wid * 0.9, -len * 0.85, -wid, -len * 0.25, 0, 0);
  g.fill();
};
export const flower = (g, x, y, r, { n = 6, c = "#fff", c2, core = "#d9a441", line, rot = 0 } = {}) =>
  at(g, x, y, rot, r, () => {
    for (let i = 0; i < n; i++) {
      g.save();
      g.rotate((i * TAU) / n);
      petal(g, 1, 0.42 * (6 / n) ** 0.7, c);
      if (c2) petal(g, 0.66, 0.22 * (6 / n) ** 0.7, c2);
      if (line) {
        g.strokeStyle = line;
        g.lineWidth = 0.05;
        g.beginPath();
        g.moveTo(0, -0.25);
        g.lineTo(0, -0.75);
        g.stroke();
      }
      g.restore();
    }
    dot(g, 0, 0, 0.24, core);
  });
export const leaf = (g, x, y, len, rot, c, vein) =>
  at(g, x, y, rot, len, () => {
    petal(g, 1, 0.34, c);
    if (vein) {
      g.strokeStyle = vein;
      g.lineWidth = 0.06;
      g.beginPath();
      g.moveTo(0, -0.1);
      g.lineTo(0, -0.85);
      g.stroke();
    }
  });
export const paisley = (g, x, y, s, { rot = 0, flip = 1, c = "#d9a441", inner, dotc, line } = {}) =>
  at(g, x, y, rot, s, () => {
    g.scale(flip, 1);
    const p = (k) => {
      g.beginPath();
      g.moveTo(0.38 * k, -1.02 * k);
      g.bezierCurveTo(-0.1 * k, -0.95 * k, -0.62 * k, -0.35 * k, -0.62 * k, 0.12 * k);
      g.bezierCurveTo(-0.62 * k, 0.52 * k, -0.32 * k, 0.72 * k, 0, 0.72 * k);
      g.bezierCurveTo(0.36 * k, 0.72 * k, 0.6 * k, 0.45 * k, 0.6 * k, 0.12 * k);
      g.bezierCurveTo(0.6 * k, -0.22 * k, 0.3 * k, -0.34 * k, 0.16 * k, -0.55 * k);
      g.bezierCurveTo(0.08 * k, -0.72 * k, 0.2 * k, -0.9 * k, 0.38 * k, -1.02 * k);
    };
    g.fillStyle = c;
    p(1);
    g.fill();
    if (inner) {
      g.fillStyle = inner;
      p(0.74);
      g.fill();
    }
    if (line) {
      g.strokeStyle = line;
      g.lineWidth = 0.05;
      p(0.88);
      g.stroke();
    }
    if (dotc) flower(g, 0, 0.15, 0.36, { n: 6, c: dotc, core: c });
  });
export const buti = (g, x, y, s, { c = "#d9a441", c2, leafc, core } = {}) => {
  const l = leafc || c;
  g.strokeStyle = l;
  g.lineWidth = s * 0.09;
  g.beginPath();
  g.moveTo(x, y + s * 1.05);
  g.quadraticCurveTo(x + s * 0.1, y + s * 0.4, x, y);
  g.stroke();
  leaf(g, x, y + s * 0.85, s * 0.75, -0.95, l);
  leaf(g, x, y + s * 0.85, s * 0.75, 0.95, l);
  flower(g, x, y - s * 0.18, s * 0.62, { n: 5, c, c2, core: core || c2 || "#7a2a20" });
};
export const lotus = (g, x, y, s, { c = "#e58aa0", c2 = "#f6c9d2", line, core = "#d9a441" } = {}) =>
  at(g, x, y, 0, s, () => {
    for (const [a, k] of [
      [-1.25, 0.8],
      [1.25, 0.8],
      [-0.85, 0.95],
      [0.85, 0.95],
      [-0.42, 1.05],
      [0.42, 1.05],
      [0, 1.12],
    ]) {
      g.save();
      g.rotate(a);
      petal(g, k, 0.3, c);
      petal(g, k * 0.74, 0.16, c2);
      if (line) {
        g.strokeStyle = line;
        g.lineWidth = 0.035;
        g.beginPath();
        g.moveTo(0, 0);
        g.bezierCurveTo(0.3, -k * 0.25, 0.27, -k * 0.85, 0, -k);
        g.bezierCurveTo(-0.27, -k * 0.85, -0.3, -k * 0.25, 0, 0);
        g.stroke();
      }
      g.restore();
    }
    dot(g, 0, 0, 0.14, core);
  });
export const peacock = (g, x, y, s, { flip = 1, c = "#d9a441", eye = "#7a1030", tail = c, tail2 = eye, body = c } = {}) =>
  at(g, x, y, 0, s, () => {
    g.scale(flip, 1);
    for (let ring = 0; ring < 2; ring++)
      for (let i = 0; i < 9 - ring * 2; i++) {
        const a = -2.75 + i * 0.235 + ring * 0.22,
          L = 1.5 - ring * 0.5 - Math.abs(i - 4) * 0.03;
        g.save();
        g.translate(-0.12, 0.12);
        g.rotate(a + PI / 2);
        g.strokeStyle = tail;
        g.lineWidth = 0.045;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, -L);
        g.stroke();
        g.translate(0, -L);
        petal(g, 0.36, 0.2, tail);
        dot(g, 0, -0.17, 0.085, tail2);
        dot(g, 0, -0.17, 0.04, tail);
        g.restore();
      }
    g.fillStyle = body;
    g.beginPath();
    g.moveTo(-0.35, 0.1);
    g.bezierCurveTo(-0.3, 0.55, 0.35, 0.6, 0.45, 0.1);
    g.bezierCurveTo(0.5, -0.2, 0.38, -0.4, 0.5, -0.62);
    g.bezierCurveTo(0.58, -0.82, 0.86, -0.78, 0.84, -0.58);
    g.lineTo(1.02, -0.5);
    g.lineTo(0.8, -0.44);
    g.bezierCurveTo(0.72, -0.2, 0.82, 0.1, 0.62, 0.35);
    g.bezierCurveTo(0.45, 0.62, 0, 0.72, -0.35, 0.1);
    g.fill();
    dot(g, 0.7, -0.6, 0.045, eye);
    for (let i = -1; i < 2; i++) {
      g.strokeStyle = body;
      g.lineWidth = 0.03;
      g.beginPath();
      g.moveTo(0.66, -0.76);
      g.lineTo(0.66 + i * 0.13, -1.02);
      g.stroke();
      dot(g, 0.66 + i * 0.13, -1.03, 0.04, body);
    }
    for (let i = 0; i < 4; i++) dot(g, 0.05 + i * 0.13, 0.24 - i * 0.02, 0.05, eye);
    g.strokeStyle = body;
    g.lineWidth = 0.05;
    g.beginPath();
    g.moveTo(0.12, 0.5);
    g.lineTo(0.1, 0.85);
    g.moveTo(0.28, 0.48);
    g.lineTo(0.3, 0.85);
    g.stroke();
  });
export const elephantPath = (g) => {
  g.beginPath();
  g.moveTo(-0.95, 0.05);
  g.bezierCurveTo(-1, -0.45, -0.62, -0.72, -0.15, -0.68);
  g.bezierCurveTo(0.08, -0.66, 0.2, -0.6, 0.34, -0.68);
  g.bezierCurveTo(0.6, -0.86, 0.95, -0.66, 0.98, -0.35);
  g.bezierCurveTo(1.02, 0, 1.0, 0.25, 1.06, 0.42);
  g.bezierCurveTo(1.1, 0.55, 1.22, 0.5, 1.24, 0.36);
  g.lineTo(1.36, 0.4);
  g.bezierCurveTo(1.34, 0.72, 0.98, 0.78, 0.9, 0.48);
  g.bezierCurveTo(0.84, 0.26, 0.86, 0.1, 0.74, 0.06);
  g.bezierCurveTo(0.64, 0.1, 0.56, 0.16, 0.52, 0.24);
  g.lineTo(0.52, 0.86);
  g.lineTo(0.2, 0.86);
  g.lineTo(0.17, 0.4);
  g.bezierCurveTo(-0.05, 0.46, -0.3, 0.46, -0.46, 0.38);
  g.lineTo(-0.48, 0.86);
  g.lineTo(-0.82, 0.86);
  g.lineTo(-0.86, 0.36);
  g.bezierCurveTo(-0.92, 0.26, -0.95, 0.16, -0.95, 0.05);
  g.closePath();
};
export const elephant = (g, x, y, s, { flip = 1, c = "#c8372d", saddle = "#f2b632", trim = "#1f7a6d", eye = "#fff", dots = true } = {}) =>
  at(g, x, y, 0, s, () => {
    g.scale(flip, 1);
    g.fillStyle = c;
    elephantPath(g);
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = trim;
    g.fillRect(-0.72, -0.8, 0.86, 0.98);
    g.fillStyle = saddle;
    g.fillRect(-0.64, -0.8, 0.7, 0.9);
    g.restore();
    for (let i = 0; i < 6; i++) dot(g, -0.62 + i * 0.133, 0.19, 0.045, saddle);
    flower(g, -0.29, -0.28, 0.27, { n: 8, c: trim, core: c });
    g.fillStyle = trim;
    g.beginPath();
    g.ellipse(0.42, -0.24, 0.17, 0.29, 0.25, 0, TAU);
    g.fill();
    g.fillStyle = saddle;
    g.beginPath();
    g.ellipse(0.42, -0.24, 0.1, 0.2, 0.25, 0, TAU);
    g.fill();
    dot(g, 0.76, -0.35, 0.05, eye);
    dot(g, 0.765, -0.35, 0.026, "#111");
    if (dots)
      for (const [a, b] of [
        [0.35, 0.72],
        [-0.64, 0.72],
      ])
        for (let i = -1; i < 2; i++) dot(g, a + i * 0.09, b, 0.03, saddle);
  });
export const vine = (g, x0, x1, y, h, { stem = "#2d6a4f", c = "#c8372d", c2, leafc = stem, core, n = floor((x1 - x0) / (h * 1.5)) } = {}) => {
  const st = (x1 - x0) / n;
  g.strokeStyle = stem;
  g.lineWidth = h * 0.055;
  g.beginPath();
  for (let i = 0; i <= n * 20; i++) {
    const x = x0 + (i / 20) * st;
    g[i ? "lineTo" : "moveTo"](x, y + sin((i / 20) * PI) * h * 0.24);
  }
  g.stroke();
  for (let i = 0; i < n; i++) {
    const up = i % 2 ? 1 : -1,
      x = x0 + (i + 0.5) * st;
    flower(g, x, y + up * -h * 0.02 - up * h * 0.02 + (i % 2 ? -1 : 1) * h * 0.2, h * 0.27, { n: 7, c, c2, core });
    leaf(g, x0 + i * st + st * 0.05, y, h * 0.36, up > 0 ? 0.5 : 2.6, leafc);
    leaf(g, x0 + i * st + st * 0.05, y, h * 0.3, up > 0 ? -1 : -2.2, leafc);
  }
};
export const mandala = (g, x, y, r, cols = ["#d9a441", "#c8372d", "#1f7a6d"], n = 12) => {
  const [a, b, c] = cols;
  for (let i = 0; i < n; i++)
    at(g, x, y, (i * TAU) / n, r, () => {
      g.translate(0, -0.55);
      petal(g, 0.45, 0.13, a);
      petal(g, 0.3, 0.07, b);
    });
  for (let i = 0; i < n; i++)
    at(g, x, y, ((i + 0.5) * TAU) / n, r, () => {
      g.translate(0, -0.3);
      petal(g, 0.42, 0.09, c || b);
      dot(g, 0, -0.6, 0.03, a);
    });
  g.strokeStyle = a;
  g.lineWidth = r * 0.03;
  g.beginPath();
  g.arc(x, y, r * 0.52, 0, TAU);
  g.stroke();
  flower(g, x, y, r * 0.46, { n: 8, c: a, c2: b, core: c || b });
};
export const temple = (g, x0, x1, y, h, w, c) => {
  g.fillStyle = c;
  for (let x = x0; x < x1; x += w) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w * 0.5, y - h);
    g.lineTo(x + w, y);
    g.fill();
  }
};
export const band = (g, y, h, c, w = 4096) => {
  g.fillStyle = c;
  g.fillRect(0, y, w, h);
};
export const scatter = (w, h, dx, dy, f, y0 = 0) => {
  let r = 0;
  for (let y = y0 + dy / 2; y < h; y += dy, r++) for (let x = (r % 2 ? dx : dx / 2) - dx / 2 + dx / 4, i = 0; x < w + dx; x += dx, i++) f(x, y, r, i);
};
export const star = (g, x, y, r, c, n = 8, k = 0.55, rot = 0) => {
  g.fillStyle = c;
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * PI) / n,
      q = i % 2 ? r * k : r;
    g.lineTo(x + sin(a) * q, y - cos(a) * q);
  }
  g.closePath();
  g.fill();
};
export const arcs = (g, x, y, r, c, w) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.stroke();
};
export const dashes = (g, y, w, step, len, th, c) => {
  g.fillStyle = c;
  for (let x = 0; x < w; x += step) g.fillRect(x, y, len, th);
};
export const beads = (g, x0, x1, y, step, r, c) => {
  for (let x = x0; x <= x1; x += step) dot(g, x, y, r, c);
};
export const ikat = (g, w, h, cell, cols, seed = 4) => {
  const r = rng(seed);
  for (let x = 0; x < w; x += 3) {
    const j = (r() - 0.5) * cell * 0.16;
    for (let row = -1; row < h / cell + 1; row++) {
      const k = Math.abs(((((x / cell) % 1) + 1) % 1) - 0.5) * 2;
      cols.forEach((c, i) => {
        const q = (1 - i / cols.length) * 0.5 * cell * (1 - k * 0.96);
        if (q > 1) {
          g.fillStyle = c;
          g.fillRect(x, (row + 0.5) * cell + (floor(x / cell) % 2 ? cell / 2 : 0) + j - q, 3, q * 2);
        }
      });
    }
  }
};
export { at as place };
