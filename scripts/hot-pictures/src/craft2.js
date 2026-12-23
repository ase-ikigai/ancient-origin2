import * as C from "./core.js";
import * as M from "./motifs.js";
import { tassel } from "./wear.js";
import { marigold, eyes } from "./craft1.js";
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
} = C;
const { flower, buti, paisley, vine, temple, dot, leaf, peacock, elephant, elephantPath, star, arcs, beads, mandala, scatter, lotus, petal } = M;
const CO = "#1c4c9f",
  TU = "#2fa3b4",
  NA = "#12306b",
  WH = "#f3f4ee",
  YE = "#e3b23c";
const blue = (draw, w = 2048, h = 1024, ground = WH) =>
  glazed(
    paint(w, h, (g) => {
      g.fillStyle = ground;
      g.fillRect(0, 0, w, h);
      draw(g, w, h);
    }),
  );
const lines = (g, w, list) => {
  for (const [y, t, c] of list) {
    g.fillStyle = c;
    g.fillRect(0, y, w, t);
  }
};
const vines = (g, w, y, h, n) => {
  for (let i = 0; i < n * 4; i++) {
    dot(g, ((i + 0.5) * w) / n / 4, y + (i % 2 ? -1 : 1) * h * 0.52, h * 0.028, i % 4 < 2 ? TU : CO);
  }
  vine(g, 0, w, y, h, { stem: NA, c: CO, c2: "#9ec3ea", leafc: TU, core: YE, n });
};
const jal = (g, w, y0, y1, n, s) => {
  for (let y = y0, r = 0; y < y1; y += s * 1.7, r++)
    for (let i = 0; i < n; i++) {
      const x = ((i + (r % 2) / 2) * w) / n + 30;
      for (const a of [0.7, -0.7, 2.4, -2.4]) leaf(g, x, y, s * 1.05, a, TU);
      flower(g, x, y, s * 0.72, { n: 8, c: CO, c2: "#9ec3ea", core: YE });
    }
};
const spin = (pts, m, at = {}) => put(lathe(pts, m), { ry: PI, ...at });
const pegs = (n, w, y, z, m) =>
  [...Array(n)].map((_, i) => {
    const x = (i / (n - 1) - 0.5) * w;
    return tube(
      [
        [x, y, z],
        [x, y - 0.04, z + 0.12],
        [x, y - 0.24, z + 0.14],
        [x, y - 0.33, z + 0.24],
        [x, y - 0.24, z + 0.34],
        [x, y - 0.17, z + 0.35],
      ],
      0.034,
      m,
    );
  });
const chess = (k, m, at) => {
  const base = [
    [0.001, 0],
    [0.17, 0, true],
    [0.175, 0.05],
    [0.12, 0.1],
    [0.075, 0.2],
  ];
  const P = {
    p: [...base, [0.06, 0.3], [0.1, 0.33], [0.06, 0.36, true], [0.1, 0.42], [0.09, 0.5], [0.001, 0.54]],
    r: [...base, [0.08, 0.4], [0.12, 0.44], [0.13, 0.56, true], [0.09, 0.56, true], [0.09, 0.5], [0.001, 0.5]],
    b: [...base, [0.065, 0.42], [0.1, 0.46], [0.06, 0.49, true], [0.1, 0.58], [0.05, 0.7], [0.03, 0.73], [0.03, 0.76], [0.001, 0.78]],
    q: [...base, [0.07, 0.5], [0.11, 0.54], [0.07, 0.57, true], [0.13, 0.76, true], [0.06, 0.74], [0.04, 0.8], [0.001, 0.84]],
    k: [...base, [0.075, 0.54], [0.12, 0.58], [0.08, 0.61, true], [0.13, 0.8], [0.07, 0.85], [0.001, 0.87]],
  };
  if (k === "n")
    return put(
      group(
        lathe([...base, [0.07, 0.22], [0.001, 0.24]], m, { seg: 40 }),
        cutout(
          (g) => {
            g.beginPath();
            g.moveTo(300, 950);
            g.lineTo(720, 950);
            g.bezierCurveTo(780, 700, 760, 300, 520, 120);
            g.lineTo(470, 40);
            g.lineTo(420, 160);
            g.bezierCurveTo(300, 230, 240, 380, 170, 480);
            g.lineTo(230, 570);
            g.lineTo(420, 480);
            g.bezierCurveTo(470, 640, 300, 760, 300, 950);
            g.fill();
          },
          m,
          { scale: 0.52, thick: 0.05, round: 160, back: true, cells: 90, at: { y: 0.42 } },
        ),
      ),
      at,
    );
  return put(
    group(
      lathe(P[k], m, { seg: 40, fine: 5 }),
      k === "k" && box(0.03, 0.13, 0.03, m, { y: 0.86 }, 0.008),
      k === "k" && box(0.09, 0.03, 0.03, m, { y: 0.92 }, 0.008),
    ),
    at,
  );
};
const doll = (o) => {
  const { skin = "#e0a36f", robe, trim, hair = "#1b1310", scale = 1 } = o;
  const body = paint(2048, 1024, (g, w, h) => {
    g.fillStyle = robe;
    g.fillRect(0, 0, w, h);
    lines(g, w, [
      [h - 60, 60, trim],
      [h - 90, 12, "#fff3d8"],
      [h - 250, 10, trim],
      [h - 280, 6, "#fff3d8"],
    ]);
    for (let x = 0; x < w; x += 128) {
      flower(g, x + 64, h - 165, 44, { n: 7, c: trim, c2: "#fff3d8", core: robe });
      dot(g, x, h - 165, 10, "#fff3d8");
      star(g, x + 64, h - 350, 16, trim, 4, 0.5);
      star(g, x, h - 430, 16, trim, 4, 0.5);
    }
    o.draw?.(g, w, h);
  });
  const face = paint(1024, 512, (g, w, h) => {
    g.fillStyle = skin;
    g.fillRect(0, 0, w, h);
    g.fillStyle = hair;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(w, 0);
    g.lineTo(w, h * 0.86);
    g.lineTo(w * 0.7, h * 0.86);
    g.quadraticCurveTo(w * 0.68, h * 0.3, w * 0.5, h * 0.27);
    g.quadraticCurveTo(w * 0.32, h * 0.3, w * 0.3, h * 0.86);
    g.lineTo(0, h * 0.86);
    g.fill();
    for (const s of [-1, 1]) {
      const x = w / 2 + s * 66;
      g.fillStyle = "#fff";
      g.beginPath();
      g.ellipse(x, h * 0.5, 30, 19, 0, 0, TAU);
      g.fill();
      dot(g, x, h * 0.5, 14, "#17110e");
      dot(g, x + 4, h * 0.485, 4, "#fff");
      g.strokeStyle = "#17110e";
      g.lineWidth = 8;
      g.beginPath();
      g.moveTo(x - 36, h * 0.415);
      g.quadraticCurveTo(x, h * 0.36, x + 36, h * 0.415);
      g.stroke();
      dot(g, x + s * 22, h * 0.63, 20, "rgba(214,84,70,.45)");
    }
    dot(g, w / 2, h * 0.39, 11, "#c8213f");
    g.strokeStyle = "#b32638";
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(w / 2 - 28, h * 0.68);
    g.quadraticCurveTo(w / 2, h * 0.75, w / 2 + 28, h * 0.68);
    g.stroke();
    o.moustache &&
      ((g.strokeStyle = "#17110e"),
      (g.lineWidth = 11),
      g.beginPath(),
      g.moveTo(w / 2 - 54, h * 0.6),
      g.quadraticCurveTo(w / 2 - 22, h * 0.665, w / 2, h * 0.63),
      g.quadraticCurveTo(w / 2 + 22, h * 0.665, w / 2 + 54, h * 0.6),
      g.stroke());
  });
  const f = mesh(new THREE.SphereGeometry(0.44, 64, 48), glazed(face));
  f.rotation.y = -PI / 2;
  return { body: glazed(body), head: f };
};
const print = (draw, ground) =>
  cloth(
    paint(2048, 2048, (g) => {
      g.fillStyle = ground;
      g.fillRect(0, 0, 2048, 2048);
      draw(g);
      weave(g, 2048, 2048, 9);
    }),
    { sheen: 0.15 },
  );
const mir = (g, x, y, r, c) => {
  dot(g, x, y, r * 1.5, c);
  dot(g, x, y, r * 1.15, "#f6e9c8");
  dot(g, x, y, r, SILVER);
};

export default {
  // ---- toys
  H16: () => {
    const mk = (man, at) => {
      const d = doll(man ? { robe: "#2453a6", trim: "#f2b632", moustache: true } : { robe: "#c8213f", trim: "#f2b632" });
      const sk = print(
        (g) => {
          const c = man ? ["#f2b632", "#c8213f"] : ["#f2b632", "#1f9a8c"];
          for (let y = 0; y < 1500; y += 190)
            for (let x = 0; x < 2048; x += 128) flower(g, x + ((y / 190) % 2) * 64 + 64, y + 90, 40, { n: 7, c: c[0], c2: "#fff3d8", core: c[1] });
          lines(g, 2048, [
            [1560, 30, GOLD],
            [1590, 200, c[1]],
            [1790, 24, GOLD],
            [1814, 234, c[0]],
          ]);
          for (let x = 0; x < 2048; x += 128) mir(g, x + 64, 1690, 32, "#fff3d8");
        },
        man ? "#2453a6" : "#c8213f",
      );
      sk.map.repeat.set(2, 1);
      sk.metalnessMap.repeat.set(2, 1);
      const arm = (s) =>
        group(
          tube(
            [
              [s * 0.3, 1.72, 0],
              [s * 0.62, 1.5, 0.08],
              [s * 0.72, 1.18, 0.2],
            ],
            0.105,
            mat({ color: man ? "#2453a6" : "#c8213f", roughness: 0.8 }),
          ),
          ball(0.095, mat({ color: "#e0a36f", roughness: 0.4 }), s * 0.73, 1.1, 0.23),
          ring(0.11, 0.022, brass(), { x: s * 0.71, y: 1.22, z: 0.18, rx: PI / 2 }),
        );
      const str = mat({ color: "#6b5a48", roughness: 1 });
      return put(
        group(
          lathe(
            [
              [0.96, 0],
              [0.76, 0.5],
              [0.42, 1.1],
              [0.3, 1.34],
              [0.33, 1.56],
              [0.36, 1.74],
              [0.2, 1.86],
              [0.14, 1.96],
            ],
            sk,
            { seg: 400, ripple: (a, y) => 1 + 0.085 * smooth(1.3, 0, y) * cos(a * 15) },
          ),
          arm(1),
          arm(-1),
          put(
            group(
              d.head,
              man
                ? group(
                    lathe(
                      [
                        [0.45, 0.12],
                        [0.52, 0.2],
                        [0.5, 0.34],
                        [0.36, 0.5],
                        [0.12, 0.58],
                        [0.001, 0.58],
                      ],
                      mat({ color: "#e8562f", roughness: 0.75 }),
                      { ripple: (a, y) => 1 + 0.05 * sin(a * 5 + y * 26) },
                    ),
                    ball(0.09, brass(), 0, 0.36, 0.5),
                    put(ball(0.1, mat({ color: "#f2b632", roughness: 0.7 })), { y: 0.68, z: 0.1, s: [0.55, 1.9, 0.4] }),
                  )
                : group(
                    put(
                      mesh(
                        new THREE.SphereGeometry(0.5, 64, 40, 0, TAU, 0, PI * 0.62),
                        print((g) => {
                          beads(g, 60, 2048, 1000, 160, 26, "#fff3d8");
                          beads(g, 60, 2048, 1500, 160, 26, "#fff3d8");
                        }, "#f2b632"),
                      ),
                      { rx: -0.62, z: -0.06 },
                    ),
                    ball(0.05, brass(), 0, 0.4, 0.33),
                    ring(0.075, 0.012, brass(), { x: 0.1, y: -0.07, z: 0.44 }),
                  ),
            ),
            { y: 2.24 },
          ),
          ring(0.21, 0.032, brass(), { y: 1.88, rx: PI / 2 }),
          tube(
            [
              [0, 2.75, 0],
              [0, 5.5, 0],
            ],
            0.009,
            str,
            { seg: 2 },
          ),
          tube(
            [
              [0.73, 1.2, 0.23],
              [0.4, 5.5, 0],
            ],
            0.009,
            str,
            { seg: 2 },
          ),
          tube(
            [
              [-0.73, 1.2, 0.23],
              [-0.4, 5.5, 0],
            ],
            0.009,
            str,
            { seg: 2 },
          ),
        ),
        at,
      );
    };
    return scene(group(mk(true, { x: -1.02, y: -1.42, z: 1.3, ry: 0.16 }), mk(false, { x: 1.02, y: -1.5, z: 1.45, ry: -0.16 })), {
      bg: "#e7cfa6",
      table: false,
      from: [0, 0.35, 9.4],
      look: [0, 0.12, 0.8],
      fov: 28,
    });
  },
  H09: () => {
    const L = wood("pale", {}, 3),
      D = wood("dark", {}, 4),
      F = wood("sheesham", {}, 6);
    const b = texture(
      paint(2048, 2048, (g) => {
        const a = C.woodCanvas("#dcb887", "#b98d59", 5, 1024, 1024, 6),
          c = C.woodCanvas("#5b3420", "#2a140b", 6, 1024, 1024, 8);
        for (let y = 0; y < 8; y++)
          for (let x = 0; x < 8; x++) g.drawImage((x + y) % 2 ? c : a, (x * 97) % 700, (y * 61) % 700, 256, 256, x * 256, y * 256, 256, 256);
      }),
    );
    const row = "rnbqkbnr";
    const X = (i) => (i - 3.5) * 0.44;
    return scene(
      put(
        group(
          box(3.95, 0.26, 1.96, F, { z: -0.99 }, 0.03),
          box(3.95, 0.26, 1.96, F, { z: 0.99 }, 0.03),
          put(plate(3.52, 3.52, mat({ map: b, roughness: 0.3 })), { y: 0.263, rx: -PI / 2 }),
          ...[-1.1, 1.1].map((x) => box(0.3, 0.06, 0.12, brass(), { x, y: 0.215, z: 0 }, 0.01)),
          box(3.6, 0.012, 0.012, D, { y: 0.262 }, 0.003),
          ...[...row].flatMap((k, i) => [
            chess(k, D, { x: X(i), y: 0.265, z: X(0), s: 0.92 }),
            chess("p", D, { x: X(i), y: 0.265, z: X(i === 3 ? 3 : 1), s: 0.92 }),
            chess("p", L, { x: X(i), y: 0.265, z: X(i === 4 ? 4 : 6), s: 0.92 }),
            chess(k, L, { x: X(i), y: 0.265, z: X(7), s: 0.92, ry: PI }),
          ]),
        ),
        { ry: 0.55 },
      ),
      { bg: "#cbd3c9", from: [0, 4.3, 7.0], look: [0, 0.2, 0], fov: 31 },
    );
  },
  H19: () => {
    const top = (cs, at) => {
      const c = glazed(
        paint(64, 1024, (g) => {
          cs.forEach((k, i) => {
            g.fillStyle = k;
            g.fillRect(0, (i * 1024) / cs.length, 64, 1024 / cs.length + 1);
          });
        }),
      );
      return put(
        group(
          lathe(
            [
              [0.03, 0.12],
              [0.13, 0.24],
              [0.42, 0.52],
              [0.66, 0.82],
              [0.7, 1.0],
              [0.58, 1.14],
              [0.3, 1.22],
              [0.12, 1.26],
            ],
            c,
          ),
          lathe(
            [
              [0.001, 0],
              [0.035, 0.03],
              [0.04, 0.16],
            ],
            steel(),
          ),
          lathe(
            [
              [0.12, 1.24],
              [0.075, 1.34],
              [0.07, 1.62],
              [0.11, 1.7],
              [0.001, 1.78],
            ],
            lacquer(cs[1]),
          ),
        ),
        at,
      );
    };
    const lean = (x, z, ry, cs, s = 1) => put(group(top(cs, { rz: -1.02, y: 0.075 * s, s })), { x, z, ry });
    return scene(
      group(
        top(["#c8213f", "#f2b632", "#c8213f", "#f6efdc", "#1f7a6d", "#f2b632"], { x: 0.0, z: -0.75, rz: -0.1, s: 1.08 }),
        lean(-1.75, 0.3, 0.3, ["#2453a6", "#f2b632", "#f6efdc", "#c8213f", "#2453a6", "#f6efdc"]),
        lean(0.72, 0.75, -0.5, ["#1f7a6d", "#f2b632", "#e8562f", "#f6efdc", "#1f7a6d"], 0.95),
        lean(-0.95, 1.35, 0.1, ["#e8562f", "#f6efdc", "#7b3f98", "#f2b632", "#7b3f98"], 0.78),
        tube(
          [
            [-2.1, 0.03, 1.75],
            [-1.2, 0.03, 2.05],
            [-0.3, 0.03, 1.75],
            [0.5, 0.03, 2.1],
            [1.4, 0.03, 1.7],
            [2.0, 0.03, 2.0],
          ],
          0.028,
          mat({ color: "#efe3c8", roughness: 1 }),
        ),
      ),
      { bg: "#e9d3b0", from: [0, 2.9, 7.2], look: [0, 0.7, 0.1], fov: 34 },
    );
  },
  H20: () => {
    const W = wood("sheesham", {}, 10);
    const r = rng(9);
    const pit = (g, w, h) => {
      g.fillStyle = "#fff";
      g.fillRect(0, 0, w, h);
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 7; i++) {
          const x = 95 + i * 135,
            y = h * (0.28 + j * 0.44);
          const q = g.createRadialGradient(x, y, 8, x, y, 56);
          q.addColorStop(0, "#000");
          q.addColorStop(0.6, "#333");
          q.addColorStop(1, "#fff");
          g.fillStyle = q;
          g.beginPath();
          g.arc(x, y, 57, 0, TAU);
          g.fill();
        }
    };
    const cw = ["#f5efe0", "#e9d8b4", "#c8213f", "#f5efe0"];
    const seeds = [...Array(14)].flatMap((_, n) => {
      const i = n % 7,
        j = (n / 7) | 0,
        x = (0.095 + i * 0.135 - 0.5) * 4.6,
        z = (0.28 + j * 0.44 - 0.5) * 1.6;
      return [...Array(5)].map((_, k) =>
        put(ball(0.062, mat({ color: cw[(n + k) % 4], roughness: 0.25 })), {
          x: x + (k ? cos(k * 1.57 + n) * 0.105 : 0),
          y: 0.36 + (k ? 0.03 : 0.07),
          z: z + (k ? sin(k * 1.57 + n) * 0.105 : 0),
          ry: r() * 6,
          s: [1.25, 0.75, 0.85],
        }),
      );
    });
    return scene(
      put(
        group(
          box(4.72, 0.4, 1.72, W, {}, 0.05),
          carved(pit, W, { w: 4.6, h: 1.6, depth: 0.22, n: 640, at: { y: 0.21, rx: -PI / 2 } }),
          seeds,
          ...[-1, 1].map((s) =>
            put(
              cutout(
                (g) => {
                  g.beginPath();
                  g.ellipse(500, 500, 230, 420, 0, 0, TAU);
                  g.fill();
                },
                W,
                { scale: 1.7, thick: 0.1, round: 60, back: true, cells: 160 },
              ),
              { x: s * 2.42, y: 0.24, rx: PI / 2 },
            ),
          ),
          [...Array(9)].map((_, k) =>
            put(ball(0.075, mat({ color: cw[k % 4], roughness: 0.25 })), {
              x: -1.2 + r() * 2.6,
              y: 0.05,
              z: 1.35 + r() * 0.6,
              ry: r() * 6,
              s: [1.25, 0.75, 0.85],
            }),
          ),
        ),
        { ry: -0.3, s: 0.84 },
      ),
      { bg: "#d5cdb8", from: [0, 4.4, 6.6], look: [0, 0.16, 0.15], fov: 34 },
    );
  },
  N18: () => {
    const f = [
      S.ell(0, 1.3, 0, 0.42, 0.62, 0.4, 0.22),
      S.ell(0.22, 1.98, 0, 0.32, 0.32, 0.3),
      ...S.chain(
        [
          [-0.22, 0.95, 0],
          [-0.52, 0.45, 0],
          [-0.8, -0.12, 0],
        ],
        (t) => 0.2 - t * 0.1,
      ),
    ];
    const beak = S.chain(
      [
        [0.5, 2.02, 0],
        [0.66, 1.96, 0],
        [0.66, 1.8, 0],
      ],
      (t) => 0.13 - t * 0.1,
    );
    beak.forEach((b) => (b.k = 0.03));
    const wing = (z) => {
      const w = S.ell(-0.12, 1.22, z * 0.36, 0.26, 0.56, 0.1, 0.36);
      w.k = 0.03;
      return w;
    };
    const col = (x, y, z) => {
      if (x > 0.5 && y < 2.14 && y > 1.6) return "#d8302f";
      if (hypot(x - 0.36, y - 2.06) < 0.045 && abs(z) > 0.15) return "#111";
      if (hypot(x - 0.36, y - 2.06) < 0.09 && abs(z) > 0.15) return "#fff";
      const ny = y - 1.7 - (x - 0.12) * 0.25;
      if (abs(ny) < 0.028) return "#f2b632";
      if (abs(ny + 0.07) < 0.03) return "#d8302f";
      if (abs(z) > 0.3 && y > 0.7 && y < 1.75) {
        const t = (((y * 6 + x * 2) % 1) + 1) % 1;
        return t < 0.2 ? "#f2b632" : t < 0.5 ? "#17683f" : "#2f9a52";
      }
      if (x > 0.16 && y < 1.6) {
        const u = (((y * 7) % 1) + 1) % 1,
          v = (((z * 7) % 1) + 1) % 1;
        return hypot(u - 0.5, v - 0.5) < 0.24 ? "#d8302f" : "#bcd94a";
      }
      if (y < 0.75) return (((y * 5) % 1) + 1) % 1 < 0.28 ? "#f2b632" : "#17683f";
      return "#2f9a52";
    };
    const pd = glazed(
      paint(1024, 256, (g, w, h) => {
        g.fillStyle = "#c8213f";
        g.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 64) {
          flower(g, x + 32, h / 2, 34, { n: 6, c: "#f2b632", c2: "#fff3d8", core: "#17683f" });
        }
        lines(g, w, [
          [24, 12, "#fff3d8"],
          [h - 36, 12, "#fff3d8"],
        ]);
      }),
    );
    return scene(
      put(
        group(
          put(
            blob([...f, ...beak, wing(1), wing(-1)], mat({ color: "#fff", roughness: 0.22 }), {
              k: 0.09,
              lo: [-1.1, -0.35, -0.65],
              hi: [0.95, 2.45, 0.65],
              step: 0.015,
              paint: col,
            }),
            { y: 0.55 },
          ),
          ...[-1, 1].map((s) => rod(0.045, 0.36, lacquer("#f2b632"), { x: 0.05, y: 1.1, z: s * 0.14 })),
          spin(
            [
              [0.62, 0.42],
              [0.66, 0.5],
              [0.66, 0.86],
              [0.6, 0.94],
            ],
            pd,
          ),
          rod(0.6, 0.03, lacquer("#1f7a6d"), { y: 0.93 }),
          lathe(
            [
              [0.001, 0],
              [0.86, 0, true],
              [0.9, 0.1],
              [0.84, 0.2, true],
              [0.7, 0.26],
              [0.62, 0.42],
              [0.001, 0.42],
            ],
            lacquer("#1f7a6d"),
          ),
          ring(0.88, 0.035, lacquer("#f2b632"), { y: 0.1, rx: PI / 2 }),
        ),
        { ry: -0.5 },
      ),
      { bg: "#edd9b6", from: [0, 2.2, 8.4], look: [-0.06, 1.44, 0], fov: 25 },
    );
  },
  // ---- channapatna
  H29: () => {
    const cs = ["#c8213f", "#e8762b", "#f0b429", "#3f8f4a", "#2a6fb0", "#7b3f98"];
    return scene(
      group(
        rod(1.05, 0.2, lacquer("#e6b04a"), { y: 0.1 }),
        ring(1.03, 0.1, lacquer("#e6b04a"), { y: 0.1, rx: PI / 2 }),
        cs.map((c, i) => put(mesh(new THREE.TorusGeometry(0.72 - i * 0.082, 0.215 - i * 0.006, 40, 120), lacquer(c)), { y: 0.41 + i * 0.385, rx: PI / 2 })),
        rod(0.13, 2.6, lacquer("#e6b04a"), { y: 1.4 }),
        ball(0.33, lacquer("#c8213f"), 0, 2.86, 0),
        put(mesh(new THREE.TorusGeometry(0.42, 0.18, 40, 100), lacquer("#1f9a8c")), { x: 1.55, y: 0.18, z: 0.8, rx: PI / 2 }),
      ),
      { bg: "#dce2d0", from: [0, 2.6, 8.4], look: [0.15, 1.38, 0], fov: 27 },
    );
  },
  N19: () => {
    const h = lacquer("#e6b04a");
    return scene(
      group(
        put(
          group(
            rod(0.1, 2.2, h, { y: 0.2 }),
            lathe(
              [
                [0.001, -1.12],
                [0.2, -1.08],
                [0.26, -0.94],
                [0.18, -0.8],
                [0.1, -0.72],
              ],
              lacquer("#c8213f"),
            ),
            lathe(
              [
                [0.1, 1.0],
                [0.36, 1.1],
                [0.52, 1.36],
                [0.52, 1.62],
                [0.36, 1.88],
                [0.001, 1.98],
              ],
              glazed(
                paint(64, 1024, (g) =>
                  ["#c8213f", "#f0b429", "#c8213f", "#3f8f4a", "#f0b429", "#3f8f4a", "#c8213f"].forEach((c, i) => {
                    g.fillStyle = c;
                    g.fillRect(0, i * 147, 64, 148);
                  }),
                ),
              ),
            ),
            ["#2a6fb0", "#f0b429", "#3f8f4a"].map((c, i) =>
              put(mesh(new THREE.TorusGeometry(0.28, 0.1, 30, 80), lacquer(c)), { y: 0.42 + i * 0.2, rx: PI / 2 + (i - 1) * 0.12 }),
            ),
          ),
          { rz: -1.12, y: 0.55, x: -0.35, z: 0.2, ry: 0.35 },
        ),
        put(
          group(
            ring(0.62, 0.11, lacquer("#7b3f98")),
            [0, 1, 2, 3, 4].map((i) => {
              const a = -PI / 2 + (i - 2) * 0.42;
              return ball(0.17, lacquer(["#c8213f", "#f0b429", "#1f9a8c", "#f0b429", "#c8213f"][i]), cos(a) * 0.62, sin(a) * 0.62, 0);
            }),
          ),
          { x: 1.0, y: 0.17, z: -0.6, rx: -PI / 2 },
        ),
      ),
      { bg: "#e4d5df", from: [0, 3.4, 6.6], look: [0, 0.4, 0], fov: 29 },
    );
  },
  N20: () => {
    const wh = (x, z, r = 0.24, c = "#c8213f") =>
      group(put(rod(r, 0.12, lacquer(c)), { x, y: r, z, rx: PI / 2 }), put(rod(r * 0.45, 0.14, lacquer("#f0b429")), { x, y: r, z, rx: PI / 2 }));
    const car = (x, c, load) =>
      group(
        box(1.05, 0.16, 0.78, wood("pale", {}, 2), { x, y: 0.3 }, 0.03),
        box(1.0, 0.42, 0.72, lacquer(c), { x, y: 0.46 }, 0.05),
        load,
        wh(x - 0.3, 0.42),
        wh(x + 0.3, 0.42),
        wh(x - 0.3, -0.42),
        wh(x + 0.3, -0.42),
      );
    return scene(
      put(
        group(
          box(1.5, 0.16, 0.8, wood("pale", {}, 2), { x: 1.35, y: 0.32 }, 0.03),
          put(rod(0.33, 0.95, lacquer("#3f8f4a")), { x: 1.6, y: 0.8, rz: PI / 2 }),
          put(ring(0.33, 0.04, lacquer("#f0b429")), { x: 1.9, y: 0.8, ry: PI / 2 }),
          put(ring(0.33, 0.04, lacquer("#f0b429")), { x: 1.35, y: 0.8, ry: PI / 2 }),
          ball(0.12, lacquer("#c8213f"), 2.12, 0.8, 0),
          box(0.55, 0.85, 0.74, lacquer("#c8213f"), { x: 0.92, y: 0.48 }, 0.04),
          box(0.72, 0.1, 0.88, lacquer("#f0b429"), { x: 0.92, y: 1.32 }, 0.04),
          lathe(
            [
              [0.1, 1.08],
              [0.1, 1.36],
              [0.19, 1.5, true],
              [0.001, 1.5],
            ],
            lacquer("#2a6fb0"),
          ).translateX(1.78),
          wh(1.75, 0.44),
          wh(1.75, -0.44),
          wh(1.0, 0.44, 0.32),
          wh(1.0, -0.44, 0.32),
          car(
            -0.25,
            "#2a6fb0",
            [-0.22, 0.08, 0.36].map((d, i) => ball(0.2, lacquer(["#f0b429", "#c8213f", "#3f8f4a"][i]), -0.32 + d, 0.98, i % 2 ? 0.12 : -0.08)),
          ),
          car(
            -1.6,
            "#f0b429",
            [-0.24, 0.24].map((d) => put(rod(0.16, 0.5, lacquer("#7b3f98")), { x: -1.6 + d, y: 1.06 })),
          ),
          ...[0.5, -0.92].map((x) => put(rod(0.035, 0.3, oldBrass()), { x, y: 0.38, rz: PI / 2 })),
          null,
        ),
        { ry: -0.42, x: -0.12 },
      ),
      { bg: "#cfdde0", from: [0, 2.7, 8], look: [0, 0.55, 0], fov: 33 },
    );
  },
  N21: () => {
    const mk = (o, at, top) => {
      const d = doll(o);
      return put(
        group(
          spin(
            [
              [0.62, 0],
              [0.7, 0.06],
              [0.72, 0.5],
              [0.58, 1.0],
              [0.34, 1.32],
              [0.22, 1.42],
            ],
            d.body,
          ),
          put(d.head, { y: 1.76, ry: -PI / 2 }),
          top,
          ring(0.25, 0.05, lacquer("#f0b429"), { y: 1.4, rx: PI / 2 }),
        ),
        at,
      );
    };
    return scene(
      group(
        mk(
          { robe: "#c8213f", trim: "#f0b429" },
          { x: -0.78, ry: 0.15 },
          group(
            ball(0.2, lacquer("#1b1310"), 0, 2.2, -0.12),
            ball(0.06, lacquer("#f0b429"), 0, 2.4, -0.12),
            ...[-1, 1].map((s) => ball(0.07, lacquer("#f0b429"), s * 0.45, 1.66, 0.04)),
          ),
        ),
        mk(
          { robe: "#2a6fb0", trim: "#f0b429", moustache: true },
          { x: 0.8, ry: -0.15, s: 1.06 },
          group(
            lathe(
              [
                [0.45, 1.88],
                [0.49, 1.95],
                [0.45, 2.1],
                [0.3, 2.24],
                [0.001, 2.28],
              ],
              lacquer("#e8762b"),
            ),
            ring(0.47, 0.045, lacquer("#f0b429"), { y: 1.93, rx: PI / 2 }),
            ball(0.09, lacquer("#c8213f"), 0, 2.32, 0),
          ),
        ),
      ),
      { bg: "#e9d7bb", from: [0, 2.1, 8], look: [0, 1.14, 0], fov: 25 },
    );
  },
  N22: () => {
    const W = lacquer("#e6b04a"),
      cs = ["#c8213f", "#e8762b", "#f0b429", "#3f8f4a", "#2a6fb0"];
    return scene(
      put(
        group(
          box(3.5, 0.24, 0.8, W, {}, 0.08),
          ...[-1, 1].map((s) => box(0.2, 2.5, 0.3, W, { x: s * 1.55, y: 0.2 }, 0.06)),
          box(3.5, 0.22, 0.32, W, { y: 2.6 }, 0.07),
          cs.map((c, r) =>
            group(
              put(rod(0.03, 3.0, steel()), { y: 0.62 + r * 0.44, rz: PI / 2 }),
              [...Array(10)].map((_, i) => {
                const x = -1.32 + i * 0.226 + (i >= 10 - (r + 1) * 1.6 ? 0.42 : 0.0);
                return put(ball(0.19, lacquer(c)), { x, y: 0.62 + r * 0.44, s: [0.56, 1, 1] });
              }),
            ),
          ),
        ),
        { ry: -0.38 },
      ),
      { bg: "#d3dce0", from: [0, 2.4, 8], look: [0, 1.36, 0], fov: 28 },
    );
  },
  // ---- blue pottery
  H12: () => {
    const W = wood("sheesham", {}, 9);
    const tile = (k) =>
      blue(
        (g, w) => {
          g.strokeStyle = CO;
          g.lineWidth = 26;
          g.strokeRect(30, 30, w - 60, w - 60);
          g.strokeStyle = TU;
          g.lineWidth = 9;
          g.strokeRect(64, 64, w - 128, w - 128);
          if (k % 2) {
            for (let i = 0; i < 4; i++) leaf(g, w / 2, w / 2, 400, (i * PI) / 2 + PI / 4, TU, NA);
            flower(g, w / 2, w / 2, 300, { n: 8, c: CO, c2: "#9ec3ea", core: YE });
          } else {
            mandala(g, w / 2, w / 2, 390, [CO, TU, NA], 12);
          }
          for (const [x, y] of [
            [150, 150],
            [w - 150, 150],
            [150, w - 150],
            [w - 150, w - 150],
          ])
            dot(g, x, y, 28, YE);
        },
        1024,
        1024,
        k % 2 ? "#eaf2f3" : WH,
      );
    return scene(
      group(
        box(4.3, 1.35, 0.16, W, { y: -0.5, z: 0.08 }, 0.05),
        [0, 1, 2, 3].map(
          (k) =>
            put(box(0.9, 0.9, 0.08, tile(k), { x: (k - 1.5) * 1.0, y: -0.2, z: 0.2 }, 0.03), {}) &&
            box(0.9, 0.9, 0.08, tile(k), { x: (k - 1.5) * 1.0, y: -0.2, z: 0.2 }, 0.03),
        ),
        pegs(6, 3.7, -0.24, 0.18, brass()),
        tube(
          [
            [-1.4, 0.8, 0.06],
            [-0.6, 1.28, 0.06],
            [0, 1.5, 0.06],
            [0.6, 1.28, 0.06],
            [1.4, 0.8, 0.06],
          ],
          0.022,
          mat({ color: "#7a5a3c", roughness: 1 }),
        ),
        ball(0.07, brass(), 0, 1.52, 0.08),
      ),
      { bg: "#e5dac7", table: false, from: [-0.9, 0.5, 9], look: [0, 0.3, 0], fov: 29 },
    );
  },
  H25: () => {
    const face = (k) =>
      blue(
        (g, w) => {
          const G = [CO, WH, TU, WH][k];
          g.fillStyle = CO;
          g.fillRect(0, 0, w, w);
          g.fillStyle = WH;
          g.fillRect(44, 44, w - 88, w - 88);
          g.fillStyle = CO;
          g.fillRect(64, 64, w - 128, w - 128);
          const A = "#9ec3ea";
          if (k === 0) {
            mandala(g, w / 2, w / 2, 430, [WH, TU, A], 16);
          } else if (k === 1) {
            for (let i = 0; i < 4; i++)
              paisley(g, w / 2 + cos((i * PI) / 2 + PI / 4) * 230, w / 2 + sin((i * PI) / 2 + PI / 4) * 230, 150, {
                c: WH,
                inner: CO,
                dotc: TU,
                rot: (i * PI) / 2,
              });
            flower(g, w / 2, w / 2, 110, { n: 8, c: TU, c2: WH, core: YE });
          } else if (k === 2) {
            peacock(g, w / 2 + 60, w / 2 + 70, 210, { c: WH, eye: CO, tail: TU, tail2: YE, body: WH });
          } else {
            for (let y = 0; y < 3; y++)
              for (let x = 0; x < 3; x++) flower(g, 240 + x * 272, 240 + y * 272, 118, { n: 8, c: (x + y) % 2 ? TU : WH, c2: A, core: YE });
          }
        },
        1024,
        1024,
        CO,
      );
    const t = (k, at) => box(1.5, 0.13, 1.5, face(k), at, 0.04);
    return scene(
      group(
        t(0, { x: -0.95, z: -0.72, ry: 0.12 }),
        t(1, { x: 0.86, z: -0.8, ry: -0.1 }),
        t(2, { x: -0.86, z: 0.98, ry: -0.08 }),
        t(3, { x: 0.95, z: 0.92, ry: 0.16 }),
      ),
      { bg: "#e4d5bd", from: [0, 6.4, 4.7], look: [0, 0, 0.08], fov: 30 },
    );
  },
  N23: () =>
    scene(
      spin(
        [
          [0.4, 0],
          [0.48, 0.08],
          [0.42, 0.18],
          [0.78, 0.62],
          [0.96, 1.12],
          [0.84, 1.62],
          [0.46, 1.98],
          [0.32, 2.24],
          [0.36, 2.46],
          [0.52, 2.62],
        ],
        blue((g, w, h) => {
          lines(g, w, [
            [h - 60, 60, CO],
            [h - 84, 10, TU],
            [h - 200, 26, CO],
            [h - 216, 8, TU],
            [h - 690, 26, CO],
            [h - 706, 8, TU],
            [h - 1024, 74, CO],
            [h - 940, 10, TU],
          ]);
          vines(g, w, h - 450, 330, 8);
          jal(g, w, h - 880, h - 760, 18, 44);
          for (let x = 0; x < w; x += 64) leaf(g, x + 32, h - 82, 100, 0, x % 128 ? TU : CO);
        }),
      ),
      { bg: "#ead6c0", from: [0, 2.2, 8.2], look: [0, 1.3, 0], fov: 24 },
    ),
  N24: () => {
    const mug = (at, k) =>
      put(
        group(
          spin(
            [
              [0.55, 0],
              [0.62, 0.05],
              [0.62, 1.2],
              [0.64, 1.3],
            ],
            blue(
              (g, w, h) => {
                if (k) {
                  g.fillStyle = CO;
                  g.fillRect(0, 0, w, h);
                }
                lines(g, w, [
                  [h - 60, 60, k ? TU : CO],
                  [24, 50, k ? WH : CO],
                  [92, 10, TU],
                  [h - 90, 10, k ? WH : TU],
                ]);
                if (k)
                  for (let x = 0; x < w; x += 256) {
                    flower(g, x + 128, h * 0.52, 118, { n: 8, c: WH, c2: TU, core: YE });
                    leaf(g, x, h * 0.76, 150, 0, TU);
                    leaf(g, x, h * 0.3, 90, PI, TU);
                    dot(g, x, h * 0.52, 16, WH);
                  }
                else vines(g, w, h * 0.52, 300, 7);
              },
              2048,
              720,
            ),
          ),
          lathe(
            [
              [0.64, 1.3],
              [0.6, 1.32],
              [0.57, 1.26],
              [0.55, 0.1],
              [0.001, 0.08],
            ],
            glazed(
              paint(8, 8, (g) => {
                g.fillStyle = WH;
                g.fillRect(0, 0, 8, 8);
              }),
            ),
          ),
          rod(0.565, 0.02, mat({ color: "#8a5630", roughness: 0.15 }), { y: 1.06 }),
          tube(
            [
              [0.6, 1.08, 0],
              [0.9, 1.1, 0],
              [1.06, 0.82, 0],
              [0.98, 0.46, 0],
              [0.6, 0.28, 0],
            ],
            0.078,
            lacquer(k ? CO : WH),
          ),
        ),
        at,
      );
    return scene(group(mug({ x: -0.82, z: -0.1, ry: 2.5 }, 0), mug({ x: 0.74, z: 0.35, ry: -0.5 }, 1)), {
      bg: "#e2cfb4",
      from: [0, 2.8, 7.2],
      look: [0, 0.62, 0.05],
      fov: 27,
    });
  },
  N25: () => {
    const inn = blue((g, w, h) => {
      lines(g, w, [
        [0, 70, CO],
        [84, 12, TU],
      ]);
      vines(g, w, 260, 250, 12);
      lines(g, w, [
        [430, 10, TU],
        [452, 18, CO],
      ]);
      for (let x = 0; x < w; x += 128) leaf(g, x + 64, 820, 340, 0, x % 256 ? TU : CO, WH);
    });
    const out = blue(
      (g, w, h) => {
        lines(g, w, [
          [h - 90, 90, CO],
          [30, 40, CO],
          [84, 10, TU],
        ]);
        jal(g, w, 330, h - 220, 16, 74);
      },
      2048,
      1024,
    );
    return scene(
      group(
        spin(
          [
            [0.55, 0.02],
            [0.6, 0.12],
            [1.0, 0.34],
            [1.42, 0.78],
            [1.56, 1.16],
          ],
          out,
        ),
        spin(
          [
            [0.001, 0.2],
            [0.55, 0.22],
            [1.0, 0.44],
            [1.36, 0.84],
            [1.52, 1.17],
          ],
          inn,
        ),
        ring(1.54, 0.03, lacquer(CO), { y: 1.165, rx: PI / 2 }),
      ),
      { bg: "#e6d3bd", from: [0, 4.3, 6.4], look: [0, 0.5, 0], fov: 27 },
    );
  },
  // ---- home
  H01: () => {
    const cs = ["#c8213f", "#1f7a6d", "#e8762b", "#2453a6", "#b5317c"];
    const pic = (c, k) =>
      print((g) => {
        const c2 = "#f2b632";
        g.scale(2.048, 2.048);
        g.strokeStyle = c2;
        g.lineWidth = 22;
        g.beginPath();
        g.moveTo(90, 60);
        g.lineTo(90, 660);
        g.lineTo(500, 930);
        g.lineTo(910, 660);
        g.lineTo(910, 60);
        g.closePath();
        g.stroke();
        g.strokeStyle = "#fff3d8";
        g.setLineDash([26, 20]);
        g.lineWidth = 9;
        g.stroke();
        g.setLineDash([]);
        if (k % 2) elephant(g, 480, 400, 260, { c: "#f6efdc", saddle: c2, trim: "#c8213f" });
        else {
          flower(g, 500, 400, 270, { n: 8, c: c2, c2: "#fff3d8", core: c });
          for (let i = 0; i < 8; i++) mir(g, 500 + sin(((i + 0.5) * TAU) / 8) * 260, 400 - cos(((i + 0.5) * TAU) / 8) * 260, 26, "#fff3d8");
          mir(g, 500, 400, 58, "#c8213f");
        }
        mir(g, 500, 760, 34, c2);
        mir(g, 190, 150, 24, c2);
        mir(g, 810, 150, 24, c2);
        g.setTransform(1, 0, 0, 1, 0, 0);
      }, c);
    const strip = print((g) => {
      for (let x = 0; x < 2048; x += 128) {
        flower(g, x + 64, 1024, 0.01);
      }
      lines(g, 2048, [
        [0, 160, "#f2b632"],
        [1888, 160, "#f2b632"],
      ]);
      for (let x = 0; x < 2048; x += 171) {
        g.save();
        g.translate(x + 85, 1024);
        g.scale(0.17, 1);
        flower(g, 0, 0, 640, { n: 8, c: "#f2b632", c2: "#fff3d8", core: "#c8213f" });
        mir(g, 0, 0, 190, "#c8213f");
        g.restore();
      }
    }, "#7c1d3a");
    const pent = (g) => {
      g.beginPath();
      g.moveTo(60, 20);
      g.lineTo(940, 20);
      g.lineTo(940, 680);
      g.lineTo(500, 975);
      g.lineTo(60, 680);
      g.closePath();
      g.fill();
    };
    return scene(
      put(
        group(
          box(4.75, 0.52, 0.12, strip, { y: 0.72, z: 0.1 }, 0.03),
          [0, 1, 2, 3, 4].map((i) => {
            const x = (i - 2) * 0.94;
            return group(
              cutout(pent, pic(cs[i], i), {
                scale: 1.02,
                thick: 0.05,
                round: 26,
                cells: 200,
                relief: (u, v) => 0.03 * sin(u * 9 + i) * v,
                at: { x, y: 0.24, z: 0.1 },
              }),
              tassel(x, -0.3, 0.16, 0.5, cs[(i + 2) % 5]),
              i < 4 && tassel(x + 0.47, -0.02, 0.14, 0.36, "#f2b632"),
            );
          }),
          put(rod(0.045, 5.1, wood("dark")), { y: 1.26, z: 0.14, rz: PI / 2 }),
          ball(0.09, brass(), -2.58, 1.26, 0.14),
          ball(0.09, brass(), 2.58, 1.26, 0.14),
        ),
        { y: -0.18, x: 0.02 },
      ),
      { bg: "#eee0c6", table: false, from: [0.5, 0.05, 9], look: [0, 0.0, 0], fov: 34 },
    );
  },
  H03: () => {
    const cs = [
      ["#c8213f", "#f2b632", "#1f7a6d"],
      ["#f0a21f", "#c8213f", "#2453a6"],
      ["#1f8f86", "#f2b632", "#c8213f"],
      ["#b5317c", "#f2b632", "#2453a6"],
      ["#2453a6", "#f2b632", "#c8213f"],
    ];
    const el = ([c, a, b], flip, y) => {
      const m = print((g) => {
        g.scale(2.048, 2.048);
        scatter(1000, 1000, 74, 66, (x, y) => dot(g, x, y, 8, a));
        g.save();
        g.translate(500 - flip * 45, 500);
        g.scale(flip * 330, 330);
        g.fillStyle = b;
        g.fillRect(-0.72, -0.8, 0.86, 0.98);
        g.fillStyle = a;
        g.fillRect(-0.62, -0.8, 0.66, 0.86);
        g.restore();
        flower(g, 500 - flip * 45 - flip * 95, 400, 82, { n: 8, c: b, c2: "#fff3d8", core: c });
        mir(g, 500 - flip * 45 - flip * 95, 400, 20, b);
        const ex = 500 - flip * 45 + flip * 139;
        g.fillStyle = a;
        g.beginPath();
        g.ellipse(ex, 420, 56, 96, flip * 0.25, 0, TAU);
        g.fill();
        g.fillStyle = b;
        g.beginPath();
        g.ellipse(ex, 420, 34, 66, flip * 0.25, 0, TAU);
        g.fill();
        dot(g, 500 - flip * 45 + flip * 252, 385, 17, "#fff");
        dot(g, 500 - flip * 45 + flip * 254, 385, 10, "#111");
        g.setTransform(1, 0, 0, 1, 0, 0);
      }, c);
      return cutout(
        (g) => {
          g.translate(500 - flip * 45, 500);
          g.scale(flip * 330, 330);
          elephantPath(g);
          g.fill();
        },
        m,
        { scale: 1.36, thick: 0.2, round: 74, cells: 260, at: { y, z: 0.28 } },
      );
    };
    const str = [];
    const ys = [2.0, 1.02, 0.04, -0.94, -1.92];
    const beadc = ["#f2b632", "#c8213f", "#1f8f86"];
    ys.slice(1).forEach((y) => {
      for (let k = 0; k < 3; k++) str.push(ball(0.062, lacquer(beadc[k]), 0, y + 0.4 + k * 0.12, 0.3));
    });
    return scene(
      group(
        cs.map((c, i) => el(c, i % 2 ? -1 : 1, ys[i])),
        str,
        tube(
          [
            [0, 2.3, 0.3],
            [0, 2.75, 0.3],
            [0.1, 2.95, 0.25],
            [0, 3.05, 0.2],
            [-0.1, 2.95, 0.25],
            [0, 2.75, 0.3],
          ],
          0.024,
          mat({ color: "#c8213f", roughness: 1 }),
        ),
        put(
          lathe(
            [
              [0.2, -0.3, true],
              [0.19, -0.18],
              [0.12, 0.0],
              [0.04, 0.06],
              [0.001, 0.07],
            ],
            brass(),
          ),
          { y: -2.42, z: 0.3 },
        ),
        tassel(0, -2.72, 0.3, 0.62, "#c8213f"),
        put(ball(0.05, brass()), { y: -2.72, z: 0.3 }),
      ),
      { bg: "#dbe4dc", table: false, from: [0.6, 0, 11], look: [0, -0.05, 0], fov: 33.5 },
    );
  },
  H07: () => {
    const W = wood("sheesham", {}, 13),
      D = wood("sheesham", {}, 15);
    const sp = ["#d99a22", "#a8321e", "#8a5a2c", "#5b3420", "#c7a34a", "#6d7b3a", "#d9631e", "#3a2a20", "#e2c48f", "#9c4a2a", "#b98d3c", "#4d2a1a"];
    const r = rng(12);
    return scene(
      put(
        group(
          box(3.4, 0.12, 2.6, W, {}, 0.03),
          ...[-1, 1].map((s) => box(3.4, 0.78, 0.13, W, { z: s * 1.235 }, 0.03)),
          ...[-1, 1].map((s) => box(0.13, 0.78, 2.4, W, { x: s * 1.635 }, 0.03)),
          sp.map((c, i) => {
            const x = ((i % 4) - 1.5) * 0.79,
              z = (((i / 4) | 0) - 1) * 0.77;
            const grain = i % 3 === 1;
            return group(
              put(
                lathe(
                  [
                    [0.001, 0.12],
                    [0.35, 0.12, true],
                    [0.365, 0.16],
                    [0.365, 0.66],
                    [0.385, 0.68, true],
                    [0.35, 0.68, true],
                    [0.345, 0.2],
                  ],
                  steel(),
                ),
                { x, z },
              ),
              put(
                lathe(
                  [
                    [0.34, 0.5],
                    [0.24, 0.55],
                    [0.001, 0.6],
                  ],
                  mat({ color: c, roughness: 1 }),
                  { ripple: (a, y, q) => 1 + 0.02 * sin(a * 9 + i) },
                ),
                { x, z },
              ),
              grain &&
                [...Array(46)].map(() => {
                  const a = r() * TAU,
                    q = Math.sqrt(r()) * 0.3;
                  return put(ball(0.034, mat({ color: c, roughness: 0.6 })), {
                    x: x + cos(a) * q,
                    z: z + sin(a) * q,
                    y: 0.585,
                    ry: r() * 6,
                    s: [1.3, 0.8, 0.8],
                  });
                }),
            );
          }),
          put(
            group(
              box(3.4, 0.1, 2.6, D, {}, 0.03),
              carved(
                (g, w, h) => {
                  mandala(g, w / 2, h / 2, 310, ["#fff", "#666", "#ddd"], 14);
                  g.lineWidth = 12;
                  g.strokeRect(34, 34, w - 68, h - 68);
                },
                D,
                { w: 3.2, h: 2.4, depth: 0.05, at: { y: 0.105, rx: -PI / 2 } },
              ),
            ),
            { y: 1.42, z: -1.78, rx: 1.22 },
          ),
          box(0.4, 0.05, 0.1, brass(), { y: 0.74, z: -1.3 }, 0.01),
        ),
        { ry: -0.28 },
      ),
      { bg: "#e4d3b7", from: [0, 4.9, 6.4], look: [0, 0.78, -0.15], fov: 36 },
    );
  },
  H11: () => {
    const body = (k) =>
      glazed(
        paint(2048, 760, (g, w, h) => {
          g.fillStyle = "#f7f1e4";
          g.fillRect(0, 0, w, h);
          lines(g, w, [
            [20, 34, "#b98a2f"],
            [h - 60, 40, "#1f6b57"],
            [h - 76, 8, "#b98a2f"],
          ]);
          for (let x = 0; x < w; x += 292) {
            const X = x + 146;
            g.strokeStyle = "#1f6b57";
            g.lineWidth = 9;
            g.beginPath();
            g.moveTo(X, h - 90);
            g.quadraticCurveTo(X + 26, h * 0.6, X, 220);
            g.stroke();
            flower(g, X, 200, 88, { n: 6, c: "#c8374a", c2: "#f3a9b2", core: "#d9a441" });
            for (const [a, b, q] of [
              [70, 330, 52],
              [-74, 390, 48],
            ]) {
              g.beginPath();
              g.moveTo(X, b + 90);
              g.quadraticCurveTo(X + a * 0.7, b + 70, X + a, b);
              g.stroke();
              flower(g, X + a, b, q, { n: 6, c: k ? "#2f6fc0" : "#e08a3a", c2: "#fbe3c0", core: "#d9a441" });
            }
            for (const [t, b] of [
              [0.9, 600],
              [-0.9, 600],
              [0.8, 480],
              [-0.8, 500],
            ])
              leaf(g, X, b, 92, t, "#2f8a6b", "#1f6b57");
          }
        }),
      );
    const inn = lacquer("#f7f1e4");
    const cup = (at, k) =>
      put(
        group(
          spin(
            [
              [0.3, 0.05],
              [0.42, 0.1],
              [0.58, 0.4],
              [0.64, 0.86],
            ],
            body(k),
          ),
          lathe(
            [
              [0.64, 0.86],
              [0.61, 0.87],
              [0.54, 0.4],
              [0.3, 0.14],
              [0.001, 0.12],
            ],
            inn,
          ),
          rod(0.575, 0.012, mat({ color: "#a2602c", roughness: 0.12 }), { y: 0.68 }),
          ring(0.63, 0.014, brass(), { y: 0.87, rx: PI / 2 }),
          tube(
            [
              [0.58, 0.72, 0],
              [0.84, 0.76, 0],
              [0.92, 0.52, 0],
              [0.76, 0.3, 0],
              [0.5, 0.3, 0],
            ],
            0.05,
            inn,
          ),
          rod(0.32, 0.06, inn, { y: 0.03 }),
        ),
        at,
      );
    const sau = (at) =>
      put(
        group(
          lathe(
            [
              [0.001, 0.02],
              [0.4, 0.02],
              [0.8, 0.09],
              [0.95, 0.15, true],
              [0.92, 0.165, true],
              [0.75, 0.11],
              [0.001, 0.06],
            ],
            inn,
          ),
          ring(0.935, 0.013, brass(), { y: 0.16, rx: PI / 2 }),
          put(
            mesh(
              new THREE.RingGeometry(0.5, 0.84, 96),
              glazed(
                paint(1024, 1024, (g) => {
                  g.fillStyle = "#f7f1e4";
                  g.fillRect(0, 0, 1024, 1024);
                  for (let i = 0; i < 16; i++) {
                    const a = (i * TAU) / 16;
                    flower(g, 512 + cos(a) * 415, 512 + sin(a) * 415, 44, { n: 6, c: i % 2 ? "#c8374a" : "#2f8a6b", c2: "#fbe3c0", core: "#d9a441" });
                  }
                }),
              ),
            ),
            { y: 0.125, rx: -PI / 2 },
          ),
        ),
        at,
      );
    const at = [
      [-1.05, -0.7, 2.4],
      [0.95, -0.8, -0.5],
      [-0.75, 1.05, 2.8],
      [1.2, 0.95, -0.4],
    ];
    return scene(group(at.map(([x, z, ry], i) => group(sau({ x, z }), cup({ x, z, y: 0.07, ry }, i % 2)))), {
      bg: "#cfd9cd",
      from: [0, 4.0, 6.7],
      look: [0, 0.3, 0.05],
      fov: 31,
    });
  },
  H14: () => {
    const W = wood("mango", {}, 7),
      cs = [
        ["#c8372d", "#f2b632", "#1f7a6d"],
        ["#1f7a6d", "#f2b632", "#c8372d"],
        ["#2453a6", "#f2b632", "#c8372d"],
      ];
    const e = (k, x) =>
      cutout(
        (g) => {
          g.translate(455, 500);
          g.scale(330, 330);
          elephantPath(g);
          g.fill();
        },
        glazed(
          paint(1024, 1024, (g) => {
            g.fillStyle = cs[k][0];
            g.fillRect(0, 0, 1024, 1024);
            g.scale(1.024, 1.024);
            elephant(g, 455, 500, 330, { c: cs[k][0], saddle: cs[k][1], trim: cs[k][2] });
          }),
        ),
        { scale: 1.75, thick: 0.12, round: 26, cells: 300, at: { x, y: 0.62, z: 0.2 } },
      );
    return scene(
      group(
        box(4.5, 0.62, 0.17, W, { y: -0.52, z: 0.09 }, 0.06),
        box(4.5, 0.08, 0.5, W, { y: 0.09, z: 0.24 }, 0.03),
        [-1.42, 0, 1.42].map((x, k) => e(k, x)),
        pegs(7, 3.9, -0.16, 0.17, oldBrass()),
        [...Array(8)].map((_, i) => ball(0.05, brass(), -2.02 + i * 0.578, -0.36, 0.18)),
      ),
      { bg: "#dcd2bd", table: false, from: [-0.8, 0.5, 9], look: [0, 0.22, 0], fov: 30 },
    );
  },
  H21: () => {
    const outl = (g, k = 0) => {
      g.beginPath();
      g.moveTo(190 + k, 930 - k);
      g.lineTo(190 + k, 430);
      g.bezierCurveTo(190 + k, 290, 270 + k * 0.6, 270, 320 + k * 0.5, 210 + k * 0.6);
      g.bezierCurveTo(370 + k * 0.3, 160 + k * 0.8, 440, 170 + k, 500, 70 + k * 1.35);
      g.bezierCurveTo(560, 170 + k, 630 - k * 0.3, 160 + k * 0.8, 680 - k * 0.5, 210 + k * 0.6);
      g.bezierCurveTo(730 - k * 0.6, 270, 810 - k, 290, 810 - k, 430);
      g.lineTo(810 - k, 930 - k);
      g.closePath();
    };
    const art = glazed(
      paint(2048, 2048, (g) => {
        g.scale(2.048, 2.048);
        g.fillStyle = "#1f6f78";
        g.fillRect(0, 0, 1000, 1000);
        outl(g, 12);
        g.strokeStyle = GOLD;
        g.lineWidth = 8;
        g.stroke();
        outl(g, 104);
        g.stroke();
        const pts = [];
        for (let y = 860; y > 440; y -= 84) {
          pts.push([246, y], [754, y]);
        }
        pts.push([262, 350], [738, 350], [334, 268], [666, 268], [424, 216], [576, 216], [500, 150]);
        for (let x = 330; x < 700; x += 85) pts.push([x, 876]);
        pts.forEach(([x, y], i) => {
          leaf(g, x, y, 42, 0.9 + i, "#8fd0b4");
          leaf(g, x, y, 42, 4 + i, "#8fd0b4");
          flower(g, x, y, 27, { n: 7, c: i % 2 ? "#f2b632" : "#e8605a", c2: "#fff3d8", core: "#7c1d20" });
        });
      }),
    );
    return scene(
      group(
        cutout(
          (g) => {
            outl(g);
            g.fill();
            g.globalCompositeOperation = "destination-out";
            outl(g, 112);
            g.fill();
            g.globalCompositeOperation = "source-over";
          },
          art,
          { scale: 4.4, thick: 0.2, round: 24, cells: 560, at: { z: 0.05 } },
        ),
        cutout(
          (g) => {
            outl(g, 104);
            g.fill();
          },
          mat({ color: "#c9d6da", metalness: 1, roughness: 0.06 }),
          { scale: 4.4, thick: 0.001, round: 4, cells: 300, at: { z: 0.09 } },
        ),
        box(3.0, 0.2, 0.42, lacquer("#1f6f78"), { y: -2.02, z: 0.2 }, 0.05),
        box(2.7, 0.06, 0.44, brass(), { y: -1.84, z: 0.2 }, 0.02),
        [0, 1, 2, 3, 4, 5, 6].map((i) =>
          put(
            lathe(
              [
                [0.001, -0.24],
                [0.05, -0.18],
                [0.08, -0.08],
                [0.05, 0],
                [0.001, 0],
              ],
              brass(),
              { seg: 32 },
            ),
            { x: -1.2 + i * 0.4, y: -2.04, z: 0.26 },
          ),
        ),
        put(
          lathe(
            [
              [0.06, 0],
              [0.14, 0.1],
              [0.06, 0.24],
              [0.001, 0.36],
            ],
            brass(),
          ),
          { y: 1.86, z: 0.12 },
        ),
      ),
      { bg: "#ecd9bd", table: false, from: [-1.3, 0.1, 9.4], look: [0, 0.02, 0], fov: 29 },
    );
  },
  H22: () => {
    const W = wood("sheesham", {}, 16);
    const art = glazed(
      paint(2048, 1366, (g, w, h) => {
        g.fillStyle = WH;
        g.fillRect(0, 0, w, h);
        g.strokeStyle = CO;
        g.lineWidth = 22;
        g.strokeRect(50, 50, w - 100, h - 100);
        g.strokeStyle = TU;
        g.lineWidth = 8;
        g.strokeRect(84, 84, w - 168, h - 168);
        mandala(g, w / 2, h / 2, 450, [CO, TU, NA], 16);
        for (const [x, y, r] of [
          [230, 230, 2.35],
          [w - 230, 230, -2.35],
          [w - 230, h - 230, -0.78],
          [230, h - 230, 0.78],
        ]) {
          for (const d of [-0.7, 0, 0.7]) leaf(g, x, y, 200, r + d, d ? TU : CO, WH);
          flower(g, x, y, 92, { n: 8, c: CO, c2: "#9ec3ea", core: YE });
        }
        for (const s of [-1, 1]) {
          vine(g, w / 2 + s * 760 - 130, w / 2 + s * 760 + 130, h / 2, 130, { stem: NA, c: CO, c2: "#9ec3ea", leafc: TU, core: YE, n: 2 });
        }
      }),
    );
    const hd = (s) =>
      tube(
        [
          [s * 1.86, 0.36, -0.42],
          [s * 1.98, 0.6, -0.34],
          [s * 1.98, 0.62, 0.34],
          [s * 1.86, 0.36, 0.42],
        ],
        0.055,
        brass(),
      );
    return scene(
      put(
        group(
          box(3.8, 0.12, 2.6, W, {}, 0.03),
          ...[-1, 1].map((s) => box(3.8, 0.4, 0.12, W, { z: s * 1.25 }, 0.03)),
          ...[-1, 1].map((s) => box(0.12, 0.4, 2.5, W, { x: s * 1.85 }, 0.03)),
          plate(3.58, 2.38, art, { y: 0.124, rx: -PI / 2 }),
          hd(1),
          hd(-1),
        ),
        { ry: -0.3 },
      ),
      { bg: "#e7d8c0", from: [0, 4.9, 5.9], look: [0, 0.1, 0.05], fov: 35 },
    );
  },
  H23: () => {
    const jar = (at, k) =>
      put(
        group(
          spin(
            [
              [0.62, 0],
              [0.7, 0.08],
              [0.76, 0.6],
              [0.74, 1.05],
              [0.6, 1.24],
              [0.56, 1.32],
            ],
            blue(
              (g, w, h) => {
                lines(g, w, [
                  [h - 70, 40, CO],
                  [h - 90, 8, CO],
                  [110, 14, CO],
                  [140, 6, CO],
                ]);
                if (k) {
                  for (let x = 0; x < w; x += 256) {
                    buti(g, x + 128, h * 0.52, 150, { c: CO, c2: "#9ec3ea", leafc: CO, core: WH });
                    dot(g, x, h * 0.55, 18, CO);
                    star(g, x, h * 0.4, 26, CO, 4, 0.5);
                  }
                } else vine(g, 0, w, h * 0.54, 330, { stem: CO, c: CO, c2: "#9ec3ea", leafc: CO, core: WH, n: 6 });
              },
              2048,
              720,
            ),
          ),
          lathe(
            [
              [0.6, 1.32],
              [0.68, 1.35],
              [0.68, 1.46],
              [0.6, 1.52, true],
              [0.3, 1.6],
              [0.12, 1.62, true],
              [0.1, 1.68],
              [0.17, 1.78],
              [0.13, 1.88],
              [0.001, 1.92],
            ],
            lacquer(CO),
          ),
          rod(0.6, 0.05, lacquer(WH), { y: 0.02 }),
        ),
        at,
      );
    return scene(
      group(
        jar({ x: -0.86, z: -0.15 }, 0),
        jar({ x: 0.84, z: 0.25, s: 0.88 }, 1),
        put(
          group(
            lathe(
              [
                [0.001, 0.01],
                [0.3, 0.02],
                [0.44, 0.12],
                [0.42, 0.13],
                [0.001, 0.05],
              ],
              lacquer(WH),
            ),
            [0, 1, 2, 3, 4].map((i) =>
              put(ball(0.12, mat({ color: ["#c98a1f", "#a8431c", "#8d9a4c"][i % 3], roughness: 0.25 })), {
                x: cos(i * 1.3) * 0.16,
                y: 0.12,
                z: sin(i * 1.3) * 0.16,
                s: [1.2, 0.6, 0.8],
                ry: i,
              }),
            ),
          ),
          { x: -0.2, z: 1.35 },
        ),
      ),
      { bg: "#ead5b4", from: [0, 2.5, 7.4], look: [0, 0.84, 0.1], fov: 28 },
    );
  },
  H27: () => {
    const stem = mat({ color: "#5d7f45", roughness: 0.8 });
    return scene(
      group(
        spin(
          [
            [0.36, 0],
            [0.5, 0.08],
            [0.66, 0.42],
            [0.62, 0.82],
            [0.32, 1.16],
            [0.17, 1.42],
            [0.16, 1.72],
            [0.25, 1.86],
          ],
          blue((g, w, h) => {
            lines(g, w, [
              [h - 70, 70, CO],
              [h - 96, 10, CO],
              [h - 640, 12, CO],
              [0, 70, CO],
              [90, 10, CO],
            ]);
            for (let x = 0; x < w; x += 292) {
              peacock(g, x + 150, h - 330, 96, { c: CO, eye: WH, tail: CO, tail2: "#9ec3ea", body: CO });
            }
            for (let x = 0; x < w; x += 128) leaf(g, x + 64, h - 650, 190, 0, x % 256 ? "#6b9bd6" : CO);
          }),
        ),
        tube(
          [
            [0, 1.4, 0],
            [0.04, 2.1, 0],
            [0.22, 2.7, 0.05],
          ],
          0.026,
          stem,
        ),
        tube(
          [
            [0, 1.4, 0],
            [-0.1, 2.0, 0],
            [-0.36, 2.42, 0.1],
          ],
          0.022,
          stem,
        ),
        put(marigold("#e98a1f", "#f4ab2f"), { x: 0.24, y: 2.7, z: 0.07, rx: 0.55, rz: -0.35, s: 1.25 }),
        put(marigold("#f0b722", "#fbd25a"), { x: -0.38, y: 2.42, z: 0.12, rx: 0.65, rz: 0.4, s: 1.0 }),
        ...[
          [0.06, 2.2, -1.0],
          [-0.06, 1.98, 1.0],
          [0.12, 2.42, 0.9],
        ].map(([x, y, rz]) => put(ball(0.17, mat({ color: "#6d9450", roughness: 0.7 })), { x: x - rz * 0.12, y, rz, s: [0.36, 1.1, 0.14] })),
      ),
      { bg: "#d9ddd0", from: [0, 2.1, 8.2], look: [0, 1.44, 0], fov: 25 },
    );
  },
  H28: () => {
    const pic = print((g) => {
      scatter(2048, 2048, 256, 224, (x, y, r, i) => {
        r % 2
          ? flower(g, x, y, 72, { n: 8, c: "#b5342e", c2: "#f3d3b0", core: "#23507e" })
          : buti(g, x, y, 76, { c: "#23507e", c2: "#b9d0e4", leafc: "#3f7f6d", core: "#b5342e" });
      });
    }, "#f6ecd9");
    const back = print((g) => {
      scatter(2048, 2048, 110, 96, (x, y) => flower(g, x, y, 28, { n: 5, c: "#f6ecd9", core: "#b5342e" }));
    }, "#b5342e");
    const slab = (w, h, d, m, y, seed) => {
      const nx = 220,
        nz = 150,
        P = [],
        U = [],
        I = [];
      const add = (sgn) => {
        const o = P.length / 3;
        for (let j = 0; j <= nz; j++)
          for (let i = 0; i <= nx; i++) {
            const u = i / nx,
              v = j / nz,
              a = abs(u - 0.5) * 2,
              b = abs(v - 0.5) * 2;
            const e = Math.pow(max(0, 1 - Math.pow(a, 14)), 0.5) * Math.pow(max(0, 1 - Math.pow(b, 14)), 0.5);
            const line = Math.pow(abs(sin(u * PI * 15)), 0.35) * Math.pow(abs(sin(v * PI * 10)), 0.35);
            const hh = (h / 2) * e * (0.78 + 0.22 * line + (fbm(u * 5, v * 4, seed) - 0.47) * 0.25);
            P.push((u - 0.5) * w, y + h / 2 + sgn * hh, (v - 0.5) * d);
            U.push(u, 1 - v);
            if (i && j) {
              const k = o + j * (nx + 1) + i;
              sgn > 0 ? I.push(k - nx - 2, k - 1, k - nx - 1, k - nx - 1, k - 1, k) : I.push(k - nx - 2, k - nx - 1, k - 1, k - nx - 1, k, k - 1);
            }
          }
      };
      add(1);
      add(-1);
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
      g.setIndex(I);
      g.computeVertexNormals();
      return mesh(g, m);
    };
    return scene(
      put(
        group(
          slab(3.6, 0.52, 2.6, pic, 0, 1),
          slab(3.58, 0.5, 2.58, back, 0.44, 2),
          slab(3.6, 0.52, 2.6, pic, 0.86, 3),
          put(slab(1.25, 0.26, 2.62, back, 0, 5), { y: 1.31, x: 1.08, z: 0, ry: 0 }),
        ),
        { ry: -0.45 },
      ),
      { bg: "#d5dcd8", from: [0, 3.9, 6.9], look: [0, 0.62, 0], fov: 35 },
    );
  },
};
export { blue, print, mir, spin };
