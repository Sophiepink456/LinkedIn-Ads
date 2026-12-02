// Renders the advert locally with satori + resvg, using the SAME element tree
// lib/ad-layout.js hands to next/og in production. Lets a change be diffed
// against the Figma frames before it goes anywhere near a consultant's inbox.
//
//   npm install --no-save satori@0.10.13 @resvg/resvg-js@2.6.2 pngjs@7.0.0
//   node scripts/render-local.mjs <outputDir> [jsonFile]
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { buildAd, CANVAS_W, CANVAS_H, FONT_DISPLAY, FONT_META, FONT_SMALL, FONT_WEIGHT, INK, PAPER } from "../lib/ad-layout.js";
import { BACKGROUNDS } from "../lib/config.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dataUri = (p, mime = "image/png") =>
  `data:${mime};base64,${readFileSync(resolve(root, p)).toString("base64")}`;

const fonts = [
  { name: FONT_DISPLAY, data: readFileSync(resolve(root, "app/fonts/GSF-display.ttf")), weight: FONT_WEIGHT, style: "normal" },
  { name: FONT_META, data: readFileSync(resolve(root, "app/fonts/GSF-meta.ttf")), weight: FONT_WEIGHT, style: "normal" },
  { name: FONT_SMALL, data: readFileSync(resolve(root, "app/fonts/GSF-small.ttf")), weight: FONT_WEIGHT, style: "normal" },
];

const logoLight = dataUri("public/frames/logo-light.png");
const logoDark = dataUri("public/frames/logo-dark.png");
const linkIcon = dataUri("public/frames/link-dot.png");
const bg = Object.fromEntries(BACKGROUNDS.map((b) => [b.file, dataUri("public/bg/" + b.file)]));

// Defaults reproduce the four Figma frames exactly.
const DEFAULT_JOBS = [
  { bg: 0, division: "Maintenance", title: "Multi-Skilled Maintenance Engineer", meta: "£50,000 -£55,000 | Sheffield | Contract" },
  { bg: 1, division: "Technology & Transformation", title: "Head of IT", meta: "£50,000 -£55,000 | Sheffield | Contract" },
  { bg: 2, division: "Senior Finance", title: "Interim M&A Project Lead", meta: "£90,000 -£95,000 | Sheffield" },
  { bg: 3, division: "Business Support", title: "Transport Administrator", meta: "£30,000 -£35,000 | Barnsley" },
];

const [outDir, jsonFile] = process.argv.slice(2);
if (!outDir) { console.error("usage: node scripts/render-local.mjs <outputDir> [jsonFile]"); process.exit(1); }
const jobs = jsonFile ? JSON.parse(readFileSync(jsonFile, "utf8")) : DEFAULT_JOBS;

for (let i = 0; i < jobs.length; i++) {
  const j = jobs[i];
  const variant = BACKGROUNDS[(j.bg ?? i) % BACKGROUNDS.length];
  const ink = variant.ink === "dark" ? INK : PAPER;
  const svg = await satori(
    buildAd({
      background: bg[variant.file],
      ink,
      logo: ink === INK ? logoDark : logoLight,
      linkIcon,
      division: j.division,
      title: j.title,
      meta: j.meta,
    }),
    { width: CANVAS_W, height: CANVAS_H, fonts }
  );
  const png = new Resvg(svg, { fitTo: { mode: "width", value: CANVAS_W } }).render().asPng();
  const name = (j.name || String(i + 1).padStart(2, "0")) + ".png";
  writeFileSync(resolve(outDir, name), png);
  console.log(name, variant.file, "|", j.title);
}
