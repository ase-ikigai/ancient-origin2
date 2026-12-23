import * as C from "./core.js";
import * as M from "./motifs.js";
import { tassel } from "./wear.js";
import { print, mir, spin } from "./craft2.js";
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
  oxide,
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
  lacquer,
  glazed,
  flame,
  scene,
  THREE,
  rng,
  leatherCanvas,
  metalMaps,
} = C;
const { flower, buti, paisley, vine, temple, dot, leaf, peacock, elephant, star, arcs, beads, mandala, scatter, lotus, petal } = M;
const gold = (o) => brass({ color: "#e0ab4c", roughness: 0.22, ...o });
// Enamel over metal: gold lines stay metal, the colours are glassy
const enamel = (draw, w = 2048, h = 1024, ground = "#17559b", gloss = 0.13) => {
  const c = paint(w, h, (g) => {
    g.fillStyle = ground;
    g.fillRect(0, 0, w, h);
    draw(g, w, h);
  });
  const mm = metalMaps(c, gloss, 0.24);
  return mat({ map: texture(c), metalnessMap: mm, roughnessMap: mm, metalness: 1, roughness: 1 });
};
const lines = (g, w, list) => {
  for (const [y, t, c] of list) {
    g.fillStyle = c;
    g.fillRect(0, y, w, t);
  }
};
const gem = (c, r, x, y, z, s = [1, 1, 0.55]) => ball(r, mat({ color: c, roughness: 0.05 }), x, y, z, s);
const pearl = (r, x, y, z) => ball(r, mat({ color: "#f5efe4", roughness: 0.18 }), x, y, z);
const kundan = (R, c, at, n = 10) =>
  put(
    group(
      rod(R, 0.06, gold(), { rx: PI / 2 }),
      ring(R, R * 0.12, gold(), { z: 0.03 }),
      gem(c, R * 0.62, 0, 0, 0.03),
      [...Array(n)].map((_, i) => {
        const a = (i * TAU) / n;
        return gem("#fbfaf6", R * 0.17, cos(a) * R * 0.8, sin(a) * R * 0.8, 0.045, [1, 1, 0.7]);
      }),
    ),
    at,
  );
const velvet = (c) => mat({ color: c, roughness: 0.95, sheen: 0.6, sheenRoughness: 0.4, sheenColor: new THREE.Color(c).lerp(new THREE.Color("#fff"), 0.4) });
const stitched = (color, draw, w = 1024) => {
  const c = leatherCanvas(color, 3, w, draw);
  return mat({ map: texture(c), roughness: 0.52 });
};
const stitch = (g, path, c = "#ead2a4", lw = 7) => {
  g.save();
  g.strokeStyle = c;
  g.lineWidth = lw;
  g.setLineDash([22, 13]);
  path(g);
  g.stroke();
  g.restore();
};
const buckle = (at, s = 1) =>
  put(
    group(
      tube(
        [
          [-0.2, -0.16, 0],
          [-0.2, 0.16, 0],
          [0.2, 0.16, 0],
          [0.2, -0.16, 0],
        ],
        0.032,
        brass(),
        { closed: true },
      ),
      rod(0.02, 0.34, brass(), { y: 0, z: 0.03 }),
    ),
    { ...at, s },
  );
const pom = (x, y, z, r, c) =>
  blob([S.ell(0, 0, 0, r, r, r)], mat({ color: c, roughness: 1 }), {
    lo: [-r * 1.3, -r * 1.3, -r * 1.3],
    hi: [r * 1.3, r * 1.3, r * 1.3],
    step: r / 14,
    bump: (a, b, d) => 0.13 * r * noise(((a * 34) / r) * 0.35 + 9, ((b * 34) / r) * 0.35 + d * 21, 2),
  })
    .translateX(x)
    .translateY(y)
    .translateZ(z);
const outlineBag = (g) => {
  g.beginPath();
  g.moveTo(170, 250);
  g.quadraticCurveTo(150, 760, 230, 850);
  g.quadraticCurveTo(300, 900, 500, 900);
  g.quadraticCurveTo(700, 900, 770, 850);
  g.quadraticCurveTo(850, 760, 830, 250);
  g.closePath();
};

export default {
  // ---- jewellery
  N33: () => {
    const m = oxide(),
      hi = silver({ roughness: 0.3 });
    const jh = (x) =>
      put(
        group(
          tube(
            [
              [0, 1.28, -0.05],
              [0, 1.5, -0.02],
              [0, 1.62, 0.06],
              [0, 1.5, 0.13],
            ],
            0.02,
            hi,
          ),
          rod(0.4, 0.07, m, { y: 0.95, rx: PI / 2 }),
          ring(0.4, 0.045, hi, { y: 0.95, z: 0.04 }),
          [...Array(18)].map((_, i) => ball(0.04, hi, cos((i * TAU) / 18) * 0.31, 0.95 + sin((i * TAU) / 18) * 0.31, 0.06)),
          [...Array(8)].map((_, i) => {
            const a = (i * TAU) / 8;
            return put(ball(0.11, m), { x: cos(a) * 0.16, y: 0.95 + sin(a) * 0.16, z: 0.06, rz: a, s: [1.1, 0.5, 0.45] });
          }),
          gem("#b3203f", 0.085, 0, 0.95, 0.09, [1, 1, 0.7]),
          ring(0.07, 0.02, hi, { y: 0.48 }),
          lathe(
            [
              [0.04, 0.42],
              [0.12, 0.38, true],
              [0.2, 0.33],
              [0.42, 0.14],
              [0.56, -0.14],
              [0.6, -0.34, true],
              [0.55, -0.34, true],
              [0.4, 0.05],
            ],
            m,
          ),
          [0.03, -0.14, -0.33].map((y, k) => {
            const R = [0.51, 0.565, 0.605][k],
              n = [26, 30, 34][k];
            return [...Array(n)].map((_, i) => ball(k === 2 ? 0.036 : 0.026, hi, cos((i * TAU) / n) * R, y, sin((i * TAU) / n) * R));
          }),
          [...Array(12)].map((_, i) => {
            const a = (i * TAU) / 12;
            return put(group(put(ball(0.09, hi), { s: [0.6, 1.15, 0.4] })), { x: sin(a) * 0.44, y: 0.17, z: cos(a) * 0.44, ry: a, rx: 0 });
          }),
          [...Array(14)].map((_, i) => {
            const a = (i * TAU) / 14;
            return group(rod(0.012, 0.14, hi, { x: cos(a) * 0.55, y: -0.42, z: sin(a) * 0.55 }), pearl(0.065, cos(a) * 0.55, -0.53, sin(a) * 0.55));
          }),
          lathe(
            [
              [0.001, -0.62],
              [0.08, -0.54],
              [0.03, -0.42],
              [0.02, -0.2],
            ],
            hi,
          ),
        ),
        { x, z: 0.75 },
      );
    return scene(group(jh(-0.78), jh(0.78), rod(0.04, 3.4, wood("sheesham"), { y: 1.55, z: 0.75, rz: PI / 2 })), {
      bg: "#7e2f45",
      table: false,
      from: [0, 0.6, 7.4],
      look: [0, 0.5, 0.5],
      fov: 28,
      key: 12,
    });
  },
  N34: () => {
    const cs = ["#b3203f", "#0f7a55"];
    const P = (t, r) => {
      const a = PI * (0.03 + t * 0.94);
      return [-cos(a) * r, -sin(a) * r * 1.02];
    };
    const n = 11;
    return scene(
      put(
        group(
          [...Array(n)].map((_, i) => {
            const t = i / (n - 1),
              [x, y] = P(t, 1.32),
              big = 1 - abs(t - 0.5) * 0.7;
            return group(
              kundan(0.215 * big + 0.03, cs[i % 2], { x, y, z: 0.06 }),
              (() => {
                const [a, b] = P(t, 1.32 + 0.33 * big + 0.05);
                return group(
                  put(group(put(rod(0.1 * big, 0.05, gold()), { rx: PI / 2, s: [1, 1, 1.4] }), gem("#fbfaf6", 0.07 * big, 0, 0, 0.03, [1, 1.35, 0.6])), {
                    x: a,
                    y: b,
                    z: 0.06,
                    rz: -(t - 0.5) * PI * 0.9 * -1,
                  }),
                  (() => {
                    const [p, q] = P(t, 1.32 + 0.55 * big + 0.05);
                    return pearl(0.072 * big, p, q, 0.08);
                  })(),
                );
              })(),
            );
          }),
          kundan(0.33, "#b3203f", { x: 0, y: -1.36, z: 0.1 }, 14),
          [...Array(52)].map((_, i) => {
            const [x, y] = P(i / 51, 1.04);
            return pearl(0.044, x, y, 0.06);
          }),
          [...Array(56)].map((_, i) => {
            const [x, y] = P(i / 55, 0.95);
            return ball(0.036, gold(), x, y, 0.05);
          }),
          gem("#0f7a55", 0.13, 0, -2.02, 0.1, [0.8, 1.35, 0.6]),
          ring(0.13, 0.025, gold(), { y: -2.02, z: 0.08, s: [0.85, 1.4, 1] }),
          pearl(0.09, 0, -2.29, 0.1),
          tube(
            [
              [-1.31, -0.1, 0.05],
              [-1.36, 0.4, 0.05],
              [-1.1, 1.0, 0.05],
              [-0.6, 1.3, 0.05],
            ],
            0.03,
            mat({ color: "#a3203c", roughness: 0.8 }),
          ),
          tube(
            [
              [1.31, -0.1, 0.05],
              [1.36, 0.4, 0.05],
              [1.1, 1.0, 0.05],
              [0.6, 1.3, 0.05],
            ],
            0.03,
            mat({ color: "#a3203c", roughness: 0.8 }),
          ),
        ),
        { y: 0.55 },
      ),
      { bg: "#16463c", table: false, surface: velvet("#16463c"), from: [0, -0.7, 8.2], look: [0, 0.05, 0], fov: 27, key: 12 },
    );
  },
  N35: () => {
    const cs = ["#b3203f", "#1f7a6d", "#e08a1f", "#7b3f98", "#b3203f", "#1c4c9f"];
    const R = 1.0;
    const bg = (k) => {
      const w = k === 0 || k === 5 ? 0.075 : 0.11,
        m = lacquer(cs[k]);
      return group(
        put(mesh(new THREE.TorusGeometry(R, w, 28, 160), m), { s: [1, 1, 1.15] }),
        [...Array(k === 0 || k === 5 ? 44 : 22)].map((_, i, a) => {
          const t = (i * TAU) / a.length;
          const thin = a.length > 30;
          return thin
            ? ball(0.04, gold(), cos(t) * (R + w), sin(t) * (R + w), 0)
            : put(group(rod(0.075, 0.03, gold()), rod(0.056, 0.035, mat({ color: "#dfe6ea", metalness: 1, roughness: 0.05 }))), {
                x: cos(t) * (R + w * 0.98),
                y: sin(t) * (R + w * 0.98),
                rz: t - PI / 2,
              });
        }),
        ring(R + w * 0.75, 0.016, gold(), { z: w * 0.85 }),
        ring(R + w * 0.75, 0.016, gold(), { z: -w * 0.85 }),
      );
    };
    return scene(
      group(
        [0, 1, 2, 3, 4, 5].map((k) => put(bg(k), { x: -1.15 + k * 0.3, y: 1.1, z: -0.2 + k * 0.05, ry: PI / 2 - 0.42 })),
        put(bg(2), { x: 1.15, y: 0.12, z: 1.0, rx: PI / 2 }),
        put(bg(3), { x: 1.22, y: 0.36, z: 0.96, rx: PI / 2 + 0.03 }),
      ),
      { bg: "#ecd2b8", from: [1.2, 2.9, 7.4], look: [0.05, 0.86, 0.2], fov: 30, key: 10 },
    );
  },
  N36: () => {
    const m = oxide({ roughness: 0.33 });
    return scene(
      put(
        group(
          put(
            carved(
              (g, w, h) => {
                for (const s of [-1, 1])
                  peacock(g, 500 + s * 165, h * 0.6, h * 0.27, { flip: -s, c: "#fff", eye: "#222", tail: "#ddd", tail2: "#444", body: "#fff" });
                lotus(g, 500, h * 0.8, h * 0.4, { c: "#fff", c2: "#666", core: "#fff" });
                for (const s of [-1, 1]) {
                  vine(g, 500 + s * 370 - 110, 500 + s * 370 + 110, h / 2, h * 0.5, { stem: "#ccc", c: "#fff", c2: "#555", core: "#fff", n: 2 });
                }
                g.fillStyle = "#fff";
                g.fillRect(0, 0, w, 14);
                g.fillRect(0, h - 14, w, 14);
                for (let x = 10; x < w; x += 21) {
                  dot(g, x, 34, 8, "#fff");
                  dot(g, x, h - 34, 8, "#fff");
                }
                g.fillRect(0, 52, w, 5);
                g.fillRect(0, h - 57, w, 5);
              },
              m,
              { w: 5.2, h: 1.35, depth: 0.09, n: 1000, blur: 1, bend: 1.05 },
            ),
            { z: 1.05 },
          ),
          lathe(
            [
              [0.99, -0.67, true],
              [0.99, 0.67],
            ],
            m,
            { from: -2.49, arc: 4.98 },
          ),
          gem("#1f8f86", 0.1, 0, -0.09, 1.16, [1, 1.3, 0.6]),
        ),
        { y: 0.72, rx: 0.16, ry: 0.22 },
      ),
      { bg: "#d8c3bd", from: [0, 2.6, 6.8], look: [0, 0.7, 0], fov: 25, key: 12 },
    );
  },
  N37: () => {
    const pt = (w, k) => (g) => {
      g.beginPath();
      g.moveTo(500, 930);
      g.bezierCurveTo(500 + w, 760, 500 + w * k, 280, 500, 60);
      g.bezierCurveTo(500 - w * k, 280, 500 - w, 760, 500, 930);
      g.fill();
    };
    const pet = (rz, s, c1, c2, z) => {
      const m = enamel(
        (g, w) => {
          const q = g.createLinearGradient(0, w * 0.93, 0, 0);
          q.addColorStop(0, c2);
          q.addColorStop(0.75, c1);
          g.fillStyle = q;
          g.fillRect(0, 0, w, w);
          g.strokeStyle = GOLD;
          g.lineWidth = 9;
          for (const d of [-90, 0, 90]) {
            g.beginPath();
            g.moveTo(w / 2, w * 0.9);
            g.quadraticCurveTo(w / 2 + d * 1.6, w * 0.55, w / 2 + d * 0.8, w * 0.3);
            g.stroke();
          }
        },
        1024,
        1024,
        c1,
      );
      return put(
        group(
          cutout(pt(330, 0.9), gold(), { scale: 1.9, thick: 0.07, round: 18, cells: 240 }),
          cutout(pt(278, 0.88), m, { scale: 1.76, thick: 0.05, round: 60, cells: 240, at: { z: 0.05, y: 0.005 } }),
        ).translateY(0),
        { rz, z, s, x: -sin(rz) * 0.85 * s, y: cos(rz) * 0.85 * s },
      );
    };
    return scene(
      put(
        group(
          pet(1.32, 0.86, "#c8386f", "#f6b7c8", 0.02),
          pet(-1.32, 0.86, "#c8386f", "#f6b7c8", 0.02),
          pet(0.94, 1.0, "#d94c7e", "#fbd0da", 0.1),
          pet(-0.94, 1.0, "#d94c7e", "#fbd0da", 0.1),
          pet(0.48, 1.12, "#c8386f", "#f6b7c8", 0.19),
          pet(-0.48, 1.12, "#c8386f", "#f6b7c8", 0.19),
          pet(0, 1.2, "#e0668f", "#fde4ea", 0.3),
          [-1, 1].map((s) =>
            put(
              cutout(
                (g) => {
                  g.beginPath();
                  g.moveTo(60, 500);
                  g.quadraticCurveTo(480, 200, 940, 500);
                  g.quadraticCurveTo(480, 720, 60, 500);
                  g.fill();
                },
                enamel(
                  (g, w) => {
                    g.strokeStyle = GOLD;
                    g.lineWidth = 16;
                    g.beginPath();
                    g.moveTo(60, w / 2);
                    g.lineTo(940, w / 2);
                    g.stroke();
                    for (let i = 1; i < 6; i++) {
                      g.lineWidth = 8;
                      g.beginPath();
                      g.moveTo(i * 150, w / 2);
                      g.lineTo(i * 150 + 80, w / 2 - 120);
                      g.moveTo(i * 150, w / 2);
                      g.lineTo(i * 150 + 80, w / 2 + 110);
                      g.stroke();
                    }
                  },
                  1024,
                  1024,
                  "#1f7a5c",
                ),
                { scale: 1.5, thick: 0.08, round: 30, cells: 200 },
              ),
              { x: s * 0.92, y: -0.2, z: 0.1, rz: s > 0 ? -0.25 : PI + 0.25 },
            ),
          ),
          rod(0.2, 0.14, gold(), { z: 0.42, rx: PI / 2 }),
          gem("#f7e08a", 0.16, 0, 0, 0.5),
          [-0.4, -0.2, 0, 0.2, 0.4].map((x, i) =>
            group(rod(0.014, 0.24, gold(), { x, y: -0.36 - (0.4 - abs(x)) * 0.35, z: 0.14 }), pearl(0.085, x, -0.55 - (0.4 - abs(x)) * 0.35, 0.14)),
          ),
        ),
        { y: -0.42 },
      ),
      { bg: "#e9dfd3", table: false, from: [0.4, 0.2, 7.6], look: [0, 0.1, 0], fov: 25, key: 11 },
    );
  },
  N38: () => {
    const m = gold({ roughness: 0.27 });
    const cl = (at) =>
      put(
        group(
          rod(0.72, 0.13, m, { rx: PI / 2 }),
          ring(0.7, 0.06, m, { z: 0.065 }),
          carved(
            (g) => {
              g.fillStyle = "#555";
              g.fillRect(0, 0, 1000, 1000);
              paisley(g, 490, 540, 330, { c: "#fff", inner: "#333", dotc: "#fff" });
              for (let i = 0; i < 28; i++) dot(g, 500 + cos((i * TAU) / 28) * 440, 500 + sin((i * TAU) / 28) * 440, 17, "#fff");
            },
            m,
            { w: 1.32, h: 1.32, depth: 0.07, disc: true, at: { z: 0.055 } },
          ),
          rod(0.06, 0.62, m, { z: -0.36, rx: PI / 2 }),
          put(blob([S.cap([-0.3, 0, 0], [0.3, 0, 0], 0.1)], m, { lo: [-0.5, -0.2, -0.2], hi: [0.5, 0.2, 0.2], step: 0.016 }), { z: -0.7, rz: 0.2 }),
        ),
        at,
      );
    return scene(group(cl({ x: -0.86, y: 0.76, z: 0.1, ry: 0.42, rx: -0.2 }), cl({ x: 0.9, y: 0.76, z: 0.42, ry: -0.5, rx: -0.2 })), {
      bg: "#23324c",
      from: [0, 2.2, 6.8],
      look: [0, 0.66, 0],
      fov: 32,
      key: 13,
      fill: 1.1,
    });
  },
  // ---- leather
  N39: () => {
    const base = "#9a5a30";
    const tool = stitched("#8a4c27", (g, w) => {
      g.scale(w / 1000, w / 1000);
    });
    const flap = (g) => {
      g.beginPath();
      g.moveTo(150, 170);
      g.quadraticCurveTo(500, 130, 850, 170);
      g.lineTo(850, 470);
      g.quadraticCurveTo(840, 720, 500, 740);
      g.quadraticCurveTo(160, 720, 150, 470);
      g.closePath();
    };
    const art = (g) => {
      vine(g, 230, 770, 330, 150, { stem: "#fff", c: "#fff", c2: "#777", core: "#ddd", n: 4 });
      flower(g, 500, 530, 125, { n: 8, c: "#fff", c2: "#666", core: "#fff" });
      for (const s of [-1, 1]) {
        leaf(g, 500 + s * 120, 560, 150, s * 1.25, "#eee", "#555");
        leaf(g, 500 + s * 110, 520, 120, s * 0.9, "#ddd", "#555");
        flower(g, 500 + s * 255, 480, 62, { n: 6, c: "#fff", c2: "#777", core: "#fff" });
      }
    };
    const hc = paint(500, 500, (g) => {
      g.fillStyle = "#000";
      g.fillRect(0, 0, 500, 500);
      g.scale(0.5, 0.5);
      art(g);
    });
    const hb = paint(500, 500, (g) => {
      g.filter = "blur(1.4px)";
      g.drawImage(hc, 0, 0);
    })
      .getContext("2d")
      .getImageData(0, 0, 500, 500).data;
    const relief = (u, v) => (hb[((min(499, v * 500) | 0) * 500 + min(499, (u * 500) | 0)) * 4] / 255) * 0.07;
    const fm = stitched(
      base,
      (g, w) => {
        g.save();
        g.globalAlpha = 0.35;
        g.globalCompositeOperation = "multiply";
        g.scale(w / 1000, w / 1000);
        g.fillStyle = "#7a4020";
        flap(g);
        g.fill();
        g.restore();
        g.save();
        g.scale(w / 1000, w / 1000);
        stitch(g, (q) => {
          q.translate(500, 450);
          q.scale(0.93, 0.91);
          q.translate(-500, -450);
          flap(q);
        });
        g.restore();
      },
      2048,
    );
    return scene(
      put(
        group(
          put(
            cutout(
              (g) => {
                outlineBag(g);
                g.fill();
              },
              tool,
              { scale: 3.6, thick: 0.42, round: 120, back: true, cells: 360, relief: (u, v) => (fbm(u * 4, v * 4, 2) - 0.47) * 0.06 },
            ),
            { y: 1.42, z: 0 },
          ),
          cutout(
            (g) => {
              flap(g);
              g.fill();
            },
            fm,
            { scale: 3.7, thick: 0.1, round: 24, cells: 560, relief, at: { y: 1.46, z: 0.42 } },
          ),
          box(0.34, 0.82, 0.06, tool, { y: 0.42, z: 0.52 }, 0.03),
          buckle({ y: 0.6, z: 0.6 }, 1.2),
          tube(
            [
              [-1.2, 2.2, 0.1],
              [-1.35, 3.0, 0],
              [-0.7, 3.75, -0.1],
              [0.4, 3.8, -0.1],
              [1.25, 3.1, 0],
              [1.2, 2.2, 0.1],
            ],
            0.075,
            tool,
          ),
          ring(0.13, 0.035, brass(), { x: -1.2, y: 2.24, z: 0.16 }),
          ring(0.13, 0.035, brass(), { x: 1.2, y: 2.24, z: 0.16 }),
        ),
        { ry: -0.24, s: 0.8, y: 0.02 },
      ),
      { bg: "#d3cfbf", from: [0, 2.1, 8.6], look: [0, 1.44, 0], fov: 26 },
    );
  },
  N40: () => {
    const cs = ["#c8213f", "#f0a21f", "#1f8f86", "#b5317c", "#2453a6"];
    const m = print((g) => {
      g.scale(2.048, 2.048);
      for (let y = 0, r = 0; y < 1000; y += 148, r++) {
        g.fillStyle = cs[r % 5];
        g.fillRect(0, y, 1000, 148);
        g.fillStyle = "#fff3d8";
        g.fillRect(0, y, 1000, 7);
        for (let x = 0; x < 1000; x += 118) {
          if (r % 2) {
            g.fillStyle = cs[(r + 2) % 5];
            g.beginPath();
            g.moveTo(x, y + 142);
            g.lineTo(x + 59, y + 26);
            g.lineTo(x + 118, y + 142);
            g.fill();
            mir(g, x + 59, y + 100, 19, "#fff3d8");
          } else {
            flower(g, x + 59, y + 76, 54, { n: 8, c: cs[(r + 3) % 5], c2: "#fff3d8", core: cs[(r + 1) % 5] });
            mir(g, x + 59, y + 76, 13, cs[(r + 1) % 5]);
            star(g, x, y + 76, 17, "#fff3d8", 4, 0.5);
          }
        }
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
    }, "#c8213f");
    const L = stitched("#7a4425");
    const hd = (z) =>
      tube(
        [
          [-0.75, 0.6, z],
          [-0.72, 1.7, z],
          [-0.3, 2.2, z],
          [0.3, 2.2, z],
          [0.72, 1.7, z],
          [0.75, 0.6, z],
        ],
        0.07,
        L,
      );
    return scene(
      group(
        cutout(
          (g) => {
            g.beginPath();
            g.moveTo(130, 210);
            g.lineTo(870, 210);
            g.quadraticCurveTo(900, 700, 850, 880);
            g.quadraticCurveTo(500, 930, 150, 880);
            g.quadraticCurveTo(100, 700, 130, 210);
            g.fill();
          },
          m,
          { scale: 3.5, thick: 0.26, round: 90, cells: 400, relief: (u, v) => (fbm(u * 4, v * 3, 5) - 0.47) * 0.12, at: { y: -0.35, z: 0.1 } },
        ),
        box(2.66, 0.24, 0.12, L, { y: 0.52, z: 0.26 }, 0.05),
        hd(0.3),
        hd(0.05),
        [-1, 1].map((s) => ball(0.07, brass(), s * 0.75, 0.68, 0.42)),
        ...[-1.05, -0.63, -0.21, 0.21, 0.63, 1.05].map((x, i) => pom(x, -1.76, 0.3, 0.155, cs[i % 5])),
        tassel(-1.05, 0.44, 0.46, 0.62, "#f0a21f"),
        tassel(-0.9, 0.42, 0.48, 0.5, "#1f8f86"),
        [...Array(11)].map((_, i) =>
          put(
            group(
              put(ball(0.075, mat({ color: "#f6efe0", roughness: 0.15 })), { s: [0.75, 1.1, 0.55] }),
              box(0.012, 0.1, 0.012, mat({ color: "#8a6a4a" }), { y: -0.05, z: 0.04 }, 0.003),
            ),
            { x: -1.15 + i * 0.23, y: 0.64, z: 0.33 },
          ),
        ),
      ),
      { bg: "#e5dac6", table: false, from: [0, 0.1, 9], look: [0, 0.16, 0], fov: 30 },
    );
  },
  N41: () => {
    const m = print((g) => {
      for (let k = 0; k < 8; k++) {
        const x = k * 256 + 128;
        for (const [y, s] of [
          [1500, 92],
          [1180, 64],
          [930, 44],
        ]) {
          flower(g, x, y, s, { n: 8, c: GOLD, c2: "#f6b7c8", core: GOLD });
          leaf(g, x - s * 0.9, y + s, s * 1.2, -0.9, "#3f8a6a");
          leaf(g, x + s * 0.9, y + s, s * 1.2, 0.9, "#3f8a6a");
        }
        paisley(g, x + 128, 1340, 88, { c: GOLD, inner: "#7a1f4d", dotc: GOLD });
        star(g, x + 128, 1060, 20, GOLD, 6, 0.5);
        for (let y = 300; y < 860; y += 90) dot(g, x + 64 * ((y / 90) % 2), y, 9, GOLD);
      }
      lines(g, 2048, [
        [1720, 16, GOLD],
        [120, 40, GOLD],
        [190, 12, GOLD],
      ]);
    }, "#7a1f4d");
    const cd = mat({ color: "#e0ab4c", metalness: 0.7, roughness: 0.4 });
    return scene(
      put(
        group(
          put(
            lathe(
              [
                [0.001, 0.02],
                [0.6, 0.05],
                [1.12, 0.36],
                [1.26, 0.9],
                [1.02, 1.46],
                [0.5, 1.86],
                [0.36, 2.0],
                [0.46, 2.16],
                [0.72, 2.42],
              ],
              m,
              { seg: 420, ripple: (a, y) => 1 + (0.028 + 0.16 * smooth(1.2, 1.95, y)) * cos(a * 14 + sin(y * 3) * 0.5) * (y > 0.25 ? 1 : 0.2) },
            ),
            { ry: PI },
          ),
          ring(0.4, 0.045, cd, { y: 1.98, rx: PI / 2 }),
          ring(0.42, 0.04, cd, { y: 2.07, rx: PI / 2 + 0.06 }),
          tube(
            [
              [-0.35, 2.0, 0.2],
              [-0.9, 2.5, 0.1],
              [-0.7, 3.2, 0],
              [0, 3.5, 0],
              [0.7, 3.2, 0],
              [0.9, 2.5, 0.1],
              [0.35, 2.0, 0.2],
            ],
            0.045,
            cd,
          ),
          tube(
            [
              [0.12, 1.98, 0.42],
              [0.3, 1.7, 0.95],
              [0.34, 1.35, 1.22],
            ],
            0.026,
            cd,
          ),
          tube(
            [
              [0.05, 1.98, 0.42],
              [0.05, 1.65, 0.98],
              [0.0, 1.2, 1.3],
            ],
            0.026,
            cd,
          ),
          tassel(0.35, 1.33, 1.27, 0.55, "#e0ab4c"),
          tassel(0.0, 1.18, 1.36, 0.55, "#e0ab4c"),
          pearl(0.09, 0.35, 1.42, 1.25),
          pearl(0.09, 0, 1.27, 1.34),
        ),
        { s: 0.92 },
      ),
      { bg: "#e6cfd0", from: [0, 2.4, 8.4], look: [0, 1.5, 0], fov: 27 },
    );
  },
  N42: () => {
    const st = (c) =>
      stitched(c, (g, w) =>
        stitch(g, (q) => {
          q.beginPath();
          q.roundRect(34, 34, w - 68, w - 68, 30);
        }),
      );
    const A = st("#7b4526"),
      B = st("#96592f");
    const note = mat({ color: "#c9b98e", roughness: 0.8 });
    const pan = (s, inner) => box(1.72, 0.09, 1.9, inner ? B : A, {}, 0.05);
    return scene(
      put(
        group(
          put(
            group(
              pan(),
              box(1.5, 0.03, 0.62, B, { y: 0.09, z: -0.2 }, 0.012),
              box(1.5, 0.03, 0.62, B, { y: 0.12, z: 0.12 }, 0.012),
              box(1.5, 0.03, 0.62, B, { y: 0.15, z: 0.45 }, 0.012),
              box(1.32, 0.02, 0.5, mat({ color: "#d9d2c2", roughness: 0.4 }), { y: 0.115, z: -0.36 }, 0.008),
            ),
            { x: -0.92, y: 0.1, rz: -0.1 },
          ),
          put(
            group(
              pan(),
              box(1.5, 0.03, 1.7, B, { y: 0.09 }, 0.012),
              carved(
                (g) => {
                  mandala(g, 500, 500, 420, ["#fff", "#555", "#ddd"], 12);
                },
                B,
                { w: 0.9, h: 0.9, depth: 0.03, at: { y: 0.122, rx: -PI / 2 } },
              ),
            ),
            { x: 0.92, y: 0.1, rz: 0.1 },
          ),
          box(0.32, 0.07, 1.9, A, { y: 0.0 }, 0.03),
          put(
            group(
              pan(true, true),
              carved(
                (g, w, h) => {
                  paisley(g, 500, h * 0.55, 300, { c: "#fff", inner: "#444", dotc: "#fff" });
                },
                A,
                { w: 1.1, h: 1.1, depth: 0.035, at: { y: 0.09, rx: -PI / 2 } },
              ),
            ),
            { x: 0, y: 0, z: 0, s: 0.001 },
          ),
        ),
        { ry: -0.32 },
      ),
      { bg: "#cdd2c4", from: [0, 4.6, 5.6], look: [0, 0.05, 0.05], fov: 31 },
    );
  },
  N43: () => {
    const c = "#6d2530";
    const M0 = stitched(c, (g, w) =>
      stitch(
        g,
        (q) => {
          q.beginPath();
          q.roundRect(40, 40, w - 80, w - 80, 36);
        },
        "#e7c78a",
        6,
      ),
    );
    const cover = (at, col) => {
      const m = col
        ? stitched(col, (g, w) =>
            stitch(
              g,
              (q) => {
                q.beginPath();
                q.roundRect(40, 40, w - 80, w - 80, 36);
              },
              "#e7c78a",
              6,
            ),
          )
        : M0;
      return put(
        group(
          box(2.1, 0.2, 2.9, m, {}, 0.07),
          box(2.0, 0.11, 2.8, mat({ color: "#efe6d2", roughness: 0.8 }), { y: 0.045, x: 0.075 }, 0.02),
          carved(
            (g, w, h) => {
              elephant(g, 480, h * 0.46, 260, { c: "#fff", saddle: "#444", trim: "#ccc", eye: "#000", dots: false });
              vine(g, 80, 920, h * 0.12, 110, { stem: "#ddd", c: "#fff", c2: "#555", core: "#fff", n: 6 });
              vine(g, 80, 920, h * 0.88, 110, { stem: "#ddd", c: "#fff", c2: "#555", core: "#fff", n: 6 });
            },
            m,
            { w: 1.7, h: 2.4, depth: 0.05, at: { y: 0.196, rx: -PI / 2 } },
          ),
        ),
        at,
      );
    };
    return scene(group(cover({ x: 0.72, z: -0.25, ry: -0.35 }, "#24425c"), cover({ x: -0.45, y: 0.2, z: 0.2, ry: 0.16 })), {
      bg: "#ddcfb6",
      from: [0, 5.6, 5.2],
      look: [0.05, 0.05, 0],
      fov: 31,
    });
  },
  N44: () => {
    const L = mat({ color: "#7a4425", roughness: 0.5 }),
      D = mat({ color: "#5b3019", roughness: 0.5 }),
      E = mat({ color: "#a3683a", roughness: 0.5 });
    const path = (t) => {
      const a = t * TAU * 2.1 + 0.6,
        r = 0.62 + t * 0.62;
      return [cos(a) * r, sin(a) * r];
    };
    const strand = (k, m) => {
      const pts = [];
      for (let i = 0; i <= 420; i++) {
        const t = i / 420,
          [x, z] = path(t),
          p = t * 104 + (k * TAU) / 3;
        const a = t * TAU * 2.1 + 0.6;
        pts.push(V(x + cos(a) * 0.06 * sin(p * 2), 0.31 + 0.19 * sin(p), z + sin(a) * 0.06 * sin(p * 2)));
      }
      const c = new THREE.CatmullRomCurve3(pts);
      return mesh(new THREE.TubeGeometry(c, 1400, 0.085, 10), m);
    };
    const [ex, ez] = path(1),
      ea = TAU * 2.1 + 0.6;
    const st = stitched("#7a4425", (g, w) =>
      stitch(
        g,
        (q) => {
          q.beginPath();
          q.moveTo(20, 130);
          q.lineTo(w - 20, 130);
          q.moveTo(20, w - 130);
          q.lineTo(w - 20, w - 130);
        },
        "#ead2a4",
        12,
      ),
    );
    return scene(
      group(
        strand(0, L),
        strand(1, D),
        strand(2, E),
        put(group(box(0.9, 0.58, 0.07, st, { x: 0.42, y: 0.01 }, 0.025), put(buckle({}, 1.75), { x: 1.02, y: 0.3, z: 0.02 })), {
          x: ex,
          z: ez,
          ry: -ea - PI / 2,
        }),
      ),
      { bg: "#cfd5cf", from: [0, 3.3, 6.2], look: [0.1, 0.22, 0.1], fov: 27 },
    );
  },
  // ---- meenakari
  H06: () => {
    const top = enamel(
      (g, w) => {
        g.fillStyle = "#1a6b9a";
        g.fillRect(0, 0, w, w);
        for (let i = 0; i < 24; i++) {
          g.save();
          g.translate(w / 2, w / 2);
          g.rotate((i * TAU) / 24);
          g.translate(0, -w * 0.33);
          petal(g, w * 0.15, w * 0.045, i % 2 ? "#c8213f" : "#1f8f5c");
          petal(g, w * 0.1, w * 0.024, "#f7e3b8");
          g.restore();
        }
        arcs(g, w / 2, w / 2, w * 0.325, GOLD, 14);
        arcs(g, w / 2, w / 2, w * 0.305, GOLD, 6);
        arcs(g, w / 2, w / 2, w * 0.487, GOLD, 16);
        for (let i = 0; i < 4; i++) {
          const a = (i * PI) / 2 + PI / 4;
          peacock(g, w / 2 + cos(a) * w * 0.19, w / 2 + sin(a) * w * 0.19, w * 0.055, {
            flip: i % 2 ? 1 : -1,
            c: GOLD,
            eye: "#c8213f",
            tail: "#1fb08f",
            tail2: GOLD,
            body: "#f7e3b8",
          });
        }
        mandala(g, w / 2, w / 2, w * 0.12, [GOLD, "#c8213f", "#f7e3b8"], 12);
      },
      2048,
      2048,
    );
    const st = steel({ roughness: 0.2 });
    const katori = (x, z, c) =>
      put(
        group(
          lathe(
            [
              [0.001, 0.02],
              [0.2, 0.02],
              [0.32, 0.16],
              [0.36, 0.32, true],
              [0.33, 0.32, true],
              [0.2, 0.08],
            ],
            st,
          ),
          rod(0.3, 0.02, mat({ color: c, roughness: 1 }), { y: 0.22 }),
        ),
        { x, z, y: 0.12 },
      );
    return scene(
      put(
        group(
          lathe(
            [
              [0.001, 0.02],
              [1.75, 0.02],
              [1.98, 0.1],
              [2.06, 0.3, true],
              [2.0, 0.31, true],
              [1.92, 0.13],
              [0.001, 0.09],
            ],
            st,
          ),
          put(mesh(new THREE.CircleGeometry(1.84, 128), top), { y: 0.115, rx: -PI / 2 }),
          ring(2.03, 0.03, gold(), { y: 0.31, rx: PI / 2 }),
          katori(-0.95, -0.62, "#c8213f"),
          katori(0.2, -1.12, "#e6a51f"),
          put(
            group(
              lathe(
                [
                  [0.001, 0],
                  [0.26, 0, true],
                  [0.1, 0.12],
                  [0.1, 0.24, true],
                  [0.32, 0.34],
                  [0.38, 0.46, true],
                  [0.34, 0.46, true],
                  [0.001, 0.36],
                ],
                gold(),
              ),
              flame(0, 0.4, 0, 0.8),
            ),
            { x: 1.12, z: -0.3, y: 0.12 },
          ),
          put(
            group(
              lathe(
                [
                  [0.27, 0, true],
                  [0.28, 0.03],
                  [0.2, 0.18],
                  [0.14, 0.34],
                  [0.001, 0.4],
                ],
                gold(),
              ),
              rod(0.045, 0.5, gold(), { y: 0.6 }),
              ball(0.08, gold(), 0, 0.88, 0),
            ),
            { x: -0.62, z: 0.98, y: 0.12 },
          ),
        ),
        { ry: 0.1 },
      ),
      { bg: "#ead2ae", from: [0, 4.9, 6.0], look: [0, 0.1, 0.05], fov: 33, key: 9 },
    );
  },
  H18: () => {
    const lid = enamel(
      (g, w, h) => {
        lines(g, w, [
          [24, 16, GOLD],
          [h - 40, 16, GOLD],
        ]);
        g.strokeStyle = GOLD;
        g.lineWidth = 16;
        g.strokeRect(28, 28, w - 56, h - 56);
        g.lineWidth = 6;
        g.strokeRect(60, 60, w - 120, h - 120);
        for (const s of [-1, 1])
          peacock(g, w / 2 + s * w * 0.27, h * 0.56, h * 0.2, { flip: -s, c: GOLD, eye: "#c8213f", tail: "#1fb08f", tail2: GOLD, body: "#f7e3b8" });
        flower(g, w / 2, h / 2, h * 0.2, { n: 10, c: "#c8213f", c2: "#f7b9c0", core: GOLD });
        for (let i = 0; i < 10; i++)
          leaf(
            g,
            w / 2 + sin(((i + 0.5) * TAU) / 10) * h * 0.18,
            h / 2 - cos(((i + 0.5) * TAU) / 10) * h * 0.18,
            h * 0.12,
            ((i + 0.5) * TAU) / 10,
            "#1fb08f",
            GOLD,
          );
      },
      2048,
      1366,
      "#123f86",
    );
    const side = enamel(
      (g, w, h) => {
        lines(g, w, [
          [10, 22, GOLD],
          [h - 32, 22, GOLD],
        ]);
        vine(g, 0, w, h / 2, h * 0.56, { stem: GOLD, c: "#c8213f", c2: "#f7b9c0", leafc: "#1fb08f", core: GOLD, n: 9 });
      },
      2048,
      360,
      "#123f86",
    );
    const r = rng(15);
    const nuts = (cx, cz, f) => [...Array(22)].map((_, i) => f(cx + (r() - 0.5) * 0.92, 0.46 + r() * 0.1 + (i > 14 ? 0.08 : 0), cz + (r() - 0.5) * 0.72));
    const N =
      (c, s, R = 0.11) =>
      (x, y, z) =>
        put(ball(R, mat({ color: c, roughness: 0.6 })), { x, y, z, ry: r() * 6, rx: r() - 0.5, s });
    return scene(
      put(
        group(
          box(2.9, 0.12, 2.0, gold(), {}, 0.03),
          ...[-1, 1].map((s) => plate(2.86, 0.62, side, { y: 0.4, z: s * 1.0, ry: s > 0 ? 0 : PI })),
          ...[-1, 1].map((s) => plate(1.98, 0.62, side, { y: 0.4, x: s * 1.43, ry: (s * PI) / 2 })),
          ...[-1, 1].map((s) => box(2.9, 0.06, 0.07, gold(), { y: 0.68, z: s * 0.98 }, 0.02)),
          ...[-1, 1].map((s) => box(0.07, 0.06, 2.0, gold(), { y: 0.68, x: s * 1.42 }, 0.02)),
          box(2.8, 0.04, 1.9, mat({ color: "#7c1d3a", roughness: 0.9 }), { y: 0.36 }, 0.01),
          box(2.8, 0.34, 0.05, gold(), { y: 0.34 }, 0.01),
          box(0.05, 0.34, 1.9, gold(), { y: 0.34 }, 0.01),
          nuts(-0.7, -0.48, N("#b0713c", [1.35, 0.6, 0.8])),
          nuts(0.7, -0.48, N("#e9d3a6", [1.35, 0.6, 0.7], 0.12)),
          nuts(-0.7, 0.48, N("#a9b765", [1.25, 0.75, 0.75])),
          nuts(0.7, 0.48, N("#5a2f28", [1.15, 0.7, 0.8])),
          put(group(box(2.96, 0.1, 2.06, gold(), {}, 0.03), put(plate(2.86, 1.96, lid), { y: 0.103, rx: -PI / 2 })), { y: 0.86, z: -1.5, rx: 1.18 }),
        ),
        { ry: -0.26, z: 0.2 },
      ),
      { bg: "#e3cfc0", from: [0, 4.3, 6.8], look: [0, 0.72, -0.2], fov: 31, key: 9.5 },
    );
  },
  N45: () => {
    const b = enamel(() => {}, 64, 64, "#144a9c");
    const fan = enamel(
      (g, w) => {
        g.fillStyle = "#0f6b5c";
        g.fillRect(0, 0, w, w);
        const cx = w / 2,
          cy = w * 0.86;
        for (let k = 0; k < 4; k++) {
          const n = [17, 15, 12, 9][k],
            R = w * [0.68, 0.53, 0.39, 0.26][k];
          for (let i = 0; i < n; i++) {
            const a = -PI / 2 + (i / (n - 1) - 0.5) * 2.75;
            g.save();
            g.translate(cx + cos(a) * R, cy + sin(a) * R);
            g.rotate(a + PI / 2);
            g.strokeStyle = GOLD;
            g.lineWidth = 7;
            g.beginPath();
            g.moveTo(0, 60);
            g.lineTo(0, w * 0.13);
            g.stroke();
            g.translate(0, 70);
            petal(g, 190, 74, GOLD);
            g.translate(0, -12);
            petal(g, 158, 58, k % 2 ? "#1fb08f" : "#1a6fc0");
            g.translate(0, -20);
            petal(g, 108, 36, "#0d2f6b");
            dot(g, 0, -58, 17, "#c8213f");
            g.restore();
          }
        }
      },
      2048,
      2048,
    );
    const parts = [
      S.ell(0, 1.02, 0, 0.4, 0.5, 0.42),
      ...S.chain(
        [
          [0, 1.3, 0.12],
          [0, 1.72, 0.26],
          [0, 2.02, 0.2],
          [0, 2.14, 0.26],
        ],
        (t) => 0.23 - t * 0.09,
      ),
      S.ell(0, 2.18, 0.3, 0.16, 0.16, 0.19),
    ];
    const body = blob(parts, mat({ color: "#fff", roughness: 0.12 }), {
      k: 0.13,
      lo: [-0.7, 0.3, -0.6],
      hi: [0.7, 2.6, 0.8],
      step: 0.014,
      paint: (x, y, z) => {
        const a = Math.atan2(x, z);
        if (y < 1.55) {
          const u = (((a * 3.4 + floorI(y * 9) * 0.5) % 1) + 1) % 1,
            v = (((y * 9) % 1) + 1) % 1;
          const d = hypot((u - 0.5) * 0.9, v - 0.15);
          return abs(d - 0.52) < 0.055 ? "#e8b74e" : d < 0.2 ? "#1fb08f" : "#144a9c";
        }
        if (abs(y - 1.62) < 0.035) return "#e8b74e";
        return "#1a5fb8";
      },
    });
    return scene(
      group(
        put(
          cutout(
            (g) => {
              g.beginPath();
              for (let i = 0; i <= 60; i++) {
                const a = -PI / 2 + (i / 60 - 0.5) * 2.95,
                  R = 700 + 34 * abs(sin((i / 60) * PI * 17));
                g.lineTo(500 + cos(a) * R * 0.66, 860 + sin(a) * R);
              }
              g.lineTo(500, 900);
              g.closePath();
              g.fill();
            },
            fan,
            { scale: 3.5, thick: 0.06, round: 14, back: true, cells: 460 },
          ),
          { y: 1.98, z: -0.42, rx: -0.08 },
        ),
        body,
        lathe(
          [
            [0.001, 0],
            [0.8, 0, true],
            [0.84, 0.08],
            [0.7, 0.16, true],
            [0.4, 0.22],
            [0.26, 0.44],
            [0.3, 0.62],
          ],
          gold(),
        ),
        put(
          lathe(
            [
              [0.001, 0],
              [0.055, 0],
              [0.001, 0.24],
            ],
            gold(),
          ),
          { y: 2.17, z: 0.46, rx: PI / 2 + 0.25 },
        ),
        [-1, 1].map((s) =>
          group(
            ball(0.034, mat({ color: "#fff", roughness: 0.2 }), s * 0.115, 2.23, 0.4),
            ball(0.02, mat({ color: "#111", roughness: 0.2 }), s * 0.13, 2.235, 0.422),
          ),
        ),
        [-0.12, -0.04, 0.04, 0.12].map((x) =>
          group(
            tube(
              [
                [x * 0.3, 2.3, 0.26],
                [x, 2.52, 0.24],
              ],
              0.01,
              gold(),
              { seg: 4 },
            ),
            gem("#c8213f", 0.036, x, 2.55, 0.24, [1, 1, 1]),
          ),
        ),
        ring(0.195, 0.026, gold(), { y: 1.62, z: 0.215, rx: PI / 2 - 0.3 }),
        gem("#c8213f", 0.07, 0, 1.5, 0.42),
      ),
      { bg: "#ecd9bd", from: [0, 2.2, 8.2], look: [0, 1.62, 0], fov: 28, key: 9.5 },
    );
  },
  N46: () => {
    const sd = enamel(
      (g, w, h) => {
        lines(g, w, [
          [8, 26, GOLD],
          [h - 34, 26, GOLD],
        ]);
        for (let i = 0; i < 12; i++) {
          const x = ((i + 0.5) * w) / 12;
          flower(g, x, h / 2, h * 0.25, { n: 8, c: i % 2 ? "#f0a21f" : "#f7b9c0", c2: "#c8213f", core: GOLD });
          leaf(g, x + w / 24, h * 0.72, h * 0.42, 0, "#1fb08f", GOLD);
        }
      },
      2048,
      340,
      "#a81f3f",
    );
    const tp = enamel(
      (g, w) => {
        g.fillStyle = "#a81f3f";
        g.fillRect(0, 0, w, w);
        arcs(g, w / 2, w / 2, w * 0.47, GOLD, 24);
        mandala(g, w / 2, w / 2, w * 0.43, [GOLD, "#1fb08f", "#f7b9c0"], 16);
      },
      1024,
      1024,
    );
    const dome = (at) =>
      put(
        group(
          put(
            mesh(
              new THREE.SphereGeometry(0.96, 96, 40, 0, TAU, 0, PI / 2),
              (() => {
                const m = enamel(
                  (g, w, h) => {
                    lines(g, w, [
                      [h - 40, 30, GOLD],
                      [h * 0.3, 12, GOLD],
                    ]);
                    for (let i = 0; i < 14; i++) {
                      const x = ((i + 0.5) * w) / 14;
                      g.save();
                      g.translate(x, h * 0.92);
                      petal(g, h * 0.56, w * 0.034, GOLD);
                      g.translate(0, -h * 0.03);
                      petal(g, h * 0.48, w * 0.026, i % 2 ? "#1fb08f" : "#f0a21f");
                      g.restore();
                    }
                  },
                  2048,
                  512,
                  "#a81f3f",
                );
                return m;
              })(),
            ),
            { s: [1, 0.52, 1] },
          ),
          lathe(
            [
              [0.14, 0.48],
              [0.07, 0.56],
              [0.14, 0.66],
              [0.001, 0.82],
            ],
            gold(),
          ),
          ring(0.95, 0.035, gold(), { rx: PI / 2 }),
        ),
        at,
      );
    return scene(
      group(
        put(
          group(
            spin(
              [
                [0.88, 0.1],
                [0.97, 0.18],
                [0.97, 0.62],
                [0.93, 0.7],
              ],
              sd,
            ),
            lathe(
              [
                [0.001, 0],
                [0.84, 0, true],
                [0.88, 0.1],
              ],
              gold(),
            ),
            ring(0.94, 0.03, gold(), { y: 0.7, rx: PI / 2 }),
            dome({ y: 0.72 }),
          ),
          { x: -0.98, z: -0.35 },
        ),
        put(
          group(
            spin(
              [
                [0.88, 0.1],
                [0.97, 0.18],
                [0.97, 0.62],
                [0.93, 0.7],
              ],
              sd,
            ),
            lathe(
              [
                [0.001, 0],
                [0.84, 0, true],
                [0.88, 0.1],
              ],
              gold(),
            ),
            ring(0.94, 0.03, gold(), { y: 0.7, rx: PI / 2 }),
            lathe(
              [
                [0.9, 0.5],
                [0.6, 0.64],
                [0.3, 0.86],
                [0.001, 0.94],
              ],
              mat({ color: "#c3141f", roughness: 1 }),
              { ripple: (a, y) => 1 + 0.03 * noise(a * 6, y * 20, 3) },
            ),
          ),
          { x: 1.08, z: 0.2 },
        ),
      ),
      { bg: "#dcd6bf", from: [0, 3.2, 7.2], look: [0.04, 0.56, 0], fov: 34, key: 9.5 },
    );
  },
  N47: () =>
    scene(
      group(
        spin(
          [
            [0.42, 0.06],
            [0.3, 0.2],
            [0.72, 0.6],
            [0.88, 1.04],
            [0.7, 1.46],
            [0.3, 1.8],
            [0.19, 2.16],
            [0.19, 2.6],
            [0.28, 2.84],
          ],
          enamel(
            (g, w, h) => {
              lines(g, w, [
                [h - 60, 60, GOLD],
                [h - 196, 20, GOLD],
                [h - 230, 8, GOLD],
                [h - 640, 20, GOLD],
                [h - 662, 8, GOLD],
                [h - 850, 16, GOLD],
                [0, 50, GOLD],
              ]);
              for (let i = 0; i < 8; i++) {
                const x = ((i + 0.5) * w) / 8;
                g.save();
                g.translate(x, h - 262);
                petal(g, 350, 150, GOLD);
                g.translate(0, -16);
                petal(g, 316, 130, i % 2 ? "#c8213f" : "#0f7a66");
                g.restore();
                flower(g, x, h - 420, 74, { n: 8, c: "#f7e3b8", c2: i % 2 ? "#f0a21f" : "#e8605a", core: GOLD });
                leaf(g, x, h - 270, 90, 0.5, i % 2 ? "#1fb08f" : "#8fd0b4");
                leaf(g, x, h - 270, 90, -0.5, i % 2 ? "#1fb08f" : "#8fd0b4");
                star(g, x + w / 16, h - 560, 30, GOLD, 8, 0.5);
                star(g, x + w / 16, h - 270, 24, GOLD, 6, 0.5);
              }
              for (let i = 0; i < 16; i++) {
                leaf(g, ((i + 0.5) * w) / 16, h - 680, 150, 0, i % 2 ? "#1fb08f" : "#e8605a", GOLD);
              }
              for (let y = 80; y < 160; y += 36) beads(g, 32, w, y, 64, 11, GOLD);
            },
            2048,
            1024,
            "#123f86",
          ),
        ),
        lathe(
          [
            [0.001, 0],
            [0.5, 0, true],
            [0.52, 0.05],
            [0.42, 0.08],
          ],
          gold(),
        ),
        ring(0.285, 0.035, gold(), { y: 2.84, rx: PI / 2 }),
        lathe(
          [
            [0.28, 2.86],
            [0.24, 2.96],
            [0.1, 3.04],
            [0.14, 3.16],
            [0.05, 3.28],
            [0.001, 3.36],
          ],
          gold(),
        ),
        tube(
          [
            [0.22, 2.5, 0],
            [0.75, 2.45, 0],
            [0.98, 1.95, 0],
            [0.86, 1.4, 0],
            [0.74, 1.3, 0],
          ],
          0.05,
          gold(),
        ),
      ),
      { bg: "#ead9c6", from: [0, 2.2, 8.6], look: [0.05, 1.64, 0], fov: 26, key: 9.5 },
    ),
};
const floorI = Math.floor;
