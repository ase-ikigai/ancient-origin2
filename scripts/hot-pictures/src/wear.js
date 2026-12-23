import * as C from "./core.js";
import * as M from "./motifs.js";
const {
  V,
  PI,
  TAU,
  sin,
  cos,
  abs,
  exp,
  fbm,
  noise,
  smooth,
  mix,
  paint,
  cloth,
  cutout,
  group,
  put,
  GOLD,
  SILVER,
  weave,
  mat,
  brass,
  wood,
  tube,
  ball,
  ring,
  rod,
  lathe,
  texture,
  THREE,
} = { ...C, exp: Math.exp };
const { flower, buti, paisley, vine, temple, dot, leaf, peacock, elephant, star, arcs, beads, mandala, scatter, ikat, lotus } = M;
const K = 2.048,
  SZ = 2048;
// Every garment is cut from the same few pattern pieces, on a 1000 x 1000 table
const front = (o, side) => (g) => {
  const X = (x) => 500 + side * x;
  const { nw = 78, nd = 330, open = 8, len = 700, flare = 0, arm = 1, curve = 0 } = o;
  g.beginPath();
  g.moveTo(X(nw), 200);
  g.quadraticCurveTo(X((nw + 214) / 2), 214, X(214), 246);
  g.bezierCurveTo(X(arm ? 188 : 210), 300, X(184), 380, X(208), 440);
  g.quadraticCurveTo(X(200 + flare * 0.3), 600, X(204 + flare), len - 8);
  g.quadraticCurveTo(X(120), len + 14, X(open + curve), len);
  if (curve) g.quadraticCurveTo(X(open), len - 6, X(open), len - curve);
  g.lineTo(X(open), nd);
  g.quadraticCurveTo(X(nw * 0.86), nd - (nd - 200) * 0.36, X(nw), 200);
  g.closePath();
};
const backP = (o) => (g) => {
  const { nw = 78, len = 700, flare = 0 } = o;
  g.beginPath();
  g.moveTo(500 - nw, 198);
  g.quadraticCurveTo(500, 222, 500 + nw, 198);
  g.quadraticCurveTo(650, 212, 714, 246);
  g.bezierCurveTo(688, 300, 684, 380, 708, 440);
  g.lineTo(702 + flare, len - 12);
  g.quadraticCurveTo(500, len + 2, 298 - flare, len - 12);
  g.lineTo(292, 440);
  g.bezierCurveTo(316, 380, 312, 300, 286, 246);
  g.quadraticCurveTo(350, 212, 500 - nw, 198);
};
const SL = {
  long: [
    [404, 770],
    [318, 800],
  ],
  three: [
    [372, 610],
    [272, 648],
  ],
  half: [
    [318, 440],
    [226, 474],
  ],
};
const sleeve = (kind, side) => (g) => {
  const X = (x) => 500 + side * x,
    [a, b] = SL[kind];
  g.beginPath();
  g.moveTo(X(150), 226);
  g.quadraticCurveTo(X(236), 240, X(262), 300);
  g.quadraticCurveTo(X((262 + a[0]) / 2 + 26), (300 + a[1]) / 2 - 10, X(a[0]), a[1]);
  g.quadraticCurveTo(X((a[0] + b[0]) / 2), (a[1] + b[1]) / 2 + 12, X(b[0]), b[1]);
  g.quadraticCurveTo(X(236), 560, X(196), 440);
  g.closePath();
};
const solid = (p) => (g) => {
  p(g);
  g.fill();
};
const inside = (g, path, w, c) => {
  g.save();
  path(g);
  g.clip();
  g.strokeStyle = c;
  g.lineWidth = w * 2;
  path(g);
  g.stroke();
  g.restore();
};
const within = (g, path, f) => {
  g.save();
  path(g);
  g.clip();
  f();
  g.restore();
};
const crease =
  (seed, amp = 0.055) =>
  (u, v) =>
    (fbm(u * 5 + v * 1.5, v * 3.2, seed) - 0.47) * amp * 2.2 + (fbm(u * 14, v * 4, seed + 5) - 0.47) * amp * 0.7;
const quilting = (s, amp) => (u, v) => {
  const a = ((u + v) * 1000) / s,
    b = ((u - v) * 1000) / s;
  const e = (t) => {
    const f = abs(t - Math.round(t));
    return exp(-((f * 9) ** 2));
  };
  return -amp * Math.max(e(a), e(b));
};
export const hanger = (z = 0.05, y = 1.35) => {
  const w = wood("sheesham");
  return group(
    tube(
      [
        [-0.86, y - 0.29, z],
        [-0.5, y - 0.1, z],
        [0, y, z],
        [0.5, y - 0.1, z],
        [0.86, y - 0.29, z],
      ],
      0.05,
      w,
    ),
    tube(
      [
        [0, y, z],
        [0, y + 0.2, z],
        [0.12, y + 0.34, z],
        [0.02, y + 0.5, z],
        [-0.14, y + 0.42, z],
        [-0.15, y + 0.34, z],
      ],
      0.018,
      C.steel(),
    ),
  );
};
export function jacket(o, bg) {
  const { body, trim, lining = "#efe6d6", arms, collar, seed = 1, sleeveTrim, extra = [], amp = 0.055, quilt, buttons, buttonMat, w = 9 } = o;
  const L = front(o, -1),
    R = front(o, 1),
    parts = [];
  const pic = (paths, deco) =>
    cloth(
      paint(SZ, SZ, (g) => {
        g.scale(K, K);
        body(g);
        deco?.(g, paths);
        g.setTransform(1, 0, 0, 1, 0, 0);
        weave(g, SZ, SZ, w, seed);
      }),
      { sheen: 0.15 },
    );
  const fold = crease(seed, amp),
    rel = quilt
      ? (
          (q) => (u, v) =>
            fold(u, v) + q(u, v)
        )(quilting(quilt, 0.035))
      : fold;
  const mBody = pic([L, R], (g, ps) => trim?.(g, ps, within, inside));
  const mLine = cloth(
    paint(SZ, SZ, (g) => {
      g.scale(K, K);
      if (typeof lining === "string") {
        g.fillStyle = lining;
        g.fillRect(0, 0, 1000, 1000);
      } else lining(g);
    }),
    { sheen: 0.1 },
  );
  parts.push(cutout(solid(backP(o)), mLine, { thick: 0.03, round: 10, at: { z: 0.02 } }));
  if (arms) {
    const sl = [sleeve(arms, -1), sleeve(arms, 1)];
    const m = pic(sl, (g, ps) => sleeveTrim?.(g, ps, within, SL[arms]));
    sl.forEach((p, i) => parts.push(cutout(solid(p), m, { thick: 0.13, round: 46, relief: rel, at: { z: 0.03 } })));
  }
  [L, R].forEach((p, i) => parts.push(cutout(solid(p), mBody, { thick: 0.12, round: 26, relief: rel, at: { z: 0.1 + (i ? 0 : 0.012) } })));
  const line = (g, side, to) => {
    const X = (x) => 500 + side * x,
      { nw = 78, nd = 330, open = 8 } = o;
    g.moveTo(X(nw), 200);
    g.quadraticCurveTo(X(nw * 0.86), nd - (nd - 200) * 0.36, X(open), nd);
    if (to) g.lineTo(X(open), to);
  };
  if (collar) {
    const { width = 34, color, to = 0, rib, draw } = collar;
    const m = cloth(
      paint(SZ, SZ, (g) => {
        g.scale(K, K);
        draw ? draw(g) : ((g.fillStyle = color), g.fillRect(0, 0, 1000, 1000));
        if (rib)
          for (let x = 0; x < 1000; x += 7) {
            g.fillStyle = "rgba(0,0,0,.22)";
            g.fillRect(x, 0, 2.6, 1000);
          }
        g.setTransform(1, 0, 0, 1, 0, 0);
        weave(g, SZ, SZ, w, 2);
      }),
      { sheen: 0.1 },
    );
    parts.push(
      cutout(
        (g) => {
          g.lineWidth = width * 0.9;
          g.beginPath();
          g.moveTo(500 - (o.nw || 78), 196);
          g.quadraticCurveTo(500, 214, 500 + (o.nw || 78), 196);
          g.stroke();
        },
        m,
        { thick: 0.06, round: 12, at: { z: 0.05 } },
      ),
    );
    for (const s of [-1, 1])
      parts.push(
        cutout(
          (g) => {
            g.lineWidth = width;
            g.lineCap = "butt";
            g.beginPath();
            line(g, s, to);
            g.stroke();
          },
          m,
          { thick: 0.09, round: 13, at: { z: 0.2 } },
        ),
      );
  }
  (buttons || []).forEach((y) =>
    parts.push(
      put(C.mesh(new THREE.SphereGeometry(0.036, 32, 20), buttonMat || brass()), { x: (o.bx || 0) / 250, y: (500 - y) / 250, z: 0.27, s: [1, 1, 0.55] }),
    ),
  );
  const s = group(hanger(), ...parts, ...extra);
  const cy = o.cy ?? ((o.len || 700) + 120) / 2;
  return C.scene(put(s, { rz: -0.012, x: 0 }), {
    bg,
    table: false,
    from: [0, (500 - cy) / 250, 9],
    look: [0, (500 - cy) / 250, 0],
    fov: o.fov || 23.5,
    key: 9.5,
  });
}
const pt = (x, y, z = 0.3) => [(x - 500) / 250, (500 - y) / 250, z];
const cord = (pts, c, r = 0.02) =>
  tube(
    pts.map((p) => pt(...p)),
    r,
    mat({ color: c, roughness: 0.8 }),
  );
export const tassel = (x, y, z, s, c, top = GOLD) =>
  put(
    group(
      ball(0.11, mat({ color: top, metalness: top === GOLD ? 1 : 0, roughness: 0.35 }), 0, 0, 0),
      lathe(
        [
          [0.05, -0.06],
          [0.1, -0.12],
          [0.11, -0.2],
          [0.13, -0.6],
          [0.15, -0.72, true],
          [0.001, -0.72],
        ],
        mat({ color: c, roughness: 0.85 }),
        { seg: 180, ripple: (a) => 1 + 0.09 * abs(sin(a * 22)) },
      ),
      ring(0.09, 0.022, mat({ color: top, metalness: 0.9, roughness: 0.35 }), { y: -0.14, rx: PI / 2 }),
    ),
    { x, y, z, s },
  );
const mirror = (g, x, y, r, c = "#c8372d") => {
  dot(g, x, y, r * 1.5, c);
  dot(g, x, y, r * 1.18, "#f6e9c8");
  dot(g, x, y, r, SILVER);
};
const bgf = (c) => (g) => {
  g.fillStyle = c;
  g.fillRect(0, 0, 1000, 1000);
};
const J = {
  J01: () =>
    jacket(
      {
        len: 690,
        open: 26,
        nd: 360,
        arms: "three",
        seed: 3,
        lining: "#8c1f3b",
        body: (g) => {
          bgf("#16181f")(g);
          const cs = ["#d8413a", "#f0a72e", "#1f8f86", "#e9e2d0", "#c03a83"];
          for (let y = 0, r = 0; y < 1000; y += 46, r++)
            for (let x = 0, i = 0; x < 1000; x += 46, i++) {
              const c = cs[(r * 2 + i) % 5];
              if (r % 3 === 0) {
                g.fillStyle = c;
                g.beginPath();
                g.moveTo(x + 23, y + 4);
                g.lineTo(x + 42, y + 23);
                g.lineTo(x + 23, y + 42);
                g.lineTo(x + 4, y + 23);
                g.fill();
                dot(g, x + 23, y + 23, 6, "#16181f");
                dot(g, x + 23, y + 23, 3, "#f6e9c8");
              } else if (r % 3 === 1) {
                g.strokeStyle = c;
                g.lineWidth = 3.4;
                g.beginPath();
                for (let k = 0; k < 5; k++) g.lineTo(x + k * 11.5, y + (k % 2 ? 12 : 34));
                g.stroke();
              } else {
                star(g, x + 23, y + 23, 17, c, 8, 0.5);
                dot(g, x + 23, y + 23, 5, "#f6e9c8");
              }
            }
        },
        trim: (g, ps, _w, ins) =>
          ps.forEach((p) => {
            ins(g, p, 26, "#a3203c");
            ins(g, p, 21, "#f0a72e");
            ins(g, p, 17, "#a3203c");
          }),
        sleeveTrim: (g, ps, wi, [a, b]) =>
          ps.forEach((p, i) =>
            wi(g, p, () => {
              const s = i ? 1 : -1;
              for (const [w, c] of [
                [74, "#a3203c"],
                [58, "#f0a72e"],
                [46, "#1f8f86"],
                [30, "#a3203c"],
              ]) {
                g.strokeStyle = c;
                g.lineWidth = w;
                g.beginPath();
                g.moveTo(500 + s * (a[0] + 20), a[1] - 14);
                g.lineTo(500 + s * (b[0] - 20), b[1] + 10);
                g.stroke();
              }
            }),
          ),
        extra: [-1, 1].flatMap((s) =>
          [...Array(17)].map((_, i) => ball(0.027, C.lacquer(["#f6e9c8", "#1f8f86", "#d8413a"][i % 3]), ...pt(500 + s * 40, 372 + i * 18.5, 0.25))),
        ),
      },
      "#e8dcc6",
    ),
  J02: () =>
    jacket(
      {
        fov: 20,
        len: 640,
        open: 20,
        nd: 350,
        seed: 5,
        lining: "#b3203f",
        body: (g) => bgf("#14141a")(g),
        trim: (g, ps, _w, ins) => {
          ps.forEach((p, i) => {
            const s = i ? 1 : -1;
            ins(g, p, 40, "#c8213f");
            ins(g, p, 34, "#14141a");
            for (let y = 350; y < 640; y += 26) {
              g.fillStyle = ["#f2b632", "#1f9a8c", "#e8562f", "#d43c86"][((y / 26) | 0) % 4];
              g.beginPath();
              g.moveTo(500 + s * 22, y);
              g.lineTo(500 + s * 50, y + 13);
              g.lineTo(500 + s * 22, y + 26);
              g.fill();
            }
            for (let x = 60; x < 220; x += 26) {
              g.fillStyle = ["#f2b632", "#1f9a8c", "#e8562f", "#d43c86"][((x / 26) | 0) % 4];
              g.beginPath();
              g.moveTo(500 + s * x, 632);
              g.lineTo(500 + s * (x + 13), 604);
              g.lineTo(500 + s * (x + 26), 632);
              g.fill();
            }
            peacock(g, 500 + s * 122, 520, 48, { flip: s, c: "#f2b632", eye: "#14141a", tail: "#1f9a8c", tail2: "#f2b632", body: "#2f6fc0" });
            flower(g, 500 + s * 126, 350, 34, { n: 8, c: "#d43c86", c2: "#f2b632", core: "#1f9a8c" });
            flower(g, 500 + s * 160, 292, 20, { n: 6, c: "#e8562f", c2: "#f6e9c8", core: "#14141a" });
            leaf(g, 500 + s * 126, 392, 34, s * 0.6, "#1f9a8c");
            leaf(g, 500 + s * 126, 392, 34, -s * 0.6, "#1f9a8c");
            for (const [x, y] of [
              [84, 420],
              [168, 420],
              [84, 590],
              [166, 586],
              [126, 262],
            ])
              mirror(g, 500 + s * x, y, 8, "#e8562f");
          });
        },
        extra: [-1, 1].flatMap((s) => [
          cord(
            [
              [500 + s * 22, 356],
              [500 + s * 14, 400],
              [500 + s * 26, 450],
              [500 + s * 18, 486],
            ],
            "#f2b632",
            0.014,
          ),
          tassel(...pt(500 + s * 18, 494, 0.3), 0.3, "#d43c86"),
        ]),
      },
      "#eccf9f",
    ),
  J03: () =>
    jacket(
      {
        len: 560,
        open: 14,
        nd: 340,
        arms: "three",
        seed: 7,
        lining: "#e6d9c2",
        fov: 22,
        body: (g) => bgf("#f3ead9")(g),
        trim: (g, ps, wi, ins) =>
          ps.forEach((p, i) => {
            const s = i ? 1 : -1;
            ins(g, p, 9, "#c79a52");
            wi(g, p, () => {
              for (const [x, y, z, c, c2] of [
                [62, 400, 27, "#c8586a", "#f3c2c4"],
                [70, 480, 32, "#d98b4a", "#f7d9ae"],
                [150, 512, 26, "#c8586a", "#f3c2c4"],
                [128, 330, 24, "#6f8fae", "#cfdde8"],
                [160, 420, 18, "#d98b4a", "#f7d9ae"],
                [104, 440, 14, "#6f8fae", "#cfdde8"],
              ]) {
                for (let k = 0; k < 4; k++) leaf(g, 500 + s * x, y, z * 1.6, k * 1.6 + x, k % 2 ? "#7f9d72" : "#a9bd97");
                flower(g, 500 + s * x, y, z, { n: 7, c, c2, core: "#8a5a2c", rot: x });
              }
              g.strokeStyle = "#7f9d72";
              g.lineWidth = 2.4;
              g.beginPath();
              g.moveTo(500 + s * 62, 400);
              g.quadraticCurveTo(500 + s * 100, 450, 500 + s * 70, 480);
              g.quadraticCurveTo(500 + s * 110, 530, 500 + s * 150, 512);
              g.quadraticCurveTo(500 + s * 190, 460, 500 + s * 160, 420);
              g.stroke();
            });
          }),
        sleeveTrim: (g, ps, wi, [a, b]) =>
          ps.forEach((p, i) =>
            wi(g, p, () => {
              const s = i ? 1 : -1;
              for (let k = 0; k < 4; k++) {
                const t = k / 3,
                  x = 500 + s * mix(a[0] - 18, b[0] + 14, t),
                  y = mix(a[1], b[1], t) - 34;
                leaf(g, x, y, 26, 0.6, "#7f9d72");
                leaf(g, x, y, 26, -0.8, "#a9bd97");
                flower(g, x, y, 17, { n: 7, c: k % 2 ? "#c8586a" : "#d98b4a", c2: "#f7d9ae", core: "#8a5a2c" });
              }
            }),
          ),
        extra: [
          cord(
            [
              [486, 420],
              [500, 426],
              [540, 398],
              [556, 420],
              [520, 432],
              [500, 428],
              [505, 480],
              [518, 540],
            ],
            "#c79a52",
            0.022,
          ),
          cord(
            [
              [514, 420],
              [500, 426],
              [460, 398],
              [444, 420],
              [480, 432],
              [500, 428],
              [490, 486],
              [478, 556],
            ],
            "#c79a52",
            0.022,
          ),
          ball(0.05, mat({ color: "#c79a52", roughness: 0.8 }), ...pt(500, 427, 0.31)),
        ],
      },
      "#c9b7a4",
    ),
  J04: () =>
    jacket(
      {
        fov: 20.5,
        len: 690,
        open: 12,
        nd: 320,
        seed: 9,
        amp: 0.03,
        quilt: 44,
        lining: (g) => {
          bgf("#e7a33a")(g);
          scatter(1000, 1000, 40, 36, (x, y) => flower(g, x, y, 9, { n: 5, c: "#fff3dc", core: "#b8472e" }));
        },
        body: (g) => {
          bgf("#2f6d78")(g);
          scatter(1000, 1000, 84, 74, (x, y, r, i) => {
            const [a, b] = [
              ["#f3d9c0", "#d8574b"],
              ["#f0a848", "#fff0d2"],
              ["#e98a94", "#fbe3df"],
            ][(r + i) % 3];
            leaf(g, x, y, 34, 0.7, "#8fc0a9");
            leaf(g, x, y, 34, 3.7, "#8fc0a9");
            flower(g, x, y, 21, { n: 7, c: a, c2: b, core: "#6d3b23" });
            dot(g, x + 38, y + 30, 4, "#f3d9c0");
          });
        },
        trim: (g, ps, _w, ins) => ps.forEach((p) => ins(g, p, 11, "#e7a33a")),
        collar: { width: 30, color: "#e7a33a" },
        extra: [
          cutout(
            (g) => {
              g.beginPath();
              g.moveTo(512, 690);
              g.lineTo(512, 520);
              g.quadraticCurveTo(560, 600, 640, 694);
              g.closePath();
              g.fill();
            },
            cloth(
              paint(SZ, SZ, (g) => {
                g.scale(K, K);
                bgf("#e7a33a")(g);
                scatter(1000, 1000, 40, 36, (x, y) => flower(g, x, y, 9, { n: 5, c: "#fff3dc", core: "#b8472e" }));
              }),
            ),
            { thick: 0.07, round: 20, relief: quilting(44, 0.03), at: { z: 0.24 } },
          ),
        ],
      },
      "#eadcc8",
    ),
  J05: () =>
    jacket(
      {
        fov: 21,
        len: 730,
        open: -4,
        nd: 236,
        nw: 70,
        seed: 11,
        amp: 0.04,
        curve: 40,
        lining: "#5b4632",
        w: 26,
        body: (g) => {
          bgf("#b79f7d")(g);
          for (let k = 0; k < 1000; k += 5) {
            g.fillStyle = k % 10 ? "rgba(255,246,225,.16)" : "rgba(84,60,34,.16)";
            g.fillRect(k, 0, 2.4, 1000);
            g.fillRect(0, k, 1000, 2.4);
          }
        },
        trim: (g, ps, _w, ins) => {
          ps.forEach((p) => ins(g, p, 2, "#8a7355"));
        },
        collar: { width: 40, color: "#b0977488".slice(0, 7) },
        buttons: [270, 350, 430, 510, 590],
        buttonMat: wood("dark"),
        extra: [
          ...[-1, 1].map((s) =>
            cutout(
              (g) => {
                g.beginPath();
                g.roundRect(500 + s * 122 - 52, 566, 104, 34, 6);
                g.fill();
              },
              cloth(
                paint(256, 256, (g) => {
                  g.fillStyle = "#a98f6b";
                  g.fillRect(0, 0, 256, 256);
                  weave(g, 256, 256, 30);
                }),
              ),
              { thick: 0.05, round: 8, at: { z: 0.19 } },
            ),
          ),
          cutout(
            (g) => {
              g.save();
              g.translate(398, 388);
              g.rotate(-0.08);
              g.fillRect(-40, -11, 80, 22);
              g.restore();
            },
            cloth(
              paint(256, 256, (g) => {
                g.fillStyle = "#a98f6b";
                g.fillRect(0, 0, 256, 256);
                weave(g, 256, 256, 30);
              }),
            ),
            { thick: 0.045, round: 6, at: { z: 0.2 } },
          ),
        ],
      },
      "#d9dfdc",
    ),
  J06: () =>
    jacket(
      {
        len: 915,
        open: 34,
        nd: 420,
        arms: "three",
        seed: 13,
        flare: 22,
        fov: 27,
        lining: "#dfd3bd",
        body: (g) => {
          bgf("#efe4cf")(g);
          scatter(1000, 1000, 92, 88, (x, y, r, i) => {
            r % 2
              ? paisley(g, x, y, 30, { c: "#1f5d6b", inner: "#efe4cf", dotc: "#c65a3a", flip: i % 2 ? 1 : -1 })
              : buti(g, x, y, 27, { c: "#c65a3a", c2: "#f3d6a5", leafc: "#1f5d6b", core: "#1f5d6b" });
          });
        },
        trim: (g, ps, wi, ins) =>
          ps.forEach((p) => {
            ins(g, p, 34, "#1f5d6b");
            ins(g, p, 28, "#efe4cf");
            ins(g, p, 24, "#1f5d6b");
            wi(g, p, () => {
              for (let y = 424; y < 915; y += 22) for (const s of [-1, 1]) dot(g, 500 + s * 46, y, 4, "#f3d6a5");
            });
          }),
        sleeveTrim: (g, ps, wi, [a, b]) =>
          ps.forEach((p, i) =>
            wi(g, p, () => {
              const s = i ? 1 : -1;
              for (const [w, c] of [
                [56, "#1f5d6b"],
                [44, "#efe4cf"],
                [36, "#1f5d6b"],
              ]) {
                g.strokeStyle = c;
                g.lineWidth = w;
                g.beginPath();
                g.moveTo(500 + s * (a[0] + 20), a[1] - 14);
                g.lineTo(500 + s * (b[0] - 20), b[1] + 10);
                g.stroke();
              }
            }),
          ),
      },
      "#d7c3b0",
    ),
  J07: () =>
    jacket(
      {
        fov: 20,
        len: 640,
        open: 12,
        nd: 300,
        seed: 15,
        lining: "#f4ded2",
        body: (g) => {
          bgf("#d9677f")(g);
          scatter(1000, 1000, 74, 66, (x, y, r, i) => {
            leaf(g, x, y, 28, 0.9, "#3f6b55");
            leaf(g, x, y, 28, -0.9, "#3f6b55");
            leaf(g, x, y, 24, 3.1, "#6f9a78");
            flower(g, x, y, 17, { n: 6, c: i % 2 ? "#fff1e2" : "#f8c65a", c2: i % 2 ? "#f3a9b2" : "#fff1e2", core: "#8c2741" });
          });
        },
        trim: (g, ps, _w, ins) =>
          ps.forEach((p) => {
            ins(g, p, 12, "#8c2741");
            ins(g, p, 3, "#f8c65a");
          }),
        collar: { width: 30, color: "#8c2741" },
        extra: [330, 420].flatMap((y) => [
          cord(
            [
              [488, y],
              [500, y + 4],
              [534, y - 16],
              [544, y + 4],
              [512, y + 10],
              [500, y + 6],
              [508, y + 40],
              [516, y + 66],
            ],
            "#8c2741",
            0.015,
          ),
          cord(
            [
              [512, y],
              [500, y + 4],
              [466, y - 16],
              [456, y + 4],
              [488, y + 10],
              [500, y + 6],
              [494, y + 42],
              [482, y + 72],
            ],
            "#8c2741",
            0.015,
          ),
        ]),
      },
      "#dfe6d6",
    ),
  J08: () =>
    jacket(
      {
        fov: 20.5,
        len: 700,
        open: -3,
        nd: 440,
        nw: 84,
        curve: 46,
        seed: 17,
        lining: "#c79a52",
        body: (g) => bgf("#0f4a42")(g),
        trim: (g, ps, wi) =>
          ps.forEach((p, i) => {
            const s = i ? 1 : -1;
            wi(g, p, () => {
              for (let k = 0; k < 900; k++) dot(g, (k * 277) % 1000, 200 + ((k * 163) % 520), 1.5, GOLD);
              const vineOf = (pts) => {
                for (const [x, y, z] of pts) {
                  for (let a = 0; a < 7; a++)
                    for (let q = 1; q < 5; q++)
                      dot(g, 500 + s * x + cos((a * TAU) / 7) * q * z * 0.24, y + sin((a * TAU) / 7) * q * z * 0.24, 3.4 - q * 0.42, q % 2 ? GOLD : SILVER);
                  dot(g, 500 + s * x, y, 5, SILVER);
                }
              };
              vineOf([
                [58, 500, 26],
                [112, 560, 22],
                [60, 620, 28],
                [140, 650, 20],
                [116, 440, 24],
                [150, 350, 22],
                [126, 270, 18],
                [164, 500, 18],
                [96, 350, 13],
              ]);
              for (let t = 0; t < 60; t++) dot(g, 500 + s * (60 + sin(t / 6) * 46 + t * 0.9), 660 - t * 7, 2.6, GOLD);
            });
            const line = [
              [84, 208],
              [66, 330],
              [10, 440],
            ];
            for (let t = 0; t <= 34; t++) {
              const q = t / 34,
                x = mix(mix(84, 74, q), mix(74, 10, q), q),
                y = mix(mix(200, 340, q), mix(340, 440, q), q);
              wi(g, p, () => {
                dot(g, 500 + s * (x + 9), y, 4, GOLD);
                dot(g, 500 + s * (x + 20), y + 4, 2.8, SILVER);
              });
            }
          }),
        buttons: [470, 530, 590, 650],
      },
      "#e9d9c8",
    ),
  J09: () =>
    jacket(
      {
        fov: 20.5,
        len: 680,
        open: -3,
        nd: 240,
        nw: 68,
        curve: 34,
        seed: 19,
        lining: "#e8d6b8",
        body: (g) => {
          bgf("#7e1f3f")(g);
          ikat(g, 1000, 1000, 92, ["#7e1f3f", "#f0dcc0", "#d88a2d", "#20304f", "#f0dcc0"], 3);
        },
        collar: { width: 38, color: "#20304f" },
        trim: (g, ps, _w, ins) => ps.forEach((p) => ins(g, p, 5, "#20304f")),
        buttons: [275, 350, 425, 500, 575],
        buttonMat: C.lacquer("#20304f"),
      },
      "#d9dccb",
    ),
  J10: () =>
    jacket(
      {
        len: 600,
        open: 5,
        nd: 256,
        nw: 72,
        arms: "long",
        seed: 21,
        fov: 26,
        lining: "#d8a94b",
        cy: 470,
        body: (g) => bgf("#38524a")(g),
        trim: (g, ps, wi) =>
          ps.forEach((p, i) => {
            const s = i ? 1 : -1;
            wi(g, p, () => {
              g.fillStyle = "#26382f";
              g.fillRect(0, 556, 1000, 70);
              for (let x = 0; x < 1000; x += 7) {
                g.fillStyle = "rgba(0,0,0,.35)";
                g.fillRect(x, 556, 2.6, 70);
              }
              g.strokeStyle = "#7f9d72";
              g.lineWidth = 3;
              g.beginPath();
              g.moveTo(500 + s * 60, 540);
              g.bezierCurveTo(500 + s * 180, 500, 500 + s * 40, 420, 500 + s * 140, 300);
              g.stroke();
              for (const [x, y, z, c, c2] of [
                [70, 520, 24, "#e9785f", "#fbd3c0"],
                [130, 474, 32, "#f0c05a", "#fff0cb"],
                [96, 410, 26, "#e9785f", "#fbd3c0"],
                [120, 350, 21, "#e8e0ee", "#b9a1cf"],
                [142, 298, 17, "#f0c05a", "#fff0cb"],
              ]) {
                leaf(g, 500 + s * x, y, z * 1.7, s * 1.3, "#7f9d72");
                leaf(g, 500 + s * x, y, z * 1.7, -s * 1.9, "#a9bd97");
                flower(g, 500 + s * x, y, z, { n: 7, c, c2, core: "#6d3b23" });
              }
            });
          }),
        sleeveTrim: (g, ps, wi, [a, b]) =>
          ps.forEach((p, i) =>
            wi(g, p, () => {
              const s = i ? 1 : -1;
              g.save();
              g.translate(500 + s * ((a[0] + b[0]) / 2), (a[1] + b[1]) / 2);
              g.rotate(s * -0.33);
              g.fillStyle = "#26382f";
              g.fillRect(-90, -44, 180, 80);
              for (let x = -90; x < 90; x += 7) {
                g.fillStyle = "rgba(0,0,0,.35)";
                g.fillRect(x, -44, 2.6, 80);
              }
              g.restore();
            }),
          ),
        collar: { width: 38, color: "#26382f", rib: true },
        extra: [
          cord(
            [
              [500, 262],
              [500, 420],
              [500, 600],
            ],
            GOLD,
            0.012,
          ),
          ...[...Array(38)].map((_, i) => put(C.mesh(new THREE.BoxGeometry(0.075, 0.016, 0.03), brass()), { x: 0, y: (500 - 266 - i * 9) / 250, z: 0.24 })),
        ],
      },
      "#e5d3c0",
    ),
};
// A skirt standing in its own folds, with its drawstring and a folded odhni beside it
export function skirt(draw, { seed = 1, waist = "#8c1234", n = 15, tass = "#f2b632", bg, repeat = 2, odhni } = {}) {
  const c = paint(2048, 2048, (g) => {
    draw(g);
    weave(g, 2048, 2048, 8, seed);
  });
  const m = cloth(c, { sheen: 0.2 });
  for (const t of [m.map, m.metalnessMap]) t.repeat.set(repeat, 1);
  const prof = (v) => 0.52 + 1.45 * Math.pow(v, 1.15) + 0.1 * sin(v * PI);
  const nu = 900,
    nv = 170,
    P = [],
    U = [],
    I = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const u = i / nu,
        v = j / nv,
        a = u * TAU,
        w = a + (fbm(cos(a) * 2 + 3, sin(a) * 2 + 3, seed) - 0.47) * 1.0;
      const d = mix(0.018, 0.17, Math.pow(v, 1.2));
      const r = prof(v) + d * cos(w * n) + d * 0.35 * cos(w * n * 2 + 1);
      const b = a + ((d * 0.42) / r) * sin(w * n * 2);
      P.push(cos(b) * r, 2.55 * (1 - v) + (v > 0.95 ? 0.03 * cos(w * n) : 0) + 0.04, sin(b) * r);
      U.push(u, 1 - v);
      if (i && j) {
        const k = j * (nu + 1) + i;
        I.push(k - nu - 2, k - nu - 1, k - 1, k - nu - 1, k, k - 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  const band = cloth(
    paint(1024, 128, (g) => {
      g.fillStyle = waist;
      g.fillRect(0, 0, 1024, 128);
      g.fillStyle = GOLD;
      g.fillRect(0, 8, 1024, 8);
      g.fillRect(0, 112, 1024, 8);
      for (let x = 16; x < 1024; x += 32) star(g, x, 64, 14, GOLD, 4, 0.5);
    }),
  );
  band.map.repeat.set(3, 1);
  band.metalnessMap.repeat.set(3, 1);
  const cordM = mat({ color: tass, roughness: 0.7 });
  const s = group(
    C.mesh(g, m),
    lathe(
      [
        [0.53, 2.56, true],
        [0.545, 2.6],
        [0.545, 2.78],
        [0.53, 2.82, true],
        [0.49, 2.82, true],
        [0.49, 2.5],
      ],
      band,
    ),
    tube(
      [
        [0.2, 2.69, 0.52],
        [0.28, 2.5, 0.68],
        [0.32, 2.2, 0.92],
        [0.3, 1.95, 1.1],
      ],
      0.018,
      cordM,
    ),
    tube(
      [
        [0.2, 2.69, 0.52],
        [0.18, 2.5, 0.7],
        [0.1, 2.2, 0.94],
        [0.12, 1.75, 1.17],
      ],
      0.018,
      cordM,
    ),
    tassel(0.3, 1.93, 1.13, 0.42, waist),
    tassel(0.12, 1.73, 1.21, 0.42, waist),
  );
  return C.scene(put(s, { ry: 0.3 }), { bg, from: [0, 2.0, 8.4], look: [0, 1.34, 0], fov: 29 });
}
const full = (g, c) => {
  g.fillStyle = c;
  g.fillRect(0, 0, 2048, 2048);
};
const bd = (g, y, h, c) => {
  g.fillStyle = c;
  g.fillRect(0, y, 2048, h);
};
const L = {
  N26: () =>
    skirt(
      (g) => {
        full(g, "#c3202f");
        for (let y = 0; y < 1500; y += 250)
          for (let x = 0; x < 2048; x += 256) {
            const X = x + ((y / 250) % 2 ? 128 : 0);
            for (let q = 1; q < 5; q++)
              for (let a = 0; a < q * 7; a++) {
                const t = (a * TAU) / (q * 7);
                dot(g, X + 128 + cos(t) * q * 22, y + 125 + sin(t) * q * 22, 6.5, "#ffe9a8");
                dot(g, X + 128 + cos(t) * q * 22, y + 125 + sin(t) * q * 22, 2.4, "#c3202f");
              }
            dot(g, X + 128, y + 125, 9, "#ffe9a8");
            for (let k = 0; k < 9; k++) dot(g, X, y + k * 28, 5, "#ffe9a8");
          }
        bd(g, 1540, 508, "#f0a21f");
        bd(g, 1540, 20, GOLD);
        for (let r = 0; r < 4; r++)
          for (let x = 0; x < 2048; x += 32) {
            dot(g, x + (r % 2) * 16, 1620 + r * 32, 8, "#fff3cf");
            dot(g, x + (r % 2) * 16, 1620 + r * 32, 3, "#c3202f");
          }
        bd(g, 1760, 14, GOLD);
        for (let x = 0; x < 2048; x += 128) {
          flower(g, x + 64, 1856, 52, { n: 8, c: "#c3202f", c2: "#ffe9a8", core: GOLD });
          star(g, x, 1856, 20, "#c3202f", 4, 0.5);
        }
        bd(g, 1936, 112, GOLD);
      },
      { bg: "#ead9c4", seed: 3, waist: "#c3202f", tass: "#f0a21f" },
    ),
  N27: () =>
    skirt(
      (g) => {
        const cs = ["#e0447c", "#f8c0cf", "#f59a3c", "#fde3ae", "#2f9f97", "#c7e8df"];
        g.save();
        g.translate(0, 0);
        for (let i = -40; i < 80; i++) {
          g.fillStyle = cs[((i % 6) + 6) % 6];
          g.beginPath();
          const x = i * (2048 / 36);
          g.moveTo(x, 0);
          g.lineTo(x + 58, 0);
          g.lineTo(x + 58 - 1024, 2048);
          g.lineTo(x - 1024, 2048);
          g.fill();
        }
        g.restore();
        bd(g, 1640, 408, "#b51f5b");
        bd(g, 1640, 24, GOLD);
        for (let x = 0; x < 2048; x += 128) {
          paisley(g, x + 64, 1790, 66, { c: GOLD, inner: "#b51f5b", dotc: GOLD });
          dot(g, x, 1790, 9, GOLD);
        }
        bd(g, 1890, 8, GOLD);
        bd(g, 1916, 132, GOLD);
      },
      { bg: "#dbe5df", seed: 5, waist: "#b51f5b", tass: "#f59a3c" },
    ),
  N28: () =>
    skirt(
      (g) => {
        full(g, "#1b1d2c");
        const cs = ["#e23d4f", "#f4b32e", "#23a094", "#e76aa5"];
        for (let y = 60, r = 0; y < 1500; y += 180, r++)
          for (let x = 0, i = 0; x < 2048; x += 128, i++) {
            const X = x + (r % 2) * 64 + 64,
              c = cs[(r + i) % 4];
            flower(g, X, y, 56, { n: 8, c, c2: "#1b1d2c", core: c });
            mirror(g, X, y, 13, "#f6e9c8");
            dot(g, X + 64, y + 90, 9, cs[(r + i + 2) % 4]);
          }
        for (const [y, c] of [
          [1540, "#e23d4f"],
          [1700, "#23a094"],
          [1860, "#f4b32e"],
        ]) {
          bd(g, y, 150, c);
          for (let x = 0; x < 2048; x += 64) {
            g.fillStyle = "#1b1d2c";
            g.beginPath();
            g.moveTo(x, y + 140);
            g.lineTo(x + 32, y + 26);
            g.lineTo(x + 64, y + 140);
            g.fill();
            mirror(g, x + 32, y + 98, 11, "#f6e9c8");
          }
          bd(g, y, 10, "#f6e9c8");
        }
        bd(g, 2010, 38, "#e23d4f");
      },
      { bg: "#ecd6ae", seed: 7, waist: "#e23d4f", tass: "#23a094" },
    ),
  N29: () =>
    skirt(
      (g) => {
        full(g, "#f3ead6");
        for (let y = 70, r = 0; y < 1560; y += 150, r++)
          for (let x = 0, i = 0; x < 2048; x += 128, i++)
            buti(g, x + (r % 2) * 64 + 64, y, 42, { c: "#2c4a86", c2: "#f3ead6", leafc: "#5d86ad", core: "#c25a37" });
        bd(g, 1600, 448, "#2c4a86");
        bd(g, 1600, 12, "#c25a37");
        bd(g, 1622, 6, "#f3ead6");
        for (let x = 0; x < 2048; x += 256) {
          mandala(g, x + 128, 1760, 104, ["#f3ead6", "#c25a37", "#8fb0d6"], 12);
          leaf(g, x, 1820, 90, 0, "#f3ead6");
          leaf(g, x, 1820, 70, 0.8, "#8fb0d6");
          leaf(g, x, 1820, 70, -0.8, "#8fb0d6");
        }
        bd(g, 1900, 8, "#f3ead6");
        vine(g, 0, 2048, 1960, 90, { stem: "#f3ead6", c: "#f3ead6", c2: "#c25a37", core: "#2c4a86", n: 16 });
        bd(g, 2016, 32, "#c25a37");
      },
      { bg: "#d8cdbd", seed: 9, waist: "#2c4a86", tass: "#c25a37" },
    ),
  N30: () =>
    skirt(
      (g) => {
        full(g, "#0f6b63");
        for (let k = 0; k < 16; k++) {
          const x = k * 128;
          for (let y = 0; y < 1480; y += 74) {
            leaf(g, x + 64, y + 80, 44, 0.75, GOLD);
            leaf(g, x + 64, y + 80, 44, -0.75, GOLD);
          }
          g.fillStyle = GOLD;
          g.fillRect(x + 61, 0, 6, 1500);
          dot(g, x, 1400, 9, GOLD);
          for (let y = 100; y < 1400; y += 150) star(g, x, y, 17, GOLD, 6, 0.5);
        }
        bd(g, 1520, 528, "#c22a5c");
        bd(g, 1520, 40, GOLD);
        for (let x = 0; x < 2048; x += 256) {
          lotus(g, x + 128, 1740, 100, { c: GOLD, c2: "#c22a5c", core: GOLD });
          star(g, x, 1680, 40, GOLD, 8, 0.5);
          leaf(g, x, 1800, 60, 0, GOLD);
        }
        bd(g, 1800, 20, GOLD);
        for (let x = 0; x < 2048; x += 64) {
          g.fillStyle = GOLD;
          g.beginPath();
          g.arc(x + 32, 1836, 30, 0, PI);
          g.fill();
          dot(g, x + 32, 1846, 9, "#c22a5c");
        }
        bd(g, 1900, 148, GOLD);
        for (let x = 0; x < 2048; x += 64) star(g, x + 32, 1974, 24, "#c22a5c", 4, 0.45);
      },
      { bg: "#ecdfca", seed: 11, waist: "#c22a5c", tass: "#0f6b63" },
    ),
};
export default { ...J, ...L };
export { mirror, pt, cord, bgf, K, SZ, crease, quilting };
