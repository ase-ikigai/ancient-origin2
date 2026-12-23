// A picture for every title under Handloom/Textiles in the menu, except those with a real photograph
// (frontend/src/content/categoryPictures.js). Each is drawn from what its cloth is known for.
import * as C from "./core.js";
import * as M from "./motifs.js";
import * as S from "./shapes.js";
const { folded, reel, button, shuttle } = S;
const { TAU, PI, sin, cos, abs, floor, max, min, mix, fbm, noise, rng, GOLD, SILVER, put, group } = C;
// Each way of showing a cloth, and the other way it is shown when it is a piece for sale (`one`, at the foot)
let forSale = false;
const either = (usual, other) => (...a) => (forSale ? other : usual)(...a);
const last = (ks) => ks[ks.length - 1];
// A piece for sale is always whole in its picture: a saree over a rail, material folded
const room = (s, by = 1.1) => ((s.cam.fov *= by), s.cam.updateProjectionMatrix(), s);
const whole = (k, bg, { seed, end, tass, wide }) => S.whole(k, bg, wide < 3 ? { seed, tass, single: true, wide: 2.4, long: 3.9 } : { seed, end });
const stack = (ks, bg, { seed, extra, t = 0.55 }) => room(S.pile(ks, bg, { seed, t, extra }));
const hang = either(S.hang, whole);
const over = either(S.over, whole);
const swirl = either(S.swirl, whole);
const pile = either(S.pile, (ks, bg, o) => whole(last(ks), bg, o));
const bolt = either(S.bolt, (k, bg, { seed, extra }) => (extra ? stack([k], bg, { seed, extra: () => extra }) : whole(k, bg, { seed })));
const heap = either(S.heap, (ks, bg, { seed }) => stack([ks[0]], bg, { seed }));
const three = either(S.three, (ks, bg, { seed }) => stack([...ks].reverse(), bg, { seed, t: 0.36 }));
const pavadai = S.pavadai;
const { band, scatter, flower, buti, paisley, vine, temple, dot, leaf, peacock, elephant, star, arcs, dashes, beads, mandala, lotus, petal, place, ikat } = M;

// ---------- grounds: what is woven or printed all over ----------
const full = (g, c, w, h) => {
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
};
const plain = (c) => (g, w, h) => full(g, c, w, h);
const all = (c, dx, dy, f) => (g, w, h) => {
  full(g, c, w, h);
  scatter(w, h + dy, dx, dy, (x, y, r, i) => f(g, x, y, r, i));
};
const checks = (c, lines, step = 64) => (g, w, h) => {
  full(g, c, w, h);
  for (const [off, t, col] of lines) {
    g.fillStyle = col;
    for (let x = off; x < w; x += step) g.fillRect(x, 0, t, h);
    for (let y = off; y < h; y += step) g.fillRect(0, y, w, t);
  }
};
const stripes = (list) => (g, w, h) => {
  for (let x = 0, i = 0; x < w; i++) {
    const [c, t] = list[i % list.length];
    g.fillStyle = c;
    g.fillRect(x, 0, t + 1, h);
    x += t;
  }
};
// Threads that thicken and thin, as in raw silk, tussar and linen
const slubs = (under, light, dark, n = 1500) => (g, w, h) => {
  under(g, w, h);
  const r = rng(n);
  for (let i = 0; i < n * 1.6; i++) {
    g.fillStyle = i % 2 ? light : dark;
    const l = 60 + r() * 380,
      t = 2 + r() * 4,
      x = r() * w,
      y = r() * h;
    i % 5 < 3 ? g.fillRect(x, y, l, t) : g.fillRect(x, y, t, l);
  }
};
const twill = (c, c2) => (g, w, h) => {
  full(g, c, w, h);
  g.strokeStyle = c2;
  g.lineWidth = 17;
  for (let x = -h; x < w; x += 50) {
    g.beginPath();
    g.moveTo(x, h);
    g.lineTo(x + h, 0);
    g.stroke();
  }
};
// The pebbled face of crêpe and georgette
const grainy = (under, a = 22) => (g, w, h) => {
  under(g, w, h);
  const r = rng(9);
  for (let i = 0; i < 42000; i++) {
    g.fillStyle = i % 2 ? `rgba(255,255,255,${a / 160})` : `rgba(0,0,0,${a / 190})`;
    g.fillRect(r() * w, r() * h, 7, 4);
  }
};
// Tied and dyed: a dot of the undyed cloth for every knot
const knot = (g, x, y, c, ground, s = 1) => {
  dot(g, x, y, 8.5 * s, c);
  dot(g, x, y, 3.2 * s, ground);
};
const bandhani = (ground, cs, { step = 300 } = {}) =>
  all(ground, step, step * 0.92, (g, x, y, r, i) => {
    const c = cs[(r + i) % cs.length];
    knot(g, x, y, cs[(r + i + 1) % cs.length], ground, 1.4);
    if (r % 2)
      for (let q = 1; q < 5; q++) for (let a = 0; a < q * 7; a++) knot(g, x + cos((a * TAU) / q / 7) * q * 25, y + sin((a * TAU) / q / 7) * q * 25, q === 4 ? cs[0] : c, ground);
    else
      for (let p = 0; p < 8; p++)
        for (let q = 0; q < 9; q++) {
          const a = (p * TAU) / 8,
            t = (q / 9) * TAU,
            rx = cos(t) * 32,
            ry = sin(t) * 13;
          knot(g, x + cos(a) * (62 + rx) - sin(a) * ry, y + sin(a) * (62 + rx) + cos(a) * ry, c, ground, 0.85);
        }
    for (let k = 0; k < 11; k++) knot(g, x + step / 2, y - step * 0.46 + (k * step * 0.92) / 11, cs[0], ground, 0.8);
  });
// Bound, folded and dipped: rings of white bleeding into the dye
const shibori = (c, c2, light = "#f4efe6", { kind = "rings", step = 330 } = {}) => (g, w, h) => {
  const im = g.createImageData(w, h),
    d = im.data,
    rgb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)),
    A = rgb(c),
    B = rgb(c2),
    W = rgb(light);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      let k;
      const wob = (noise(x / 46, y / 46, 3) - 0.5) * 40;
      if (kind === "rings") {
        const row = floor(y / step),
          X = (((x + (row % 2) * step * 0.5) % step) - step / 2) * 1,
          Y = (y % step) - step / 2,
          a = Math.atan2(Y, X),
          q = Math.hypot(X, Y) + wob + sin(a * 14 + row) * 5;
        k = max(0, 1 - abs(q - step * 0.36) / 17) * 0.95 + max(0, 1 - abs(q - step * 0.23) / 11) * 0.75 + max(0, 1 - q / 26);
      } else if (kind === "lines") {
        const q = (y + sin(x / 150) * 46 + wob * 0.9) % 118;
        k = max(0, 1 - abs(q - 59) / 21) * (0.45 + 0.6 * noise(x / 13, y / 60, 5));
      } else {
        const u = abs((((x / step) % 1) + 1) % 1 - 0.5) * 2,
          v = abs((y / step) % 1 - 0.5) * 2;
        const q = min(abs(u - v), abs(u + v - 1)) * step * 0.5 + wob * 0.35;
        k = max(0, 1 - q / 24);
      }
      k = min(1, k) * (0.75 + 0.4 * noise(x / 22, y / 22, 8));
      const t = min(1, max(0, (fbm(x / 260, y / 260, 4) - 0.25) * 1.7));
      for (let j = 0; j < 3; j++) d[i + j] = mix(mix(A[j], B[j], t), W[j], min(1, k));
      d[i + 3] = 255;
    }
  g.putImageData(im, 0, 0);
};
const leheriya = (cs, t = 58) => (g, w, h) => {
  full(g, cs[0], w, h);
  g.lineJoin = "miter";
  let n = 0;
  for (let y = -500; y < h + 500; y += t, n++) {
    g.strokeStyle = cs[n % cs.length];
    g.lineWidth = t * (n % 2 ? 0.5 : 1.02);
    g.beginPath();
    for (let x = 0, i = 0; x <= w + 260; x += 260, i++) g[i ? "lineTo" : "moveTo"](x, y + (i % 2 ? 230 : 0));
    g.stroke();
  }
};
// Diamonds with stepped, feathered sides, resist-dyed before weaving
const ikatted = (c, cols, cell = 260) => (g, w, h) => {
  full(g, c, w, h);
  ikat(g, w, h, cell, cols, 6);
};
const patola = (c, a, b, d, { cell = 300, beast } = {}) => (g, w, h) => {
  full(g, c, w, h);
  const q = 10,
    n = cell / q;
  const px = (x, y, col) => {
    g.fillStyle = col;
    g.fillRect(x * q, y * q, q + 0.6, q + 0.6);
  };
  const r = rng(4);
  for (let y = 0; y < h / q; y++)
    for (let x = 0; x < w / q; x++) {
      const X = abs((x % n) - n / 2 + 0.5),
        Y = abs((y % n) - n / 2 + 0.5),
        m = X + Y + (r() < 0.12 ? 1 : 0);
      if (abs(m - n / 2) < 1.2) px(x, y, a);
      else if (abs(m - n / 2 + 3) < 1) px(x, y, b);
      else if (!beast && m < 9 && (X < 1.6 || Y < 1.6 || abs(X - Y) < 1)) px(x, y, m < 4 ? d : a);
      else if (m > n * 0.78 && (X + Y) % 3 < 1.2) px(x, y, d);
    }
  if (beast)
    for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) (x / cell + y / cell) % 2 ? flower(g, x + cell / 2, y + cell / 2, 62, { n: 8, c: a, c2: b, core: d }) : elephant(g, x + cell / 2 - 6, y + cell / 2, 58, { c: a, saddle: d, trim: b, eye: c, dots: false });
};
// Leaves that left their own colours on the cloth
const ecoprint = (c, cs) => (g, w, h) => {
  full(g, c, w, h);
  const r = rng(12);
  for (let i = 0; i < 240; i++) dot(g, r() * w, r() * h, 60 + r() * 130, `rgba(176,140,86,${0.02 + r() * 0.05})`);
  for (let i = 0; i < 46; i++) {
    const x = ((i * 0.618) % 1) * w,
      y = ((i + 0.5) / 46) * h,
      s = 130 + r() * 120,
      a = r() * TAU,
      col = cs[i % cs.length];
    g.globalAlpha = 0.72;
    place(g, x, y, a, s, () => {
      const one = (len, wid) => {
        petal(g, len, wid, col);
        g.strokeStyle = "rgba(246,238,220,.65)";
        g.lineWidth = 0.022;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, -len * 0.92);
        for (let k = 1; k < 6; k++) for (const s2 of [-1, 1]) (g.moveTo(0, (-len * k) / 7), g.lineTo(s2 * wid * 0.42, -len * (k / 7 + 0.13)));
        g.stroke();
      };
      if (i % 3 === 0) one(1.15, 0.42);
      else if (i % 3 === 1)
        for (const q of [-1.05, -0.5, 0, 0.5, 1.05]) {
          g.save();
          g.rotate(q);
          one(0.95 - abs(q) * 0.22, 0.17);
          g.restore();
        }
      else
        for (let k = 0; k < 7; k++) {
          g.save();
          g.translate(0, 0.55 - k * 0.2);
          g.rotate(k === 6 ? 0 : k % 2 ? 0.95 : -0.95);
          one(0.5, 0.15);
          g.restore();
        }
    });
    g.globalAlpha = 1;
  }
};
// Flowers and leaves drawn with a pen, on winding stems
const kalamkari = (c, { ink = "#2b1a14", red = "#a8322a", blue = "#2c5478", gold = "#c78a2e", green = "#5f7340" } = {}) => (g, w, h) => {
  full(g, c, w, h);
  for (let k = -1; k < w / 430 + 1; k++) {
    const X = (y) => k * 430 + 215 + sin(y / 165 + k * 2) * 105;
    g.strokeStyle = ink;
    g.lineWidth = 12;
    g.beginPath();
    for (let y = -40; y < h + 40; y += 12) g[y === -40 ? "moveTo" : "lineTo"](X(y), y);
    g.stroke();
    for (let y = 40, i = 0; y < h + 200; y += 172, i++) {
      const s = i % 2 ? 1 : -1,
        x = X(y);
      leaf(g, x, y, 150, s * 1.1, ink);
      leaf(g, x + s * 5, y - 2, 132, s * 1.1, green, c);
      leaf(g, x, y + 50, 112, -s * 1.9, ink);
      leaf(g, x - s * 4, y + 50, 97, -s * 1.9, i % 3 ? gold : green, c);
      const fx = x + s * 118,
        fy = y + 72;
      flower(g, fx, fy, 87, { n: 9, c: ink, core: ink });
      flower(g, fx, fy, 78, { n: 9, c: i % 3 ? red : blue, c2: i % 3 ? "#e2b48a" : "#a9c0cc", core: gold, line: ink });
      if (i % 4 === 2) (peacock(g, x - s * 130, y + 10, 52, { flip: -s, c: blue, eye: gold, tail2: red }), 0);
    }
  }
};
// Butis printed from a block, a little unevenly
const block = (c, ink, ink2, kind = "paisley", dx = 210, dy = 190) =>
  all(c, dx, dy, (g, x, y, r, i) => {
    g.globalAlpha = 0.86 + ((r * 7 + i * 3) % 5) * 0.03;
    if (kind === "paisley") paisley(g, x, y, 58, { c: ink, inner: c, dotc: ink2, flip: r % 2 ? 1 : -1 });
    if (kind === "buta") (leaf(g, x, y + 40, 60, -0.8, ink), leaf(g, x, y + 40, 60, 0.8, ink), flower(g, x, y - 12, 50, { n: 7, c: ink2, c2: c, core: ink }));
    if (kind === "trellis") {
      for (const a of [0.86, -0.86, 2.28, -2.28]) leaf(g, x + sin(a) * 34, y - cos(a) * 34, 78, a, ink);
      flower(g, x, y, 46, { n: 8, c: ink2, c2: c, core: ink });
    }
    if (kind === "round") {
      arcs(g, x, y, 62, ink, 7);
      star(g, x, y, 52, ink, 8, 0.62);
      star(g, x, y, 36, c, 8, 0.6);
      star(g, x, y, 24, ink2, 8, 0.5);
      star(g, x + dx / 2, y, 20, ink2, 4, 0.4);
    }
    g.globalAlpha = 1;
  });
const ajrakh = (c, a, b, light) =>
  all(c, 176, 176, (g, x, y, r) => {
    if (r % 2) return star(g, x, y, 42, light, 4, 0.4), star(g, x, y, 24, a, 4, 0.4);
    arcs(g, x, y, 80, light, 5);
    arcs(g, x, y, 68, a, 14);
    star(g, x, y, 56, b, 8, 0.62);
    star(g, x, y, 40, light, 8, 0.55);
    star(g, x, y, 28, c, 8, 0.55);
    dot(g, x, y, 7, light);
  });
// Mud laid on before dyeing cracks, and the dye creeps in
const dabu = (c, c2, light) => (g, w, h) => {
  all(c, 250, 220, (q, x, y, r) => {
    leaf(q, x, y + 70, 130, -0.55, light);
    leaf(q, x, y + 70, 130, 0.55, light);
    leaf(q, x, y + 70, 160, 0, light);
    leaf(q, x, y + 64, 120, 0, c2);
    if (r % 2) for (let k = 0; k < 6; k++) dot(q, x + 125, y - 90 + k * 36, 9, light);
  })(g, w, h);
  const r = rng(5);
  g.strokeStyle = c;
  for (let i = 0; i < 420; i++) {
    let x = r() * w,
      y = r() * h,
      a = r() * TAU;
    g.lineWidth = 1.5 + r() * 2;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 5; k++) {
      a += (r() - 0.5) * 1.1;
      g.lineTo((x += cos(a) * 34), (y += sin(a) * 34));
    }
    g.stroke();
  }
};
// Loose flowers, as printed on chiffon, georgette and crêpe
const garden = (c, cs, green, s = 1) => (g, w, h) => {
  full(g, c, w, h);
  scatter(w, h + 260, 285 * s, 235 * s, (x, y, r, i) => {
    const k = (r * 3 + i) % cs.length,
      a = r * 1.7 + i,
      X = x + sin(a * 3) * 34,
      Y = y + cos(a * 2) * 30,
      R = (68 + ((r + i) % 3) * 22) * s;
    for (const q of [0.4, 2.3, 4.1]) leaf(g, X + sin(a + q) * R * 0.5, Y - cos(a + q) * R * 0.5, R * 1.0, a + q, green, c);
    flower(g, X, Y, R, { n: 6 + (k % 3), c: cs[k][0], c2: cs[k][1], core: cs[k][2], rot: a });
    flower(g, X + 122 * s, Y + 74 * s, R * 0.36, { n: 5, c: cs[(k + 1) % cs.length][0], core: cs[k][2], rot: a });
    dot(g, X - 96 * s, Y + 88 * s, 9 * s, cs[(k + 1) % cs.length][0]);
  });
};
// Needlework: petals and stems of short stitches laid side by side
const stitch = (g, x, y, r, a, c, c2) => {
  for (let i = -5; i <= 5; i++) {
    const q = i / 5,
      l = r * (1 - q * q * 0.72);
    g.strokeStyle = i % 2 ? c : c2;
    g.lineWidth = r * 0.075;
    g.beginPath();
    g.moveTo(x + cos(a) * r * 0.16, y + sin(a) * r * 0.16);
    g.lineTo(x + cos(a + q * 0.42) * l, y + sin(a + q * 0.42) * l);
    g.stroke();
  }
};
const bloom = (g, x, y, r, c, c2, core, n = 6) => {
  for (let k = 0; k < n; k++) stitch(g, x, y, r, (k * TAU) / n, c, c2);
  for (let k = 0; k < 10; k++) dot(g, x + cos((k * TAU) / 10) * r * 0.17, y + sin((k * TAU) / 10) * r * 0.17, r * 0.06, core);
  dot(g, x, y, r * 0.1, core);
};
const chain = (g, pts, c, t = 9) => {
  pts.forEach(([x, y], i) => {
    if (!i) return;
    const [a, b] = pts[i - 1];
    g.strokeStyle = c;
    g.lineWidth = t * 0.42;
    g.beginPath();
    g.ellipse((x + a) / 2, (y + b) / 2, Math.hypot(x - a, y - b) * 0.62, t * 0.6, Math.atan2(y - b, x - a), 0, TAU);
    g.stroke();
  });
};
const embroidery = (under, cs, green, core, step = 380) => (g, w, h) => {
  under(g, w, h);
  scatter(w, h + step, step, step * 0.8, (x, y, r, i) => {
    const s = r % 2 ? 1 : -1,
      [c, c2] = cs[(r + i) % cs.length];
    chain(g, Array.from({ length: 19 }, (_, k) => [x + s * (sin(k / 5.5) * 60 - 10), y + 130 - k * 14]), green);
    for (const [q, t] of [
      [70, 0.9],
      [20, -0.9],
      [-46, 0.8],
    ])
      stitch(g, x + s * 26, y + q, 76, -PI / 2 + s * t, green, "#8fae6a");
    bloom(g, x + s * 6, y - 118, 78, c, c2, core);
    bloom(g, x - s * 72, y + 4, 40, cs[(r + i + 1) % cs.length][0], cs[(r + i + 1) % cs.length][1], core, 5);
  });
};
const gilt = (c, f = "buti", dx = 230, dy = 210, s = 42, under = plain(c)) => (g, w, h) => {
  under(g, w, h);
  scatter(w, h + dy, dx, dy, (x, y, r) => {
    if (f === "buti") buti(g, x, y, s, { c: GOLD, c2: c, core: GOLD });
    if (f === "paisley") paisley(g, x, y, s, { c: GOLD, inner: c, dotc: GOLD, flip: r % 2 ? 1 : -1 });
    if (f === "mandala") r % 2 ? mandala(g, x, y, s * 1.35, [GOLD, c, GOLD], 10) : star(g, x, y, s * 0.5, GOLD, 4, 0.4);
    if (f === "leaf") for (const a of [-0.6, 0, 0.6]) leaf(g, x, y + s * 0.6, s * 1.25, a, GOLD);
    if (f === "dot") star(g, x, y, s * 0.42, GOLD, 8, 0.5);
    if (f === "peacock") r % 2 ? peacock(g, x, y, s, { c: GOLD, eye: c, flip: 1 }) : mandala(g, x, y, s * 1.2, [GOLD, c, GOLD], 8);
  });
};
// Brocade: a net of vines with a flower in each opening
const jangla = (c, c2 = c, s = 1) => (g, w, h) => {
  full(g, c, w, h);
  const dx = 300 * s,
    dy = 360 * s;
  g.strokeStyle = GOLD;
  g.lineWidth = 11 * s;
  for (let k = -1; k < w / dx + 1; k++)
    for (const q of [1, -1]) {
      g.beginPath();
      for (let y = 0; y <= h; y += 12) g[y ? "lineTo" : "moveTo"]((k + 0.5) * dx + q * sin((y / dy) * PI) * dx * 0.5 * (k % 2 ? 1 : -1), y);
      g.stroke();
    }
  for (let y = 0, r = 0; y < h + dy; y += dy / 2, r++)
    for (let x = 0, i = 0; x < w + dx; x += dx, i++) {
      if ((r + i) % 2) continue;
      flower(g, x + dx / 2 - dx / 2, y, 74 * s, { n: 8, c: GOLD, c2, core: GOLD });
      for (const a of [0.9, -0.9, 2.2, -2.2]) leaf(g, x + sin(a) * 50 * s, y - cos(a) * 50 * s, 66 * s, a, GOLD);
    }
};

// ---------- edges: the border, from the ground out to the selvedge ----------
const bars = (g, w, list) => {
  for (const [y, t, c] of list) band(g, y, t, c, w);
};
// Kanjeevaram: temple spires, then a broad band of gold in a second colour
const korvai = (c, motif = "mandala") => (g, w, h) => {
  band(g, 0, h, c, w);
  temple(g, 0, w, 2, 104, 72, c);
  temple(g, 0, w, 2, 54, 72, GOLD);
  bars(g, w, [
    [14, 16, GOLD],
    [40, 6, GOLD],
    [h * 0.56, 6, GOLD],
    [h * 0.62, h * 0.3, GOLD],
  ]);
  const y = h * 0.56 * 0.5 + 24;
  for (let x = 0, i = 0; x < w + 150; x += 150, i++) {
    if (motif === "mandala") (mandala(g, x + 75, y, h * 0.2, [GOLD, c, GOLD], 10), star(g, x, y, 20, GOLD, 4, 0.4));
    if (motif === "peacock") i % 2 ? mandala(g, x + 75, y, h * 0.17, [GOLD, c, GOLD], 10) : peacock(g, x + 82, y + 14, h * 0.13, { c: GOLD, eye: c });
    if (motif === "paisley") paisley(g, x + 75, y + 8, h * 0.17, { c: GOLD, inner: c, dotc: GOLD, flip: i % 2 ? 1 : -1 });
    if (motif === "elephant") i % 2 ? star(g, x + 75, y, h * 0.09, GOLD, 8, 0.5) : elephant(g, x + 75, y, h * 0.135, { c: GOLD, saddle: c, trim: GOLD, eye: c });
    if (motif === "diamond") (star(g, x + 75, y, h * 0.2, GOLD, 4, 0.55), star(g, x + 75, y, h * 0.12, c, 4, 0.55), star(g, x + 75, y, h * 0.06, GOLD, 4, 0.55), dot(g, x, y, 11, GOLD));
  }
  for (let x = 0; x < w; x += 64) (star(g, x + 32, h * 0.77, h * 0.09, c, 4, 0.5), star(g, x + 32, h * 0.77, h * 0.035, GOLD, 4, 0.5));
};
// A plain band of gold, a line either side
const tissue = (c, k = 0.55) => (g, w, h) => {
  const t = h * k,
    y = (h - t) / 2;
  bars(g, w, [
    [y - 26, 8, GOLD],
    [y, t, GOLD],
    [y + t + 18, 8, GOLD],
  ]);
  dashes(g, y + t * 0.24, w, 26, 13, 7, c);
  dashes(g, y + t * 0.72, w, 26, 13, 7, c);
};
const brocade = (c, c2) => (g, w, h) => {
  band(g, 0, h, c, w);
  bars(g, w, [
    [0, 14, GOLD],
    [26, 5, GOLD],
    [h - 74, 5, GOLD],
    [h - 56, 56, GOLD],
  ]);
  beads(g, 16, w, 52, 32, 8, GOLD);
  vine(g, 0, w, h * 0.46, h * 0.52, { stem: GOLD, c: GOLD, c2, core: GOLD });
  for (let x = 0; x < w; x += 52) star(g, x + 26, h - 28, 17, c, 4, 0.5);
};
const printed = (c, a, b, d) => (g, w, h) => {
  band(g, 0, h, c, w);
  bars(g, w, [
    [0, 10, a],
    [22, 22, b],
    [h - 60, 8, a],
    [h - 40, 28, b],
  ]);
  beads(g, 20, w, 33, 40, 7, d);
  vine(g, 0, w, h * 0.48, h * 0.5, { stem: a, c: b, c2: d, leafc: a, core: d });
};
const lines = (...list) => (g, w, h) => bars(g, w, list.map(([y, t, c]) => [y * h, t * h, c]));
const spires = (c, c2, light) => (g, w, h) => {
  band(g, 0, h, c, w);
  temple(g, 0, w, 2, 120, 84, c);
  bars(g, w, [
    [18, 10, light],
    [h * 0.4, h * 0.2, c2],
    [h * 0.4 - 18, 6, light],
    [h * 0.6 + 12, 6, light],
    [h - 60, 14, light],
  ]);
  for (let x = 0; x < w; x += 84) (star(g, x + 42, h * 0.5, h * 0.085, light, 4, 0.55), star(g, x + 42, h * 0.5, h * 0.045, c, 4, 0.55), star(g, x + 42, h * 0.24, 20, c2, 4, 0.55), star(g, x + 42, h * 0.76, 20, c2, 4, 0.55));
};
// Gota patti: folded ribbon of gold, in points and leaves
const gota = (c) => (g, w, h) => {
  band(g, 0, h, c, w);
  bars(g, w, [
    [0, 22, GOLD],
    [h - 72, 72, GOLD],
  ]);
  for (let x = 0; x < w; x += 72) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x, h);
    g.lineTo(x + 36, h - 60);
    g.lineTo(x + 72, h);
    g.fill();
  }
  for (let x = 0; x < w + 190; x += 190) {
    for (const a of [-1.15, -0.58, 0, 0.58, 1.15]) (leaf(g, x + 95, h * 0.66, h * 0.4, a, GOLD), leaf(g, x + 95, h * 0.64, h * 0.27, a, c), leaf(g, x + 95, h * 0.63, h * 0.2, a, GOLD));
    star(g, x, h * 0.44, 26, GOLD, 4, 0.45);
  }
};
const patan = (c, a, b, d) => (g, w, h) => {
  band(g, 0, h, c, w);
  bars(g, w, [
    [0, 12, a],
    [24, 34, b],
    [h - 100, 34, b],
    [h - 54, 12, a],
  ]);
  for (let x = 0; x < w; x += 40) (g.fillStyle = d), g.fillRect(x, 34, 20, 14), g.fillRect(x, h - 90, 20, 14);
  for (let x = 0, i = 0; x < w; x += 210, i++) {
    const y = h * 0.45;
    if (i % 2) elephant(g, x + 100, y, h * 0.17, { c: a, saddle: d, trim: b, eye: c, dots: false });
    else (star(g, x + 105, y, h * 0.2, a, 4, 0.6), star(g, x + 105, y, h * 0.13, b, 4, 0.6), star(g, x + 105, y, h * 0.07, d, 4, 0.6));
  }
};

// The end of a saree: bands and one deep panel, y being where the border at its foot begins
const pallu = (c, draw, { deep = 620, a = GOLD } = {}) => (g, w, y) => {
  const t = y - deep;
  band(g, t, deep, c, w);
  bars(g, w, [
    [t - 60, 7, a],
    [t - 38, 14, a],
    [t, 26, a],
    [t + 42, 6, a],
    [y - 46, 6, a],
    [y - 26, 26, a],
  ]);
  draw(g, w, t + deep / 2, deep);
};
const row = (step, f, off = 0) => (g, w, y, d) => {
  for (let x = off, i = 0; x < w + step; x += step, i++) f(g, x, y, i, d);
};

const OFF = "#f3ead8";
const K = (c, c2, m, body, o = {}) => ({ body: body || gilt(c), edge: korvai(c2, m), eh: 430, ...o });
const SLEEK = { sheen: 0.45 };
const SHINE = { roughness: 0.46, sheen: 0.6 };

const D = {
  // ---- Kanjeevaram
  "all-kanjeevaram": () => pile([K("#0e5c4c", "#8c1234", "mandala"), K("#d9930f", "#0f4f73", "diamond"), K("#5b1f63", "#c9462c", "paisley"), K("#a31531", "#12633f", "peacock", gilt("#a31531", "paisley"))], "#ead8bd", { seed: 3 }),
  "pure-zari": () => hang({ body: (g, w, h) => (full(g, GOLD, w, h), scatter(w, h, 170, 150, (x, y, r) => (r % 2 ? star(g, x, y, 24, "#a31531", 4, 0.45) : dot(g, x, y, 10, "#a31531")))), edge: korvai("#a31531", "peacock"), eh: 520 }, "#e6d2c4", { seed: 5, folds: 5 }),
  "printed-kanjeevaram": () => swirl(K("#f0e2c8", "#0d5a63", "diamond", garden("#f0e2c8", [["#cf5a63", "#f3b3ae", GOLD], ["#e0923a", "#f7d59a", "#a8322a"], ["#6a4f8f", "#c5b3d8", GOLD]], "#5d7f4d")), "#d9b9a4", { seed: 4 }),
  "blockprint-kanjeevaram": () => over(K("#e8d3a4", "#7c1d2c", "diamond", block("#e8d3a4", "#7c1d2c", "#24506b")), "#cfd8d2", { seed: 6, end: pallu("#7c1d2c", row(210, (g, x, y) => (paisley(g, x + 105, y, 190, { c: "#e8d3a4", inner: "#7c1d2c", dotc: "#e8d3a4" }), dot(g, x, y - 90, 16, GOLD), dot(g, x, y + 90, 16, GOLD)))) }),
  "kanjeevaram-ikat": () => hang(K("#17305c", "#b3202c", "diamond", ikatted("#17305c", ["#e8dcc0", "#b3202c", "#f0b63a", "#17305c"])), "#ead9c2", { seed: 8 }),
  "kanjeevaram-organza": () => over({ ...K("#e7a7b4", "#9c1f4c", "peacock", gilt("#eebfc8", "mandala", 260, 240, 44)), clear: 0.8, weave: 5 }, "#efe6da", { seed: 9, end: pallu("#dd8fa3", row(230, (g, x, y) => mandala(g, x + 115, y, 200, [GOLD, "#dd8fa3", GOLD], 14))) }),
  "kanjeevaram-shibori": () => swirl(K("#14507c", "#c2185b", "diamond", shibori("#0f4a7a", "#1c86a8")), "#ecdfca", { seed: 11, turn: 0.2 }),
  "kanjeevaram-twil": () => bolt(K("#7a1b4b", "#0c5a52", "diamond", twill("#7a1b4b", "#b04c80"), { weave: 3 }), "#e6dac6", { seed: 12 }),
  "embroided-kanjeevaram": () => over(K("#0c6156", "#b8860b", "diamond", embroidery(plain("#0c6156"), [["#f2b6c0", "#e58a9c"], ["#f7e3b0", "#ecc873"], ["#f6f0e2", "#d9ccb0"]], "#b9cf8a", GOLD)), "#ead9c4", { seed: 14 }),
  "kanjeevaram-pattu-pettu-no-zari": () =>
    hang(
      {
        body: checks("#c8322b", [[0, 5, "#f6df6a"], [70, 5, "#f6df6a"], [35, 3, "#7a1420"]], 140),
        edge: (g, w, h) => (band(g, 0, h, "#1d6b46", w), temple(g, 0, w, 2, 110, 76, "#1d6b46"), bars(g, w, [[30, 14, "#f6df6a"], [h * 0.3, 60, "#c8322b"], [h * 0.3 + 78, 8, "#f6df6a"], [h * 0.62, 30, "#f6df6a"], [h * 0.76, 60, "#c8322b"]]), temple(g, 0, w, h * 0.3 + 60, 46, 60, "#f6df6a")),
        eh: 480,
      },
      "#efe0c4",
      { seed: 15 },
    ),
  "khadi-kanjeevaram": () => pile([K("#8a5a2b", "#5a1a1f", "diamond", slubs(plain("#a9743c"), "rgba(255,240,205,.32)", "rgba(80,40,10,.25)")), K("#dcc79c", "#7c1d2c", "diamond", slubs(plain("#dcc79c"), "rgba(255,255,245,.55)", "rgba(140,105,50,.32)"))], "#cdbba4", { seed: 17, t: 0.46, extra: (up) => put(shuttle("#7c1d2c"), { x: 0.15, y: up + 0.12, z: 0.35, ry: 0.35 }) }),
  // ---- Banaras
  "printed-banaras-silk": () => over({ body: block("#f2d9c9", "#b4335a", "#c98a2a", "trellis", 230, 230), edge: brocade("#8a1c48", "#8a1c48"), eh: 380 }, "#cfdad6", { seed: 21, end: pallu("#b4335a", row(200, (g, x, y) => buti(g, x + 100, y - 20, 150, { c: GOLD, c2: "#b4335a", core: GOLD }))) }),
  "crepe-banaras": () => swirl({ body: grainy(gilt("#c4405f", "leaf", 250, 220, 46)), edge: brocade("#7e1a3a", "#7e1a3a"), eh: 360 }, "#ecdccb", { seed: 22, n: 11 }),
  "banaras-tussar": () => pile([{ body: slubs(gilt("#7d5a34", "buti", 250, 230, 50), "rgba(255,240,205,.35)", "rgba(110,70,20,.22)"), edge: brocade("#23513f", "#23513f"), eh: 440 }, { body: slubs(block("#d6b27c", "#7e1f2c", "#23513f", "paisley", 240, 220), "rgba(255,244,214,.4)", "rgba(120,80,30,.22)"), edge: brocade("#7e1f2c", "#7e1f2c"), eh: 440 }], "#d3d9cf", { seed: 23, t: 0.46 }),
  "banaras-georgette": () => hang({ body: grainy(gilt("#1f7f8c", "mandala", 270, 250, 46)), edge: brocade("#14535f", "#14535f"), eh: 440 }, "#efe0cd", { seed: 24, folds: 8 }),
  "banaras-tussar-georgette": () => swirl({ body: grainy(slubs(gilt("#b8803e", "leaf", 260, 230, 48), "rgba(255,236,196,.3)", "rgba(100,60,15,.2)", 900)), edge: brocade("#4a1d3f", "#4a1d3f"), eh: 380 }, "#dfe3dc", { seed: 25, n: 10, turn: 2.2 }),
  // ---- Tussar
  "tussar-embroidery": () => over({ body: embroidery(slubs(plain("#d2ab6d"), "rgba(255,244,214,.4)", "rgba(120,80,30,.25)"), [["#b3324a", "#d5647a"], ["#33557f", "#6f8fb5"], ["#c96a24", "#eb9d5c"]], "#5f7a3c", "#f3e2b8", 400), edge: lines([0.1, 0.05, "#8a4a1e"], [0.24, 0.5, "#8a4a1e"], [0.84, 0.05, "#8a4a1e"]), eh: 260 }, "#cfd6cd", { seed: 31 }),
  "printed-tussar": () => hang({ body: slubs(block("#d9b67c", "#5b2a2f", "#a5482b", "buta", 230, 210), "rgba(255,244,214,.4)", "rgba(120,80,30,.22)"), edge: printed("#5b2a2f", "#d9b67c", "#c4622f", "#f1dfb6"), eh: 440 }, "#d8dcd3", { seed: 32 }),
  "semi-tussar": () => bolt({ body: slubs(plain("#c99a5b"), "rgba(255,236,196,.38)", "rgba(90,50,10,.26)", 1200), edge: lines([0.1, 0.06, "#6d3a1c"], [0.24, 0.34, "#6d3a1c"], [0.64, 0.06, "#6d3a1c"]), eh: 330 }, "#e4dccf", { seed: 33 }),
  "shibori-tussar": () => over({ body: (g, w, h) => slubs(shibori("#5a2342", "#93405a", "#e6c48f", { kind: "diamonds", step: 340 }), "rgba(255,240,205,.16)", "rgba(60,20,20,.18)")(g, w, h), edge: tissue("#5a2342", 0.4), eh: 260 }, "#e2d8c6", { seed: 34 }),
  // ---- Organza
  organza: () => hang({ body: gilt("#a9d2c5", "dot", 210, 190, 46), edge: tissue("#a9d2c5", 0.45), eh: 380, clear: 0.72, weave: 4 }, "#efe5d6", { seed: 41, folds: 7 }),
  "organza-silk": () => swirl({ body: gilt("#c3b1e0", "leaf", 280, 250, 42), edge: tissue("#c3b1e0", 0.45), eh: 360, clear: 0.85, weave: 4, m: SLEEK }, "#efe7dc", { seed: 42 }),
  "organza-embroidery": () => over({ body: embroidery(plain("#f6dfd2"), [["#e0697f", "#f2a5b0"], ["#e8a13c", "#f6cd82"], ["#7a86c8", "#b3bbe6"]], "#5e9468", GOLD), edge: (g, w, h) => (bars(g, w, [[h * 0.5, 10, GOLD], [h * 0.9, 20, GOLD]]), Array.from({ length: 40 }, (_, i) => bloom(g, i * 110 + 55, h * 0.24, 46, "#e0697f", "#f2a5b0", GOLD, 5))), eh: 220, clear: 0.82, weave: 4 }, "#c7d5d0", { seed: 43 }),
  // ---- Ikat
  ikat: () => over({ body: ikatted("#f0e6d0", ["#1f2f5c", "#f0e6d0", "#b5322b", "#e2a02e"], 300), edge: spires("#1f2f5c", "#b5322b", "#f0e6d0"), eh: 360 }, "#d6c2ab", { seed: 45, end: pallu("#1f2f5c", (g, w, y, d) => (g.save(), g.beginPath(), g.rect(0, y - d * 0.4, w, d * 0.8), g.clip(), ikat(g, w, 2300, 340, ["#f0e6d0", "#b5322b", "#1f2f5c", "#f0e6d0"], 9), g.restore()), { a: "#f0e6d0" }) }),
  "ikat-silk": () => pile([{ body: ikatted("#0f5f68", ["#f2e4c3", "#0f5f68", "#f0a53a"], 230), edge: spires("#7c1d2c", "#0f5f68", "#f2e4c3"), eh: 420, m: SLEEK }, { body: ikatted("#8d1f3a", ["#f3dfb8", "#e0823a", "#2b2350"], 250), edge: spires("#2b2350", "#e0823a", "#f3dfb8"), eh: 420, m: SLEEK }], "#e6dbc8", { seed: 46, t: 0.46 }),
  // ---- Mysore silk
  "mysore-silk": () => hang({ body: plain("#c21f4b"), edge: tissue("#c21f4b", 0.5), eh: 400, weave: 3, m: SLEEK }, "#ecdfcb", { seed: 51, folds: 7, key: 11 }),
  "ksic-mysore-silk": () => pile([{ body: plain("#0b6a5d"), edge: tissue("#0b6a5d", 0.6), eh: 430, weave: 3, m: SLEEK }, { body: plain("#e07b16"), edge: tissue("#e07b16", 0.6), eh: 430, weave: 3, m: SLEEK }, { body: plain("#5a2580"), edge: tissue("#5a2580", 0.6), eh: 430, weave: 3, m: SLEEK }], "#eadcc6", { seed: 52, t: 0.42 }),
  "mysore-silk/mysore-silk": () => swirl({ body: plain("#1c3f9b"), edge: tissue("#1c3f9b", 0.6), eh: 380, weave: 3, m: SLEEK }, "#ecdcc6", { seed: 53, n: 10 }),
  "printed-mysore-silk": () => over({ body: garden("#7fb7a4", [["#f5e6d2", "#e58a7a", GOLD], ["#d2475c", "#f3aab0", GOLD]], "#2f6d5c", 0.9), edge: tissue("#7fb7a4", 0.5), eh: 330, weave: 3, m: SLEEK }, "#e9dccb", { seed: 54 }),
  // ---- Cotton
  cotton: () => pile([{ body: checks("#f1e7d3", [[0, 10, "#9b2f35"], [30, 4, "#9b2f35"]], 110), edge: lines([0.1, 0.55, "#9b2f35"], [0.75, 0.1, "#9b2f35"]), eh: 300, weave: 15 }, { body: stripes([["#2f6d74", 40], ["#e9e2cf", 6], ["#2f6d74", 12], ["#e9e2cf", 6]]), edge: lines([0.1, 0.5, "#d98a2b"], [0.72, 0.1, "#d98a2b"]), eh: 300, weave: 15 }, { body: checks("#e9b949", [[0, 6, "#b2541f"], [50, 6, "#fff6da"]], 100), edge: spires("#b2541f", "#7a2a1d", "#fff6da"), eh: 360, weave: 15 }], "#cfd8d4", { seed: 56, t: 0.42 }),
  "silk-cotton": () => hang({ body: checks("#5c8f57", [[0, 4, GOLD], [90, 3, "#dfeacb"]], 180), edge: korvai("#6d1b4a", "diamond"), eh: 400, weave: 9 }, "#ecdfc8", { seed: 57 }),
  // ---- Crêpe and georgette
  crepe: () => swirl({ body: grainy(plain("#d8674a"), 28), weave: 4 }, "#ece0d0", { seed: 61, n: 12, border: false }),
  "printed-crepe": () => hang({ body: grainy(garden("#20304f", [["#f0c9a8", "#d8674a", GOLD], ["#e9e2d2", "#b8a98a", "#d8674a"], ["#c65b6e", "#efb1b4", GOLD]], "#7f9d86"), 14), edge: lines([0.72, 0.05, "#f0c9a8"], [0.84, 0.16, "#d8674a"]), eh: 260 }, "#e8d8c5", { seed: 62, folds: 8 }),
  "crepe-embroidery": () => over({ body: embroidery(grainy(plain("#8c2f4f"), 22), [["#f7ead0", "#e3cfa0"], ["#f0a6a0", "#dc7f7c"]], "#d6b36a", "#fff3cf", 390), edge: (g, w, h) => (bars(g, w, [[h * 0.86, 14, "#f7ead0"]]), Array.from({ length: 34 }, (_, i) => stitch(g, i * 66 + 33, h * 0.8, 78, -PI / 2, "#f7ead0", "#e3cfa0"))), eh: 200 }, "#d8dcd2", { seed: 63 }),
  georgette: () => hang({ body: grainy((g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0.05, "#f3b7a6");
    q.addColorStop(0.75, "#c23e6d");
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
  }, 24), edge: lines([0.8, 0.12, GOLD]), eh: 160 }, "#efe4d6", { seed: 64, folds: 9 }),
  "georgette-embroidery": () => swirl({ body: embroidery(grainy(plain("#e8c9d6"), 16), [["#9c3f78", "#c777a5"], ["#5c6fb0", "#97a5d6"]], "#6d9a72", GOLD, 330) }, "#dfe2dc", { seed: 65, border: false, n: 8 }),
  "printed-georgette": () => over({ body: grainy(garden("#f7efe2", [["#e3703d", "#f8c39d", "#7c3a1e"], ["#2f8f8b", "#a3d6cd", "#e3a03d"], ["#d64f74", "#f5b2c0", "#e3a03d"]], "#5e8c55", 1.1), 14), edge: lines([0.7, 0.06, "#2f8f8b"], [0.82, 0.18, "#2f8f8b"]), eh: 180 }, "#cdd8d4", { seed: 66, waves: 3.4 }),
  // ---- Rajasthani
  rajasthani: () => over({ body: leheriya(["#e23b6a", "#ffd34d", "#e23b6a", "#fff3d6", "#f2801f", "#fff3d6"]), edge: gota("#c21f4b"), eh: 260 }, "#e9dcc4", { seed: 71, tass: "#c21f4b" }),
  bagru: () => pile([{ body: block("#ecdcc0", "#1c2130", "#a0322a", "trellis", 200, 200), edge: printed("#a0322a", "#ecdcc0", "#1c2130", "#ecdcc0"), eh: 420, weave: 13 }, { body: block("#ecdcc0", "#a0322a", "#1c2130", "buta", 210, 190), edge: printed("#1c2130", "#ecdcc0", "#a0322a", "#ecdcc0"), eh: 420, weave: 13 }], "#d9c1a6", { seed: 72, t: 0.46 }),
  dhabu: () => over({ body: dabu("#23415f", "#5c86a5", "#e9e3d2"), edge: printed("#1a2f47", "#e9e3d2", "#5c86a5", "#e9e3d2"), eh: 360, weave: 13 }, "#e4d4bb", { seed: 73 }),
  modal: () => swirl({ body: ajrakh("#7b1f24", "#141a33", "#22397a", "#f1e4cc"), edge: printed("#141a33", "#f1e4cc", "#7b1f24", "#f1e4cc"), eh: 400, m: SLEEK }, "#e7d9c1", { seed: 74, turn: 0.1 }),
  maheshwari: () => pile([{ body: stripes([["#8fa66b", 96], ["#e9e3c5", 8], ["#8fa66b", 20], ["#e9e3c5", 8]]), edge: (g, w, h) => (band(g, 0, h, "#6d1b3a", w), bars(g, w, [[0, 16, GOLD], [h * 0.28, 14, GOLD], [h * 0.72, 14, GOLD], [h - 30, 30, GOLD]]), Array.from({ length: 60 }, (_, i) => star(g, i * 70 + 35, h * 0.5, 38, GOLD, 4, 0.55))), eh: 340 }, { body: checks("#e3c58b", [[0, 7, "#7f3a1d"], [55, 3, "#7f3a1d"]], 110), edge: (g, w, h) => (band(g, 0, h, "#14535f", w), bars(g, w, [[0, 16, GOLD], [h * 0.28, 14, GOLD], [h * 0.72, 14, GOLD], [h - 30, 30, GOLD]]), Array.from({ length: 60 }, (_, i) => star(g, i * 70 + 35, h * 0.5, 38, GOLD, 4, 0.55))), eh: 340 }], "#dccbb6", { seed: 75, t: 0.46 }),
  "bandhini-gottapatti-border": () => hang({ body: bandhani("#d61f4f", ["#fff0c0", "#ffd34d"]), edge: gota("#0f7a5a"), eh: 460 }, "#efdfc6", { seed: 76 }),
  "kota-duriya": () => hang({ body: checks("#f3c9c4", [[0, 9, "#fdf3ea"], [22, 4, "#fdf3ea"], [40, 4, "#fdf3ea"]], 66), edge: tissue("#d9798a", 0.4), eh: 340, clear: 0.86, weave: 4 }, "#d3dcd4", { seed: 77, folds: 7 }),
  // ---- Sarees with nothing beneath them
  "timeless-crafts": () => pile([K("#8c1234", "#0e4a3c", "peacock"), { body: ikatted("#1f2f5c", ["#f0e6d0", "#b5322b", "#e2a02e"], 240), edge: spires("#7c1d2c", "#1f2f5c", "#f0e6d0"), eh: 420 }, { body: block("#ecdcc0", "#a0322a", "#1c2130", "buta", 210, 190), edge: printed("#1c2130", "#ecdcc0", "#a0322a", "#ecdcc0"), eh: 420 }], "#d8c8ae", { seed: 81, t: 0.4, extra: (up) => put(shuttle("#e2a02e"), { x: 0.1, y: up + 0.12, z: 0.45, ry: 0.4 }) }),
  "shaped-by-time": () => over({ body: gilt("#4a2136", "mandala", 270, 240, 52), edge: korvai("#99632a", "elephant"), eh: 420 }, "#cbb79c", { seed: 82, rail: "dark", end: pallu("#4a2136", (g, w, y) => { for (let x = 0; x < w; x += 512) (elephant(g, x + 150, y, 125, { c: GOLD, saddle: "#4a2136", trim: GOLD, eye: "#4a2136" }), lotus(g, x + 400, y + 90, 150, { c: GOLD, c2: "#4a2136", core: GOLD })); }) }),
  gadwal: () => pile([{ body: checks("#efe4cc", [[0, 5, "#c79a3c"]], 120), edge: korvai("#a31531", "diamond"), eh: 460, weave: 14 }, { body: gilt("#e6a817", "dot", 170, 150, 40), edge: korvai("#0f5b45", "peacock"), eh: 460, weave: 12 }], "#d5d6c8", { seed: 83, t: 0.48 }),
  "eco-print": () => over({ body: ecoprint("#ece0c4", ["#6f7d3f", "#9c5a2a", "#4e5b38", "#7a3b34", "#a8843a"]), eh: 0 }, "#cbbfa8", { seed: 84, wide: 3.5 }),
  jamdani: () => over({ body: all("#f4efe3", 230, 190, (g, x, y, r) => (r % 2 ? paisley(g, x, y, 50, { c: "#2d4f86", inner: "#f4efe3", dotc: "#c0453e" }) : (star(g, x, y, 34, "#c0453e", 4, 0.5), star(g, x, y, 18, "#f4efe3", 4, 0.5), dot(g, x, y, 7, "#2d4f86")))), edge: (g, w, h) => (bars(g, w, [[0, 10, "#2d4f86"], [h - 40, 16, "#2d4f86"]]), vine(g, 0, w, h * 0.48, h * 0.66, { stem: "#2d4f86", c: "#c0453e", c2: "#f4efe3", core: "#2d4f86" })), eh: 280, clear: 0.86, weave: 12 }, "#c9b79f", { seed: 85, end: pallu("#f4efe3", row(256, (g, x, y) => (mandala(g, x + 128, y, 190, ["#2d4f86", "#c0453e", "#2d4f86"], 12), star(g, x, y, 60, "#c0453e", 4, 0.45))), { a: "#2d4f86" }) }),
  mashru: () => bolt({ body: stripes([["#b3202c", 46], ["#f0b63a", 16], ["#17305c", 34], ["#f0b63a", 16], ["#1d7a55", 46], ["#f4ead2", 12], ["#17305c", 34], ["#f4ead2", 12]]), m: SHINE }, "#e3d6bf", { seed: 86 }),
  "patola-silk": () => hang({ body: patola("#a5182c", "#f3dca0", "#1c6b4c", "#f0a02c"), edge: patan("#17305c", "#f3dca0", "#a5182c", "#f0a02c"), eh: 440, m: SLEEK }, "#ead9c0", { seed: 87 }),
  "patan-patola": () => over({ body: patola("#1b6049", "#f4e2b4", "#a5182c", "#eaa02f", { cell: 320, beast: true }), edge: patan("#8d1628", "#f4e2b4", "#1b6049", "#eaa02f"), eh: 400, m: SLEEK }, "#e6d3bb", { seed: 88, end: pallu("#8d1628", row(300, (g, x, y, i) => (i % 2 ? elephant(g, x + 150, y, 125, { c: "#f4e2b4", saddle: "#eaa02f", trim: "#1b6049", eye: "#8d1628" }) : (star(g, x + 150, y, 170, "#f4e2b4", 4, 0.6), star(g, x + 150, y, 120, "#1b6049", 4, 0.6), star(g, x + 150, y, 70, "#eaa02f", 4, 0.6)))), { a: "#f4e2b4", deep: 520 }) }),
  "chanderi-silk": () => swirl({ body: gilt("#f0d9a8", "dot", 190, 170, 46), edge: tissue("#e0b978", 0.5), eh: 360, clear: 0.9, weave: 5 }, "#c9d5d0", { seed: 89, n: 8 }),
  "chaniya-silk": () => pavadai({ body: gilt("#13766a", "mandala", 256, 240, 60), edge: brocade("#c2185b", "#c2185b"), eh: 520 }, "#ecdcc6", { seed: 90, waist: "#c2185b" }),
  "printed-chiffon": () => swirl({ body: garden("#cfe3ea", [["#e66a86", "#f8bdc7", "#f2c14e"], ["#f4f0e4", "#e7c9a0", "#e66a86"], ["#7e6bb5", "#c4b8e2", "#f2c14e"]], "#6a9f86", 0.9), clear: 0.88, weave: 3 }, "#efe6da", { seed: 91, n: 10, border: false }),
  bandhini: () => over({ body: bandhani("#0f7a5a", ["#fff0c0", "#ffc93c", "#ff7a59"]), edge: (g, w, h) => (band(g, 0, h, "#c81f3f", w), bars(g, w, [[0, 10, "#fff0c0"], [h - 30, 14, "#fff0c0"]]), Array.from({ length: 140 }, (_, i) => [0.3, 0.5, 0.7].forEach((q, k) => knot(g, i * 34 + (k % 2) * 17, h * q, k % 2 ? "#ffc93c" : "#fff0c0", "#c81f3f")))), eh: 260 }, "#ead9c0", { seed: 92, end: pallu("#c81f3f", row(330, (g, x, y) => { for (let q = 1; q < 9; q++) for (let a = 0; a < q * 7; a++) knot(g, x + 165 + cos((a * TAU) / q / 7) * q * 26, y + sin((a * TAU) / q / 7) * q * 26, q % 3 ? "#fff0c0" : "#ffc93c", "#c81f3f"); }), { a: "#fff0c0", deep: 560 }) }),
  "kota-silk": () => pile([{ body: checks("#7fa8c9", [[0, 7, "#e3eef5"], [20, 4, "#e3eef5"]], 60), edge: tissue("#4d7ba3", 0.5), eh: 360, weave: 5 }, { body: checks("#f2b48c", [[0, 7, "#fff1e2"], [20, 4, "#fff1e2"]], 60), edge: tissue("#d97f55", 0.5), eh: 360, weave: 5 }], "#e6dccb", { seed: 93, t: 0.44 }),
  "kalamkari-silk": () => over({ body: kalamkari("#ead9b4"), edge: printed("#7a2420", "#ead9b4", "#2c5478", "#ead9b4"), eh: 380 }, "#cdd2c4", { seed: 94, end: pallu("#ead9b4", (g, w, y) => { for (let x = 0; x < w; x += 640) (peacock(g, x + 230, y + 30, 165, { c: "#2c5478", eye: "#c78a2e", tail2: "#a8322a" }), flower(g, x + 520, y, 130, { n: 10, c: "#a8322a", c2: "#e2b48a", core: "#c78a2e", line: "#2b1a14" })); }, { a: "#7a2420" }) }),
  kora: () => hang({ body: checks("#f2ecdd", [[0, 4, GOLD]], 150), edge: tissue("#f2ecdd", 0.5), eh: 400, clear: 0.84, weave: 5 }, "#c4ae97", { seed: 95, folds: 7 }),
  linen: () => pile([{ body: slubs(plain("#7d95a0"), "rgba(255,255,255,.3)", "rgba(30,50,60,.22)", 2600), edge: lines([0.55, 0.12, SILVER], [0.75, 0.2, SILVER]), eh: 300, weave: 22 }, { body: slubs(plain("#d8a79a"), "rgba(255,255,255,.36)", "rgba(110,60,50,.2)", 2600), edge: lines([0.55, 0.12, SILVER], [0.75, 0.2, SILVER]), eh: 300, weave: 22 }, { body: slubs(plain("#e7ddc8"), "rgba(255,255,255,.6)", "rgba(120,100,60,.24)", 2600), edge: lines([0.55, 0.12, SILVER], [0.75, 0.2, SILVER]), eh: 300, weave: 22 }], "#cfc6b6", { seed: 96, t: 0.42 }),
  "munga-silk": () => swirl({ body: slubs(all("#b5752c", 260, 230, (g, x, y) => (star(g, x, y, 44, "#a4232b", 4, 0.5), star(g, x, y, 24, "#f3dfae", 4, 0.5), star(g, x, y, 10, "#1b1b1b", 4, 0.5))), "rgba(255,232,170,.35)", "rgba(95,55,8,.2)", 800), edge: spires("#a4232b", "#1f2a22", "#f3dfae"), eh: 380, m: SHINE }, "#e3ddd0", { seed: 97, n: 9 }),
  paithani: () =>
    over({ body: gilt("#6a1b7a", "dot", 150, 140, 44), edge: brocade("#0f7a5a", "#c81f3f"), eh: 330 }, "#ead9c2", {
      seed: 98,
      end: pallu(GOLD, (g, w, y) => {
        for (let x = 0, i = 0; x < w; x += 410, i++) {
          peacock(g, x + 195, y + 40, 165, { flip: i % 2 ? 1 : -1, c: "#0f6f5a", body: "#123f7c", eye: "#c81f3f", tail2: "#6a1b7a" });
          lotus(g, x + (i % 2 ? 20 : 385), y + 190, 70, { c: "#c81f3f", c2: "#f3a6b4", core: "#0f6f5a" });
        }
      }, { deep: 760, a: "#6a1b7a" }),
    }),
  "printed-silk": () => hang({ body: garden("#f1c7a2", [["#7c2a4d", "#d487a0", GOLD], ["#e65f3c", "#f9b792", "#7c2a4d"], ["#2d6d78", "#93c4c4", GOLD]], "#56733f"), edge: lines([0.62, 0.06, "#7c2a4d"], [0.76, 0.24, "#7c2a4d"]), eh: 280, m: SLEEK }, "#d3dbd4", { seed: 99, key: 10 }),
  "raw-silk": () => bolt({ body: slubs(plain("#1c7d86"), "rgba(200,245,245,.24)", "rgba(0,30,40,.24)", 2200), weave: 14, m: SLEEK }, "#ead9c4", { seed: 100 }),
  "satin-silk": () => swirl({ body: plain("#8f1230"), weave: 1, m: { roughness: 0.52, sheen: 0.3 } }, "#eadfce", { seed: 101, n: 7, amp: 0.4, border: false, key: 7 }),
  "semi-kota": () => over({ body: checks("#f6e08a", [[0, 10, "#fffbe6"], [40, 5, "#e2b93a"]], 80), edge: spires("#d2452f", "#1f6e63", "#fffbe6"), eh: 280, clear: 0.9, weave: 5 }, "#cdd9d6", { seed: 102 }),
  "soft-silk": () => swirl({ body: gilt("#d9728e", "paisley", 270, 240, 56), edge: korvai("#2d3a86", "paisley"), eh: 420, m: SLEEK, weave: 4 }, "#ece0cd", { seed: 103, turn: 2.6, n: 8 }),
  // ---- Pavadai
  pavadai: () => pavadai({ body: gilt("#d81e4f", "buti", 228, 220, 58), edge: korvai("#0e6b4c", "diamond"), eh: 560 }, "#ecdcc2", { seed: 111, waist: "#0e6b4c" }),
  "adult-pavadai": () => pavadai({ body: checks("#3a2a86", [[0, 7, GOLD]], 128), edge: korvai("#c2185b", "peacock"), eh: 620 }, "#e8dcc8", { seed: 112, waist: "#c2185b", tass: "#f0b63a", n: 15 }),
  "kids-pavadai": () => pavadai({ body: gilt("#f0a81c", "dot", 160, 150, 54), edge: korvai("#c2203c", "elephant"), eh: 640 }, "#d5dfd8", { seed: 113, waist: "#c2203c", tass: "#1d8a63", small: true, n: 11, extra: put(folded({ body: gilt("#c2203c", "dot", 160, 150, 54), edge: tissue("#c2203c", 0.6), eh: 420 }, { w: 1.15, d: 0.85, t: 0.22, n: 2 }), { x: 0.25, z: 2.15, ry: 0.35 }) }),
  // ---- Dhoti
  dhoti: () => pile([{ body: plain("#f6f0e2"), edge: lines([0.3, 0.1, "#1d6b46"], [0.46, 0.34, GOLD], [0.86, 0.1, "#1d6b46"]), eh: 330 }, { body: plain("#f8f3e8"), edge: lines([0.3, 0.1, "#8c1234"], [0.46, 0.34, GOLD], [0.86, 0.1, "#8c1234"]), eh: 330 }], "#b79c80", { seed: 121, t: 0.46 }),
  "silk-dhoti": () => bolt({ body: plain("#f4e8cd"), edge: lines([0.25, 0.05, GOLD], [0.38, 0.5, GOLD]), eh: 340, m: SLEEK, weave: 4 }, "#a98d78", { seed: 122 }),
  "silk-dhoti-vastram": () => pile([{ body: plain("#f5ead2"), edge: korvai("#8c1234", "diamond"), eh: 380, m: SLEEK, weave: 4 }], "#b3a18c", { seed: 123, t: 0.52, extra: (up) => folded({ body: plain("#f5ead2"), edge: korvai("#8c1234", "diamond"), eh: 380, m: SLEEK, weave: 4 }, { w: 2.15, d: 0.78, t: 0.24, n: 2, seed: 4, at: { y: up, ry: 0.32, z: 0.1 } }) }),
  "silk-shirt-material": () => pile([{ body: plain("#e9dcbf"), m: SHINE, weave: 3 }, { body: plain("#d8b98a"), m: SHINE, weave: 3 }], "#8f9a96", { seed: 124, t: 0.42, extra: (up) => group(button("#f3ead8", 0.05, 0.55, up + 0.05, 1.15), button("#f3ead8", 0.42, 0.75, up + 0.04, 1.15), button("#f3ead8", -0.32, 0.36, up + 0.06, 1.15)) }),
  // ---- Dupatta
  dupatta: () => over({ body: gilt("#e2583e", "leaf", 250, 220, 50), edge: brocade("#b3202c", "#b3202c"), eh: 300 }, "#d6ddd3", { seed: 131, wide: 2.5, long: 3.3, tass: "#b3202c", waves: 2 }),
  "bandhini-dupatta": () => over({ body: bandhani("#e2a516", ["#fff6d6", "#c81f3f"]), edge: (g, w, h) => (band(g, 0, h, "#b3173c", w), bars(g, w, [[0, 12, "#fff6d6"], [h - 26, 14, GOLD]]), Array.from({ length: 140 }, (_, i) => [0.3, 0.5, 0.7].forEach((q, k) => knot(g, i * 34 + (k % 2) * 17, h * q, "#fff6d6", "#b3173c")))), eh: 260 }, "#dfe0d4", { seed: 132, wide: 2.5, long: 3.3, tass: "#b3173c", waves: 2.2 }),
  "kanjeevaram-dupatta": () => over({ body: gilt("#19317c", "paisley", 250, 230, 54), edge: korvai("#c2185b", "paisley"), eh: 400 }, "#e9dbc5", { seed: 133, wide: 2.5, long: 3.3, tass: "#c2185b", waves: 2 }),
  // ---- Salwar material: three lengths in each
  "salwar-material": () => three([{ body: garden("#f3e3cf", [["#c2405f", "#eea3b0", GOLD], ["#d98a2b", "#f5d08f", "#c2405f"]], "#4f7d5a", 0.8) }, { body: plain("#c2405f") }, { body: leheriya(["#4f7d5a", "#f3e3cf", "#4f7d5a", "#d98a2b"], 46) }], "#d3d9d2", { seed: 141, extra: group(reel("#c2405f", 1.55, 1.15), reel("#d98a2b", 1.28, 1.55)) }),
  "all-salwar-material": () => three([{ body: block("#2a4a6b", "#f0e4cb", "#e0a33a", "buta", 210, 190), edge: printed("#f0e4cb", "#2a4a6b", "#c0453e", "#e0a33a"), eh: 260 }, { body: plain("#f0e4cb") }, { body: bandhani("#c0453e", ["#fff0c0"], { step: 240 }) }], "#e1d3bd", { seed: 142, extra: reel("#c0453e", 1.34, 1.45, 1.05) }),
  "banaras-silk-salwar-material": () => three([{ body: jangla("#7a1546", "#7a1546", 0.85), edge: brocade("#7a1546", "#7a1546"), eh: 260 }, { body: plain("#c8952f"), m: SLEEK }, { body: gilt("#a8265e", "leaf", 210, 190, 44), edge: tissue("#a8265e", 0.6), eh: 300 }], "#e6dac8", { seed: 143 }),
  "bandhini-salwar-material": () => three([{ body: bandhani("#6a1b7a", ["#fff0c0", "#ffb84d"], { step: 250 }) }, { body: plain("#ef8a1c") }, { body: bandhani("#ef8a1c", ["#fff6d6", "#b3173c"], { step: 250 }), edge: gota("#6a1b7a"), eh: 280 }], "#dfe0d2", { seed: 144 }),
  "chanderi-salwar-material": () => three([{ body: gilt("#9fc7b5", "buti", 200, 190, 46), edge: tissue("#9fc7b5", 0.6), eh: 300 }, { body: plain("#f4ecd8") }, { body: stripes([["#f4ecd8", 90], [GOLD, 6]]), edge: tissue("#f4ecd8", 0.6), eh: 300 }], "#cdb9a6", { seed: 145 }),
  "cotton-salwar-material": () => three([{ body: block("#f2e7d0", "#b5432e", "#2d5b7a", "trellis", 180, 180), weave: 15 }, { body: stripes([["#2d5b7a", 30], ["#f2e7d0", 6]]), weave: 15 }, { body: checks("#b5432e", [[0, 8, "#f2e7d0"], [24, 3, "#f2e7d0"]], 90), weave: 15 }], "#d6cdb9", { seed: 146, extra: reel("#2d5b7a", 1.34, 1.45, 1.05) }),
  "kota-salwar-material": () => three([{ body: checks("#e58f9c", [[0, 8, "#fde9e6"], [22, 4, "#fde9e6"]], 62), edge: tissue("#e58f9c", 0.5), eh: 280, weave: 5 }, { body: plain("#fbeee4") }, { body: checks("#fbeee4", [[0, 8, "#e9a9ae"], [22, 4, "#e9a9ae"]], 62), edge: tissue("#e58f9c", 0.5), eh: 280, weave: 5 }], "#c8d5d0", { seed: 147 }),
  "linen-salwar-material": () => three([{ body: slubs(plain("#8ba888"), "rgba(255,255,255,.34)", "rgba(40,60,40,.22)", 2400), weave: 22 }, { body: slubs(plain("#eee4cf"), "rgba(255,255,255,.6)", "rgba(120,100,60,.22)", 2400), weave: 22 }, { body: slubs(stripes([["#eee4cf", 70], ["#8ba888", 26]]), "rgba(255,255,255,.4)", "rgba(90,90,60,.2)", 2400), weave: 22 }], "#d2c3ae", { seed: 148, extra: group(button("#7a5a3a", 1.22, 1.6, 0, 1.2), button("#7a5a3a", 1.52, 1.35, 0, 1.2)) }),
  // ---- Blouse material
  "blouse-material": () => heap([{ body: gilt("#0e6b4c", "dot", 130, 120, 50) }, { body: jangla("#a31531", "#a31531", 0.7) }, { body: slubs(plain("#e0951c"), "rgba(255,240,200,.3)", "rgba(110,60,0,.2)"), m: SLEEK }], "#e6dac6", { seed: 151 }),
  "blouse-material/kanjeevaram-silk": () => bolt({ body: checks("#8c1234", [[0, 8, GOLD]], 150), edge: korvai("#0e5c4c", "diamond"), eh: 420 }, "#e3d8c6", { seed: 152, extra: reel(GOLD, 1.18, 1.72, 1.05) }),
  "blouse-material/banaras-silk": () => bolt({ body: jangla("#1f2f7a", "#1f2f7a", 0.8) }, "#ecdcc8", { seed: 153, extra: reel("#c2185b", 1.18, 1.72, 1.05) }),
  "blouse-material/bandhini": () => bolt({ body: bandhani("#b3173c", ["#fff0c0", "#ffc93c"], { step: 230 }) }, "#dfe2d6", { seed: 154, extra: reel("#ffc93c", 1.18, 1.72, 1.05) }),
  "blouse-material/chanderi-silk": () => bolt({ body: gilt("#e9b7c0", "buti", 190, 180, 46), weave: 5 }, "#d4ddd8", { seed: 155, extra: reel("#e9b7c0", 1.18, 1.72, 1.05) }),
  "blouse-material/ikat-silk": () => bolt({ body: ikatted("#211d3f", ["#f3dfb8", "#d8452f", "#f0a53a"], 210), m: SLEEK }, "#e8d9c0", { seed: 156, extra: reel("#d8452f", 1.18, 1.72, 1.05) }),
  "blouse-material/mashru-silk": () => bolt({ body: stripes([["#6a1b4d", 30], ["#f4d06f", 10], ["#e0573a", 30], ["#f4d06f", 10], ["#1f6e73", 30], ["#f8efdc", 8]]), m: SHINE }, "#dfe0d6", { seed: 157, extra: reel("#1f6e73", 1.18, 1.72, 1.05) }),
  "blouse-material/raw-silk": () => heap([{ body: slubs(plain("#d9482b"), "rgba(255,225,205,.28)", "rgba(90,10,0,.22)", 2200), weave: 14, m: SLEEK }, { body: slubs(plain("#5b2a7a"), "rgba(235,215,255,.24)", "rgba(20,0,40,.24)", 2200), weave: 14, m: SLEEK }, { body: slubs(plain("#c9a227"), "rgba(255,245,200,.34)", "rgba(90,60,0,.22)", 2200), weave: 14, m: SLEEK }], "#dcd8cb", { seed: 158 }),
  "blouse-material/tussar-silk": () => bolt({ body: slubs(all("#cfa564", 210, 190, (g, x, y) => (leaf(g, x, y + 30, 66, 0, "#7a2f26"), leaf(g, x, y + 30, 52, -0.8, "#7a2f26"), leaf(g, x, y + 30, 52, 0.8, "#7a2f26"))), "rgba(255,244,214,.42)", "rgba(120,80,30,.25)") }, "#c9d2cb", { seed: 159, extra: reel("#7a2f26", 1.18, 1.72, 1.05) }),
};
// Pieces that need a scene of their own: their title has a photograph, or shows something else
const OWN = {
  "banaras-silk": () => S.whole({ body: jangla("#8f1230", "#8f1230", 0.85), edge: brocade("#8f1230", "#0f5b45"), eh: 420 }, "#e9dcc6", { seed: 161 }),
  "chaniya-silk": () => S.whole({ body: gilt("#13766a", "mandala", 256, 240, 60), edge: brocade("#c2185b", "#c2185b"), eh: 460, m: SLEEK }, "#ecdcc6", { seed: 162 }),
  "adult-pavadai": () => S.pavadai({ body: checks("#0f5f4d", [[0, 7, GOLD]], 128), edge: korvai("#b3202c", "peacock"), eh: 620 }, "#eadcc6", { seed: 163, waist: "#b3202c", tass: "#f0b63a", n: 14 }),
  "kids-pavadai": () => S.pavadai({ body: gilt("#d8315f", "dot", 160, 150, 54), edge: korvai("#1c4f8c", "elephant"), eh: 640 }, "#dbe2d6", { seed: 164, waist: "#1c4f8c", tass: "#f2b632", small: true, n: 11 }),
  "silk-dhoti": () => stack([{ body: plain("#f4e8cd"), edge: lines([0.25, 0.05, GOLD], [0.38, 0.5, GOLD]), eh: 340, m: SLEEK, weave: 4 }], "#a98d78", { seed: 165, t: 0.55 }),
  "silk-dhoti-vastram": () => S.whole({ body: plain("#f5ead2"), edge: korvai("#8c1234", "diamond"), eh: 380, m: SLEEK, weave: 4 }, "#b3a18c", { seed: 166, single: true, wide: 2.4, long: 3.9 }),
  "silk-shirt-material": () => stack([{ body: plain("#d8b98a"), m: SHINE, weave: 3 }], "#8f9a96", { seed: 167, extra: () => group([0, 1, 2].map((i) => button("#f3ead8", 0.95 + i * 0.3, 1.75 - i * 0.12, 0.02, 1.1))) }),
};
export const one = (title) => {
  forSale = true;
  try {
    return (OWN[title] || D[title])();
  } finally {
    forSale = false;
  }
};

export default Object.fromEntries(Object.entries(D).map(([k, f]) => [`textiles/${k.replace("/", "--")}`, f]));
