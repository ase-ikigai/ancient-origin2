// A small photo studio: soft daylight from the left, a paper sweep, and one piece on it, path-traced.
import * as THREE from "three";
import { WebGLPathTracer, DenoiseMaterial } from "three-gpu-pathtracer";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
export { THREE };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const { PI, sin, cos, abs, min, max, sqrt, floor, pow, hypot, atan2 } = Math;
export const TAU = PI * 2;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const rng = (seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hash = (x, y, s = 0) => {
  const n = sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - floor(n);
};
export const noise = (x, y, s = 0) => {
  const i = floor(x),
    j = floor(y),
    u = smooth(0, 1, x - i),
    v = smooth(0, 1, y - j);
  return mix(mix(hash(i, j, s), hash(i + 1, j, s), u), mix(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v);
};
export const fbm = (x, y, s = 0, o = 4) => {
  let a = 0,
    w = 0.5;
  for (let k = 0; k < o; k++) {
    a += w * noise(x, y, s + k);
    x *= 2.03;
    y *= 2.03;
    w /= 2;
  }
  return a;
};

// ---------- pictures painted on things ----------
export function canvas(w, h = w) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.lineCap = g.lineJoin = "round";
  return [c, g];
}
export function paint(w, h, draw) {
  const [c, g] = canvas(w, h);
  draw(g, w, h);
  return c;
}
export function texture(c, { color = true, rx = 1, ry = 1 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  return t;
}
export const GOLD = "#d9a441",
  SILVER = "#d5d8dc";
// Wherever gold (or silver) was painted, the surface is metal
export function metalMaps(c, rough = 0.8, metalRough = 0.34) {
  const [m, g] = canvas(c.width, c.height);
  const src = c.getContext("2d").getImageData(0, 0, c.width, c.height),
    out = g.createImageData(c.width, c.height);
  const s = src.data,
    o = out.data;
  for (let i = 0; i < s.length; i += 4) {
    const r = s[i],
      gr = s[i + 1],
      b = s[i + 2];
    const gold = 1 - min(1, hypot(r - 217, gr - 164, b - 65) / 70),
      sil = 1 - min(1, hypot(r - 213, gr - 216, b - 220) / 26);
    const k = clamp(max(gold, sil) * 1.8);
    o[i] = 0;
    o[i + 1] = 255 * mix(rough, metalRough, k);
    o[i + 2] = 255 * k * 0.92;
    o[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  return texture(m, { color: false });
}
export function grain(g, w, h, amount = 10, seed = 1) {
  const im = g.getImageData(0, 0, w, h),
    d = im.data,
    r = rng(seed);
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * amount;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  g.putImageData(im, 0, 0);
}
// Threads: each row and column of the cloth is a touch lighter or darker than its neighbour
export function weave(g, w, h, a = 9, seed = 3) {
  const im = g.getImageData(0, 0, w, h),
    d = im.data,
    r = rng(seed);
  const row = Array.from({ length: h }, () => (r() - 0.5) * a),
    col = Array.from({ length: w }, () => (r() - 0.5) * a);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      const n = row[y] + col[x] + ((x + y) & 1 ? a / 5 : -a / 5);
      d[i] += n;
      d[i + 1] += n;
      d[i + 2] += n;
    }
  g.putImageData(im, 0, 0);
}

// ---------- materials ----------
// This tracer draws a clear coat black, so varnish and glaze are simply a smoother surface
const std = ({ clearcoat = 0, clearcoatRoughness = 0.1, ...o }) =>
  new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, ...o, ...(clearcoat >= 0.5 ? { roughness: max(0.09, clearcoatRoughness + 0.04) } : {}) });
export const mat = std;
export const brass = (o = {}) => std({ color: "#d6a04a", metalness: 1, roughness: 0.26, ...o });
export const oldBrass = (o = {}) => std({ color: "#a87a35", metalness: 1, roughness: 0.42, ...o });
export const silver = (o = {}) => std({ color: "#dfe0e2", metalness: 1, roughness: 0.22, ...o });
export const oxide = (o = {}) => std({ color: "#8d8d90", metalness: 1, roughness: 0.38, ...o });
export const steel = (o = {}) => std({ color: "#cfd2d6", metalness: 1, roughness: 0.16, ...o });
export const lacquer = (color, o = {}) => std({ color, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.06, ...o });
export const glass = (color = "#ffffff", { opacity = 0.2 } = {}) => std({ color, roughness: 0.04, transparent: true, opacity });
export const cloth = (c, o = {}) => {
  const m = texture(c),
    mm = metalMaps(c, 0.85, 0.36);
  return std({
    map: m,
    metalnessMap: mm,
    roughnessMap: mm,
    metalness: 1,
    roughness: 1,
    sheen: 0.35,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color("#ffffff"),
    ...o,
  });
};
export const glazed = (c, o = {}) => std({ map: c.isTexture ? c : texture(c), roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.05, ...o });
const memo = {};
const once = (k, f) => (memo[k] ||= f());
export function woodCanvas(base, dark, seed = 1, w = 1024, h = 1024, rings = 9) {
  return once(`w${base}${dark}${seed}${w}${h}${rings}`, () =>
    paint(w, h, (g) => {
      const im = g.createImageData(w, h),
        d = im.data,
        a = new THREE.Color(base).convertLinearToSRGB(),
        b = new THREE.Color(dark).convertLinearToSRGB(),
        r = rng(seed);
      const fine = Array.from({ length: h }, () => r());
      for (let y = 0, i = 0; y < h; y++)
        for (let x = 0; x < w; x++, i += 4) {
          const u = x / w,
            v = y / h;
          const warp = fbm(u * 1.6, v * 3.2, seed) * 2.4 + fbm(u * 0.5, v * 1.2, seed + 9) * 1.4;
          const ring = 0.5 + 0.5 * sin((v * rings + warp) * TAU);
          const pore = noise(u * 14, v * 420, seed + 3);
          const t = clamp(pow(ring, 2.2) * 0.62 + (pore > 0.72 ? 0.35 : 0) + fine[y] * 0.1 + fbm(u * 4, v * 60, seed + 5) * 0.32 - 0.12);
          d[i] = 255 * mix(a.r, b.r, t);
          d[i + 1] = 255 * mix(a.g, b.g, t);
          d[i + 2] = 255 * mix(a.b, b.b, t);
          d[i + 3] = 255;
        }
      g.putImageData(im, 0, 0);
    }),
  );
}
export const wood = (kind = "sheesham", o = {}, seed = 2) => {
  const [a, b, r] = {
    sheesham: ["#9a5a30", "#4a2413", 7],
    teak: ["#b98350", "#7c4d28", 8],
    pale: ["#dcb887", "#b98d59", 6],
    mango: ["#c39561", "#8a5c33", 7],
    dark: ["#5b3420", "#2a140b", 8],
  }[kind];
  const { rx = 1, ry = 1, ...rest } = o;
  return std({ map: texture(woodCanvas(a, b, seed, 1024, 1024, r), { rx, ry }), roughness: 0.48, clearcoat: 0.25, clearcoatRoughness: 0.35, ...rest });
};
export const marbleCanvas = (seed = 1, w = 1024, h = w) =>
  once(`m${seed}${w}${h}`, () =>
    paint(w, h, (g) => {
      const im = g.createImageData(w, h),
        d = im.data;
      for (let y = 0, i = 0; y < h; y++)
        for (let x = 0; x < w; x++, i += 4) {
          const u = (x / w) * 3,
            v = (y / h) * 3,
            q = fbm(u, v, seed, 5) * 3.2;
          const vein = pow(1 - abs(sin((u * 0.7 + v * 0.9 + q) * 2.2)), 9);
          const cloud = fbm(u * 1.4 + q * 0.2, v * 1.4, seed + 7, 4);
          const k = 246 - cloud * 17 - vein * 74;
          d[i] = k - 6;
          d[i + 1] = k - 8;
          d[i + 2] = k - 12 + vein * 8;
          d[i + 3] = 255;
        }
      g.putImageData(im, 0, 0);
    }),
  );
export const marble = (o = {}, seed = 1) => std({ map: texture(marbleCanvas(seed)), roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.12, ...o });
export const leatherCanvas = (color, seed = 1, w = 1024, draw) =>
  paint(w, w, (g) => {
    g.fillStyle = color;
    g.fillRect(0, 0, w, w);
    const im = g.getImageData(0, 0, w, w),
      d = im.data;
    for (let y = 0, i = 0; y < w; y++)
      for (let x = 0; x < w; x++, i += 4) {
        const n = (fbm(x / 170, y / 170, seed) - 0.47) * 70 + (noise(x / 4.5, y / 4.5, seed + 2) - 0.5) * 17;
        d[i] += n;
        d[i + 1] += n * 0.8;
        d[i + 2] += n * 0.65;
      }
    g.putImageData(im, 0, 0);
    draw?.(g, w);
  });

// ---------- shapes ----------
export const mesh = (geo, m, ...at) => {
  const o = new THREE.Mesh(geo, m);
  if (at.length) o.position.set(...at);
  return o;
};
export const group = (...kids) => {
  const g = new THREE.Group();
  kids.flat(9).forEach((k) => k && g.add(k));
  return g;
};
export const put = (o, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 } = {}) => {
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s);
  return o;
};
// A smooth turned profile through [radius, height] points. A point marked true keeps its corner.
export function lathe(points, m, { seg = 128, fine = 10, from = 0, arc = TAU, ripple } = {}) {
  const runs = [[]];
  points.forEach(([r, y, sharp], i) => {
    runs.at(-1).push(new THREE.Vector2(max(r, 0.0001), y));
    if (sharp && i && i < points.length - 1) runs.push([new THREE.Vector2(max(r, 0.0001), y)]);
  });
  const parts = runs
    .filter((r) => r.length > 1)
    .map((run) => {
      const pts = run.length > 2 ? new THREE.SplineCurve(run).getPoints(run.length * fine) : run;
      pts.forEach((p) => (p.x = max(p.x, 0.0001)));
      const g = new THREE.LatheGeometry(pts, seg, from, arc);
      if (ripple) {
        const P = g.attributes.position;
        for (let i = 0; i < P.count; i++) {
          const x = P.getX(i),
            y = P.getY(i),
            z = P.getZ(i),
            k = ripple(atan2(z, x), y, hypot(x, z));
          P.setX(i, x * k);
          P.setZ(i, z * k);
        }
        g.computeVertexNormals();
      }
      return mesh(g, m);
    });
  return parts.length === 1 ? parts[0] : group(parts);
}
export const tube = (pts, r, m, { closed = false, seg = 120, taper } = {}) => {
  const c = new THREE.CatmullRomCurve3(
    pts.map((p) => (p.isVector3 ? p : V(...p))),
    closed,
    "centripetal",
  );
  const g = new THREE.TubeGeometry(c, seg, r, 14, closed);
  if (taper) {
    const P = g.attributes.position;
    for (let i = 0; i <= seg; i++) {
      const mid = c.getPointAt(min(1, i / seg)),
        k = taper(i / seg);
      for (let j = 0; j <= 14; j++) {
        const n = i * 15 + j;
        P.setXYZ(n, mid.x + (P.getX(n) - mid.x) * k, mid.y + (P.getY(n) - mid.y) * k, mid.z + (P.getZ(n) - mid.z) * k);
      }
    }
    g.computeVertexNormals();
  }
  return mesh(g, m);
};
export const ball = (r, m, x = 0, y = 0, z = 0, s = [1, 1, 1]) => {
  const o = mesh(new THREE.SphereGeometry(r, 48, 32), m, x, y, z);
  o.scale.set(...s);
  return o;
};
export const ring = (R, r, m, at = {}) => put(mesh(new THREE.TorusGeometry(R, r, 20, 120), m), at);
export const rod = (r, h, m, at = {}, r2 = r) => put(mesh(new THREE.CylinderGeometry(r2, r, h, 64), m), at);
// A box with softened edges, its top and sides each showing the whole picture
export function box(w, h, d, m, at = {}, r = 0.03) {
  const s = new THREE.Shape(),
    a = w / 2 - r,
    b = d / 2 - r;
  const c = min(r * 1.6, a, b);
  s.moveTo(-a + c, -b);
  s.lineTo(a - c, -b);
  s.quadraticCurveTo(a, -b, a, -b + c);
  s.lineTo(a, b - c);
  s.quadraticCurveTo(a, b, a - c, b);
  s.lineTo(-a + c, b);
  s.quadraticCurveTo(-a, b, -a, b - c);
  s.lineTo(-a, -b + c);
  s.quadraticCurveTo(-a, -b, -a + c, -b);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * r, bevelSize: r, bevelThickness: r, bevelSegments: 5, curveSegments: 8 });
  g.rotateX(-PI / 2);
  g.translate(0, r, 0);
  boxUV(g, w, h, d);
  return put(mesh(g, m), at);
}
export function boxUV(g, w, h, d) {
  const P = g.attributes.position,
    N = g.attributes.normal,
    U = g.attributes.uv;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      z = P.getZ(i),
      nx = abs(N.getX(i)),
      ny = abs(N.getY(i)),
      nz = abs(N.getZ(i));
    if (ny >= nx && ny >= nz) U.setXY(i, x / w + 0.5, 0.5 - z / d);
    else if (nz >= nx) U.setXY(i, x / w + 0.5, y / h);
    else U.setXY(i, z / d + 0.5, y / h);
  }
}
export const plate = (w, h, m, at = {}) => put(mesh(new THREE.PlaneGeometry(w, h, 1, 1), m), at);

// How far each point is inside (+) or outside (-) a painted shape, in cells
function edt(f, w, h) {
  const INF = 1e12,
    d = new Float64Array(max(w, h)),
    v = new Int32Array(max(w, h)),
    z = new Float64Array(max(w, h) + 1),
    t = new Float64Array(max(w, h));
  const one = (n) => {
    let k = 0;
    v[0] = 0;
    z[0] = -INF;
    z[1] = INF;
    for (let q = 1; q < n; q++) {
      let s;
      do {
        const r = v[k];
        s = (t[q] + q * q - (t[r] + r * r)) / (2 * q - 2 * r);
      } while (s <= z[k] && --k > -1);
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      const r = v[k];
      d[q] = (q - r) ** 2 + t[r];
    }
  };
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) t[y] = f[y * w + x];
    one(h);
    for (let y = 0; y < h; y++) f[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) t[x] = f[y * w + x];
    one(w);
    for (let x = 0; x < w; x++) f[y * w + x] = d[x];
  }
  return f;
}
export function distance(c) {
  const w = c.width,
    h = c.height,
    a = c.getContext("2d").getImageData(0, 0, w, h).data,
    i1 = new Float64Array(w * h),
    o1 = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const k = a[i * 4 + 3] / 255;
    i1[i] = k >= 1 ? 1e12 : k <= 0 ? 0 : max(0, k - 0.5) ** 2;
    o1[i] = k >= 1 ? 0 : k <= 0 ? 1e12 : max(0, 0.5 - k) ** 2;
  }
  edt(i1, w, h);
  edt(o1, w, h);
  const out = new Float32Array(w * h);
  for (let i = 0; i < out.length; i++) out[i] = sqrt(i1[i]) - sqrt(o1[i]);
  return out;
}
// A cut-out with soft, rounded edges: the shape drawn by `shape` (in a size x size square), standing `thick`
// off the wall, with folds or carving added by `relief(u, v, d)`; both sides when `back`.
export function cutout(shape, m, { size = 1000, scale = 4, thick = 0.12, round = 18, relief, back = false, cells = 420, at = {} } = {}) {
  const c = paint(cells, cells, (g) => {
    g.scale(cells / size, cells / size);
    g.fillStyle = g.strokeStyle = "#000";
    shape(g);
  });
  const D = distance(c),
    n = cells,
    id = new Int32Array(n * n).fill(-1),
    P = [],
    U = [],
    I = [];
  const px = size / n;
  const sd = (x, y) => D[clamp(y, 0, n - 1) * n + clamp(x, 0, n - 1)];
  const vert = (x, y) => {
    const k = y * n + x;
    if (id[k] >= 0) return id[k];
    let X = x,
      Y = y,
      d = sd(x, y);
    if (d < 0) {
      const gx = (sd(x + 1, y) - sd(x - 1, y)) / 2,
        gy = (sd(x, y + 1) - sd(x, y - 1)) / 2,
        l = hypot(gx, gy) || 1;
      X -= (d * gx) / l;
      Y -= (d * gy) / l;
      d = 0;
    }
    const u = (X + 0.5) / n,
      v = (Y + 0.5) / n;
    const e = clamp((d * px) / round);
    const z = thick * sqrt(1 - (1 - e) ** 2) + (relief ? relief(u, v, d * px) * smooth(0, 1, e) : 0);
    id[k] = P.length / 3;
    P.push((u - 0.5) * scale, (0.5 - v) * scale, z);
    U.push(u, 1 - v);
    return id[k];
  };
  for (let y = 0; y < n - 1; y++)
    for (let x = 0; x < n - 1; x++) {
      if (max(sd(x, y), sd(x + 1, y), sd(x, y + 1), sd(x + 1, y + 1)) <= 0) continue;
      const a = vert(x, y),
        b = vert(x + 1, y),
        q = vert(x, y + 1),
        e = vert(x + 1, y + 1);
      I.push(a, q, b, b, q, e);
    }
  const make = (flip) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(flip ? P.map((p, i) => (i % 3 === 2 ? -p : p)) : P, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(flip ? I.map((_, i) => I[i - (i % 3) + (2 - (i % 3))]) : I);
    g.computeVertexNormals();
    return mesh(g, m);
  };
  return put(back ? group(make(false), make(true)) : make(false), at);
}

// A carved or embossed panel: white in the drawing stands out by `depth`. `bend` wraps it round a cylinder.
export function carved(draw, m, { w = 2, h = 2, depth = 0.08, n = 420, blur = 1.6, bend = 0, disc = false, at = {} } = {}) {
  const H = Math.round((512 * h) / w),
    c = paint(512, H, (g) => {
      g.fillStyle = "#000";
      g.fillRect(0, 0, 512, H);
      g.scale(0.512, 0.512);
      g.fillStyle = g.strokeStyle = "#fff";
      draw(g, 1000, (1000 * h) / w);
    });
  const b = paint(512, H, (g) => {
      g.filter = `blur(${blur}px)`;
      g.drawImage(c, 0, 0);
    }),
    d = b.getContext("2d").getImageData(0, 0, 512, H).data;
  const nx = n,
    ny = Math.round((n * h) / w),
    P = [],
    U = [],
    I = [];
  const lum = (u, v) => {
    const x = clamp(u * 512 - 0.5, 0, 510.99),
      y = clamp(v * H - 0.5, 0, H - 1.01),
      i = floor(x),
      j = floor(y),
      a = x - i,
      e = y - j,
      q = (p, r) => d[(r * 512 + p) * 4] / 255;
    return mix(mix(q(i, j), q(i + 1, j), a), mix(q(i, j + 1), q(i + 1, j + 1), a), e);
  };
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        v = j / ny,
        x = (u - 0.5) * w,
        y = (0.5 - v) * h,
        z = lum(u, v) * depth;
      if (bend) {
        const a = x / bend;
        P.push(sin(a) * (bend + z), y, cos(a) * (bend + z) - bend);
      } else P.push(x, y, z);
      U.push(u, 1 - v);
      if (i && j && (!disc || hypot(u - 0.5 - 0.5 / nx, v - 0.5 - 0.5 / ny) < 0.5)) {
        const k = j * (nx + 1) + i;
        I.push(k - nx - 2, k - 1, k - nx - 1, k - nx - 1, k - 1, k);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return put(mesh(g, m), at);
}
export const flame = (x, y, z, s = 1) =>
  put(
    lathe(
      [
        [0.001, 0],
        [0.05, 0.05],
        [0.062, 0.13],
        [0.035, 0.26],
        [0.001, 0.38],
      ],
      std({ color: "#000", emissive: "#ffb23e", emissiveIntensity: 9 }),
      { seg: 32 },
    ),
    { x, y, z, s },
  );

// Carved and cast figures: blobs that melt into one another, turned into a surface
export const S = {
  ell: (x, y, z, a, b, c, rz = 0, ry = 0) => {
    const cz = cos(-rz),
      sz = sin(-rz),
      cy = cos(-ry),
      sy = sin(-ry);
    return (X, Y, Z) => {
      X -= x;
      Y -= y;
      Z -= z;
      let p = X * cy + Z * sy,
        q = -X * sy + Z * cy;
      X = p;
      Z = q;
      p = X * cz - Y * sz;
      q = X * sz + Y * cz;
      const k0 = hypot(p / a, q / b, Z / c),
        k1 = hypot(p / (a * a), q / (b * b), Z / (c * c));
      return k0 < 1e-6 ? -min(a, b, c) : (k0 * (k0 - 1)) / k1;
    };
  },
  cap:
    (a, b, r1, r2 = r1) =>
    (X, Y, Z) => {
      const bx = b[0] - a[0],
        by = b[1] - a[1],
        bz = b[2] - a[2],
        px = X - a[0],
        py = Y - a[1],
        pz = Z - a[2];
      const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
      return hypot(px - bx * t, py - by * t, pz - bz * t) - mix(r1, r2, t);
    },
  chain: (pts, r) => pts.slice(1).map((p, i) => S.cap(pts[i], p, r(i / (pts.length - 1)), r((i + 1) / (pts.length - 1)))),
  cyl:
    (x, z, y0, y1, r, e = 0.03) =>
    (X, Y, Z) => {
      const dx = hypot(X - x, Z - z) - r + e,
        dy = abs(Y - (y0 + y1) / 2) - (y1 - y0) / 2 + e;
      return min(max(dx, dy), 0) + hypot(max(dx, 0), max(dy, 0)) - e;
    },
};
export function blob(parts, m, { k = 0.08, lo = [-1.5, -0.1, -1.2], hi = [1.5, 2.6, 1.2], step = 0.03, cut = [], paint: colour, bump } = {}) {
  const f = (x, y, z) => {
    let a = 1e9;
    for (const p of parts) {
      const kk = p.k ?? k,
        b = p(x, y, z),
        h = clamp(0.5 + (0.5 * (a - b)) / kk);
      a = a > 1e8 ? b : mix(a, b, h) - kk * h * (1 - h);
    }
    for (const c of cut) a = max(a, -c(x, y, z));
    return bump ? a - bump(x, y, z) : a;
  };
  const N = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / step) + 1),
    G = new Float32Array(N[0] * N[1] * N[2]),
    at = (i, j, l) => i + N[0] * (j + N[1] * l);
  for (let l = 0; l < N[2]; l++)
    for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) G[at(i, j, l)] = f(lo[0] + i * step, lo[1] + j * step, lo[2] + l * step);
  const id = new Int32Array(G.length).fill(-1),
    P = [],
    I = [];
  const E = [
    [0, 1],
    [0, 2],
    [0, 4],
    [1, 3],
    [1, 5],
    [2, 3],
    [2, 6],
    [3, 7],
    [4, 5],
    [4, 6],
    [5, 7],
    [6, 7],
  ];
  for (let l = 0; l < N[2] - 1; l++)
    for (let j = 0; j < N[1] - 1; j++)
      for (let i = 0; i < N[0] - 1; i++) {
        const v = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => G[at(i + (q & 1), j + ((q >> 1) & 1), l + (q >> 2))]);
        let c = 0,
          x = 0,
          y = 0,
          z = 0;
        for (const [a, b] of E)
          if (v[a] < 0 !== v[b] < 0) {
            const t = v[a] / (v[a] - v[b]);
            x += mix(a & 1, b & 1, t);
            y += mix((a >> 1) & 1, (b >> 1) & 1, t);
            z += mix(a >> 2, b >> 2, t);
            c++;
          }
        if (c) {
          id[at(i, j, l)] = P.length / 3;
          P.push(lo[0] + (i + x / c) * step, lo[1] + (j + y / c) * step, lo[2] + (l + z / c) * step);
        }
      }
  const quad = (a, b, c, d, flip) => (flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d));
  for (let l = 1; l < N[2] - 1; l++)
    for (let j = 1; j < N[1] - 1; j++)
      for (let i = 1; i < N[0] - 1; i++) {
        const s = G[at(i, j, l)] < 0;
        if (s !== G[at(i + 1, j, l)] < 0) quad(id[at(i, j - 1, l - 1)], id[at(i, j, l - 1)], id[at(i, j, l)], id[at(i, j - 1, l)], !s);
        if (s !== G[at(i, j + 1, l)] < 0) quad(id[at(i - 1, j, l - 1)], id[at(i - 1, j, l)], id[at(i, j, l)], id[at(i, j, l - 1)], !s);
        if (s !== G[at(i, j, l + 1)] < 0) quad(id[at(i - 1, j - 1, l)], id[at(i, j - 1, l)], id[at(i, j, l)], id[at(i - 1, j, l)], !s);
      }
  const g = new THREE.BufferGeometry(),
    nor = [],
    uv = [],
    col = [];
  const e = step * 0.6,
    C = new THREE.Color();
  for (let i = 0; i < P.length; i += 3) {
    const [x, y, z] = [P[i], P[i + 1], P[i + 2]];
    const nx = f(x + e, y, z) - f(x - e, y, z),
      ny = f(x, y + e, z) - f(x, y - e, z),
      nz = f(x, y, z + e) - f(x, y, z - e),
      l = hypot(nx, ny, nz) || 1;
    nor.push(nx / l, ny / l, nz / l);
    uv.push(x * 0.35 + z * 0.25, y * 0.35 + z * 0.1);
    if (colour) {
      C.set(colour(x, y, z, nx / l, ny / l, nz / l));
      col.push(C.r, C.g, C.b, 1);
    }
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  if (colour) {
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 4));
    m.vertexColors = true;
  }
  g.setIndex(I);
  return mesh(g, m);
}

// ---------- the studio ----------
function sky({ key = 9, fill = 1, warm = 1 }) {
  const w = 512,
    h = 256,
    d = new Float32Array(w * h * 4);
  const lamp = (u, v, cu, cv, a, b, s = 0.3) => smooth(1 + s, 1 - s, max(abs(u - cu) / a, abs(v - cv) / b));
  // u: 0.25 is behind the piece, 0.5 to its right, 0.75 the camera, 0.99 to its left; v: 1 is overhead
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      const u = x / w,
        v = y / h;
      const k = mix(0.3, 0.8, smooth(0.35, 1, v)) * fill;
      const a = lamp(u, v, 0.905, 0.76, 0.06, 0.13) * key * 2.6,
        b = lamp(u, v, 0.56, 0.68, 0.035, 0.17) * key * 0.5,
        t = lamp(u, v, 0.3, 0.84, 0.12, 0.05) * key * 0.7;
      d[i] = k * 1.02 + a * 1.03 * warm + b * 0.96 + t;
      d[i + 1] = k + a * 0.97 + b * 0.99 + t * 0.98;
      d[i + 2] = k * 0.98 + a * 0.88 + b * 1.05 + t * 0.95;
      d[i + 3] = 1;
    }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}
const PAPER = 14;
// `table` stands the piece on a sweep of paper; otherwise it hangs, or lies seen from above, on a wall
export function scene(things, { bg = "#e9dfcf", from = [0, 2.2, 7.2], look = [0, 1, 0], fov = 30, table = true, key = 9, fill = 1, surface } = {}) {
  const s = new THREE.Scene();
  s.environment = sky({ key, fill });
  s.background = new THREE.Color(bg);
  const m = surface || std({ color: bg, roughness: 0.92 });
  if (table) {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * (PI / 2);
      pts.push([-4.2 - 3 * sin(a), 3 - 3 * cos(a)]);
    }
    const all = [[PAPER, 0], ...pts, [-7.2, PAPER]];
    const g = new THREE.BufferGeometry(),
      P = [],
      U = [],
      I = [];
    let run = 0;
    all.forEach(([z, y], i) => {
      if (i) run += hypot(z - all[i - 1][0], y - all[i - 1][1]);
      P.push(-PAPER, y, z, PAPER, y, z);
      U.push(0, run / 8, PAPER / 4, run / 8);
      if (i) {
        const n = i * 2;
        I.push(n - 2, n - 1, n, n - 1, n + 1, n);
      }
    });
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    s.add(mesh(g, m));
  } else s.add(plate(40, 40, m));
  s.add(things);
  const cam = new THREE.PerspectiveCamera(fov, 1, 0.05, 100);
  cam.position.set(...from);
  cam.lookAt(...look);
  cam.updateMatrixWorld();
  return { s, cam };
}
let renderer, tracer, quad;
export async function shoot({ s, cam }, samples = 200, px = 800, exposure = 0.6) {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
    document.body.append(renderer.domElement);
    tracer = new WebGLPathTracer(renderer);
    tracer.renderToCanvas = true;
    tracer.rasterizeScene = false;
    tracer.dynamicLowRes = false;
    tracer.fadeDuration = 0;
    tracer.minSamples = 0;
    tracer.renderDelay = 0;
    tracer.bounces = 6;
    tracer.transmissiveBounces = 6;
    tracer.filterGlossyFactor = 0.6;
    tracer.textureSize.set(2048, 2048);
    tracer.tiles.set(3, 3);
  }
  renderer.setPixelRatio(1);
  renderer.setSize(px, px);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = exposure;
  s.updateMatrixWorld(true);
  tracer.setScene(s, cam);
  while (tracer.samples < samples) {
    tracer.renderSample();
    const gl = renderer.getContext();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    if (gl.isContextLost()) throw new Error("the graphics chip gave up");
    if (floor(tracer.samples * 9) % 9 === 0) await new Promise((r) => setTimeout(r));
  }
  if (samples >= 100) {
    quad ||= new FullScreenQuad(new DenoiseMaterial({ sigma: 3, kSigma: 1, threshold: 0.045 }));
    quad.material.map = tracer.target.texture;
    quad.material.blending = THREE.NoBlending;
    renderer.setRenderTarget(null);
    renderer.autoClear = true;
    quad.render(renderer);
  }
  const url = renderer.domElement.toDataURL("image/webp", 0.8);
  if (url.length < 14000) throw new Error("blank picture");
  s.traverse((o) => {
    o.geometry?.dispose();
  });
  s.environment.dispose();
  return url;
}
