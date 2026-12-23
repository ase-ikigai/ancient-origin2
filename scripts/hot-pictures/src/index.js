import * as C from "./core.js";
import cloth from "./cloth.js";
import wear from "./wear.js";
import craft1 from "./craft1.js";
import craft2 from "./craft2.js";
import craft3 from "./craft3.js";
import godawan from "./godawan.js";
import kinds from "./kinds.js";
import pieces from "./pieces.js";
import gaps from "./gaps.js";
const ALL = { ...cloth, ...wear, ...craft1, ...craft2, ...craft3, ...godawan, ...kinds, ...pieces, ...gaps };
window.codes = Object.keys(ALL);
// Those that reached an edge of their picture, and how much more room each is given
const ROOM = { H09: 1.3, H11: 1.24, H16: 1.12, H20: 1.12, H22: 1.1, H29: 1.2, H30: 1.2, N20: 1.08, N26: 1.12, N27: 1.12, N28: 1.12, N29: 1.12, N30: 1.12, N35: 1.36, N42: 1.1 };
window.go = async (k, n, px) => {
  const t = performance.now();
  const s = ALL[k]();
  if (ROOM[k]) {
    s.cam.fov *= ROOM[k];
    s.cam.updateProjectionMatrix();
  }
  const a = performance.now();
  const u = await C.shoot(s, n, px);
  return [u, Math.round(a - t), Math.round(performance.now() - a)];
};
// The same picture small, for the menu
window.small = async (u, px) => {
  const im = new Image();
  im.src = u;
  await im.decode();
  const [c, g] = C.canvas(px);
  g.imageSmoothingQuality = "high";
  g.drawImage(im, 0, 0, px, px);
  return c.toDataURL("image/webp", 0.82);
};
