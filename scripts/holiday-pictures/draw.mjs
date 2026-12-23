// node draw.mjs [scene...]: draws the holiday banners' pictures into frontend/public/holiday, 1600 x 800.
// It borrows the tools of ../hot-pictures (run npm install there first), and needs Google Chrome.
import { createRequire } from "node:module";
import path from "node:path";
const here = import.meta.dirname, site = path.join(here, "../../frontend");
const tools = createRequire(path.join(here, "../hot-pictures/"));
const { buildSync } = tools("esbuild"), puppeteer = tools("puppeteer-core");
const want = process.argv.slice(2).length ? process.argv.slice(2) : ["sleigh", "tree", "gifts", "newyear", "chai"];

const { outputFiles } = buildSync({
  stdin: { contents: `import { createRoot } from "react-dom/client"; import { flushSync } from "react-dom"; import { Scene } from "./scenes.jsx";
    window.draw = (name) => flushSync(() => createRoot(document.body.appendChild(Object.assign(document.createElement("div"), { id: name }))).render(<Scene name={name} />));`, resolveDir: here, loader: "jsx" },
  bundle: true, write: false, jsx: "automatic", nodePaths: [path.join(site, "node_modules")], alias: { "@": path.join(site, "src") }, define: { "process.env.NODE_ENV": '"production"' },
});
const b = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
for (const name of want) {
  const p = await b.newPage();
  p.on("pageerror", (e) => console.log(name, e.message));
  await p.setViewport({ width: 1600, height: 800 });
  await p.setContent("<body style='margin:0'>");
  await p.addScriptTag({ content: outputFiles[0].text });
  await p.evaluate((n) => window.draw(n), name);
  await p.screenshot({ path: path.join(site, `public/holiday/${name}.webp`), type: "webp", quality: 86 });
  await p.close();
}
b.process().kill("SIGKILL"); process.exit(0); // closing it politely can hang
