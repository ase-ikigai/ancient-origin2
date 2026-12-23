import { build } from "esbuild";
import puppeteer from "puppeteer-core";
import fs from "node:fs";
export async function studio(entry) {
  const r = await build({ entryPoints: [entry], bundle: true, write: false, format: "iife" });
  const b = await puppeteer.launch({
    executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true,
    protocolTimeout: 900000,
    args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"],
  });
  const p = await b.newPage();
  p.on("console", (m) => console.log("  >", m.text().slice(0, 600)));
  p.on("pageerror", (e) => console.log("  !", String(e.stack || e).slice(0, 600)));
  await p.setContent("<body></body>");
  await p.addScriptTag({ content: r.outputFiles[0].text });
  return { b, p };
}
export const save = (f, url) => fs.writeFileSync(f, Buffer.from(url.split(",")[1], "base64"));
