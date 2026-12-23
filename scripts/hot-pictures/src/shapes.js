// How a length of cloth is shown: hung in pleats, over a rail, folded, gathered on a table, or off its bolt.
// A cloth is { body(g, w, h), edge(g, w, h), eh, ...material }: its ground, and the border along its selvedge,
// drawn from the ground (y = 0) out to the selvedge (y = h).
import * as C from "./core.js";
import { pleats } from "./cloth.js";
import { skirt, tassel } from "./wear.js";
const { THREE, PI, TAU, sin, cos, min, max, hypot, atan2, mix, smooth, noise, fbm, paint, cloth, weave, group, mesh, put, lathe, rod, wood, mat, GOLD } = C;

const material = (c, k) => cloth(c, { sheen: 0.2, ...(k.clear ? { transparent: true, opacity: k.clear } : {}), ...k.m });
// The ground with the border along the foot, or down both sides
export const skin = (k, { w = 2048, h = 2048, sides = false, eh = k.eh ?? 420, seed = 1, plain = false, foot } = {}) =>
  paint(w, h, (g) => {
    g.save();
    k.body(g, w, h);
    g.restore();
    const lay = (f) => {
      g.save();
      f();
      k.edge(g, sides ? h : w, eh);
      g.restore();
    };
    if (k.edge && !plain) {
      if (sides) {
        lay(() => (g.translate(w - eh, h), g.rotate(-PI / 2)));
        lay(() => (g.translate(eh, 0), g.rotate(PI / 2)));
      } else {
        foot?.(g, w, h - eh);
        lay(() => g.translate(0, h - eh));
      }
    }
    weave(g, w, h, k.weave ?? 9, seed);
  });
const sheet = (nu, nv, at) => {
  const P = [],
    U = [],
    I = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const [x, y, z, u, v] = at(i / nu, j / nv);
      P.push(x, y, z);
      U.push(u, v);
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
  return g;
};

// Hung in pleats, its border across the middle of the picture
export const hang = (k, bg, { seed = 1, folds = 6, tilt = 0.1, x = 0.1, y = 3.9, key = 9, ...o } = {}) => {
  const m = material(skin(k, { seed }), k);
  const back = k.clear && put(pleats(null, { m, seed: seed + 5, folds: folds + 1.4, ...o }), { z: -0.7, x: 0.3 });
  return C.scene(put(group(pleats(null, { m, seed, folds, ...o }), back), { x, y, z: 0.95, rz: tilt }), { bg, table: false, from: [0, 0.1, 9.2], look: [0, 0.1, 0], fov: 29, key });
};

// Over a wooden rail, its end (the pallu) facing us. `end(g, w, y)` draws across the cloth above the border
export const over = (k, bg, { seed = 1, wide = 3.3, long = 3.75, tass, ripple = 0.13, waves = 2.6, end, key = 9.5, rail = "sheesham", shift = 0 } = {}) => {
  const m = material(skin(k, { seed, h: 2300, foot: end }), k);
  const R = 0.1,
    top = 3.32,
    arc = PI * R,
    L = long + arc + 1.2;
  const at = (u, v) => {
    const s = v * L,
      drop = max(0, s - 1.2 - arc),
      grow = smooth(0, long, drop) * 0.8 + 0.2;
    const f = (u + (fbm(u * 2.2, drop * 0.25, seed) - 0.47) * 0.3) * waves * TAU;
    const zz = (sin(f) * ripple + sin(f * 2.3 + 1) * ripple * 0.3) * grow;
    const x = (u - 0.5) * wide * (1 - 0.045 * smooth(0, 2, drop)) + cos(f) * ripple * 0.35 * grow;
    if (s < 1.2) return [x, top - 1.2 + s, -R - 0.02, u, 1 - v];
    if (s < 1.2 + arc) {
      const a = (s - 1.2) / R;
      return [x, top + sin(a) * R, -cos(a) * R + zz * 0.2, u, 1 - v];
    }
    return [x, top - drop + sin(u * PI) * -0.03 * grow, R + zz + 0.04 * grow, u, 1 - v];
  };
  const kids = [mesh(sheet(560, 420, at), m), put(rod(0.085, 6.4, wood(rail, { rx: 1, ry: 4 })), { rz: PI / 2, y: top })];
  if (tass)
    for (let i = 0; i <= 22; i++) {
      const [x, y, z] = at(0.006 + (i / 22) * 0.988, 1);
      kids.push(tassel(x, y + 0.03, z, 0.3, tass, tass));
    }
  return C.scene(put(group(kids), { ry: 0.14, x: shift, z: 0.75 }), { bg, table: false, from: [0, 1.5, 10], look: [0, 1.62, 0.75], fov: 25, key });
};

// The whole piece, nothing cut off: over a rail that ends inside the picture, a saree's six yards gathered in
// pleats down to the hem with its pallu hanging beside them; a dupatta or a dhoti (`single`) as one length.
// `end(g, w, y)` draws the pallu's own panel; without one the border is woven twice.
export const whole = (k, bg, { seed = 1, end, single, tass, wide = 2.3, long = 4.2, key = 9.5, rail = "sheesham", skins } = {}) => {
  const top = 4.72;
  // `n` pleats, `wide` at the rail and `foot` at the hem, showing the cloth from `u0` to `u1` across
  const fall = ({ x: cx, wide, foot, long, n, deep, R, back = 0.5, u0 = 0, u1 = 1, per = 410, sd }) => {
    const arc = PI * R,
      L = back + arc + long;
    return (u, v) => {
      const s = v * L,
        drop = max(0, s - back - arc),
        d = drop / long,
        grow = 0.35 + 0.65 * smooth(0, 0.8, d);
      const f = (u + (fbm(u * 3, d * 0.7, sd) - 0.47) * 0.16) * n * TAU;
      const amp = deep * grow * (0.75 + 0.5 * noise(u * n, d * 0.8, sd + 4));
      const x = cx + (u - 0.5) * mix(wide, foot, d ** 1.2) + sin(f * 2) * amp * 0.17 + sin(f) * amp * 0.25;
      const z = cos(f) * amp + (fbm(u * 4, d * 3, sd + 8) - 0.47) * 0.16 * grow;
      const V = min(1, ((L - s) * per) / 2048),
        U = mix(u0, u1, u);
      if (s < back) return [x, top - back + s, -R - 0.03 + z * 0.3, U, V];
      if (s < back + arc) {
        const a = (s - back) / R;
        return [x, top + sin(a) * (R + z * 0.25), -cos(a) * R + z * 0.35 * v, U, V];
      }
      return [x, top - drop + cos(f) * amp * 0.1 * d, R + mix(deep * 0.35, deep, grow) + z, U, V];
    };
  };
  const twice = k.edge && k.eh ? (g, w, y) => (g.save(), g.translate(0, y - k.eh * 1.05), k.edge(g, w, k.eh), g.restore()) : undefined;
  const [mainC, endC] = skins || [skin(k, { seed }), skin(k, { seed, foot: end || twice })];
  const m = material(mainC, k),
    m2 = material(endC, k);
  const kids = [put(rod(0.075, single ? wide + 1.3 : 4.5, wood(rail, { rx: 1, ry: 4 })), { rz: PI / 2, y: top })];
  for (const s of [-1, 1]) kids.push(put(mesh(new THREE.SphereGeometry(0.13, 48, 32), wood(rail)), { x: (s * (single ? wide + 1.3 : 4.5)) / 2, y: top }));
  let at;
  if (single) {
    at = fall({ x: 0, wide, foot: wide * 1.04, long, n: 3, deep: 0.1, R: 0.1, u1: 0.62, sd: seed });
    kids.push(mesh(sheet(560, 420, at), end ? m2 : m));
  } else {
    kids.push(mesh(sheet(900, 380, fall({ x: -0.62, wide: 2.1, foot: 3.0, long, n: 7.5, deep: 0.17, R: 0.1, sd: seed })), m));
    at = fall({ x: 1.27, wide: 1.2, foot: 1.36, long: long * 0.83, n: 2.6, deep: 0.075, R: 0.12, back: 0.4, u0: 0.03, u1: 0.4, sd: seed + 11 });
    kids.push(mesh(sheet(360, 380, at), m2));
  }
  if (tass)
    for (let i = 0; i <= 18; i++) {
      const [x, y, z] = at(0.008 + (i / 18) * 0.984, 1);
      kids.push(tassel(x, y + 0.03, z, 0.26, tass, tass));
    }
  return C.scene(put(group(kids), { ry: 0.1, z: 0.6 }), { bg, table: false, from: [0, 2.6, 10.6], look: [0, 2.52, 0.6], fov: 30, key });
};

// One folded length: the layers show along its front edge
export function folded(k, { w = 2.9, d = 1.9, t = 0.4, n = 4, seed = 1, sides = true, at = {} } = {}) {
  const r = t / n / 2,
    L = d + n * PI * r,
    H = Math.round((2048 * L) / w);
  const c = skin(k, { h: H, sides, seed, eh: (k.eh ?? 420) * (sides ? 0.85 : 0.7) });
  const m = material(c, k);
  const g = sheet(160, 360, (u, v) => {
    const s = v * L,
      puff = 0.05 * sin(u * PI) ** 0.5 * (0.5 + noise(u * 4, 1, seed)),
      wob = (noise(u * 3, 2, seed) - 0.5) * 0.045;
    const x = (u - 0.5) * w;
    if (s < d) return [x, t + puff * sin(min(1, s / d) * PI * 0.92) ** 0.5 + (fbm(u * 4, (s / d) * 3, seed + 3) - 0.47) * 0.035, s - d / 2 + wob * smooth(0.6, 1, s / d), u, 1 - v];
    const q = (s - d) / (PI * r),
      i = min(n - 1, Math.floor(q)),
      a = (q - i) * PI,
      yk = t - r * (2 * i + 1);
    return [x, yk + cos(a) * r, d / 2 + wob + sin(a) * r * 1.5 - (i % 2) * 0.012 + (noise(u * 5, i, seed + 7) - 0.5) * 0.02, u, 1 - v];
  });
  // the cut ends, every layer a line
  const ends = cloth(
    paint(512, 256, (q) => {
      q.drawImage(c, c.width - 40, 0, 20, H, 0, 0, 512, 256);
      for (let i = 0; i < n * 2; i++) {
        q.fillStyle = i % 2 ? "rgba(0,0,0,.42)" : "rgba(255,255,255,.12)";
        q.fillRect(0, (i * 256) / n / 2, 512, 14);
      }
    }),
  );
  return put(group(mesh(g, m), C.box(w - 0.025, t - 0.015, d, ends, {}, 0.02)), at);
}
const TABLE = { from: [0, 4.6, 7.2], look: [0, 0.42, 0.25], fov: 25.5, key: 10 };
// Folded, in a pile: `ks` from the bottom up
export const pile = (ks, bg, { seed = 1, t = 0.36, ry = -0.42, extra, y = 0, ...o } = {}) => {
  let up = 0;
  const things = ks.map((k, i) => {
    const s = folded(k, { t, seed: seed + i * 3, w: 2.9 - i * 0.03, ...o, at: { y: up, ry: (noise(i, 3, seed) - 0.5) * 0.16, x: (noise(i, 5, seed) - 0.5) * 0.12 } });
    up += t + 0.03;
    return s;
  });
  return C.scene(group(put(group(things), { ry, y }), extra?.(up)), { bg, ...TABLE, look: [0, up * 0.5 - 0.3, 0.35], fov: 27 });
};

// Lying gathered on a table, its folds turning about one point
export const swirl = (k, bg, { seed = 1, n = 9, twist = 1.5, amp = 0.34, cx = -0.25, cz = 0.35, size = 5.2, border = true, key = 10, turn = 0.5 } = {}) => {
  const m = material(skin(k, { seed, plain: !border }), k);
  const lie = (th, r) => {
    const w = th * n + twist * r + (fbm(cos(th) * 1.6 + 4, sin(th) * 1.6 + r * 0.35, seed) - 0.47) * 6.5;
    const a = amp * smooth(0, 0.55, r) * mix(1, 0.72, smooth(1.2, 3.6, r)) * (0.65 + 0.7 * noise(cos(th) * 1.4 + 9, sin(th) * 1.4 + r * 0.5 + 9, seed + 2));
    return [w, a];
  };
  const g = sheet(1100, 300, (u, v) => {
    const th = u * TAU,
      r = 0.012 + v ** 1.15 * 3.9,
      [w, a] = lie(th, r);
    const bump = 1 - Math.abs(sin(w / 2)) ** 0.8;
    const y = a * bump * 1.5 + 0.34 * Math.exp(-r * r * 9) + (fbm(cos(th) * r + 5, sin(th) * r + 5, seed + 6) - 0.4) * 0.16;
    const lean = (a / max(r, 0.35)) * 0.3 * cos(w),
      X = cos(th + lean) * r,
      Z = sin(th + lean) * r;
    const q = r * (1 + 0.1 * a),
      e = th + (a / max(r, 0.4)) * 0.42 * sin(w),
      px = cos(e) * q + cx * 0.2,
      pz = sin(e) * q;
    const ct = cos(turn),
      st = sin(turn);
    return [X, y, Z, 0.5 + (px * ct + pz * st) / size, 0.5 - (pz * ct - px * st) / size];
  });
  m.map.repeat.set(1, 1);
  return C.scene(put(mesh(g, m), { x: cx, z: cz, y: 0.16 }), { bg, from: [0.4, 6.3, 3.3], look: [0, 0, 0.12], fov: 27, key });
};

// A bolt, with a length of it drawn out towards us
export const bolt = (k, bg, { seed = 1, ry = -0.5, extra, r = 0.44, len = 2.7, z = -0.75 } = {}) => C.scene(group(put(bolted(k, { seed, r, len }), { ry, z, x: 0.05 }), extra), { bg, ...TABLE, from: [0, 4.4, 7.2], look: [0, 0.34, 0.3] });
export function bolted(k, { seed = 1, r = 0.44, len = 2.7, out = 2.9 } = {}) {
  const c = skin(k, { sides: true, seed, eh: (k.eh ?? 420) * 0.75 }),
    m = material(c, k);
  const round = TAU * r,
    all = round + out;
  const g = sheet(200, 420, (u, v) => {
    const s = v * all,
      x = (u - 0.5) * len;
    if (s < round) {
      const a = -PI / 2 + (s / round) * TAU;
      const q = r + (1 - s / round) * 0.012 + (fbm(u * 5, s * 0.8, seed) - 0.47) * 0.012;
      return [x, r + 0.012 + sin(a) * q, -cos(a) * q, u, 1 - v];
    }
    const d = s - round,
      e = smooth(0, 1.4, d);
    return [x * (1 + 0.02 * e), 0.015 + e * (0.075 + 0.075 * sin(d * 3.1 + u * 1.6 + noise(u * 2, d, seed) * 2.6)), d, u, 1 - v];
  });
  const cap = cloth(
    paint(512, 512, (q) => {
      q.fillStyle = "#cdb58c";
      q.fillRect(0, 0, 512, 512);
      q.drawImage(c, c.width / 2, 0, 20, 2048, 0, 0, 512, 512);
      for (let i = 0; i < 19; i++) {
        q.strokeStyle = i % 2 ? "rgba(0,0,0,.34)" : "rgba(255,255,255,.14)";
        q.lineWidth = 7;
        q.beginPath();
        q.arc(256, 256, 60 + i * 10.5, 0, TAU);
        q.stroke();
      }
      q.fillStyle = "#b99a68";
      q.beginPath();
      q.arc(256, 256, 58, 0, TAU);
      q.fill();
      q.fillStyle = "#3a2a1a";
      q.beginPath();
      q.arc(256, 256, 40, 0, TAU);
      q.fill();
    }),
  );
  const end = (s) => put(mesh(new THREE.CircleGeometry(r, 72), cap), { x: s * (len / 2 - 0.004), y: r + 0.012, ry: (s * PI) / 2 });
  return group(mesh(g, m), end(1), end(-1));
}
// Bolts side by side in a heap, for a whole shelf of cloth
export const heap = (ks, bg, { seed = 1 } = {}) => {
  const r = 0.4,
    spots = [
      [-r, 0],
      [r, 0],
      [0, r * 1.74],
      [-2 * r, r * 1.74],
      [2 * r, r * 1.74],
    ];
  const each = ks.slice(0, 3).map((k, i) => put(bolted(k, { seed: seed + i, r, out: i === 1 ? 2.4 : 0.02, len: 2.7 }), { z: spots[i][0], y: spots[i][1], x: (i - 1) * 0.08 }));
  return C.scene(put(group(each), { ry: -0.5, z: -0.5 }), { bg, ...TABLE, look: [0, 0.5, 0.2] });
};

// Three folded lengths, stepped: a top, a bottom and a dupatta, still to be stitched
export const three = ([a, b, c], bg, { seed = 1, ry = -0.36, extra } = {}) =>
  C.scene(
    group(
      put(
        group(
          folded(c, { w: 2.9, d: 1.75, t: 0.3, n: 3, seed: seed + 5, at: { z: -0.95, y: 0.44, x: 0.12, rx: 0.17 } }),
          folded(b, { w: 2.9, d: 1.75, t: 0.3, n: 3, seed: seed + 2, at: { z: -0.2, y: 0.17, x: 0.03, rx: 0.13 } }),
          folded(a, { w: 2.9, d: 1.75, t: 0.32, n: 3, seed, at: { z: 0.68, y: 0, x: -0.06 } }),
        ),
        { ry },
      ),
      extra,
    ),
    { bg, ...TABLE, from: [0, 5.4, 6.6], look: [0, 0.3, 0.12], fov: 29 },
  );

// A silk skirt, standing full. It is higher in the picture than the ones in the shop, clear of its name
export const pavadai = (k, bg, { seed = 1, waist = "#8c1234", tass = "#f2b632", small, n = 13, extra } = {}) => {
  const s = skirt(
    (g) => {
      k.body(g, 2048, 2048);
      g.save();
      g.translate(0, 2048 - k.eh);
      k.edge(g, 2048, k.eh);
      g.restore();
    },
    { bg, seed, waist, tass, n },
  );
  extra && s.s.add(extra);
  s.cam.position.set(0, 1.7, small ? 11.2 : 10.4);
  s.cam.lookAt(0, 0.9, 0);
  s.cam.updateMatrixWorld();
  return s;
};

// ---------- what lies beside the cloth ----------
export const reel = (c, x, z, s = 1, lie) =>
  put(
    group(
      lathe(
        [
          [0.001, 0],
          [0.17, 0, true],
          [0.17, 0.05],
          [0.08, 0.1, true],
          [0.08, 0.42, true],
          [0.17, 0.47],
          [0.17, 0.52, true],
          [0.001, 0.52],
        ],
        wood("pale"),
        { seg: 48 },
      ),
      lathe([[0.08, 0.1, true], ...Array.from({ length: 23 }, (_, i) => [0.142 + (i % 2) * 0.007, 0.105 + i * 0.014]), [0.08, 0.42, true]], mat({ color: c, roughness: 0.55 }), { seg: 48, fine: 4 }),
    ),
    lie ? { x, z, y: 0.17 * s, rz: PI / 2, ry: lie, s } : { x, z, s },
  );
export const button = (c, x, z, y = 0, s = 1) =>
  put(
    group(
      lathe(
        [
          [0.001, 0.02],
          [0.09, 0.02],
          [0.115, 0.05],
          [0.13, 0.03],
          [0.13, 0.001],
          [0.001, 0.001],
        ],
        mat({ color: c, roughness: 0.18, metalness: 0.15 }),
        { seg: 48 },
      ),
      [0, 1, 2, 3].map((i) => put(rod(0.013, 0.012, mat({ color: "#4a3a2a" })), { x: cos(i * PI * 0.5 + 0.78) * 0.035, z: sin(i * PI * 0.5 + 0.78) * 0.035, y: 0.028 })),
    ),
    { x, z, y, s },
  );
// A weaver's shuttle
export const shuttle = (c, at = {}) =>
  put(
    group(
      put(
        lathe(
          [
            [0.001, -1.05],
            [0.035, -0.98],
            [0.14, -0.6],
            [0.17, 0],
            [0.14, 0.6],
            [0.035, 0.98],
            [0.001, 1.05],
          ],
          wood("sheesham", { ry: 0.5 }),
          { seg: 48 },
        ),
        { rz: PI / 2, s: [0.8, 1, 1] },
      ),
      put(lathe([[0.03, -0.45], [0.1, -0.36], [0.11, 0], [0.1, 0.36], [0.03, 0.45]], mat({ color: c, roughness: 0.5 }), { seg: 40 }), { rz: PI / 2, y: 0.075 }),
    ),
    at,
  );
export { hypot, atan2, GOLD };
