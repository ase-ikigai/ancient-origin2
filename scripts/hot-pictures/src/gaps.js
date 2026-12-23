// The pieces for the titles outside Handloom/Textiles that had none (backend/gap_items.py): F01 to F15, in the same order
import * as C from "./core.js";
import * as M from "./motifs.js";
import { jacket, cord, tassel, bgf, mirror } from "./wear.js";
import { blue, spin } from "./craft2.js";
import { folded, skin } from "./shapes.js";
const { THREE, PI, TAU, sin, cos, min, rng, fbm, paint, cloth, weave, group, mesh, put, lathe, rod, ring, ball, box, tube, cutout, carved, wood, mat, brass, texture, leatherCanvas, scene } = C;
const { flower, leaf, paisley, dot, star, vine, scatter, mandala, elephant } = M;

const PATCH = ["#b3323a", "#e0a02c", "#1f6f78", "#7a2a5c", "#2f4f8f", "#d9693a", "#4d7a4a", "#efe0c0"];
// One patch of cloth, each with its own small print and a line of stitches inside its edge
const patch = (g, x, y, w, h, i, r) => {
  const c = PATCH[i % 8],
    d = i % 8 === 7 ? "#a8322a" : "#f8e9c8",
    s = min(w, h);
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
  const kind = (r() * 5) | 0;
  if (kind === 0) flower(g, x + w / 2, y + h / 2, s * 0.36, { n: 8, c: d, c2: c, core: "#e0a02c" });
  else if (kind === 1) for (let a = 0.17; a < 1; a += 0.33) for (let b = 0.17; b < 1; b += 0.33) flower(g, x + w * a, y + h * b, s * 0.12, { n: 5, c: d, core: c });
  else if (kind === 2)
    for (let a = 0; a < w; a += s / 7) {
      g.fillStyle = d;
      g.fillRect(x + a, y, s / 22, h);
    }
  else if (kind === 3) paisley(g, x + w / 2, y + h / 2, s * 0.32, { c: d, inner: c, dotc: d });
  else for (let a = 0.12; a < 1; a += 0.19) for (let b = 0.12; b < 1; b += 0.19) dot(g, x + w * a, y + h * b, s * 0.035, d);
  g.strokeStyle = "#fff6e0";
  g.lineWidth = s * 0.018;
  g.setLineDash([s * 0.06, s * 0.045]);
  g.strokeRect(x + s * 0.05, y + s * 0.05, w - s * 0.1, h - s * 0.1);
  g.restore();
};
const patches = (g, x0, y0, nx, ny, w, h, seed) => {
  const r = rng(seed);
  let last = -1;
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      let k = (r() * 8) | 0;
      if (k === last) k = (k + 3) % 8;
      last = k;
      patch(g, x0 + i * w, y0 + j * h, w, h, k, r);
    }
};
const woven = (w, h, draw, seed = 1) =>
  cloth(
    paint(w, h, (g) => {
      draw(g, w, h);
      weave(g, w, h, 9, seed);
    }),
    { sheen: 0.15 },
  );
// A cloth lying flat, or hanging (`up`), not quite even
const spread = (w, d, m, { up, seed = 1, amp = 0.05 } = {}) => {
  const g = new THREE.PlaneGeometry(w, d, 160, 160),
    P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i);
    P.setZ(i, up ? sin(x * 3.1 + 0.6) * amp * (0.4 + (0.5 - y / d) * 0.8) + (fbm(x + 5, y + 5, seed) - 0.47) * amp : 0.03 + fbm(x * 0.9 + 5, y * 0.9 + 5, seed) * amp);
  }
  g.computeVertexNormals();
  if (!up) g.rotateX(-PI / 2);
  return mesh(g, m);
};
// A fringe along the two short ends of something lying flat, `w` wide and `d` long
const fringe = (w, d, cs, n = 26) => {
  const r = rng(4),
    ms = cs.map((c) => mat({ color: c, roughness: 0.9 }));
  return [-1, 1].map((s) =>
    [...Array(n)].map((_, i) => {
      const x = (i / (n - 1) - 0.5) * (w - 0.05);
      return tube([[x, 0.05, (s * d) / 2 - s * 0.02], [x + (r() - 0.5) * 0.04, 0.035, s * (d / 2 + 0.12)], [x + (r() - 0.5) * 0.1, 0.03, s * (d / 2 + 0.25)]], 0.018, ms[i % ms.length], { seg: 12 });
    }),
  );
};
const hide = (c, draw, seed = 3) => mat({ map: texture(leatherCanvas(c, seed, 1024, draw)), roughness: 0.52 });
const sewn = (g, path, c = "#ead2a4", lw = 6) => {
  g.save();
  g.strokeStyle = c;
  g.lineWidth = lw;
  g.setLineDash([20, 13]);
  path(g);
  g.stroke();
  g.restore();
};
const gold = (o) => brass({ color: "#e0ab4c", roughness: 0.22, ...o });
const pearl = (r, x, y, z) => ball(r, mat({ color: "#f5efe4", roughness: 0.18 }), x, y, z);
const kundan = (R, c, at, n = 10) =>
  put(
    group(
      rod(R, 0.06, gold(), { rx: PI / 2 }),
      ring(R, R * 0.12, gold(), { z: 0.03 }),
      ball(R * 0.6, mat({ color: c, roughness: 0.05 }), 0, 0, 0.03, [1, 1, 0.5]),
      [...Array(n)].map((_, i) => ball(R * 0.16, mat({ color: "#fbfaf6", roughness: 0.08 }), cos((i * TAU) / n) * R * 0.8, sin((i * TAU) / n) * R * 0.8, 0.045)),
    ),
    at,
  );
// A long cloth on a wooden table top, all of it in view
const runner = (m, cs, top, bg) =>
  scene(put(group(box(2.3, 0.16, 5.9, wood(top, { rx: 1, ry: 1 }), { y: -0.17 }, 0.06), spread(1.45, 4.9, m, { amp: 0.045, seed: 3 }), fringe(1.45, 4.9, cs, 22)), { ry: 0.62, y: 0.2 }), {
    bg,
    from: [0, 7.6, 6.2],
    look: [0, 0, 0.1],
    fov: 38,
    key: 10,
  });

const ROSE = ["#d6486a", "#f3a6b4", "#8f2140"];
const rose = (g, x, y, s) => {
  leaf(g, x, y, s * 1.7, 0.9, "#7fae7a", "#3f6f4a");
  leaf(g, x, y, s * 1.7, -2.1, "#7fae7a", "#3f6f4a");
  flower(g, x, y, s, { n: 8, c: ROSE[0], c2: ROSE[1], core: ROSE[2] });
  flower(g, x, y, s * 0.5, { n: 6, c: ROSE[1], core: ROSE[2], rot: 0.4 });
};

export default {
  // A long jacket with roses
  F01: () =>
    jacket(
      {
        len: 900,
        open: 14,
        nd: 300,
        nw: 70,
        arms: "long",
        seed: 21,
        flare: 20,
        fov: 27,
        lining: "#e8d6c4",
        body: (g) => {
          bgf("#24333f")(g);
          scatter(1000, 1000, 74, 70, (x, y) => dot(g, x, y, 3.4, "#c9a86a"));
        },
        trim: (g, ps, wi, ins) =>
          ps.forEach((p, i) => {
            const s = i ? 1 : -1;
            wi(g, p, () => {
              for (const [x, y, r] of [[70, 350, 22], [104, 440, 30], [66, 540, 26], [122, 640, 34], [70, 740, 30], [146, 810, 36], [76, 850, 26], [150, 300, 17]]) rose(g, 500 + s * x, y, r);
              for (let y = 380; y < 880; y += 90) leaf(g, 500 + s * 92, y + 40, 38, s * 0.5, "#c9a86a");
            });
            ins(g, p, 9, "#d9a441");
          }),
        sleeveTrim: (g, ps, wi) =>
          ps.forEach((p, i) =>
            wi(g, p, () => {
              const s = i ? 1 : -1;
              rose(g, 500 + s * 342, 742, 24);
              rose(g, 500 + s * 318, 640, 19);
              rose(g, 500 + s * 270, 540, 15);
            }),
          ),
        collar: { width: 30, color: "#d9a441" },
      },
      "#e9d9d2",
    ),
  // Rows of running stitch, and the figures they fill
  F02: () =>
    jacket(
      {
        len: 710,
        open: 12,
        nd: 330,
        arms: "three",
        seed: 23,
        amp: 0.04,
        fov: 25,
        lining: "#c9563c",
        body: (g) => {
          bgf("#efe3c8")(g);
          scatter(1000, 1000, 128, 124, (x, y, r, i) => {
            const c = ["#b8392f", "#24508a", "#2f7a5c", "#c98a1e"][(r + i * 3) % 4];
            (r + i) % 3 === 0 ? paisley(g, x, y, 34, { c, inner: "#efe3c8", dotc: c }) : (r + i) % 3 === 1 ? flower(g, x, y, 36, { n: 8, c, c2: "#efe3c8", core: c }) : leaf(g, x, y + 34, 70, 0.4, c, "#efe3c8");
          });
          g.lineWidth = 2;
          g.setLineDash([8, 6]);
          for (let y = 0, n = 0; y < 1000; y += 9, n++) {
            g.strokeStyle = n % 2 ? "rgba(255,250,235,.85)" : "rgba(60,50,60,.5)";
            g.lineDashOffset = n * 5;
            g.beginPath();
            g.moveTo(0, y);
            g.lineTo(1000, y);
            g.stroke();
          }
          g.setLineDash([]);
        },
        trim: (g, ps, _w, ins) => ps.forEach((p) => ins(g, p, 13, "#b8392f")),
        sleeveTrim: () => {},
        collar: { width: 28, color: "#b8392f" },
        buttons: [],
      },
      "#d5dcd6",
    ),
  // Patches, no two side by side the same, quilted and cropped
  F03: () =>
    jacket(
      {
        len: 640,
        open: 12,
        nd: 320,
        arms: "long",
        seed: 27,
        amp: 0.035,
        quilt: 50,
        fov: 27,
        cy: 500,
        lining: "#1f6f78",
        body: (g) => patches(g, 0, 0, 13, 13, 77, 77, 5),
        trim: (g, ps, _w, ins) => ps.forEach((p) => ins(g, p, 12, "#7a2a5c")),
        sleeveTrim: () => {},
        collar: { width: 30, color: "#7a2a5c" },
        extra: [cord([[492, 330], [470, 380], [476, 440]], "#e0a02c"), cord([[508, 330], [528, 380], [522, 440]], "#e0a02c"), tassel(-0.096, 0.24, 0.3, 0.45, "#e0a02c"), tassel(0.088, 0.24, 0.3, 0.45, "#e0a02c")],
      },
      "#e8dcc6",
    ),
  // For the washbasin: a soap dispenser, a tumbler and a dish
  F04: () => {
    const m = blue((g, w, h) => {
      vine(g, 0, w, h * 0.55, h * 0.36, { stem: "#1f8f9a", c: "#1c4c9f", c2: "#8fc6e0", leafc: "#1f8f9a", core: "#e0a83a", n: 7 });
      for (const y of [0.08, 0.92]) {
        g.fillStyle = "#1c4c9f";
        g.fillRect(0, h * y - 26, w, 52);
        for (let x = 32; x < w; x += 64) dot(g, x, h * y, 12, "#f4f3ea");
      }
    });
    const st = C.steel({ roughness: 0.24 });
    const cup = [[0.001, 0.02], [0.46, 0.02], [0.52, 0.1], [0.5, 0.6], [0.56, 1.2], [0.51, 1.22], [0.45, 0.6], [0.44, 0.14], [0.001, 0.12]];
    return scene(
      group(
        put(group(spin([[0.001, 0.02], [0.55, 0.02], [0.64, 0.12], [0.66, 0.8], [0.56, 1.3], [0.27, 1.52], [0.25, 1.62]], m), rod(0.27, 0.14, st, { y: 1.68 }), rod(0.06, 0.34, st, { y: 1.9 }), rod(0.17, 0.09, st, { y: 2.09 }), tube([[0, 2.09, 0], [0.32, 2.1, 0.06], [0.52, 2.06, 0.1], [0.56, 1.95, 0.11]], 0.05, st)), { x: -1.02, z: -0.2 }),
        spin(cup, m, { x: 0.52, z: -0.55 }),
        put(spin([[0.001, 0.05], [0.4, 0.03], [0.62, 0.1], [0.78, 0.28], [0.74, 0.31], [0.56, 0.17], [0.001, 0.14]], blue((g, w, h) => {
          vine(g, 0, w, h * 0.5, h * 0.4, { stem: "#1f8f9a", c: "#1c4c9f", c2: "#8fc6e0", leafc: "#1f8f9a", core: "#e0a83a", n: 9 });
        })), { x: 0.72, z: 0.85, s: [1.15, 1, 0.85] }),
        box(0.72, 0.24, 0.46, mat({ color: "#f3e6c4", roughness: 0.45 }), { x: 0.72, y: 0.17, z: 0.85, ry: 0.2 }, 0.1),
      ),
      { bg: "#dfeae8", from: [0, 3.1, 7.4], look: [0, 0.86, 0.1], fov: 29 },
    );
  },
  // A bedsheet, folded, and its two pillow covers
  F05: () => {
    const k = {
      body: (g, w, h) => {
        g.fillStyle = "#f6efdf";
        g.fillRect(0, 0, w, h);
        scatter(w, h, 190, 180, (x, y, r, i) => ((r + i) % 2 ? flower(g, x, y, 50, { n: 8, c: "#26508c", c2: "#9fc0dc", core: "#c8452f" }) : M.buti(g, x, y, 48, { c: "#c8452f", c2: "#f3c9a4", leafc: "#3d7a62", core: "#26508c" })));
      },
      edge: (g, w, h) => {
        g.fillStyle = "#26508c";
        g.fillRect(0, 0, w, h);
        vine(g, 0, w, h * 0.5, h * 0.55, { stem: "#f6efdf", c: "#f6efdf", c2: "#c8452f", leafc: "#9fc0dc", core: "#e0a83a" });
        g.fillStyle = "#c8452f";
        g.fillRect(0, 0, w, h * 0.09);
        g.fillRect(0, h * 0.91, w, h * 0.09);
      },
      eh: 260,
    };
    const face = cloth(
      paint(1400, 1400, (g) => {
        g.drawImage(skin(k, { seed: 4, plain: true }), 0, 0, 1700, 1700);
        g.lineWidth = 60;
        g.strokeStyle = "#26508c";
        g.strokeRect(190, 340, 1020, 720);
      }),
      { sheen: 0.15 },
    );
    const pillow = (at) =>
      put(cutout((g) => (g.beginPath(), g.roundRect(110, 220, 780, 560, 60), g.fill()), face, { scale: 2.9, thick: 0.34, round: 190, back: true, cells: 320, relief: (u, v) => (fbm(u * 5, v * 5, 6) - 0.47) * 0.1 }), at);
    return scene(put(group(pillow({ x: -0.62, y: 0.92, z: -0.95, rx: -0.3, ry: 0.12 }), pillow({ x: 0.72, y: 0.86, z: -0.6, rx: -0.42, ry: -0.1 }), folded(k, { w: 2.7, d: 1.6, t: 0.46, n: 4, seed: 5, at: { z: 0.75 } })), { ry: -0.22 }), {
      bg: "#e6ddcf",
      from: [0, 4.2, 7.4],
      look: [0, 0.62, 0.1],
      fov: 30,
      key: 10,
    });
  },
  // A striped durrie, flat on the floor
  F06: () => {
    const cs = ["#b23a2e", "#f0e2c4", "#23486f", "#f0e2c4", "#d99a2b", "#23486f", "#f0e2c4", "#2f6f62"];
    const m = woven(1200, 2000, (g, w, h) => {
      const r = rng(8);
      for (let y = 0, i = 0; y < h; i++) {
        const t = [92, 26, 58, 26, 40, 26, 70, 34][i % 8];
        g.fillStyle = cs[i % 8];
        g.fillRect(0, y, w, t);
        if (t > 80) for (let x = 40; x < w; x += 80) star(g, x, y + t / 2, 30, "#f0e2c4", 4, 0.5);
        y += t;
      }
      for (let y = 0; y < h; y += 5) {
        g.fillStyle = `rgba(30,20,10,${0.05 + r() * 0.1})`;
        g.fillRect(0, y, w, 2);
      }
    });
    return scene(put(group(spread(2.7, 4.5, m, { amp: 0.07, seed: 2 }), fringe(2.7, 4.5, ["#f0e2c4", "#e4d2ac"], 40)), { ry: 0.55 }), { bg: "#d9cbb5", from: [0, 7.8, 6], look: [0, 0, 0.1], fov: 34, key: 10 });
  },
  // A filter in two parts, and a tumbler in its davara
  F07: () => {
    const b = brass({ roughness: 0.2 }),
      band = (R, y) => ring(R, 0.022, b, { y, rx: PI / 2 });
    const filter = group(
      lathe([[0.001, 0.02], [0.6, 0.02, true], [0.62, 0.06], [0.62, 1.12, true], [0.66, 1.16], [0.64, 1.2]], b),
      lathe([[0.55, 1.14, true], [0.58, 1.2], [0.58, 2.2, true], [0.63, 2.24], [0.6, 2.28]], b),
      lathe([[0.64, 2.26, true], [0.62, 2.33], [0.4, 2.44], [0.001, 2.48]], b),
      ball(0.1, b, 0, 2.58, 0),
      band(0.625, 0.22), band(0.625, 0.95), band(0.585, 1.42), band(0.585, 2.02),
    );
    const tumbler = group(
      lathe([[0.001, 0.05], [0.3, 0.05, true], [0.33, 0.3], [0.4, 0.92], [0.47, 0.96], [0.45, 0.98], [0.37, 0.9], [0.3, 0.3], [0.001, 0.12]], b),
      rod(0.372, 0.02, mat({ color: "#8a5a34", roughness: 0.35 }), { y: 0.83 }),
      [...Array(14)].map((_, i) => ball(0.05 + (i % 3) * 0.014, mat({ color: "#e2c49a", roughness: 0.4 }), cos(i * 2.4) * 0.066 * Math.sqrt(i * 1.5), 0.84, sin(i * 2.4) * 0.066 * Math.sqrt(i * 1.5), [1, 0.5, 1])),
    );
    const davara = lathe([[0.001, 0.02], [0.4, 0.02], [0.56, 0.12], [0.62, 0.42], [0.74, 0.46], [0.73, 0.49], [0.58, 0.44], [0.52, 0.15], [0.001, 0.06]], b);
    return scene(group(put(filter, { x: -0.72, z: -0.25 }), put(group(davara, tumbler), { x: 0.92, z: 0.45 })), { bg: "#dcc7a8", from: [0, 3.3, 7.6], look: [0, 1.12, 0], fov: 30 });
  },
  F08: () =>
    runner(
      woven(1000, 3380, (g, w, h) => {
        patches(g, 0, 0, 4, 14, 250, 242, 12);
        g.lineWidth = 56;
        g.strokeStyle = "#7a2a3c";
        g.strokeRect(0, 0, w, h);
      }),
      ["#e0a02c", "#b3323a", "#1f6f78"],
      "teak",
      "#e4dac8",
    ),
  F09: () =>
    runner(
      woven(1000, 3380, (g, w, h) => {
        g.fillStyle = "#1d2b52";
        g.fillRect(0, 0, w, h);
        for (let y = 338, i = 0; y < h; y += 676, i++) {
          mandala(g, 500, y, 250, ["#e0a02c", "#c8325a", "#2a9a8c"], 12);
          for (let a = 0; a < 12; a++) mirror(g, 500 + cos((a * TAU) / 12) * 292, y + sin((a * TAU) / 12) * 292, 25, a % 2 ? "#e0a02c" : "#c8325a");
          mirror(g, 500, y, 46, "#c8325a");
        }
        for (let y = 0; y <= h; y += 676) for (const x of [190, 500, 810]) flower(g, x, y, 62, { n: 8, c: "#c8325a", c2: "#f6c9a0", core: "#e0a02c" });
        for (const x of [0, 900]) {
          g.fillStyle = "#c8325a";
          g.fillRect(x, 0, 100, h);
          for (let y = 50; y < h; y += 100) mirror(g, x + 50, y, 24, "#e0a02c");
        }
      }),
      ["#e0a02c", "#c8325a"],
      "pale",
      "#dfe3df",
    ),
  // Patches round an elephant, hung from a rod
  F10: () => {
    const m = woven(1500, 1900, (g, w, h) => {
      patches(g, 0, 0, 6, 8, 250, 238, 31);
      g.fillStyle = "#f3e3c2";
      g.fillRect(250, 476, 1000, 948);
      g.lineWidth = 26;
      g.strokeStyle = "#a8322a";
      g.strokeRect(250, 476, 1000, 948);
      elephant(g, 750, 930, 330, { c: "#23486f", saddle: "#e0a02c", trim: "#b3323a" });
      vine(g, 290, 1210, 1310, 130, { stem: "#3d7a4a", c: "#b3323a", c2: "#f6c9a0", core: "#e0a02c", n: 5 });
      for (const [x, y] of [[340, 570], [1160, 570], [750, 560]]) flower(g, x, y, 52, { n: 8, c: "#b3323a", c2: "#e0a02c", core: "#23486f" });
      for (let x = 60; x < w; x += 115) for (const y of [20, h - 20]) mirror(g, x, y, 15, "#e0a02c");
    });
    const w = 3,
      d = 3.8,
      top = 2.02;
    return scene(
      group(
        rod(0.06, 3.9, wood("sheesham"), { rz: PI / 2, y: top + 0.14 }),
        [-1, 1].map((s) => ball(0.12, wood("sheesham"), s * 1.95, top + 0.14, 0)),
        [-1.25, -0.625, 0, 0.625, 1.25].map((x) => put(mesh(new THREE.TorusGeometry(0.11, 0.045, 12, 40), mat({ color: "#a8322a", roughness: 0.9 })), { x, y: top + 0.1, ry: PI / 2, s: [1, 1.4, 3] })),
        put(spread(w, d, m, { up: true, amp: 0.055, seed: 7 }), { y: top - d / 2, z: 0.06 }),
        [...Array(9)].map((_, i) => tassel(-1.44 + i * 0.36, top - d + 0.03, 0.1, 0.5, PATCH[i % 6], "#e0a02c")),
        tube([[-1.9, top + 0.2, 0], [0, top + 0.72, 0], [1.9, top + 0.2, 0]], 0.02, mat({ color: "#c9a86a", roughness: 0.9 })),
      ),
      { bg: "#dcd9cd", table: false, from: [0, 0.1, 11], look: [0, 0.1, 0], fov: 30, key: 9.5 },
    );
  },
  // A kamarbandh, closed as it is worn: set stones in front, chain behind
  F11: () => {
    const X = 1.95,
      Y = 1.42,
      at = (a) => [cos(a) * X, sin(a) * Y];
    const front = 13;
    return scene(
      put(
        group(
          [...Array(front)].map((_, i) => {
            const a = PI * (1.02 + (i / (front - 1)) * 0.96),
              [x, y] = at(a),
              big = i === 6 ? 0.34 : 0.215;
            const out = [cos(a), sin(a)];
            return [
              kundan(big, i % 2 ? "#1f7a55" : "#b3203f", { x, y, z: 0.05 }, i === 6 ? 14 : 10),
              pearl(0.07, x + out[0] * (big + 0.1), y + out[1] * (big + 0.1), 0.05),
              ball(0.055, gold(), x + out[0] * (big + 0.23), y + out[1] * (big + 0.23), 0.05),
            ];
          }),
          [...Array(46)].map((_, i) => {
            const a = -0.03 + (i / 45) * (PI + 0.06),
              [x, y] = at(a);
            return put(mesh(new THREE.TorusGeometry(0.07, 0.02, 12, 32), gold()), { x, y, z: 0.03, rz: a + PI / 2, rx: i % 2 ? 0.9 : 0, s: [1.25, 0.85, 1] });
          }),
        ),
        { rx: -PI / 2, z: 0.05 },
      ),
      { bg: "#7e2f45", from: [0, 7, 3.6], look: [0, 0, 0.12], fov: 39, key: 12 },
    );
  },
  // Pins for a bun
  F12: () => {
    const pin = (x, z, turn, c, k) =>
      put(
        group(put(
          group(
            tube([[-0.09, -2.3, 0], [-0.1, -0.4, 0], [-0.07, -0.05, 0], [0.07, -0.05, 0], [0.1, -0.4, 0], [0.09, -2.3, 0]], 0.022, gold()),
            [...Array(8)].map((_, i) => put(ball(0.15, gold()), { x: cos((i * TAU) / 8) * 0.25, y: 0.12 + sin((i * TAU) / 8) * 0.25, z: 0.04, rz: (i * TAU) / 8, s: [1.15, 0.6, 0.35] })),
            kundan(0.2, c, { y: 0.12, z: 0.1 }),
            [-1, 0, 1].map((i) => [tube([[i * 0.12, -0.14, 0.1], [i * 0.16, -0.36, 0.1]], 0.011, gold(), { seg: 8 }), pearl(0.065, i * 0.165, -0.42, 0.1)]),
          ),
          { rx: -PI / 2 },
        )),
        { x, z, ry: turn, y: 0.08, s: k },
      );
    return scene(group(pin(-1.5, -0.55, -0.42, "#1f7a55", 1), pin(-0.78, -0.9, -0.2, "#b3203f", 1), pin(0, -1.02, 0, "#1c4c9f", 1.12), pin(0.78, -0.9, 0.2, "#b3203f", 1), pin(1.5, -0.55, 0.42, "#1f7a55", 1)), {
      bg: "#4a2745",
      from: [0, 7, 3.4],
      look: [0, 0, 0.35],
      fov: 42,
      key: 12,
    });
  },
  // A fringed bag for the shoulder
  F13: () => {
    const flap = (g) => {
      g.beginPath();
      g.moveTo(150, 180);
      g.quadraticCurveTo(500, 140, 850, 180);
      g.lineTo(850, 420);
      g.quadraticCurveTo(800, 600, 500, 640);
      g.quadraticCurveTo(200, 600, 150, 420);
      g.closePath();
    };
    const body = hide("#a5622f"),
      f = hide("#8f4f26", (g, w) => {
        g.scale(w / 1000, w / 1000);
        sewn(g, (q) => (q.translate(500, 400), q.scale(0.93, 0.9), q.translate(-500, -400), flap(q)));
      });
    const r = rng(6),
      beads = ["#1f8f86", "#e9d9b0", "#b3323a"];
    return scene(
      put(
        group(
          cutout((g) => (g.beginPath(), g.roundRect(160, 200, 680, 600, 120), g.fill()), body, { scale: 3.7, thick: 0.34, round: 110, back: true, cells: 340 }),
          cutout((g) => (flap(g), g.fill()), f, { scale: 3.7, thick: 0.1, round: 24, cells: 460, at: { z: 0.34 } }),
          carved((g) => mandala(g, 500, 500, 450, ["#fff", "#555", "#ddd"], 10), body, { w: 1.05, h: 1.05, depth: 0.05, disc: true, at: { y: 0.42, z: 0.46 } }),
          [...Array(30)].map((_, i) => {
            const u = i / 29,
              x = (u - 0.5) * 2.45,
              y = -0.18 - 0.36 * (1 - (2 * u - 1) ** 2);
            const l = 1.45 + r() * 0.12;
            return [box(0.066, l, 0.02, body, { x: x + (r() - 0.5) * 0.02, y: y - l, z: 0.47 + (i % 2) * 0.02, rz: (r() - 0.5) * 0.05 }, 0.008), i % 5 === 2 && ball(0.062, mat({ color: beads[((i / 5) | 0) % 3], roughness: 0.3 }), x, y - 0.32, 0.51)];
          }),
          tube([[-1.24, 0.9, 0.05], [-1.36, 1.7, 0], [-0.75, 2.6, -0.1], [0.45, 2.68, -0.1], [1.32, 1.8, 0], [1.24, 0.9, 0.05]], 0.06, f),
          [-1, 1].map((s) => ring(0.12, 0.032, brass(), { x: s * 1.24, y: 0.92, z: 0.1 })),
        ),
        { ry: -0.16, y: -0.2, z: 0.75 },
      ),
      { bg: "#d8cfb8", table: false, from: [0, 0.1, 10], look: [0, 0.12, 0], fov: 36, key: 9.5 },
    );
  },
  // A travel bag
  F14: () => {
    const L = hide("#7d4524"),
      D = hide("#4f2a17", null, 5),
      b = brass();
    const strap = (x) => box(0.24, 1.34, 0.05, D, { x, y: 0.32, z: 0.79 }, 0.02);
    const handle = (z) => tube([[-0.72, 1.55, z], [-0.66, 2.1, z * 0.8], [-0.3, 2.46, z * 0.66], [0.3, 2.46, z * 0.66], [0.66, 2.1, z * 0.8], [0.72, 1.55, z]], 0.07, D);
    return scene(
      put(
        group(
          cutout((g) => (g.beginPath(), g.roundRect(70, 290, 860, 440, 150), g.fill()), L, { scale: 4.2, thick: 0.78, round: 190, back: true, cells: 380, relief: (u, v) => (fbm(u * 5, v * 5, 3) - 0.47) * 0.07, at: { y: 0.98 } }),
          strap(-0.72),
          strap(0.72),
          handle(0.74),
          handle(-0.74),
          box(2.75, 0.05, 0.2, D, { y: 1.84 }, 0.02),
          [...Array(41)].map((_, i) => box(0.035, 0.03, 0.09, b, { x: -1.3 + i * 0.065, y: 1.885 }, 0.006)),
          box(0.09, 0.05, 0.3, b, { x: 1.32, y: 1.9, z: 0.08 }, 0.015),
          [-0.72, 0.72].map((x) => [tube([[x - 0.17, 0.95, 0.88], [x - 0.17, 1.27, 0.88], [x + 0.17, 1.27, 0.88], [x + 0.17, 0.95, 0.88]], 0.028, b, { closed: true }), rod(0.018, 0.32, b, { x, y: 1.11, z: 0.9 })]),
          carved((g) => mandala(g, 500, 500, 450, ["#fff", "#555", "#ddd"], 10), L, { w: 0.86, h: 0.86, depth: 0.05, disc: true, at: { y: 1.0, z: 0.785 } }),
          [-1, 1].map((s) => ring(0.12, 0.03, b, { x: s * 1.78, y: 1.26, z: 0.1, ry: PI / 2 })),
        ),
        { ry: -0.42 },
      ),
      { bg: "#cfd3c6", from: [0, 3, 8.8], look: [0, 1.16, 0], fov: 32 },
    );
  },
  // A pouch on its own belt
  F15: () => {
    const L = hide("#6d2530", (g, w) => {
        g.scale(w / 1000, w / 1000);
        sewn(g, (q) => (q.beginPath(), q.roundRect(135, 295, 730, 420, 170)), "#e7c78a");
      }),
      D = hide("#431820", null, 7),
      b = brass();
    const belt = (a) => [cos(a) * 1.95, 1.02 + sin(a * 2) * 0.03, -1.05 + sin(a) * 1.25];
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(40)].map((_, i) => C.V(...belt(PI * (0.72 + (i / 39) * 1.56))))), 200, 0.12, 14, false);
    const P = g.attributes.position;
    for (let i = 0; i <= 200; i++) {
      const o = i * 15,
        c = [0, 0, 0];
      for (let j = 0; j < 14; j++) [c[0], c[1], c[2]] = [c[0] + P.getX(o + j) / 14, c[1] + P.getY(o + j) / 14, c[2] + P.getZ(o + j) / 14];
      for (let j = 0; j <= 14; j++) P.setXYZ(o + j, c[0] + (P.getX(o + j) - c[0]) * 0.28, c[1] + (P.getY(o + j) - c[1]) * 1.5, c[2] + (P.getZ(o + j) - c[2]) * 0.28);
    }
    g.computeVertexNormals();
    return scene(
      put(
        group(
          mesh(g, D),
          cutout((q) => (q.beginPath(), q.roundRect(100, 260, 800, 490, 200), q.fill()), L, { scale: 3.5, thick: 0.4, round: 150, back: true, cells: 380, at: { y: 0.92, z: 0.1 } }),
          box(2.05, 0.05, 0.06, D, { y: 1.3, z: 0.46 }, 0.015),
          [...Array(38)].map((_, i) => box(0.026, 0.055, 0.03, b, { x: -0.96 + i * 0.052, y: 1.3, z: 0.485 }, 0.005)),
          box(0.07, 0.24, 0.035, b, { x: 1.0, y: 1.08, z: 0.5 }, 0.012),
          carved((q, w, h) => (paisley(q, 300, h * 0.55, 190, { c: "#fff", inner: "#444", dotc: "#fff" }), paisley(q, 700, h * 0.55, 190, { c: "#fff", inner: "#444", dotc: "#fff", flip: -1 }), flower(q, 500, h * 0.52, 90, { n: 8, c: "#fff", c2: "#555", core: "#fff" })), hide("#6d2530"), { w: 1.7, h: 0.75, depth: 0.045, at: { y: 0.82, z: 0.497 } }),
        ),
        { ry: -0.25, z: 0.6 },
      ),
      { bg: "#dcd3c0", from: [0, 3.7, 8], look: [0, 0.75, -0.2], fov: 32 },
    );
  },
};
