// Renders every title in scripts/titles.json and checks that the number of
// lines the layout MEASURED is the number that actually got drawn, and that the
// title never climbs into the division pill. This is the regression test for
// the 12 November fault, where a title measured as two lines and rendered as
// three, putting the third line on top of the salary.
//
//   npm install --no-save satori@0.10.13 @resvg/resvg-js@2.6.2 pngjs@7.0.0
//   node scripts/check-titles.mjs <outputDir>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { PNG } from "pngjs";
import { buildAd, CANVAS_W, CANVAS_H, FONT_DISPLAY, FONT_META, FONT_SMALL, FONT_WEIGHT, PAPER, titleLayout } from "../lib/ad-layout.js";

const root = "/home/claude/linkedin-ads";
const out = process.argv[2];
mkdirSync(out, { recursive: true });
const uri = (p) => "data:image/png;base64," + readFileSync(root + p).toString("base64");
const fonts = [
  { name: FONT_DISPLAY, data: readFileSync(root + "/app/fonts/GSF-display.ttf"), weight: FONT_WEIGHT, style: "normal" },
  { name: FONT_META, data: readFileSync(root + "/app/fonts/GSF-meta.ttf"), weight: FONT_WEIGHT, style: "normal" },
  { name: FONT_SMALL, data: readFileSync(root + "/app/fonts/GSF-small.ttf"), weight: FONT_WEIGHT, style: "normal" },
];
// Rendered on plain black so the title ink is the only light thing on the
// canvas and the line count can be read straight off the pixels.
const titles = JSON.parse(readFileSync(root + "/scripts/titles.json", "utf8"));
let bad = 0;

for (const title of titles) {
  const { size, lines } = titleLayout(title);
  const tree = buildAd({
    background: uri("/public/bg/bg-01.png"), ink: PAPER,
    logo: uri("/public/frames/logo-light.png"), linkIcon: uri("/public/frames/link-dot.png"),
    division: "", title, meta: "",
  });
  const svg = await satori(tree, { width: CANVAS_W, height: CANVAS_H, fonts });
  const png = new Resvg(svg, { fitTo: { mode: "width", value: CANVAS_W } }).render().asPng();
  const img = PNG.sync.read(png);
  // Count bands of light rows in the title column.
  let rows = [];
  for (let y = 100; y < 900; y++) {
    let n = 0;
    for (let x = 100; x < 1000; x++) {
      const i = (img.width * y + x) << 2;
      if (img.data[i] > 200 && img.data[i + 1] > 200 && img.data[i + 2] > 200) n++;
    }
    rows.push(n > 3);
  }
  let drawn = 0, inBand = false, firstTop = null, lastBottom = null;
  rows.forEach((on, i) => {
    if (on && !inBand) { drawn++; inBand = true; if (firstTop === null) firstTop = 100 + i; }
    if (!on && inBand) { inBand = false; lastBottom = 100 + i - 1; }
  });
  const ok = drawn === lines && firstTop >= 174;
  if (!ok) bad++;
  console.log(
    (ok ? "ok  " : "FAIL") +
    "  " + String(size).padStart(3) + "px  measured " + lines + "  drawn " + drawn +
    "  ink top " + String(firstTop).padStart(3) + "  bottom " + String(lastBottom).padStart(3) +
    "   " + title
  );
  if (!ok) writeFileSync(out + "/FAIL-" + title.replace(/[^a-z0-9]+/gi, "-") + ".png", png);
}
console.log(bad ? "\n" + bad + " title(s) disagree with the measurement" : "\nall titles render the number of lines they measured, clear of the pill");
