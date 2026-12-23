import * as C from "./core.js";
import * as M from "./motifs.js";
import { tassel } from "./wear.js";
const {
  V,
  PI,
  TAU,
  sin,
  cos,
  abs,
  min,
  max,
  hypot,
  fbm,
  noise,
  smooth,
  mix,
  clamp,
  paint,
  cloth,
  cutout,
  group,
  put,
  mesh,
  box,
  plate,
  GOLD,
  SILVER,
  weave,
  mat,
  brass,
  oldBrass,
  silver,
  steel,
  wood,
  tube,
  ball,
  ring,
  rod,
  lathe,
  texture,
  blob,
  S,
  carved,
  marble,
  lacquer,
  glass,
  glazed,
  flame,
  scene,
  THREE,
  rng,
  metalMaps,
} = C;
const { flower, buti, paisley, vine, temple, dot, leaf, peacock, elephant, star, arcs, beads, mandala, scatter, lotus, petal } = M;
// The elephant every material borrows: x is forward
export const elephantParts = (up = false) => {
  const leg = (x, z) => S.cap([x, 0.12, z], [x, 0.85, z], 0.2, 0.24);
  const ear = (z) => {
    const f = S.ell(0.52, 1.36, z * 0.4, 0.3, 0.42, 0.07, 0.15, z > 0 ? -0.5 : 0.5);
    f.k = 0.05;
    return f;
  };
  const trunk = up
    ? [
        [1.0, 1.42, 0],
        [1.24, 1.32, 0],
        [1.4, 1.48, 0],
        [1.42, 1.76, 0],
        [1.3, 1.98, 0],
        [1.38, 2.12, 0],
      ]
    : [
        [1.0, 1.34, 0],
        [1.22, 1.12, 0],
        [1.28, 0.78, 0],
        [1.27, 0.44, 0],
        [1.38, 0.24, 0],
        [1.54, 0.3, 0],
      ];
  const tusk = (z) => {
    const f = S.cap([up ? 0.9 : 1.05, up ? 1.32 : 1.1, z * 0.16], [up ? 1.3 : 1.38, up ? 1.12 : 1.0, z * 0.2], 0.055, 0.025);
    f.k = 0.02;
    return f;
  };
  const tail = S.chain(
    [
      [-0.92, 1.3, 0],
      [-1.06, 1.05, 0],
      [-1.04, 0.72, 0],
    ],
    (t) => 0.05 - t * 0.012,
  );
  return [
    S.ell(-0.12, 1.2, 0, 0.88, 0.58, 0.5),
    S.ell(0.72, 1.45, 0, 0.42, 0.42, 0.36),
    S.ell(0.68, 1.72, 0.12, 0.2, 0.17, 0.15),
    S.ell(0.68, 1.72, -0.12, 0.2, 0.17, 0.15),
    leg(-0.6, 0.25),
    leg(-0.6, -0.25),
    leg(0.4, 0.25),
    leg(0.4, -0.25),
    ear(1),
    ear(-1),
    ...S.chain(trunk, (t) => 0.19 - t * 0.1),
    tusk(1),
    tusk(-1),
    ...tail,
  ];
};
export const elephantBlob = (m, { up, paint: p, bump, step = 0.026 } = {}) =>
  blob(elephantParts(up), m, { k: 0.12, lo: [-1.25, -0.12, -0.8], hi: [1.75, 2.35, 0.8], step, paint: p, bump });
const eyes = (m = mat({ color: "#111", roughness: 0.15 })) => group(ball(0.035, m, 0.98, 1.52, 0.27), ball(0.035, m, 0.98, 1.52, -0.27));
// Where a howdah cloth lies over its back, with a patterned edge
const saddle = (cs, ground) => (x, y, z, nx, ny) => {
  const [a, b, c, d] = cs;
  const inn = min(0.42 - abs(x + 0.14), y - 0.98);
  const head = hypot(x - 0.78, y - 1.72);
  if (y < 0.1) return a;
  if (inn > 0) {
    if (inn < 0.045) return d;
    if (inn < 0.1) return a;
    if (inn < 0.125) return d;
    const s = Math.atan2(z, y - 1.1);
    const u = ((x + 0.14) * 7) % 1,
      v = (s * 4) % 1,
      r = hypot((((u % 1) + 1) % 1) - 0.5, (((v % 1) + 1) % 1) - 0.5);
    return r < 0.16 ? d : r < 0.32 ? c : b;
  }
  if (head < 0.3 && x > 0.55 && y > 1.5) return head < 0.1 ? d : head < 0.17 ? a : head < 0.24 ? d : b;
  if (y < 0.34 && y > 0.18) return y > 0.3 || y < 0.22 ? d : b;
  return typeof ground === "function" ? ground(x, y, z) : ground;
};
const lampBowl = (m, r = 0.5) => {
  const g = lathe(
    [
      [0.001, 0],
      [r * 0.5, 0.03],
      [r * 0.92, 0.16],
      [r, 0.3, true],
      [r * 0.95, 0.31, true],
      [r * 0.86, 0.2],
      [r * 0.45, 0.09],
      [0.001, 0.07],
    ],
    m,
  );
  return g;
};
// Black metal with silver let into it
const bidri = (draw, w = 2048, h = 1024) => {
  const c = paint(w, h, (g) => {
    g.fillStyle = "#17171a";
    g.fillRect(0, 0, w, h);
    draw(g, w, h);
  });
  const mm = metalMaps(c, 0.36, 0.24);
  return mat({ map: texture(c), metalnessMap: mm, roughnessMap: mm, metalness: 1, roughness: 1 });
};
const inlayVine = (g, y0, y1, n, w = 2048) => {
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n,
      h = y1 - y0,
      m = (y0 + y1) / 2;
    g.strokeStyle = SILVER;
    g.lineWidth = h * 0.018;
    g.beginPath();
    g.moveTo(x, y1 - h * 0.05);
    g.bezierCurveTo(x + h * 0.2, m + h * 0.2, x - h * 0.2, m - h * 0.1, x, y0 + h * 0.25);
    g.stroke();
    flower(g, x, y0 + h * 0.24, h * 0.17, { n: 7, c: SILVER, core: "#17171a" });
    flower(g, x + h * 0.15, m + h * 0.02, h * 0.1, { n: 6, c: SILVER, core: "#17171a" });
    flower(g, x - h * 0.15, m + h * 0.14, h * 0.1, { n: 6, c: SILVER, core: "#17171a" });
    for (const [a, b, r] of [
      [0.08, 0.28, 1],
      [-0.08, 0.18, -1],
      [0.05, -0.02, 1.2],
      [-0.05, 0.36, -1.2],
    ])
      leaf(g, x + a * h, m + b * h, h * 0.13, r, SILVER);
  }
};
const inlayBand = (g, w, y, h, n) => vine(g, 0, w, y, h, { stem: SILVER, c: SILVER, core: "#17171a", n });
const chain = (x, y0, y1, z, m, r = 0.055) => {
  const out = [];
  for (let y = y0, i = 0; y < y1; y += r * 1.55, i++)
    out.push(put(mesh(new THREE.TorusGeometry(r, r * 0.23, 12, 32), m), { x, y, z, ry: i % 2 ? PI / 2 : 0, s: [0.78, 1.15, 1] }));
  return out;
};
const candle = (x, y, z, h) =>
  group(
    rod(0.1, h, mat({ color: "#f4ead6", roughness: 0.5 }), { x, y: y + h / 2, z }),
    rod(0.008, 0.08, mat({ color: "#222" }), { x, y: y + h + 0.04, z }),
    flame(x, y + h + 0.05, z, 0.85),
  );
const petals = (n, spread, cs, seed = 1, y = 0.02) => {
  const r = rng(seed);
  return [...Array(n)].map(() =>
    put(mesh(new THREE.SphereGeometry(0.13, 20, 12), mat({ color: cs[(r() * cs.length) | 0], roughness: 0.6 })), {
      x: (r() - 0.5) * spread[0],
      y,
      z: 0.4 + (r() - 0.2) * spread[1],
      ry: r() * 6,
      rz: 0.12,
      s: [1, 0.16, 0.72],
    }),
  );
};
export const marigold = (c, c2) => {
  const g = [],
    a = mat({ color: c, roughness: 0.75 }),
    b = mat({ color: c2, roughness: 0.75 });
  for (let k = 0; k < 5; k++) {
    const n = 14 - k * 2;
    for (let i = 0; i < n; i++) {
      const t = (i * TAU) / n + k * 0.3,
        r = 0.2 - k * 0.042;
      g.push(
        put(mesh(new THREE.SphereGeometry(0.055, 14, 10), k % 2 ? a : b), {
          x: cos(t) * r,
          y: 0.03 + k * 0.03,
          z: sin(t) * r,
          ry: -t,
          rz: 0.5 + k * 0.18,
          s: [1, 0.42, 0.85],
        }),
      );
    }
  }
  return group(g);
};
export const jasmine = (s = 1) => {
  const w = mat({ color: "#fbfaf2", roughness: 0.6 }),
    g = [];
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    g.push(put(mesh(new THREE.SphereGeometry(0.1, 20, 12), w), { x: cos(a) * 0.1, y: 0.05, z: sin(a) * 0.1, ry: -a, rz: 0.25, s: [1.15, 0.22, 0.56] }));
  }
  g.push(ball(0.03, mat({ color: "#e8d27a" }), 0, 0.07, 0));
  return put(group(g), { s });
};

export default {
  // ---- wood
  H15: () => {
    const W = wood("sheesham", {}, 4),
      D = wood("sheesham", { rx: 0.8 }, 7);
    const jaal = (g, w, h) => {
      g.lineWidth = 16;
      g.strokeRect(28, 28, w - 56, h - 56);
      g.lineWidth = 7;
      g.strokeRect(62, 62, w - 124, h - 124);
      const n = Math.round(w / 210);
      for (let i = 0; i < n; i++) {
        const x = 62 + ((i + 0.5) * (w - 124)) / n;
        if (h > 500) return mandalaW(g, w, h);
        flower(g, x, h / 2, min(90, h * 0.3), { n: 8, c: "#fff", c2: "#777", core: "#fff" });
        if (i) {
          const q = x - (w - 124) / n / 2;
          leaf(g, q, h / 2 + 50, 84, 0, "#fff", "#555");
          leaf(g, q, h / 2 + 50, 60, 0.9, "#ddd");
          leaf(g, q, h / 2 + 50, 60, -0.9, "#ddd");
        }
      }
    };
    const mandalaW = (g, w, h) => {
      mandala(g, w / 2, h / 2, h * 0.36, ["#fff", "#666", "#ddd"], 12);
      for (const s of [-1, 1])
        for (const t of [-1, 1]) {
          paisley(g, w / 2 + s * w * 0.35, h / 2 + t * h * 0.2, 76, { c: "#fff", inner: "#555", dotc: "#fff", flip: s, rot: t > 0 ? PI : 0 });
        }
      for (const s of [-1, 1]) flower(g, w / 2 + s * w * 0.35, h / 2, 40, { n: 6, c: "#ddd", core: "#fff" });
    };
    return scene(
      put(
        group(
          box(2.6, 0.95, 1.8, W, {}, 0.03),
          box(2.72, 0.34, 1.92, D, { y: 0.97 }, 0.04),
          carved(jaal, W, { w: 2.44, h: 0.78, depth: 0.05, at: { y: 0.5, z: 0.9 } }),
          carved(jaal, W, { w: 1.7, h: 0.78, depth: 0.05, at: { y: 0.5, x: 1.3, ry: PI / 2 } }),
          carved(jaal, D, { w: 2.5, h: 1.7, depth: 0.06, at: { y: 1.31, rx: -PI / 2 } }),
          box(0.24, 0.3, 0.05, brass(), { y: 0.82, z: 0.93 }, 0.02),
          ring(0.07, 0.018, brass(), { y: 0.84, z: 1.0 }),
        ),
        { ry: -0.5 },
      ),
      { bg: "#dcd3c2", from: [0, 3.5, 6.6], look: [0, 0.62, 0], fov: 29 },
    );
  },
  H08: () =>
    scene(
      put(
        group(
          elephantBlob(mat({ color: "#fff", roughness: 0.3 }), { paint: saddle(["#c8372d", "#1f7a6d", "#f2b632", "#fff3d8"], "#2f5fa8") }),
          eyes(mat({ color: "#fff", roughness: 0.2 })),
          rod(0.98, 0.13, lacquer("#c8372d"), { x: -0.1, y: 1.93 }),
          rod(0.46, 0.2, lacquer("#f2b632"), { x: -0.12, y: 1.78 }),
          ring(0.97, 0.05, lacquer("#f2b632"), { x: -0.1, y: 1.99, rx: PI / 2 }),
          put(
            mesh(
              new THREE.CircleGeometry(0.95, 96),
              glazed(
                paint(1024, 1024, (g) => {
                  g.fillStyle = "#c8372d";
                  g.fillRect(0, 0, 1024, 1024);
                  mandala(g, 512, 512, 420, ["#f2b632", "#1f7a6d", "#fff3d8"], 16);
                  for (let i = 0; i < 40; i++) dot(g, 512 + cos((i * TAU) / 40) * 462, 512 + sin((i * TAU) / 40) * 462, 14, "#fff3d8");
                }),
              ),
            ),
            { x: -0.1, y: 2.0, rx: -PI / 2 },
          ),
        ),
        { ry: -0.55, x: -0.05 },
      ),
      { bg: "#ead7bb", from: [0, 3.1, 7.4], look: [0.05, 1.02, 0], fov: 27 },
    ),
  H26: () =>
    scene(
      put(
        group(
          elephantBlob(wood("mango", { roughness: 0.42 }, 5), {
            up: true,
            step: 0.022,
            bump: (x, y, z) => {
              const inn = min(0.42 - abs(x + 0.14), y - 0.98);
              if (inn > 0) {
                const s = Math.atan2(z, y - 1.1);
                return inn < 0.05 ? 0.028 : 0.012 * (sin(x * 38) * sin(s * 16) > 0.1 ? 1.7 : 0.4);
              }
              return x > 1.08 && y > 1.15 ? 0.006 * sin((y + x) * 60) : 0;
            },
          }),
          eyes(),
          box(3.0, 0.16, 1.35, wood("sheesham", {}, 3), { x: 0.05, y: -0.12 }, 0.05),
        ),
        { ry: -0.5, y: 0.1, x: -0.1 },
      ),
      { bg: "#d3dbd3", from: [0, 2.4, 7.6], look: [0, 1.08, 0], fov: 28 },
    ),
  N01: () => {
    const st = (x, h) => {
      const s = h / 1.9;
      return put(
        group(
          lathe(
            [
              [0.001, 0],
              [0.5, 0, true],
              [0.52, 0.07],
              [0.46, 0.13],
              [0.26, 0.2],
              [0.13, 0.32, true],
              [0.2, 0.42],
              [0.24, 0.54],
              [0.12, 0.7, true],
              [0.17, 0.75],
              [0.1, 0.8, true],
              [0.1, 0.9],
              [0.17, 1.1],
              [0.19, 1.28],
              [0.1, 1.5, true],
              [0.17, 1.56],
              [0.1, 1.62, true],
              [0.16, 1.7],
              [0.3, 1.82],
              [0.32, 1.9, true],
              [0.001, 1.9],
            ].map(([r, y, k]) => [r, y * s, k]),
            wood("sheesham", { ry: 0.6 }, 6),
          ),
          candle(0, h, 0, 0.7),
        ),
        { x },
      );
    };
    return scene(group(st(-0.55, 1.9), put(st(0.62, 1.4), { x: 0.62, z: 0.35 })), {
      bg: "#d9c6ad",
      from: [0, 2.3, 8.4],
      look: [0, 1.38, 0],
      fov: 24,
      key: 6.5,
    });
  },
  N02: () => {
    const P = wood("sheesham", {}, 8);
    const jaali = (g) => {
      g.fillRect(150, 90, 700, 820);
      g.globalCompositeOperation = "destination-out";
      for (let y = 0; y < 5; y++)
        for (let x = 0; x < 4; x++) {
          const X = 246 + x * 169,
            Y = 176 + y * 162;
          for (let a = 0; a < 4; a++) {
            g.save();
            g.translate(X, Y);
            g.rotate((a * PI) / 2 + PI / 4);
            g.translate(0, -12);
            petal(g, 72, 32, "#000");
            g.restore();
          }
        }
      for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) dot(g, 330 + x * 169, 257 + y * 162, 15, "#000");
      g.globalCompositeOperation = "source-over";
    };
    const side = (ry, x, z) => cutout(jaali, P, { scale: 2, thick: 0.05, round: 8, back: true, cells: 460, at: { x, y: 1.1, z, ry } });
    return scene(
      put(
        group(
          side(0, 0, 0.68),
          side(0, 0, -0.68),
          side(PI / 2, 0.68, 0),
          side(PI / 2, -0.68, 0),
          box(1.62, 0.16, 1.62, P, { y: 0.12 }, 0.04),
          box(1.62, 0.14, 1.62, P, { y: 1.92 }, 0.04),
          box(1.2, 0.12, 1.2, P, { y: 2.05 }, 0.04),
          ...[
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ].map(([a, b]) => ball(0.13, P, a * 0.62, 0.1, b * 0.62)),
          ring(0.2, 0.03, oldBrass(), { y: 2.36 }),
          ball(0.42, mat({ color: "#000", emissive: "#ffac4a", emissiveIntensity: 4 }), 0, 1.05, 0, [1, 1.6, 1]),
        ),
        { ry: 0.55 },
      ),
      { bg: "#c9b8a2", from: [0, 2.5, 8.2], look: [0, 1.24, 0], fov: 26, key: 4.2, fill: 0.7 },
    );
  },
  N13: () => {
    const W = wood("teak", {}, 9);
    const block = (draw, w, h, at) =>
      put(
        group(
          put(box(w, 0.5, h, W, {}, 0.03), { rx: PI / 2, y: h / 2, z: -0.5 }),
          carved(draw, wood("dark", { roughness: 0.6 }, 5), { w: w * 0.97, h: h * 0.97, depth: 0.12, blur: 1.1, at: { y: h / 2, z: 0.005 } }),
        ),
        at,
      );
    const pr = cloth(
      paint(2048, 2048, (g) => {
        g.fillStyle = "#f0e6d2";
        g.fillRect(0, 0, 2048, 2048);
        scatter(2048, 2048, 170, 150, (x, y, r) =>
          r % 2
            ? paisley(g, x, y, 52, { c: "#9c2f22", inner: "#f0e6d2", dotc: "#9c2f22" })
            : flower(g, x, y, 46, { n: 8, c: "#26437f", c2: "#f0e6d2", core: "#26437f" }),
        );
        weave(g, 2048, 2048, 10);
      }),
    );
    return scene(
      group(
        plate(9, 9, pr, { y: 0.012, rx: -PI / 2, rz: 0.2 }),
        block(
          (g, w, h) => {
            paisley(g, 500, h * 0.55, h * 0.42, { c: "#fff", inner: "#000", dotc: "#fff" });
            paisley(g, 500, h * 0.55, h * 0.24, { c: "#fff", inner: "#000" });
            g.lineWidth = 16;
            g.strokeRect(26, 26, w - 52, h - 52);
          },
          1.5,
          1.8,
          { x: -0.95, z: 0.1, ry: 0.3, rx: -0.1 },
        ),
        block(
          (g, w, h) => {
            flower(g, 500, h / 2, 410, { n: 8, c: "#fff", c2: "#000", core: "#fff" });
            for (let i = 0; i < 8; i++) dot(g, 500 + cos((i * TAU) / 8 + 0.39) * 400, h / 2 + sin((i * TAU) / 8 + 0.39) * 400, 34, "#fff");
          },
          1.25,
          1.25,
          { x: 0.75, z: 0.55, ry: -0.3, rx: -0.12 },
        ),
        put(
          group(
            box(1.7, 0.42, 0.62, W, {}, 0.04),
            tube(
              [
                [-0.5, 0.4, 0],
                [-0.42, 0.72, 0],
                [0, 0.82, 0],
                [0.42, 0.72, 0],
                [0.5, 0.4, 0],
              ],
              0.1,
              W,
            ),
          ),
          { x: 0.25, z: 1.85, ry: 0.15 },
        ),
      ),
      { bg: "#ddd2be", from: [0, 3.6, 7.6], look: [0, 0.62, 0.35], fov: 28 },
    );
  },
  N14: () => {
    const W = wood("sheesham", {}, 11);
    const leafP = (g) => {
      g.beginPath();
      g.roundRect(170, 60, 660, 880, 26);
      g.fill();
      g.globalCompositeOperation = "destination-out";
      g.beginPath();
      g.moveTo(330, 940);
      g.quadraticCurveTo(350, 780, 500, 700);
      g.quadraticCurveTo(650, 780, 670, 940);
      g.fill();
      g.globalCompositeOperation = "source-over";
    };
    const pan = (s) => put(cutout(leafP, W, { scale: 2.9, thick: 0.06, round: 10, back: true }), { rx: s * 0.72, y: 1.0, z: 0 });
    const deco = (s) =>
      put(
        group(
          carved(
            (g, w, h) => {
              mandala(g, w / 2, h / 2, 330, ["#fff", "#666", "#ddd"], 12);
              g.lineWidth = 14;
              g.strokeRect(22, 22, w - 44, h - 44);
            },
            W,
            { w: 1.6, h: 0.95, depth: 0.05, at: { y: 0.66, z: s > 0 ? 0.06 : 0.06 } },
          ),
        ),
        { rx: s * 0.72, y: 1.0 },
      );
    const pages = (s) =>
      put(box(1.45, 0.09, 0.98, mat({ color: "#f6efdf", roughness: 0.8 }), {}, 0.03), { rx: s > 0 ? 0.72 - PI / 2 + PI : -0.72 + PI / 2, y: 1.4, z: s * 0.42 });
    const bk = (s) =>
      put(
        group(
          box(1.56, 0.03, 1.02, C.mat({ color: "#7c1d20", roughness: 0.5 }), { y: -0.03 }, 0.01),
          box(1.46, 0.09, 0.95, mat({ color: "#f6efdf", roughness: 0.85 }), {}, 0.03),
          ...[...Array(8)].map((_, i) => box(1.05 - (i % 3) * 0.12, 0.004, 0.018, mat({ color: "#6b5a48" }), { y: 0.092, z: -0.36 + i * 0.1 }, 0.001)),
        ),
        { rx: s * 0.86, y: 1.56, z: s * 0.42 },
      );
    return scene(put(group(pan(1), pan(-1), deco(-1), bk(1), bk(-1)), { ry: -0.55 }), { bg: "#e2d6c3", from: [0, 3.3, 7.3], look: [0, 0.98, 0], fov: 28 });
  },
  N15: () => {
    const W = wood("pale", {}, 3),
      D = wood("sheesham", {}, 5);
    const pin = lathe(
      [
        [0.001, -1.5],
        [0.07, -1.48],
        [0.1, -1.36],
        [0.06, -1.2, true],
        [0.1, -1.14],
        [0.19, -1.0],
        [0.22, 0],
        [0.19, 1.0],
        [0.1, 1.14],
        [0.06, 1.2, true],
        [0.1, 1.36],
        [0.07, 1.48],
        [0.001, 1.5],
      ],
      D,
    );
    return scene(
      group(
        ...[0, 1, 2].map((i) => ball(0.13, D, cos(i * 2.1) * 0.95, 0.1, sin(i * 2.1) * 0.95)),
        lathe(
          [
            [0.001, 0.2],
            [1.36, 0.2, true],
            [1.42, 0.27],
            [1.36, 0.36, true],
            [1.2, 0.365],
            [1.18, 0.35, true],
            [0.001, 0.35],
          ],
          W,
        ),
        ring(1.28, 0.022, D, { y: 0.365, rx: PI / 2 }),
        put(mesh(new THREE.CircleGeometry(1.17, 96), W), { y: 0.352, rx: -PI / 2 }),
        put(
          lathe(
            [
              [0.001, 0],
              [0.8, 0],
              [0.86, 0.015],
              [0.8, 0.03],
              [0.001, 0.035],
            ],
            mat({
              map: texture(
                paint(512, 512, (g) => {
                  g.fillStyle = "#ecd7ae";
                  g.fillRect(0, 0, 512, 512);
                  const r = rng(4);
                  for (let i = 0; i < 90; i++) {
                    g.globalAlpha = 0.35;
                    dot(g, r() * 512, r() * 512, 3 + r() * 13, "#b97f3f");
                  }
                  g.globalAlpha = 1;
                }),
              ),
              roughness: 0.9,
            }),
          ),
          { x: -0.18, y: 0.36, z: -0.12 },
        ),
        put(pin, { rz: PI / 2 - 0.02, ry: 0.42, x: 0.25, y: 0.6, z: 0.62 }),
      ),
      { bg: "#c8d3cb", from: [0, 4.4, 6.4], look: [0, 0.32, 0.1], fov: 28 },
    );
  },
  N16: () =>
    scene(
      group(
        box(3.3, 3.3, 0.2, wood("sheesham", {}, 12), { y: -1.65, z: 0.1 }, 0.05),
        carved(
          (g) => {
            mandala(g, 500, 500, 400, ["#fff", "#555", "#ccc"], 16);
            mandala(g, 500, 500, 210, ["#fff", "#444", "#ddd"], 12);
            for (const [x, y, r] of [
              [110, 110, 2.35],
              [890, 110, -2.35],
              [890, 890, -0.78],
              [110, 890, 0.78],
            ]) {
              for (const d of [-0.5, 0, 0.5]) leaf(g, x, y, 165, r + d, "#fff", "#444");
              dot(g, x, y, 34, "#fff");
            }
            g.lineWidth = 26;
            g.strokeRect(20, 20, 960, 960);
            g.lineWidth = 8;
            for (let i = 0; i < 48; i++) dot(g, 500 + cos((i * TAU) / 48) * 432, 500 + sin((i * TAU) / 48) * 432, 11, "#fff");
          },
          wood("mango", {}, 6),
          { w: 3.05, h: 3.05, depth: 0.17, n: 640, at: { z: 0.2 } },
        ),
      ),
      { bg: "#cfd8d4", table: false, from: [-1.5, 0.5, 9], look: [0, 0, 0], fov: 26, key: 10 },
    ),
  N17: () => {
    const kinds = ["sheesham", "pale", "teak", "mango"];
    const spice = ["#d99a22", "#a8321e", "#6d7b3a", "#5b3420"];
    const spoon = (i) => {
      const f = S.ell(0, 0.13, 0, 0.36, 0.17, 0.44),
        d = S.ell(0, 0.26, 0, 0.29, 0.17, 0.37);
      const h = S.chain(
        [
          [0, 0.17, 0.3],
          [0, 0.2, 0.9],
          [0, 0.15, 1.7],
          [0, 0.14, 2.0],
        ],
        (t) => 0.075 + (t > 0.7 ? 0.035 : 0),
      );
      return put(
        group(
          blob([f, ...h], wood(kinds[i], {}, i + 3), { k: 0.1, lo: [-0.5, -0.1, -0.6], hi: [0.5, 0.5, 2.25], step: 0.02, cut: [d] }),
          put(ball(0.28, mat({ color: spice[i], roughness: 1 }), 0, 0.17, 0), { y: 0.17, s: [0.95, 0.3, 1.25] }),
        ),
        { x: (i - 1.5) * 0.92, ry: (i - 1.5) * -0.13, z: -1.0 + abs(i - 1.5) * 0.14 },
      );
    };
    return scene(group([0, 1, 2, 3].map(spoon)), { bg: "#e6dccb", from: [0, 5.6, 4.6], look: [0, 0, 0.05], fov: 29 });
  },
  // ---- fragrance
  H13: () => {
    const W = wood("sheesham", {}, 14);
    return scene(
      put(
        group(
          put(
            cutout(
              (g) => {
                g.beginPath();
                g.moveTo(40, 500);
                g.quadraticCurveTo(110, 418, 260, 420);
                g.lineTo(820, 420);
                g.quadraticCurveTo(930, 430, 960, 500);
                g.quadraticCurveTo(930, 570, 820, 580);
                g.lineTo(260, 580);
                g.quadraticCurveTo(110, 582, 40, 500);
                g.fill();
              },
              W,
              { scale: 4.4, thick: 0.17, round: 34, relief: (u, v, d) => -0.1 * smooth(38, 70, d) },
            ),
            { rx: -PI / 2, y: 0.02 },
          ),
          ...[-1.1, -0.45, 0.2, 0.85].map((x) => put(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 40), brass()), { x, y: 0.17 })),
          ...[-1.1, -0.45, 0.2, 0.85].map((x) => put(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 6), oldBrass()), { x, y: 0.175 })),
          ball(0.13, brass(), -1.72, 0.15, 0),
          rod(0.05, 0.12, brass(), { x: -1.72, y: 0.28 }),
          tube(
            [
              [-1.72, 0.28, 0],
              [-0.4, 0.95, 0],
              [1.15, 1.72, 0],
            ],
            0.022,
            mat({ color: "#5a4030", roughness: 1 }),
          ),
          ball(0.03, mat({ color: "#000", emissive: "#ff5a1e", emissiveIntensity: 8 }), 1.16, 1.725, 0),
          ball(0.05, mat({ color: "#b9b4ac", roughness: 1 }), 0.5, 0.12, 0.03, [2, 0.5, 1]),
        ),
        { ry: -0.28, x: 0.05, s: 0.86 },
      ),
      { bg: "#cdd5cf", from: [0, 2.7, 7.4], look: [0, 0.6, 0], fov: 32 },
    );
  },
  N03: () => {
    const st = mat({ color: "#a87646", roughness: 1 }),
      bm = mat({ color: "#d8b06a", roughness: 0.8 }),
      r = rng(5);
    const sticks = [...Array(34)].map((_, i) => {
      const a = (r() - 0.5) * 0.75,
        b = (r() - 0.5) * 0.4,
        x0 = (r() - 0.5) * 0.34,
        z0 = (r() - 0.5) * 0.34;
      const p = (t) => [x0 + sin(a) * t, 0.12 + t, z0 + sin(b) * t];
      return group(tube([p(0), p(1.0)], 0.014, bm, { seg: 2 }), tube([p(0.95), p(2.75 + r() * 0.12)], 0.031, st, { seg: 2 }));
    });
    const chips = [...Array(12)].map((_, i) =>
      box(
        0.32 + r() * 0.2,
        0.1,
        0.15,
        wood("pale", {}, 4),
        { x: -1.4 + r() * 2.9, y: 0.02 + (i % 3) * 0.02, z: 0.75 + r() * 0.8, ry: r() * 3, rz: r() * 0.16 },
        0.02,
      ),
    );
    return scene(
      group(
        sticks,
        lathe(
          [
            [0.001, 0.02],
            [0.42, 0.02, true],
            [0.5, 0.1],
            [0.36, 0.3],
            [0.42, 0.62],
            [0.5, 0.86, true],
            [0.46, 0.86, true],
            [0.36, 0.5],
            [0.001, 0.12],
          ],
          brass(),
        ),
        chips,
        C.put(marigold("#e98a1f", "#f4ab2f"), { x: 1.25, z: 0.5, s: 1.2 }),
      ),
      { bg: "#e7d3b5", from: [0, 2.3, 8.2], look: [0, 1.32, 0], fov: 27 },
    );
  },
  N04: () => {
    const body = lathe(
      [
        [0.001, 0.02],
        [0.62, 0.02, true],
        [0.8, 0.22, true],
        [0.8, 1.02, true],
        [0.42, 1.34, true],
        [0.24, 1.42, true],
        [0.24, 1.6, true],
        [0.3, 1.64],
      ],
      glass("#f7dfe2", { opacity: 0.42 }),
      { seg: 10, fine: 1 },
    );
    body.traverse?.((o) => {
      if (o.geometry) {
        o.geometry = o.geometry.toNonIndexed();
        o.geometry.computeVertexNormals();
      }
    });
    const oil = lathe(
      [
        [0.001, 0.12],
        [0.55, 0.12, true],
        [0.69, 0.27, true],
        [0.69, 0.92, true],
        [0.001, 0.92],
      ],
      mat({ color: "#d9546e", roughness: 0.15, transparent: false }),
      { seg: 10, fine: 1 },
    );
    return scene(
      group(
        put(
          group(
            body,
            oil,
            lathe(
              [
                [0.27, 1.56, true],
                [0.33, 1.6],
                [0.33, 1.74, true],
                [0.2, 1.78],
                [0.12, 1.86],
                [0.26, 2.04],
                [0.24, 2.24],
                [0.08, 2.4],
                [0.04, 2.52],
                [0.001, 2.56],
              ],
              brass(),
            ),
          ),
          { ry: 0.3 },
        ),
        petals(16, [4.0, 2.0], ["#d94a66", "#e87b90", "#c4324f"], 7),
      ),
      { bg: "#ecd5cf", from: [0, 2.2, 7.6], look: [0, 1.14, 0], fov: 26 },
    );
  },
  N05: () => {
    const cone = (x, z, s = 1, c = "#5a3b26") =>
      put(
        lathe(
          [
            [0.001, 0],
            [0.27, 0, true],
            [0.24, 0.12],
            [0.1, 0.56],
            [0.03, 0.76],
            [0.001, 0.78],
          ],
          mat({ color: c, roughness: 1 }),
        ),
        { x, z, y: 0.17, s },
      );
    const r = rng(8);
    return scene(
      group(
        lathe(
          [
            [0.001, 0.05],
            [1.3, 0.05],
            [1.6, 0.14],
            [1.66, 0.22, true],
            [1.6, 0.23, true],
            [1.3, 0.13],
            [0.001, 0.12],
          ],
          brass(),
        ),
        ring(1.63, 0.035, brass(), { y: 0.22, rx: PI / 2 }),
        cone(0, 0, 1.15),
        cone(-0.72, 0.25, 1, "#7a4a2b"),
        cone(0.72, 0.18, 1, "#4a2f20"),
        cone(-0.3, 0.78, 0.95, "#4a2f20"),
        cone(0.45, 0.82, 0.98, "#7a4a2b"),
        cone(-0.42, -0.62, 1),
        cone(0.45, -0.6, 1, "#7a4a2b"),
        ball(0.035, mat({ color: "#000", emissive: "#ff5a1e", emissiveIntensity: 9 }), 0, 1.07, 0),
        [...Array(20)].map(() =>
          ball(
            0.05 + r() * 0.06,
            mat({ color: ["#e4b768", "#d79a48", "#f0d79c"][(r() * 3) | 0], roughness: 0.35 }),
            (r() - 0.5) * 4.2,
            0.05,
            1.55 + r() * 0.7,
            [1, 0.8, 1.1],
          ),
        ),
      ),
      { bg: "#d5cbbd", from: [0, 3.4, 6.6], look: [0, 0.42, 0.25], fov: 30 },
    );
  },
  N06: () => {
    const bot = (at) =>
      put(
        group(
          lathe(
            [
              [0.001, 0],
              [0.3, 0, true],
              [0.33, 0.05],
              [0.33, 1.3],
              [0.27, 1.42, true],
              [0.24, 1.44],
            ],
            glass("#eef6e6", { opacity: 0.4 }),
          ),
          lathe(
            [
              [0.001, 0.06],
              [0.27, 0.06, true],
              [0.27, 1.12, true],
              [0.001, 1.12],
            ],
            mat({ color: "#e6c04f", roughness: 0.12 }),
          ),
          lathe(
            [
              [0.29, 1.4, true],
              [0.31, 1.42],
              [0.31, 2.1],
              [0.27, 2.16, true],
              [0.001, 2.17],
            ],
            brass({ roughness: 0.2 }),
          ),
          ring(0.315, 0.012, brass(), { y: 1.52, rx: PI / 2 }),
        ),
        at,
      );
    return scene(
      group(
        bot({ x: -0.35 }),
        bot({ x: 0.95, y: 0.33, z: 0.55, rz: PI / 2, ry: -0.35 }),
        ...[
          [-1.35, 0.6, 1.5],
          [-0.95, 1.15, 1.25],
          [0.05, 1.25, 1.5],
          [1.55, 1.35, 1.3],
          [-1.6, -0.2, 1.2],
          [0.7, 1.65, 1.1],
          [-0.4, 1.7, 1.2],
        ].map(([x, z, s], i) => put(jasmine(), { x, z, y: 0, s, ry: i })),
      ),
      { bg: "#cfdccb", from: [0, 2.5, 7.2], look: [0, 0.92, 0.2], fov: 27 },
    );
  },
  // ---- bidri
  N07: () =>
    scene(
      put(
        lathe(
          [
            [0.001, 0],
            [0.42, 0, true],
            [0.46, 0.06],
            [0.36, 0.2],
            [0.62, 0.6],
            [0.82, 1.1],
            [0.74, 1.62],
            [0.4, 2.02],
            [0.27, 2.3],
            [0.3, 2.52],
            [0.46, 2.7, true],
            [0.42, 2.7, true],
            [0.24, 2.4],
          ]
            .filter((p, i) => i !== 1)
            .map(([r, y]) => [r, y]),
          bidri((g, w, h) => {
            for (const [y, t] of [
              [118, 8],
              [138, 4],
              [610, 4],
              [630, 8],
              [840, 8],
              [900, 5],
            ]) {
              g.fillStyle = SILVER;
              g.fillRect(0, h - y, w, t);
            }
            beads(g, 16, w, h - 100, 32, 7, SILVER);
            inlayVine(g, h - 600, h - 150, 7, w);
            for (let x = 0; x < w; x += 128) {
              leaf(g, x + 64, h - 650, 120, 0, SILVER);
              leaf(g, x, h - 650, 70, 0, SILVER);
            }
            beads(g, 16, w, h - 868, 32, 7, SILVER);
          }),
        ),
        { ry: PI },
      ),
      { bg: "#ddd6ca", from: [0, 2.1, 8.4], look: [0, 1.34, 0], fov: 24, key: 11 },
    ),
  N08: () =>
    scene(
      group(
        put(
          lathe(
            [
              [1.0, 0.03],
              [1.08, 0.1],
              [1.12, 0.45],
              [1.08, 0.78],
            ],
            bidri(
              (g, w, h) => {
                g.fillStyle = SILVER;
                g.fillRect(0, 34, w, 6);
                g.fillRect(0, h - 40, w, 6);
                inlayBand(g, w, h * 0.5, h * 0.6, 14);
              },
              2048,
              256,
            ),
          ),
          { ry: PI },
        ),
        ring(1.09, 0.03, silver(), { y: 0.8, rx: PI / 2 }),
        put(
          mesh(
            new THREE.SphereGeometry(1.1, 96, 48, 0, TAU, 0, PI / 2),
            bidri((g, w, h) => {
              g.fillStyle = SILVER;
              g.fillRect(0, h - 40, w, 10);
              inlayBand(g, w, h * 0.76, h * 0.36, 12);
              g.fillRect(0, h * 0.5, w, 10);
              for (let x = 0; x < w; x += 128) leaf(g, x + 64, h * 0.47, h * 0.24, 0, SILVER, "#17171a");
            }),
          ),
          { y: 0.82, s: [1, 0.42, 1] },
        ),
        lathe(
          [
            [0.16, 1.26],
            [0.08, 1.34],
            [0.15, 1.44],
            [0.13, 1.56],
            [0.001, 1.66],
          ],
          silver(),
        ),
        rod(0.95, 0.06, mat({ color: "#17171a", metalness: 0.6, roughness: 0.4 }), { y: 0.03 }),
      ),
      { bg: "#c9d0d3", from: [0, 2.8, 6.6], look: [0, 0.72, 0], fov: 26, key: 11 },
    ),
  N09: () => {
    const pat = (x, y, z) => {
      const u = x * 5.2,
        v = Math.atan2(z, y - 1.0) * 3.2;
      const inn = min(0.44 - abs(x + 0.14), y - 0.96);
      const f = (a) => ((a % 1) + 1) % 1;
      if (y < 0.12) return SILVER;
      if (inn > 0) {
        if (inn < 0.03 || (inn > 0.07 && inn < 0.09)) return SILVER;
        const r = hypot(f(u) - 0.5, f(v) - 0.5),
          a = Math.atan2(f(v) - 0.5, f(u) - 0.5);
        return r < 0.3 + 0.12 * cos(a * 6) && r > 0.1 ? SILVER : "#141417";
      }
      if (abs(y - 0.3) < 0.02 || abs(y - 0.4) < 0.014) return SILVER;
      if (hypot(x - 0.52, y - 1.36) < 0.24 && abs(z) > 0.36) {
        const r = hypot(x - 0.52, y - 1.36);
        return abs(r - 0.2) < 0.018 || r < 0.07 ? SILVER : "#141417";
      }
      if (x > 1.12 && y < 1.1 && f(y * 7) < 0.22) return SILVER;
      const r2 = hypot(f(x * 4.3) - 0.5, f(y * 4.3) - 0.5);
      return r2 < 0.12 ? SILVER : "#141417";
    };
    return scene(put(group(elephantBlob(mat({ color: "#fff", metalness: 0.9, roughness: 0.3 }), { paint: pat, step: 0.0165 })), { ry: -0.55, x: -0.1 }), {
      bg: "#d8cfc0",
      from: [0, 2.4, 7.4],
      look: [0, 0.98, 0],
      fov: 27,
      key: 12,
    });
  },
  N10: () =>
    scene(
      put(
        group(
          lathe(
            [
              [0.4, 0.02],
              [0.46, 0.08],
              [0.3, 0.24],
              [0.74, 0.66],
              [0.86, 1.1],
              [0.66, 1.5],
              [0.26, 1.82],
              [0.17, 2.2],
              [0.17, 2.7],
              [0.24, 2.92],
            ],
            bidri((g, w, h) => {
              const L = (y, t) => {
                g.fillStyle = SILVER;
                g.fillRect(0, h - y, w, t);
              };
              L(210, 10);
              L(236, 5);
              L(560, 5);
              L(582, 10);
              L(760, 7);
              L(960, 10);
              for (let r = 0; r < 3; r++)
                for (let x = 0; x < w; x += 128) {
                  const X = x + (r % 2) * 64 + 64,
                    Y = h - 300 - r * 98;
                  star(g, X, Y, 46, SILVER, 8, 0.52);
                  star(g, X, Y, 24, "#17171a", 8, 0.52);
                  dot(g, X, Y, 8, SILVER);
                  dot(g, X + 64, Y, 7, SILVER);
                }
              for (let x = 0; x < w; x += 128) {
                leaf(g, x + 64, h - 600, 130, 0, SILVER, "#17171a");
              }
              for (let y = 780; y < 950; y += 30) for (let x = 0; x < w; x += 64) dot(g, x + ((y / 30) % 2) * 32, h - y, 7, SILVER);
            }),
          ),
          lathe(
            [
              [0.26, 2.9, true],
              [0.28, 2.96],
              [0.2, 3.02],
              [0.1, 3.08],
              [0.13, 3.2],
              [0.06, 3.32],
              [0.001, 3.38],
            ],
            silver(),
          ),
        ),
        { ry: PI, s: 0.86 },
      ),
      { bg: "#d3c9c3", from: [0, 2.2, 8.6], look: [0, 1.44, 0], fov: 24, key: 11 },
    ),
  N11: () =>
    scene(
      put(
        group(
          put(
            mesh(
              new THREE.CircleGeometry(1.42, 128),
              bidri(
                (g) => {
                  g.scale(2, 2);
                  for (let i = 0; i < 16; i++) {
                    g.save();
                    g.translate(512, 512);
                    g.rotate((i * TAU) / 16);
                    g.translate(0, -330);
                    petal(g, 150, 46, SILVER);
                    petal(g, 116, 28, "#17171a");
                    petal(g, 74, 12, SILVER);
                    g.restore();
                  }
                  arcs(g, 512, 512, 320, SILVER, 7);
                  arcs(g, 512, 512, 304, SILVER, 3);
                  for (let i = 0; i < 8; i++) {
                    g.save();
                    g.translate(512, 512);
                    g.rotate((i * TAU) / 8);
                    g.translate(0, -60);
                    petal(g, 220, 64, SILVER);
                    petal(g, 186, 44, "#17171a");
                    petal(g, 130, 22, SILVER);
                    g.restore();
                  }
                  for (let i = 0; i < 8; i++) {
                    const a = ((i + 0.5) * TAU) / 8;
                    flower(g, 512 + sin(a) * 235, 512 - cos(a) * 235, 38, { n: 6, c: SILVER, core: "#17171a" });
                  }
                  flower(g, 512, 512, 76, { n: 12, c: SILVER, c2: "#17171a", core: SILVER });
                  arcs(g, 512, 512, 494, SILVER, 9);
                },
                2048,
                2048,
              ),
            ),
            { z: 0.02 },
          ),
          ring(1.45, 0.075, mat({ color: "#1b1b1f", metalness: 0.8, roughness: 0.32 })),
          ring(1.37, 0.016, silver(), { z: 0.05 }),
        ),
        { y: 1.56, rx: -0.2, ry: 0.16 },
      ),
      { bg: "#ded2c2", from: [0, 2.0, 8], look: [0, 1.42, 0], fov: 25, key: 11 },
    ),
  // ---- metal
  H02: () => {
    const b = brass();
    return scene(
      group(
        lathe(
          [
            [0.001, 0],
            [0.78, 0, true],
            [0.82, 0.07],
            [0.74, 0.14],
            [0.4, 0.24],
            [0.24, 0.42, true],
            [0.32, 0.5],
            [0.24, 0.58, true],
            [0.3, 0.72],
            [0.62, 0.9],
            [0.86, 1.14],
            [0.9, 1.26, true],
            [0.84, 1.26, true],
            [0.7, 1.12],
            [0.001, 1.02],
          ],
          b,
        ),
        ring(0.88, 0.03, b, { y: 1.26, rx: PI / 2 }),
        ...[...Array(20)].map((_, i) => put(ball(0.045, b), { x: cos((i * TAU) / 20) * 0.76, y: 1.0, z: sin((i * TAU) / 20) * 0.76 })),
        lathe(
          [
            [0.001, 1.1],
            [0.8, 1.1],
          ],
          mat({ color: "#e2b64a", roughness: 0.06 }),
        ),
        lathe(
          [
            [0.16, 1.05],
            [0.13, 1.2],
            [0.1, 1.4, true],
            [0.05, 1.4],
          ],
          b,
        ),
        rod(0.035, 0.1, mat({ color: "#f3eadb" }), { y: 1.44 }),
        flame(0, 1.47, 0, 1.25),
        lathe(
          [
            [0.4, 1.2],
            [0.52, 1.5],
            [0.5, 1.95],
            [0.34, 2.4],
            [0.33, 2.62],
          ],
          glass("#fffdf8", { opacity: 0.2 }),
        ),
      ),
      { bg: "#d6bfa0", from: [0, 2.2, 8], look: [0, 1.28, 0], fov: 24, key: 6.5, fill: 0.85 },
    );
  },
  H04: () => {
    const b = brass({ roughness: 0.3 });
    const arch = (g) => {
      g.beginPath();
      g.moveTo(210, 900);
      g.lineTo(210, 480);
      g.bezierCurveTo(210, 250, 360, 230, 400, 150);
      g.quadraticCurveTo(500, 40, 600, 150);
      g.bezierCurveTo(640, 230, 790, 250, 790, 480);
      g.lineTo(790, 900);
      g.closePath();
      g.fill();
    };
    const lamp = (at) =>
      put(
        group(
          cutout(arch, b, { scale: 2.2, thick: 0.07, round: 22, back: true, at: { y: 1.42, z: -0.3 } }),
          carved(
            (g, w, h) => {
              g.lineWidth = 20;
              g.beginPath();
              g.moveTo(130, h - 20);
              g.lineTo(130, 420);
              g.bezierCurveTo(130, 190, 400, 220, 500, 70);
              g.bezierCurveTo(600, 220, 870, 190, 870, 420);
              g.lineTo(870, h - 20);
              g.stroke();
              dot(g, 500, 330, 66, "#fff");
              g.beginPath();
              g.moveTo(434, 290);
              g.lineTo(500, 150);
              g.lineTo(566, 290);
              g.fill();
              g.beginPath();
              g.ellipse(500, 520, 100, 140, 0, 0, TAU);
              g.fill();
              g.beginPath();
              g.ellipse(500, 690, 230, 74, 0, 0, TAU);
              g.fill();
              g.lineWidth = 42;
              for (const s of [-1, 1]) {
                g.beginPath();
                g.moveTo(500 + s * 86, 440);
                g.quadraticCurveTo(500 + s * 200, 500, 500 + s * 190, 380);
                g.stroke();
                dot(g, 500 + s * 190, 352, 30, "#fff");
                leaf(g, 500 + s * 285, 860, 130, s * 0.3, "#fff", "#444");
                leaf(g, 500 + s * 285, 560, 90, s * 0.4, "#ddd");
              }
              for (let i = 0; i < 9; i++) leaf(g, 260 + i * 60, 860, 90, 0, "#fff", "#666");
            },
            b,
            { w: 1.12, h: 1.25, depth: 0.17, at: { y: 1.2, z: -0.235 } },
          ),
          lathe(
            [
              [0.001, 0],
              [0.52, 0, true],
              [0.56, 0.07],
              [0.46, 0.13],
              [0.22, 0.24],
              [0.17, 0.36, true],
              [0.24, 0.42],
              [0.2, 0.5],
            ],
            b,
          ),
          put(
            lathe(
              [
                [0.001, 0.44],
                [0.3, 0.47],
                [0.6, 0.62],
                [0.68, 0.76, true],
                [0.64, 0.76, true],
                [0.5, 0.65],
                [0.001, 0.58],
              ],
              b,
              { ripple: (a) => 1 + 0.32 * Math.pow(max(0, cos(a - PI / 2)), 9) },
            ),
            { z: 0.12 },
          ),
          rod(0.02, 0.28, mat({ color: "#f3eadb" }), { y: 0.75, z: 0.82, rx: 1.1 }),
          flame(0, 0.8, 0.94, 0.75),
        ),
        at,
      );
    return scene(group(lamp({ x: -0.86, ry: 0.18 }), lamp({ x: 0.86, ry: -0.18, z: 0.1 })), {
      bg: "#e0cbb0",
      from: [0, 2.0, 8.4],
      look: [0, 1.16, 0],
      fov: 25,
      key: 8,
    });
  },
  H05: () => {
    const b = brass({ roughness: 0.3 });
    const P = [
      S.ell(0, 0.86, 0.08, 0.46, 0.48, 0.42),
      S.ell(0, 1.26, 0, 0.34, 0.26, 0.26),
      S.ell(0, 1.66, 0.06, 0.31, 0.3, 0.29),
      S.ell(0, 1.8, 0.16, 0.2, 0.16, 0.16),
    ];
    const arm = (s, pts, r = 0.085) =>
      S.chain(
        pts.map(([x, y, z]) => [s * x, y, z]),
        (t) => r - t * 0.02,
      );
    const legs = [-1, 1].flatMap((s) =>
      S.chain(
        [
          [s * 0.24, 0.56, 0.06],
          [s * 0.66, 0.5, 0.28],
          [s * 0.3, 0.46, 0.58],
          [s * -0.1, 0.46, 0.62],
        ],
        (t) => 0.17 - t * 0.06,
      ),
    );
    const ears = [-1, 1].map((s) => {
      const f = S.ell(s * 0.46, 1.66, 0, 0.27, 0.32, 0.055, s * -0.2, s * 0.35);
      f.k = 0.05;
      return f;
    });
    const trunk = S.chain(
      [
        [0, 1.6, 0.3],
        [0, 1.36, 0.44],
        [0.02, 1.12, 0.52],
        [0.14, 0.94, 0.56],
        [0.27, 0.98, 0.58],
        [0.27, 1.08, 0.58],
      ],
      (t) => 0.125 - t * 0.065,
    );
    const crown = [S.cap([0, 1.92, 0.02], [0, 2.18, 0], 0.22, 0.13), S.ell(0, 2.34, 0, 0.07, 0.1, 0.07)];
    const arms = [-1, 1].flatMap((s) => [
      ...arm(s, [
        [0.32, 1.3, 0],
        [0.62, 1.2, 0.02],
        [0.72, 1.5, 0.06],
      ]),
      ...arm(s, [
        [0.32, 1.22, 0.1],
        [0.56, 0.94, 0.24],
        [0.5, 0.94, 0.56],
      ]),
    ]);
    const tusks = [-1, 1].map((s) => {
      const f = S.cap([s * 0.13, 1.48, 0.34], [s * 0.2, 1.36, 0.5], 0.035, 0.018);
      f.k = 0.015;
      return f;
    });
    const body = blob([...P, ...legs, ...ears, ...trunk, ...crown, ...arms, ...tusks], b, {
      k: 0.06,
      lo: [-1.0, 0.2, -0.6],
      hi: [1.0, 2.6, 0.95],
      step: 0.0175,
      bump: (x, y, z) =>
        abs(x) < 0.3 && y > 1.93
          ? 0.012 * sin(y * 70) * smooth(0.3, 0.24, abs(x)) * smooth(1.93, 1.99, y)
          : hypot(x, y - 1.24) < 0.42 && abs(hypot(x, (y - 1.42) * 0.9) - 0.28) < 0.022 && z > 0.12 && y < 1.4
            ? 0.022
            : 0,
    });
    const row = (n, R, y, len, tilt, off = 0) =>
      [...Array(n)].map((_, i) => {
        const a = ((i + off) * TAU) / n;
        return put(group(put(ball(0.2, b), { z: 0, y: 0, rx: tilt, s: [0.92, len, 0.3] })), { x: sin(a) * R, z: cos(a) * R, y, ry: a });
      });
    return scene(
      group(
        lathe(
          [
            [0.001, 0],
            [1.0, 0, true],
            [1.05, 0.06],
            [0.98, 0.12],
            [0.9, 0.16, true],
            [0.8, 0.3],
            [0.86, 0.46],
            [0.001, 0.48],
          ],
          b,
        ),
        row(14, 0.88, 0.32, 1.25, 0.55),
        row(14, 0.8, 0.44, 1.1, 0.25, 0.5),
        body,
        ring(0.62, 0.028, b, { y: 1.72, z: -0.24 }),
        ...[...Array(18)].map((_, i) => ball(0.032, b, cos((i * TAU) / 18) * 0.69, 1.72 + sin((i * TAU) / 18) * 0.69, -0.24)),
        ball(0.075, b, 0.72, 1.6, 0.08),
        ball(0.075, b, -0.72, 1.6, 0.08),
        ball(0.1, b, -0.5, 1.03, 0.62),
        ...[-1, 1].map((s) => ball(0.024, mat({ color: "#2a1a08", roughness: 0.3 }), s * 0.13, 1.72, 0.335)),
      ),
      { bg: "#dcc7ab", from: [0, 2.0, 8.2], look: [0, 1.16, 0], fov: 23, key: 9 },
    );
  },
  H17: () => {
    const b = brass();
    return scene(
      put(
        group(
          lathe(
            [
              [1.0, 0, true],
              [1.04, 0.04],
              [1.0, 0.12],
              [0.82, 0.32],
              [0.66, 0.72],
              [0.58, 1.14],
              [0.42, 1.44],
              [0.16, 1.56],
              [0.001, 1.58],
            ],
            b,
          ),
          ring(0.92, 0.02, b, { y: 0.2, rx: PI / 2 }),
          ring(0.665, 0.02, b, { y: 0.72, rx: PI / 2 }),
          ring(0.6, 0.016, b, { y: 1.06, rx: PI / 2 }),
          ...[...Array(26)].map((_, i) => ball(0.038, b, cos((i * TAU) / 26) * 0.74, 0.5, sin((i * TAU) / 26) * 0.74)),
          rod(0.035, 0.5, oldBrass(), { y: 0.05 }),
          ball(0.16, oldBrass(), 0, -0.22, 0),
          lathe(
            [
              [0.14, 1.55],
              [0.1, 1.66],
              [0.17, 1.76],
              [0.08, 1.86],
            ],
            b,
          ),
          ring(0.14, 0.035, b, { y: 1.98 }),
          chain(0, 2.14, 5.2, 0, b, 0.105),
        ),
        { y: -1.35, z: 1.1 },
      ),
      { bg: "#cfc3b2", table: false, from: [0, -0.3, 8.6], look: [0, -0.1, 0.6], fov: 32 },
    );
  },
  N12: () => {
    const b = brass();
    const r = rng(6);
    return scene(
      group(
        ...[0, 1, 2, 3].map((i) => ball(0.17, b, cos((i * PI) / 2 + 0.78) * 0.95, 0.14, sin((i * PI) / 2 + 0.78) * 0.95)),
        lathe(
          [
            [0.001, 0.2],
            [0.9, 0.22],
            [1.45, 0.44],
            [1.62, 0.74],
            [1.56, 0.8, true],
            [1.5, 0.78, true],
            [1.36, 0.52],
            [0.8, 0.32],
            [0.001, 0.3],
          ],
          b,
          { seg: 320, ripple: (a, y) => 1 + 0.035 * abs(cos(a * 12)) * smooth(0.25, 0.7, y) },
        ),
        lathe(
          [
            [0.001, 0.64],
            [1.42, 0.64],
          ],
          mat({ color: "#4f7d78", roughness: 0.04, metalness: 0.2 }),
        ),
        ...[
          [-0.6, 0.35, "#ef8a1d", "#f8b13a"],
          [0.35, 0.72, "#f5b722", "#fbd25a"],
          [0.72, -0.1, "#ef8a1d", "#f8b13a"],
          [-0.1, -0.35, "#f5b722", "#fbd25a"],
          [-0.85, -0.4, "#d9481f", "#ef7a35"],
          [0.35, -0.8, "#ef8a1d", "#f8b13a"],
        ].map(([x, z, c, d], i) => put(marigold(c, d), { x, z, y: 0.65, s: 1.3, ry: i })),
        ...[...Array(16)].map(() => {
          const a = r() * TAU,
            q = r() * 1.2;
          return put(ball(0.09, mat({ color: "#d64a63", roughness: 0.6 })), { x: cos(a) * q, z: sin(a) * q, y: 0.655, ry: a, s: [1, 0.12, 0.7] });
        }),
        put(
          group(
            lathe(
              [
                [0.001, 0],
                [0.2, 0.02],
                [0.26, 0.12, true],
                [0.22, 0.12, true],
                [0.001, 0.06],
              ],
              b,
            ),
            flame(0, 0.1, 0, 0.6),
          ),
          { x: 0.02, y: 0.65, z: 0.22 },
        ),
      ),
      { bg: "#cdd4c6", from: [0, 3.7, 6.7], look: [0, 0.46, 0], fov: 29 },
    );
  },
  // ---- stone
  H10: () => {
    const top = (flip) =>
      glazed(
        paint(1024, 1024, (g) => {
          g.drawImage(C.marbleCanvas(3), 0, 0);
          g.strokeStyle = GOLD;
          g.lineWidth = 12;
          g.strokeRect(40, 40, 944, 944);
          g.lineWidth = 5;
          g.strokeRect(150, 150, 724, 724);
          vine(g, 60, 964, 95, 90, { stem: "#2d7a5f", c: "#c8372d", c2: "#f7a7a2", core: GOLD, n: 9 });
          vine(g, 60, 964, 929, 90, { stem: "#2d7a5f", c: "#c8372d", c2: "#f7a7a2", core: GOLD, n: 9 });
          g.save();
          g.translate(512, 512);
          g.rotate(PI / 2);
          for (const y of [-417, 417]) vine(g, -350, 350, y, 90, { stem: "#2d7a5f", c: "#2f6fc0", c2: "#b9d4f1", core: GOLD, n: 7 });
          g.restore();
          peacock(g, 512 + flip * 40, 520, 235, { flip, c: "#1f7a9d", eye: GOLD, tail: "#2d8f6f", tail2: GOLD, body: "#2453a6" });
        }),
      );
    const st = (at, f) =>
      put(
        group(
          box(1.75, 0.2, 1.75, marble({}, 2), { y: 0.42 }, 0.05),
          put(plate(1.66, 1.66, top(f)), { y: 0.623, rx: -PI / 2 }),
          ...[
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ].map(([a, b]) =>
            put(
              lathe(
                [
                  [0.001, 0],
                  [0.12, 0, true],
                  [0.16, 0.08],
                  [0.1, 0.2],
                  [0.17, 0.34],
                  [0.19, 0.44],
                ],
                marble({}, 4),
              ),
              { x: a * 0.66, z: b * 0.66 },
            ),
          ),
          ...[...Array(9)].map((_, i) => ball(0.045, mat({ color: ["#c8372d", "#2d7a5f", "#d9a441"][i % 3], roughness: 0.3 }), -0.72 + i * 0.18, 0.52, 0.885)),
        ),
        at,
      );
    return scene(group(st({ x: -1.0, z: -0.25, ry: 0.3 }, 1), st({ x: 1.02, z: 0.35, ry: -0.24 }, -1)), {
      bg: "#cbbfb4",
      from: [0, 4.6, 6.5],
      look: [0, 0.3, 0.1],
      key: 6.5,
      fill: 0.85,
      fov: 31,
    });
  },
  H24: () =>
    scene(
      put(
        group(
          elephantBlob(marble({ roughness: 0.22 }, 5), { step: 0.018, paint: saddle(["#c8372d", "#2453a6", "#d9a441", "#d9a441"], "#ffffff") }),
          eyes(),
          box(2.9, 0.12, 1.3, marble({}, 6), { x: 0.1, y: -0.1 }, 0.04),
        ),
        { ry: -0.55, x: -0.1, y: 0.1 },
      ),
      { bg: "#c9b6a8", from: [0, 2.5, 7.4], look: [0, 1.0, 0], key: 6.5, fill: 0.85, fov: 28 },
    ),
  H30: () => {
    const face = (k) =>
      glazed(
        paint(1024, 1024, (g) => {
          g.drawImage(C.marbleCanvas(7 + k), 0, 0);
          const c = ["#b5342e", "#23675c", "#2453a6", "#c98a2b"][k];
          for (let i = 0; i < 8; i++) {
            const a = (i * TAU) / 8;
            leaf(g, 512 + sin(a) * 210, 512 - cos(a) * 210, 130, a, "#2d7a5f");
            flower(g, 512 + sin(a + 0.39) * 330, 512 - cos(a + 0.39) * 330, 62, { n: 6, c, c2: "#f3dcc4", core: GOLD });
          }
          flower(g, 512, 512, 190, { n: 8, c, c2: "#f3dcc4", core: GOLD });
          arcs(g, 512, 512, 440, c, 10);
          arcs(g, 512, 512, 420, GOLD, 5);
        }),
      );
    const co = (k, at) =>
      put(
        group(
          rod(0.86, 0.13, marble({}, 7 + k), { y: 0.065 }),
          ring(0.83, 0.032, marble({}, 7 + k), { y: 0.13, rx: PI / 2 }),
          put(mesh(new THREE.CircleGeometry(0.83, 96), face(k)), { y: 0.1335, rx: -PI / 2 }),
        ),
        at,
      );
    return scene(
      group(
        co(0, { x: -0.85, z: -0.35 }),
        co(1, { x: -0.8, z: -0.3, y: 0.15, ry: 0.4 }),
        co(2, { x: -0.82, z: -0.34, y: 0.3, ry: 0.8 }),
        co(3, { x: 0.95, z: 0.5, ry: 0.3 }),
      ),
      { bg: "#bfcbc6", from: [0, 4.2, 5.9], look: [0, 0.12, 0.05], key: 6.5, fill: 0.85, fov: 29 },
    );
  },
  N31: () => {
    const inlay = (w, h, rich) =>
      glazed(
        paint(1024, Math.round((1024 * h) / w), (g, W, H) => {
          g.drawImage(C.marbleCanvas(12), 0, 0);
          g.strokeStyle = "#23675c";
          g.lineWidth = 9;
          g.strokeRect(34, 34, W - 68, H - 68);
          g.strokeStyle = GOLD;
          g.lineWidth = 4;
          g.strokeRect(54, 54, W - 108, H - 108);
          const cs = [
            ["#b5342e", "#f1b9a8"],
            ["#2453a6", "#b9d4f1"],
            ["#c98a2b", "#f7e0ad"],
          ];
          if (rich) {
            const cx = W / 2,
              cy = H / 2;
            for (let i = 0; i < 8; i++) {
              const a = (i * TAU) / 8;
              g.strokeStyle = "#2d7a5f";
              g.lineWidth = 7;
              g.beginPath();
              g.moveTo(cx, cy);
              g.quadraticCurveTo(cx + sin(a + 0.4) * 130, cy - cos(a + 0.4) * 130, cx + sin(a) * 235, cy - cos(a) * 235);
              g.stroke();
              leaf(g, cx + sin(a) * 130, cy - cos(a) * 130, 74, a + 0.8, "#2d7a5f");
              leaf(g, cx + sin(a) * 130, cy - cos(a) * 130, 74, a - 0.8, "#5da083");
              flower(g, cx + sin(a) * 240, cy - cos(a) * 240, 52, { n: 6, c: cs[i % 3][0], c2: cs[i % 3][1], core: GOLD });
            }
            flower(g, cx, cy, 108, { n: 8, c: "#b5342e", c2: "#f1b9a8", core: GOLD });
            for (const s of [-1, 1]) {
              flower(g, cx + s * 375, cy, 62, { n: 7, c: "#2453a6", c2: "#b9d4f1", core: GOLD });
              for (const t of [-1, 1]) {
                leaf(g, cx + s * 375, cy + t * 60, 100, t > 0 ? PI : 0, "#2d7a5f");
                flower(g, cx + s * 375, cy + t * 200, 40, { n: 6, c: "#c98a2b", c2: "#f7e0ad", core: "#b5342e" });
              }
            }
          } else vine(g, 74, W - 74, H / 2, H * 0.56, { stem: "#2d7a5f", c: "#b5342e", c2: "#f1b9a8", core: GOLD, n: Math.round(W / H) + 2 });
        }),
      );
    return scene(
      put(
        group(
          box(2.6, 0.86, 1.8, marble({}, 12), {}, 0.03),
          box(2.7, 0.26, 1.9, marble({}, 13), { y: 0.89 }, 0.03),
          plate(2.5, 0.78, inlay(2.5, 0.78), { y: 0.45, z: 0.903 }),
          plate(1.7, 0.78, inlay(1.7, 0.78), { y: 0.45, x: 1.303, ry: PI / 2 }),
          plate(2.62, 1.82, inlay(2.62, 1.82, true), { y: 1.153, rx: -PI / 2 }),
        ),
        { ry: -0.5 },
      ),
      { bg: "#c4b7a5", from: [0, 3.7, 6.4], look: [0, 0.5, 0], key: 6.5, fill: 0.85, fov: 29 },
    );
  },
  N32: () =>
    scene(
      group(
        lathe(
          [
            [0.001, 0],
            [0.62, 0, true],
            [0.68, 0.08],
            [0.52, 0.2],
            [0.6, 0.34],
            [0.95, 0.72],
            [1.06, 1.2],
            [1.08, 1.32, true],
            [0.94, 1.34, true],
            [0.86, 1.1],
            [0.66, 0.66],
            [0.001, 0.5],
          ],
          marble({}, 15),
        ),
        ring(1.05, 0.03, marble({}, 15), { y: 1.1, rx: PI / 2 }),
        put(
          lathe(
            [
              [0.001, 0],
              [0.24, 0.05],
              [0.29, 0.22],
              [0.22, 0.42],
              [0.14, 0.7],
              [0.13, 1.3],
              [0.2, 1.52],
              [0.2, 1.68],
              [0.1, 1.8],
              [0.001, 1.82],
            ],
            marble({}, 16),
          ),
          { x: -0.18, y: 0.6, rz: -0.5, z: 0.1 },
        ),
        ...[...Array(26)].map((_, i) => {
          const r = rng(i + 40);
          r();
          return ball(0.05 + r() * 0.02, mat({ color: ["#3a2a20", "#8d9a4c", "#a8321e"][i % 3], roughness: 0.7 }), 1.2 + r() * 0.9, 0.05, 0.2 + r() * 1.1);
        }),
        ...[0, 1, 2].map((i) =>
          put(ball(0.22, mat({ color: "#4f7a3c", roughness: 0.6 })), { x: -1.5 + i * 0.25, y: 0.05, z: 0.8 + i * 0.18, ry: i * 1.1, s: [1.5, 0.08, 0.6] }),
        ),
      ),
      { bg: "#c3cbbd", from: [0, 3.0, 7.2], look: [0, 0.9, 0], key: 6.5, fill: 0.85, fov: 27 },
    ),
};
export { inlayBand, bidri, chain, petals, candle, eyes, saddle };
