import * as C from "./core.js";
import cloth from "./cloth.js";
import wear from "./wear.js";
import craft1 from "./craft1.js";
import craft2 from "./craft2.js";
import craft3 from "./craft3.js";
const ALL = { ...cloth, ...wear, ...craft1, ...craft2, ...craft3 };
window.codes = Object.keys(ALL);
window.go = async (k, n, px) => {
  const t = performance.now();
  const s = ALL[k]();
  const a = performance.now();
  const u = await C.shoot(s, n, px);
  return [u, Math.round(a - t), Math.round(performance.now() - a)];
};
