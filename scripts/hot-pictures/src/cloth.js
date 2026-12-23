import * as C from "./core.js";
import * as M from "./motifs.js";
import { whole } from "./shapes.js";
const { V, PI, TAU, sin, cos, fbm, noise, smooth, mix, paint, cloth, GOLD, SILVER, weave, THREE } = C;
const { band, scatter, flower, buti, paisley, vine, temple, dot, leaf, peacock, star, arcs, dashes, beads, mandala } = M;
const W = 2048,
  H = 2048;
const fill = (g, c) => {
  g.fillStyle = c;
  g.fillRect(0, 0, W, H);
};
// Six yards caught in pleats: gathered above, opening like a fan towards the border
export function pleats(c, { seed = 1, folds = 6.5, top = 3.3, foot = 6.2, tall = 5.2, deep = 0.34, sheen = 0.18, at = {}, m } = {}) {
  const nu = 700,
    nv = 260,
    P = [],
    U = [],
    I = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const u = i / nu,
        v = j / nv;
      const a = (u + (fbm(u * 3, v * 0.7, seed) - 0.47) * 0.16) * folds * TAU;
      const w = mix(top, foot, Math.pow(v, 1.25));
      const d = deep * mix(0.55, 1.15, v) * (0.75 + 0.5 * noise(u * folds, v * 0.8, seed + 4));
      const x = (u - 0.5) * w + sin(a * 2) * d * 0.17 + sin(a) * d * 0.25,
        z = cos(a) * d + (fbm(u * 5, v * 3, seed + 8) - 0.47) * 0.22 + sin(v * PI) * 0.12,
        y = -v * tall + cos(a) * d * 0.12 * v;
      P.push(x, y, z);
      U.push(u, 1 - v);
      if (i && j) {
        const n = j * (nu + 1) + i;
        I.push(n - nu - 2, n - 1, n - nu - 1, n - nu - 1, n - 1, n);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return C.put(C.mesh(g, m || cloth(c, { sheen })), at);
}
// A saree shown whole: `draw` paints its cloth with the border along the foot, for the pleats and for the pallu
const drape = (draw, bg, { seed = 1, weave: w = 9, sheen = 0.18, key = 9.5 } = {}) => {
  const c = paint(W, H, (g) => {
    draw(g);
    weave(g, W, H, w, seed);
  });
  return whole({ m: { sheen } }, bg, { seed, key, skins: [c, c] });
};

const S = {
  // One plain colour of silk, and the narrow border of zari that KSIC's are known by
  S01: () =>
    drape(
      (g) => {
        fill(g, "#0c6470");
        band(g, 1816, 5, GOLD);
        band(g, 1834, 96, GOLD);
        dashes(g, 1850, W, 26, 13, 7, "#0c6470");
        dashes(g, 1908, W, 26, 13, 7, "#0c6470");
        band(g, 1944, 5, GOLD);
      },
      "#ecdcc4",
      { seed: 27, folds: 7, weave: 3, sheen: 0.34, key: 11 },
    ),
  S02: () =>
    drape(
      (g) => {
        fill(g, "#26437f");
        scatter(W, 1620, 118, 112, (x, y, r) =>
          r % 2
            ? buti(g, x, y, 32, { c: "#e9eef6", c2: "#8fa9d6", core: "#26437f" })
            : (dot(g, x, y, 7, "#e9eef6"), [0, 1, 2, 3].forEach((k) => dot(g, x + cos((k * PI) / 2) * 19, y + sin((k * PI) / 2) * 19, 4.5, "#b9c9e6"))),
        );
        band(g, 1640, 408, "#1a2f60");
        band(g, 1640, 10, "#e9eef6");
        band(g, 1662, 4, "#e9eef6");
        vine(g, 0, W, 1800, 190, { stem: "#dfe7f4", c: "#f2f5fa", c2: "#8fa9d6", core: "#1a2f60" });
        band(g, 1928, 6, "#e9eef6");
        temple(g, 0, W, 2010, 56, 44, "#e9eef6");
        band(g, 2012, 12, "#e9eef6");
      },
      "#efe4d2",
      { seed: 3 },
    ),
  S03: () =>
    drape(
      (g) => {
        fill(g, "#f2dd8c");
        for (let k = 0; k < W; k += 32) {
          g.fillStyle = "rgba(255,253,240,.95)";
          g.fillRect(k, 0, 6, H);
          g.fillRect(0, k, W, 6);
          g.fillStyle = "rgba(196,150,40,.55)";
          g.fillRect(k + 14, 0, 2.5, H);
          g.fillRect(0, k + 14, W, 2.5);
          g.fillRect(k + 22, 0, 2.5, H);
          g.fillRect(0, k + 22, W, 2.5);
        }
        band(g, 1700, 348, "#c9851f");
        band(g, 1700, 26, GOLD);
        band(g, 1740, 6, GOLD);
        for (let x = 0; x < W; x += 92) paisley(g, x + 46, 1858, 58, { c: GOLD, inner: "#c9851f", dotc: GOLD, flip: (x / 92) % 2 ? 1 : -1 });
        band(g, 1962, 8, GOLD);
        band(g, 1984, 64, GOLD);
      },
      "#dfe6dc",
      { seed: 5, weave: 5, folds: 6 },
    ),
  S04: () =>
    drape(
      (g) => {
        fill(g, "#7c1d20");
        const t = 176;
        for (let y = 0; y < 1700; y += t)
          for (let x = 0; x < W + t; x += t) {
            arcs(g, x, y, 78, "#f1e4cc", 5);
            arcs(g, x, y, 66, "#141a33", 15);
            star(g, x, y, 54, "#22397a", 8, 0.62);
            star(g, x, y, 38, "#f1e4cc", 8, 0.55);
            star(g, x, y, 28, "#7c1d20", 8, 0.55);
            dot(g, x, y, 7, "#f1e4cc");
            star(g, x + t / 2, y + t / 2, 44, "#141a33", 4, 0.42);
            star(g, x + t / 2, y + t / 2, 28, "#f1e4cc", 4, 0.4);
            dot(g, x + t / 2, y + t / 2, 7, "#22397a");
            for (const [a, b] of [
              [t / 2, 0],
              [0, t / 2],
            ]) {
              star(g, x + a, y + b, 11, "#f1e4cc", 4, 0.5);
            }
          }
        band(g, 1580, 468, "#141a33");
        band(g, 1580, 10, "#f1e4cc");
        band(g, 1600, 40, "#22397a");
        beads(g, 20, W, 1620, 40, 8, "#f1e4cc");
        band(g, 1648, 8, "#f1e4cc");
        for (let x = 0; x < W; x += 170) {
          mandala(g, x + 85, 1788, 84, ["#f1e4cc", "#7c1d20", "#22397a"], 10);
          star(g, x, 1788, 30, "#7c1d20", 4, 0.4);
          dot(g, x, 1788, 7, "#f1e4cc");
        }
        band(g, 1914, 8, "#f1e4cc");
        band(g, 1930, 60, "#7c1d20");
        beads(g, 20, W, 1960, 40, 9, "#f1e4cc");
        band(g, 1996, 8, "#f1e4cc");
      },
      "#e6d6bd",
      { seed: 7, folds: 5.5 },
    ),
  S05: () =>
    drape(
      (g) => {
        fill(g, "#efe6d2");
        for (let i = 0; i < 900; i++) {
          g.fillStyle = i % 2 ? "rgba(255,255,250,.5)" : "rgba(170,146,104,.2)";
          const l = 80 + ((i * 37) % 300);
          i % 3 ? g.fillRect((i * 733) % W, (i * 419) % H, l, 3) : g.fillRect((i * 733) % W, (i * 419) % H, 3, l);
        }
        for (let y = 150; y < 1500; y += 190) band(g, y, 5, GOLD);
        band(g, 1620, 16, GOLD);
        band(g, 1648, 6, GOLD);
        band(g, 1676, 210, GOLD);
        for (let x = 0; x < W; x += 64) {
          g.fillStyle = "#efe6d2";
          g.beginPath();
          g.moveTo(x + 32, 1700);
          g.lineTo(x + 56, 1781);
          g.lineTo(x + 32, 1862);
          g.lineTo(x + 8, 1781);
          g.fill();
          star(g, x + 32, 1781, 20, GOLD, 4, 0.5);
        }
        band(g, 1908, 6, GOLD);
        band(g, 1930, 50, GOLD);
      },
      "#c9b8a6",
      { seed: 9, weave: 16, folds: 5.5 },
    ),
  S06: () =>
    drape(
      (g) => {
        fill(g, "#f4f3ee");
        scatter(W, 1600, 190, 170, (x, y, r, i) => {
          const c = (r + i) % 2 ? "#3f6f8f" : "#b0443c";
          for (let a = 0; a < 6; a++) leaf(g, x, y, 42, (a * TAU) / 6, c);
          star(g, x, y, 15, "#f4f3ee", 6, 0.5);
          dot(g, x, y, 6, c);
          [0, 1, 2, 3].forEach((k) => dot(g, x + cos((k * PI) / 2 + 0.78) * 56, y + sin((k * PI) / 2 + 0.78) * 56, 5, "#9fb4bd"));
        });
        band(g, 1650, 6, "#3f6f8f");
        band(g, 1666, 16, "#3f6f8f");
        for (let x = 0; x < W; x += 128) {
          paisley(g, x + 64, 1810, 88, { c: "#3f6f8f", inner: "#f4f3ee", dotc: "#b0443c" });
          leaf(g, x, 1880, 80, 0, "#b0443c");
          dot(g, x, 1772, 10, "#b0443c");
        }
        band(g, 1908, 6, "#3f6f8f");
        band(g, 1926, 44, "#b0443c");
        beads(g, 20, W, 1948, 40, 8, "#f4f3ee");
        band(g, 1982, 14, "#3f6f8f");
      },
      "#cdd9d6",
      { seed: 11, weave: 11 },
    ),
  S07: () =>
    drape(
      (g) => {
        fill(g, "#5c0f2e");
        scatter(W, 1420, 150, 140, (x, y, r) =>
          r % 2 ? paisley(g, x, y, 40, { c: GOLD, inner: "#5c0f2e", dotc: GOLD }) : buti(g, x, y, 36, { c: GOLD, c2: "#5c0f2e", core: GOLD }),
        );
        band(g, 1440, 608, "#4a0a24");
        band(g, 1440, 20, GOLD);
        beads(g, 16, W, 1482, 32, 9, GOLD);
        band(g, 1502, 6, GOLD);
        for (let x = 0; x < W; x += 410) {
          peacock(g, x + 130, 1720, 112, { c: GOLD, eye: "#4a0a24" });
          peacock(g, x + 335 + 20, 1720, 0.01, {});
          mandala(g, x + 325, 1690, 76, [GOLD, "#4a0a24", GOLD], 10);
          leaf(g, x + 325, 1850, 62, -0.7, GOLD);
          leaf(g, x + 325, 1850, 62, 0.7, GOLD);
          leaf(g, x + 325, 1850, 62, 0, GOLD);
        }
        band(g, 1872, 6, GOLD);
        vine(g, 0, W, 1920, 72, { stem: GOLD, c: GOLD, core: "#4a0a24" });
        band(g, 1968, 80, GOLD);
        dashes(g, 1990, W, 26, 12, 20, "#5c0f2e");
      },
      "#ecdcc6",
      { seed: 13, sheen: 0.2 },
    ),
  S08: () =>
    drape(
      (g) => {
        fill(g, "#0f5b45");
        for (let y = 0; y < 1420; y += 60) dashes(g, y, W, 60, 4, 30, "rgba(217,164,65,.5)");
        scatter(W, 1420, 240, 210, (x, y, r) =>
          r % 2 ? mandala(g, x, y, 56, [GOLD, "#0f5b45", GOLD], 8) : peacock(g, x, y, 34, { c: GOLD, eye: "#0f5b45", flip: r % 4 ? 1 : -1 }),
        );
        band(g, 1480, 568, "#8c1234");
        temple(g, 0, W, 1482, 110, 68, "#8c1234");
        temple(g, 0, W, 1482, 60, 68, GOLD);
        band(g, 1500, 18, GOLD);
        band(g, 1530, 6, GOLD);
        for (let x = 0; x < W; x += 136) {
          mandala(g, x + 68, 1640, 62, [GOLD, "#8c1234", GOLD], 10);
          star(g, x, 1640, 22, GOLD, 4, 0.4);
        }
        band(g, 1742, 6, GOLD);
        band(g, 1760, 150, GOLD);
        for (let x = 0; x < W; x += 60) {
          star(g, x + 30, 1835, 26, "#8c1234", 4, 0.45);
          star(g, x + 30, 1835, 10, GOLD, 4, 0.5);
        }
        band(g, 1930, 8, GOLD);
        band(g, 1956, 92, GOLD);
      },
      "#efdcc0",
      { seed: 15, sheen: 0.2, folds: 5.8 },
    ),
  S09: () =>
    drape(
      (g) => {
        fill(g, "#9c2f22");
        scatter(W, 1620, 134, 128, (x, y, r, i) => {
          if (r % 2) {
            flower(g, x, y, 42, { n: 8, c: "#eddcbb", c2: "#1d1512", core: "#9c2f22" });
          } else {
            buti(g, x, y, 38, { c: "#1d1512", c2: "#eddcbb", leafc: "#1d1512", core: "#9c2f22" });
          }
        });
        band(g, 1640, 408, "#1d1512");
        band(g, 1640, 12, "#eddcbb");
        for (let x = 0; x < W; x += 104) {
          paisley(g, x + 52, 1790, 72, { c: "#eddcbb", inner: "#9c2f22", dotc: "#eddcbb" });
          dot(g, x, 1730, 9, "#9c2f22");
          dot(g, x, 1850, 9, "#9c2f22");
        }
        band(g, 1890, 8, "#eddcbb");
        for (let x = 0; x < W; x += 48) star(g, x + 24, 1944, 22, x % 96 ? "#9c2f22" : "#eddcbb", 4, 0.5);
        band(g, 1990, 10, "#eddcbb");
      },
      "#e4dcc8",
      { seed: 17 },
    ),
  S10: () =>
    drape(
      (g) => {
        fill(g, "#f0b9bd");
        for (let k = 0; k < W; k += 30) {
          g.fillStyle = "rgba(255,244,240,.85)";
          g.fillRect(k, 0, 5, H);
          g.fillRect(0, k, W, 5);
          g.fillStyle = "rgba(205,120,130,.28)";
          g.fillRect(k + 15, 0, 2, H);
          g.fillRect(0, k + 15, W, 2);
        }
        scatter(W, 1450, 340, 300, (x, y) => buti(g, x, y, 34, { c: "#d4566d", c2: "#ffe1df", leafc: "#6f9a6b", core: GOLD }));
        band(g, 1560, 488, "#fbeee6");
        band(g, 1560, 14, GOLD);
        const cs = [
          ["#d4466a", "#f7c1cd"],
          ["#e8853a", "#fbd9a8"],
          ["#8757a6", "#d9c4ea"],
        ];
        for (let x = -40, i = 0; x < W; x += 128, i++) {
          const [a, b] = cs[i % 3],
            up = i % 2 ? 36 : -30;
          leaf(g, x + 64, 1790 + up, 118, 1.2, "#5f9465");
          leaf(g, x + 64, 1790 + up, 118, -1.9, "#7fb07c");
          leaf(g, x + 64, 1790 + up, 96, 2.8, "#5f9465");
          flower(g, x + 64, 1790 + up, 74, { n: 8, c: a, c2: b, core: GOLD });
          dot(g, x + 4, 1700 - up, 12, a);
          dot(g, x + 10, 1880, 9, b);
        }
        band(g, 1960, 8, GOLD);
        band(g, 1984, 64, "#d4566d");
      },
      "#dfe3d3",
      { seed: 19, weave: 5, folds: 6 },
    ),
  S11: () =>
    drape(
      (g) => {
        fill(g, "#1f2f57");
        const sq = (x, y, r = 6) => {
          dot(g, x, y, r, SILVER);
        };
        scatter(W, 1500, 210, 200, (x, y, r) => {
          for (let a = 0; a < 8; a++) for (let q = 1; q < 5; q++) sq(x + cos((a * TAU) / 8) * q * 13, y + sin((a * TAU) / 8) * q * 13, 7 - q);
          sq(x, y, 10);
        });
        for (let i = 0; i < 1300; i++) sq((i * 977) % W, (i * 613) % 1520, 3);
        for (let k = 0; k < 5; k++) for (let x = 0; x < W; x += 15) sq(x, 1600 + k * 74 + sin(x / 65 + k) * 30, 6.5);
        for (let x = 0; x < W; x += 160)
          for (let a = 0; a < 12; a++)
            for (let q = 1; q < 6; q++) sq(x + 80 + cos((a * TAU) / 12) * q * 13, 1760 + sin((a * TAU) / 12) * q * 13, 7.5 - q * 0.7);
        for (let k = 0; k < 5; k++) for (let x = 0; x < W; x += 16) sq(x + k * 8, 1968 + k * 15, 7);
      },
      "#d8cfd9",
      { seed: 21, folds: 7.5, weave: 4, key: 11 },
    ),
  S12: () =>
    drape(
      (g) => {
        fill(g, "#7a4a78");
        for (let k = 0; k < W; k += 44) {
          g.fillStyle = "rgba(226,190,214,.5)";
          g.fillRect(k, 0, 5, H);
          g.fillRect(0, k, W, 5);
        }
        scatter(W, 1650, 264, 264, (x, y) => star(g, x, y, 17, GOLD, 4, 0.5));
        band(g, 1700, 348, "#3f2247");
        band(g, 1700, 16, GOLD);
        band(g, 1728, 5, GOLD);
        for (let x = 0; x < W; x += 84) {
          star(g, x + 42, 1814, 34, GOLD, 4, 0.55);
          star(g, x + 42, 1814, 17, "#3f2247", 4, 0.55);
          dot(g, x, 1814, 7, GOLD);
        }
        band(g, 1884, 5, GOLD);
        band(g, 1904, 70, GOLD);
        dashes(g, 1930, W, 40, 20, 18, "#3f2247");
      },
      "#e7e0cf",
      { seed: 23 },
    ),
  S13: () =>
    drape(
      (g) => {
        fill(g, "#f6d9c4");
        const cs = [
          ["#d94f5c", "#f7a7a2"],
          ["#e9963f", "#fbd48e"],
          ["#3f7f9d", "#a7d0de"],
          ["#b34a7c", "#eab0cb"],
        ];
        scatter(W, H, 250, 210, (x, y, r, i) => {
          const [a, b] = cs[(r * 2 + i) % 4],
            z = 82 + ((r * 7 + i * 5) % 4) * 11;
          for (let k = 0; k < 4; k++) leaf(g, x, y, z * 1.5, k * 1.57 + r, k % 2 ? "#5b8f62" : "#86b183", "#f6d9c4");
          flower(g, x, y, z, { n: 8, c: a, c2: b, core: "#6d3b23", rot: r });
          flower(g, x + 128, y + 84, 34, { n: 5, c: b, c2: "#fff4ea", core: a });
          dot(g, x - 108, y + 74, 9, a);
          dot(g, x - 90, y + 92, 6, a);
        });
        band(g, 1950, 98, "#d94f5c");
        band(g, 1940, 12, "#fff4ea");
        beads(g, 26, W, 2000, 52, 12, "#f6d9c4");
      },
      "#d5e0dc",
      { seed: 25, folds: 5.4, weave: 5 },
    ),
};
export default S;
export { W, H, fill };
