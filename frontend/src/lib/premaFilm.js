// "The story of Prema the Peacock", second by second. Everything on the screen follows from the time alone,
// so the film can be paused, run back or opened anywhere. paint() puts one moment of it on the drawing in
// PremaFilm.jsx, whose moving parts carry a `data-m`. No React state changes while it plays.

export const END = 41;
// Three scenes, each from its first second, with the cut hidden behind a short fade
export const SCENES = [["park", 3.5], ["studio", 21], ["shop", 35.2]];
const FADE = 0.4;

// What is said under the picture, from its second to the next one's
export const LINES = [
  [0, ""],
  [3.9, "Prema was kept in a park, behind a fence."],
  [7.2, "Every day was the same, and she was sad."],
  [10.2, "Then she saw a sign: models needed!"],
  [16.6, "So off she went."],
  [21.4, "She did her very best…"],
  [25.4, "…and showed off every feather."],
  [31.2, "“You’re selected!” said the boss."],
  [35.6, "And then the story begins."],
];
export const lineAt = (t) => LINES.reduce((n, [from], i) => (t >= from ? i : n), 0);

const clamp = (n) => Math.min(1, Math.max(0, n));
const mix = (a, b, k) => a + (b - a) * k;
const soft = (k) => k * k * (3 - 2 * k);
// From 0 to 1 between two times, slow-fast-slow
export const between = (t, a, b) => soft(clamp((t - a) / (b - a)));
// A value through [time, value] points, resting wherever two in a row are the same
export function track(t, points) {
  const i = points.findIndex(([at]) => at > t);
  if (i === 0) return points[0][1];
  if (i < 0) return points[points.length - 1][1];
  const [a, from] = points[i - 1], [b, to] = points[i];
  return mix(from, to, between(t, a, b));
}
const n1 = (n) => Math.round(n * 100) / 100;

// ---------- Prema ----------
// Her neck and head as points of the drawing in PeacockDoor.jsx, each with how far it follows the head: 0 for
// her chest, 1 for her head. At rest they give back that drawing exactly.
const NECK = [
  ["M", [190, 368, 0]],
  ["C", [190, 330, 0], [212, 316, 0], [226, 296, 0.12]],
  ["C", [240, 276, 0.35], [228, 252, 0.85], [229, 226, 1]],
  ["C", [230, 203, 1], [244, 190, 1], [262, 190, 1]],
  ["C", [281, 190, 1], [292, 204, 1], [290, 221, 1]],
  ["C", [288, 238, 1], [275, 243, 0.95], [270, 258, 0.75]],
  ["C", [264, 278, 0.35], [281, 304, 0.05], [281, 340, 0]],
  ["C", [281, 384, 0], [254, 408, 0], [228, 408, 0]],
  ["C", [204, 408, 0], [190, 392, 0], [190, 368, 0]],
];
const NAPE = [256, 236]; // what her head turns about

export function neck({ x, y, turn }) {
  const r = (turn * Math.PI) / 180, cos = Math.cos(r), sin = Math.sin(r);
  const at = ([px, py, w]) => {
    const dx = px - NAPE[0], dy = py - NAPE[1];
    return `${n1(mix(px, NAPE[0] + dx * cos - dy * sin + x, w))} ${n1(mix(py, NAPE[1] + dx * sin + dy * cos + y, w))}`;
  };
  return `${NECK.map(([c, ...points]) => c + points.map(at).join(" ")).join("")}Z`;
}

// Every feather: [its angle when the tail is open, its length], back row first
export const TAIL = [
  ...[-88, -72, -56, -40, -24, -8, 8, 24, 40, 56, 72, 88].map((a) => [a, 212]),
  ...[-80, -64, -48, -32, -16, 0, 16, 32, 48, 64, 80].map((a) => [a, 176]),
  ...[-72, -52, -32, -12, 12, 32, 52, 72].map((a) => [a, 138]),
];
// Folded, it trails behind her as a train
export const featherAt = (angle, open) => mix(-105 + angle * 0.07, angle, open);

const SAD = { x: 34, y: 58, turn: 30 };
const PROUD = { x: 0, y: -4, turn: -5 };

// Where she is and how she holds herself. `walk` counts her steps, two to a stride
function prema(t) {
  if (t < SCENES[1][1]) {
    const sad = track(t, [[10, 1], [11, 0]]);
    const sigh = Math.sin(t * 1.5) * 3 * sad;
    const off = track(t, [[17.9, 0], [20.9, 1]]);
    return {
      x: mix(560, 1760, off), y: 778, size: 1.75, open: 0, walk: off * 16,
      // She looks this way and that for a moment before she sees it
      head: { x: SAD.x * sad, y: SAD.y * sad + sigh, turn: SAD.turn * sad + track(t, [[11, 0], [11.4, -8], [16.4, -8], [16.9, 8], [17.3, -6], [17.8, 0]]) },
      lid: 0.52 * sad, hop: Math.abs(Math.sin(between(t, 16.7, 17.5) * Math.PI * 2)) * 34,
    };
  }
  if (t < SCENES[2][1]) {
    const inn = track(t, [[21.2, 0], [23.6, 1]]);
    const bow = track(t, [[23.8, 0], [24.4, 1], [24.9, 0]]);
    const show = between(t, 26.4, 26.8) * (1 - between(t, 30.2, 30.6));
    const joy = Math.max(0, t - 32) < 1.6 ? between(t, 32, 32.2) : 0;
    return {
      x: mix(-260, 590, inn) + Math.sin((t - 26.4) * 1.9) * 46 * show, y: 800, size: 1.78, walk: inn * 12 + (t - 26.4) * 2.2 * show,
      open: track(t, [[24.9, 0], [26.2, 1.05], [26.6, 1]]),
      // The rustle of a peacock's dance, and a slow lean from side to side with it
      rustle: 1.5 * show, lean: Math.sin((t - 26.4) * 1.9) * 7 * show,
      head: { x: 26 * bow, y: 44 * bow + Math.sin((t - 26.4) * 3.8) * 5 * show, turn: 30 * bow + track(t, [[26, 0], [26.6, PROUD.turn]]) },
      hop: Math.abs(Math.sin((t - 32) * Math.PI * 1.9)) * 46 * joy, lid: show * 0.25,
    };
  }
  const inn = track(t, [[35.3, 0], [37.2, 1]]);
  return {
    x: mix(300, 822, inn), y: 806, size: 1.78, walk: inn * 8, open: track(t, [[37.2, 0], [38.5, 1.05], [38.9, 1]]),
    rustle: 0.6 * between(t, 38.5, 39) * (1 - between(t, 39.6, 40.6)), head: { ...PROUD, turn: PROUD.turn * between(t, 37.2, 38) },
  };
}

function paintPrema(q, p, t) {
  const { x, y, size, open, walk, head, lid = 0, hop = 0, rustle = 0, lean = 0 } = p;
  const step = Math.sin(walk * Math.PI);
  const up = hop + Math.abs(step) * 7;
  q("bird").setAttribute("transform", `translate(${n1(x - 236 * size)} ${n1(y - up - 431 * size)}) scale(${size}) rotate(${n1(lean)} 236 431)`);
  q("shade").setAttribute("transform", `translate(${n1(x)} ${y + 6}) scale(${n1(1 - hop / 160)})`);
  const bird = q("bird");
  bird.querySelector(".pd-body").setAttribute("d", neck(head));
  bird.querySelector(".pd-head").setAttribute("transform", `translate(${n1(head.x)} ${n1(head.y)}) rotate(${n1(head.turn)} ${NAPE.join(" ")})`);
  bird.querySelector(".pd-crest").setAttribute("transform", `rotate(${n1(Math.sin(t * 2.6) * 3 - step * 4)} 258 192)`);
  bird.querySelectorAll(".pd-leg").forEach((leg, i) => leg.setAttribute("transform", `rotate(${n1(step * (i ? -24 : 24))} ${i ? 246 : 226} 404)`));
  bird.querySelectorAll("[data-testid=feather]").forEach((f, i) => {
    const [a] = TAIL[i];
    f.setAttribute("transform", `translate(214 338) rotate(${n1(featherAt(a, open) + Math.sin(t * 34 + i * 1.7) * rustle + Math.sin(t * 1.6) * (1 - open))})`);
  });
  // A blink now and then, on top of a sad or a proud eyelid
  const blink = t % 3.7 < 0.16 ? 1 : lid;
  q("lid").setAttribute("transform", `translate(0 ${n1(mix(-17, 0, blink))})`);
}

// ---------- what is round her ----------
const show = (el, much) => {
  el.setAttribute("opacity", n1(much));
  el.setAttribute("visibility", much > 0.004 ? "visible" : "hidden");
};

export const FLASHES = [26.9, 28, 29.1, 30.1];
export const PETALS = Array.from({ length: 26 }, (_, i) => ({ x: (i * 397) % 1600, wait: (i * 0.61) % 5, fall: 130 + ((i * 53) % 90), size: 0.8 + (i % 4) * 0.2 }));

// The gate swings from across the end of her pen to wide open, hinged at its far post
export const gate = (open) => {
  const x = mix(960, 1072, open), y = mix(0, -52, open);
  const bar = (k) => `M${n1(mix(896, x, k))} ${n1(mix(556, 640 + y, k))}V${n1(mix(724, 800 + y, k))}`;
  return `M896 556L${n1(x)} ${n1(640 + y)}M896 724L${n1(x)} ${n1(800 + y)}${[0.02, 0.26, 0.5, 0.74, 1].map(bar).join("")}`;
};

function paintPark(q, t) {
  // Closer and closer to the sign, long enough to read it, then back again
  const near = track(t, [[11, 0], [12.4, 1], [16.1, 1], [17.1, 0]]);
  const zoom = mix(1, 2.35, near);
  q("lens").setAttribute("transform", `translate(${n1(mix(0, 800 - 1262 * 2.35, near))} ${n1(mix(0, 450 - 436 * 2.35, near))}) scale(${n1(zoom)})`);
  show(q("grey"), track(t, [[10, 0.42], [12, 0]]));
  show(q("sun"), track(t, [[10, 0], [12, 1]]));
  show(q("bang"), track(t, [[10.2, 0], [10.5, 1], [11.6, 1], [12, 0]]));
  q("gate").setAttribute("d", gate(between(t, 17.1, 18)));
  // One tear at a time, from the corner of her eye to the grass
  const tear = ((t - 5) % 2.6) / 1.5;
  show(q("tear"), t > 5 && t < 10 && tear < 1 ? 1 - between(tear, 0.8, 1) : 0);
  q("tear").setAttribute("transform", `translate(684 ${n1(mix(515, 760, clamp(tear) ** 2))})`);
  q("park-front").querySelectorAll("[data-leaf]").forEach((leaf, i) => {
    const k = (t / 9 + i * 0.37) % 1;
    leaf.setAttribute("transform", `translate(${n1(mix(1250 - i * 260, 700 - i * 260, k) + Math.sin(k * 14 + i) * 34)} ${n1(mix(-40, 830, k))}) rotate(${n1(k * 540 + i * 80)})`);
  });
}

function paintStudio(q, t) {
  const flash = Math.max(0, ...FLASHES.map((at) => (t >= at ? 1 - clamp((t - at) / 0.45) : 0)));
  show(q("burst"), flash);
  show(q("glare"), flash * 0.3);
  const yes = between(t, 30.8, 31.3);
  q("boss").setAttribute("transform", `translate(0 ${n1(mix(26, -14, yes) + Math.sin(t * 2) * 1.5)})`);
  q("brows").setAttribute("transform", `translate(0 ${n1(-9 * between(t, 25.6, 26.4))})`);
  show(q("stern"), 1 - between(t, 27, 27.3));
  show(q("smile"), between(t, 27, 27.3));
  show(q("clipboard"), 1 - yes);
  show(q("thumb"), yes);
  const said = between(t, 31.1, 31.5);
  show(q("said"), said);
  q("said").setAttribute("transform", `translate(1330 300) scale(${n1(mix(0.6, 1 + 0.05 * Math.sin(said * Math.PI), said))}) translate(-1330 -300)`);
}

function paintPetals(q, t) {
  const since = t >= SCENES[2][1] ? t - 37 : t - 31.4;
  const on = since > 0;
  show(q("petals"), on ? 1 : 0);
  if (!on) return;
  [...q("petals").children].forEach((el, i) => {
    const p = PETALS[i];
    const y = since * p.fall - p.wait * 150 - 30;
    el.setAttribute("transform", `translate(${n1(p.x + Math.sin(since * 1.7 + i) * 30)} ${n1(y)}) rotate(${n1(since * 90 + i * 40)}) scale(${p.size})`);
  });
}

export function paint(film, t) {
  const q = (name) => film.querySelector(`[data-m="${name}"]`);
  const at = SCENES.reduce((n, [, from], i) => (t >= from ? i : n), 0);
  SCENES.forEach(([name], i) => [name, `${name}-front`].forEach((part) => show(q(part), i === at ? 1 : 0)));
  paintPrema(q, prema(t), t);
  q("lens").setAttribute("transform", "scale(1)");
  if (at === 0) paintPark(q, t);
  if (at === 1) paintStudio(q, t);
  if (at === 2) {
    const open = between(t, 35.4, 36.8);
    q("door-left").setAttribute("transform", `translate(560 0) scale(${n1(mix(1, 0.14, open))} 1) translate(-560 0)`);
    q("door-right").setAttribute("transform", `translate(1040 0) scale(${n1(mix(1, 0.14, open))} 1) translate(-1040 0)`);
    show(q("begins"), between(t, 38, 39));
  }
  paintPetals(q, t);
  // The title, and the fade over each cut
  show(q("title"), 1 - between(t, SCENES[0][1] - 0.3, SCENES[0][1] + 0.3));
  q("title-fan").querySelectorAll("[data-testid=feather]").forEach((f, i) => f.setAttribute("transform", `translate(800 700) scale(2.1) rotate(${n1(mix(0, TAIL[i][0], between(t, 0.1, 1.7)))})`));
  show(q("title-words"), between(t, 0.7, 1.5));
  const cut = Math.min(...SCENES.slice(1).map(([, from]) => Math.abs(t - from)));
  show(q("cut"), 1 - clamp((cut - 0.06) / FADE));
}
