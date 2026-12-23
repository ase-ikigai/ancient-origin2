// node draft.mjs <name> <samples> <px> <code...|prefix*>: draws the pieces, then one sheet of them all to
// look over, out/<name>.png. A name of "-" makes no sheet. At 700 px and over each piece is saved for the shop.
import { studio, save } from "./run.mjs";
import fs from "node:fs";
process.chdir(import.meta.dirname);
const SHOP = "../../frontend/public/hot";
fs.mkdirSync("out", { recursive: true });
const [name, n, px, ...want] = process.argv.slice(2);
const { b, p } = await studio("src/index.js");
const all = await p.evaluate(() => window.codes);
const list = want.length ? all.filter((c) => want.some((w) => (w.endsWith("*") ? c.startsWith(w.slice(0, -1)) : c === w))) : all;
const urls = [];
for (const c of list) {
  try {
    const [u, build, shoot] = await p.evaluate((c, n, px) => window.go(c, n, px), c, +n, +px);
    urls.push([c, u]);
    if (+px >= 700) save(`${SHOP}/${c}.webp`, u);
    console.log(c, build, shoot, Math.round((u.length * 0.75) / 1024) + "K");
  } catch (e) {
    console.log(c, "FAILED", String(e).slice(0, 300));
    if (name === "-") process.exit(1);
  }
}
if (name !== "-") {
  const q = await b.newPage();
  const cols = Math.min(4, Math.ceil(Math.sqrt(urls.length))),
    sz = Math.min(+px, 460);
  await q.setViewport({ width: cols * sz, height: Math.ceil(urls.length / cols) * sz });
  await q.setContent(
    `<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${sz}px)">${urls.map(([c, u]) => `<div style="position:relative;height:${sz}px"><img src="${u}" width=${sz} height=${sz}><b style="position:absolute;left:4px;top:2px;font:14px sans-serif;background:#fff">${c}</b></div>`).join("")}`,
  );
  await q.screenshot({ path: `out/${name}.png` });
}
b.process().kill("SIGKILL"); process.exit(0); // closing it politely can hang
