import React from "react";

// ---------------------------------------------------------------------------
// The advert layout, as one element tree.
//
// Lives here rather than inside the route so it can be rendered two ways: the
// route hands it to next/og in production, and the local satori harness hands
// the identical tree to satori to diff against the Figma frames. Duplicating
// the markup in a test is what lets a layout drift from the design unnoticed.
//
// Every number is taken from Brand System > "Automated Ads" (file
// dQpO0rDkzxM9bmGr0aDWqR, node 724:49, frames 724:50 / 724:63 / 724:76 /
// 724:89), read out of the file itself rather than measured off a screenshot:
//
//   Background       0,   0  1080 x 1350   full bleed, 1 of 4
//   Pill           100, 100   h 74         the division
//   Title          100,   ?   w 880        125px, BOTTOM-anchored at 826
//   Salary line    100, 856   w 880        35px
//   Footer         centred, bottom 100     logo 390x81, 195px, the link group
//
// This replaced the earlier design, which put a photograph across the top 647px
// with a textured panel beneath it. The photograph library and the three panel
// textures went with it.
// ---------------------------------------------------------------------------

export const CANVAS_W = 1080;
export const CANVAS_H = 1350;

export const LIME = "#BAE400";
export const INK = "#161616";
export const PAPER = "#ffffff";

// ---- Type ------------------------------------------------------------------
// Google Sans Flex, Medium (500) throughout — not bold. The brand file sets
// GRAD 0, ROND 0, wdth 100 on every text layer, which are the font's defaults.
//
// It also carries an OPTICAL SIZE axis, which Figma drives from the font size
// automatically. That is not cosmetic: instanced at the font's default opsz of
// 18, the title renders ~6% wider than the brand file and loses a line break.
// So the font ships as three instances cut at the sizes actually used, and each
// piece of text asks for its own.
export const FONT_DISPLAY = "GSF Display";   // opsz 125 — the title
export const FONT_META = "GSF Meta";         // opsz  35 — the salary line
export const FONT_SMALL = "GSF Small";       // opsz  25 — the pill and the URL
export const FONT_WEIGHT = 500;

const CONTENT_X = 100, CONTENT_W = 880;

// The pill now sits at the top of the canvas. In the previous design it
// straddled the edge of the photograph at y 610.
const PILL_Y = 100, PILL_H = 74, PILL_PAD_X = 30, PILL_RADIUS = 40;
const PILL_SIZE = 25, PILL_LH = 1.25;

// ---- Where the title sits --------------------------------------------------
// In Figma the title is a fixed 301px box at y 525 with justify-end, so it is
// pinned by its BOTTOM edge at 826 and grows upward as it gets longer. The
// salary line does not move with it: the box is a fixed height, so the salary
// stays at 856 whatever the title does.
//
// That is the opposite of the old design, where the title started at a fixed
// 735 and grew DOWN into the salary line. Growing upward is the safer
// behaviour: the thing it can collide with is the pill, which is 652px away.
const TITLE_BOTTOM = 826;
const TITLE_BASE = 125;
const TITLE_LH = 1.2;
// Satori starts a line's capitals 0.288em below the top of the line box;
// Figma starts them 0.216em below. Measured, not guessed: rendered at 62, 82,
// 125 and 250px, satori's offset held at 0.288em throughout, so the difference
// scales with the type and belongs here as an em value rather than a fudge in
// pixels. Without it every title sits 8px low at 125px.
const TITLE_INK_FIX = 0.064;
// How high the title may climb. The pill's bottom edge is at 174, so this
// leaves 26px of clearance at the very worst case.
const TITLE_TOP_LIMIT = 200;
// The title is one text run in Figma, so words are separated by the font's own
// space advance at opsz 125, not an invented margin.
const WORD_GAP = 0.191;

const META_Y = 856, META_SIZE = 35, META_LH = 1.25;

// ---- The footer ------------------------------------------------------------
// Figma centres the whole row (logo, a 195px gap, then the link group) and pins
// it 100px off the bottom. The row is 81px tall, so it starts at 1169, and
// these are the positions that falls on. They are identical to the previous
// design's: that row was already this same centred group, with the numbers
// baked in rather than derived. Keeping them baked in avoids having to measure
// the width of the web address at render time to re-centre it.
const LOGO_X = 112, LOGO_Y = 1169, LOGO_W = 390, LOGO_H = 81;
const ICON_X = 697, ICON_Y = 1194, ICON_W = 30, ICON_H = 30.5;
const URL_X = 737, URL_SIZE = 25, URL_TRACK = -1.25;
const SITE_URL = "www.elevationrg.com";

// ---- Measuring the title ---------------------------------------------------
// Google Sans Flex Medium at opsz 125, advance widths in em, read straight out
// of the font file (scripts/font-widths.py regenerates this).
//
// This replaces an average-character-width guess. That guess assumed a word
// could break anywhere, so "Multi-Skilled Maintenance Engineer" measured as
// two lines and rendered as three, and on 12 November a live advert had its
// third line sitting on the salary.
const GLYPH_W = [
  [0.191, " "],
  [0.192, "'"],
  [0.194, "l"],
  [0.216, "i"],
  [0.22, "j"],
  [0.226, "I"],
  [0.239, ",.:;’"],
  [0.259, "!"],
  [0.263, "|"],
  [0.286, "-"],
  [0.315, "f"],
  [0.322, "t"],
  [0.329, "()"],
  [0.334, "/"],
  [0.335, "\\"],
  [0.337, "r"],
  [0.344, "\""],
  [0.346, "[]"],
  [0.362, "{}"],
  [0.382, "`"],
  [0.384, "1"],
  [0.419, "*"],
  [0.446, "z"],
  [0.447, "s"],
  [0.462, "^"],
  [0.475, "7"],
  [0.477, "L_–"],
  [0.481, "x"],
  [0.488, "v"],
  [0.489, "Fy"],
  [0.494, "?"],
  [0.499, "k"],
  [0.507, "EJ"],
  [0.511, "T"],
  [0.518, "aàáä"],
  [0.526, "cç"],
  [0.529, "3"],
  [0.531, "2"],
  [0.539, "euèéü"],
  [0.542, "£"],
  [0.543, "hnñ"],
  [0.546, "S"],
  [0.552, "69"],
  [0.554, "Z"],
  [0.556, "5"],
  [0.557, "4"],
  [0.559, "+<=>~"],
  [0.561, "P"],
  [0.574, "g"],
  [0.575, "bdpq"],
  [0.578, "8"],
  [0.579, "oö"],
  [0.581, "R"],
  [0.585, "B"],
  [0.6, "0"],
  [0.604, "$"],
  [0.612, "K"],
  [0.62, "VY"],
  [0.625, "&"],
  [0.629, "X"],
  [0.637, "#"],
  [0.644, "U"],
  [0.656, "A"],
  [0.67, "N"],
  [0.671, "DH"],
  [0.69, "C"],
  [0.763, "G—"],
  [0.768, "w"],
  [0.787, "OQ"],
  [0.827, "%"],
  [0.854, "M"],
  [0.86, "@"],
  [0.873, "m"],
  [0.959, "W"],
];

const CHAR_W = {};
for (const [w, chars] of GLYPH_W) {
  for (const c of chars) CHAR_W[c] = w;
}
const FALLBACK_W = 0.62;   // an unmapped glyph is assumed wide, never narrow

const TITLE_STEPS = [TITLE_BASE, 108, 94, 82, 72, 62];

function wordWidth(word, size) {
  let w = 0;
  for (const c of word) w += (CHAR_W[c] === undefined ? FALLBACK_W : CHAR_W[c]) * size;
  return w;
}

function lineCountAt(words, size, withDot) {
  const gap = WORD_GAP * size;
  let lines = 1;
  let used = 0;
  for (let i = 0; i < words.length; i++) {
    // The last word carries the brand's full stop.
    const last = i === words.length - 1;
    const w = wordWidth(last && withDot ? words[i] + "." : words[i], size);
    if (used && used + gap + w > CONTENT_W) { lines++; used = w; }
    else { used += (used ? gap : 0) + w; }
  }
  return lines;
}

// ---- Breaking the title by hand --------------------------------------------
// The title wraps on its own at 880px, which gave "Head of Supply / Chain." —
// correct, and not how anyone would set it. A title may therefore carry
// explicit break points and the wording decides its own lines:
//
//   Head of // Supply Chain      ->   Head of
//                                     Supply Chain.
//
// Either "//" or a real newline works, so the form can take a typed marker and
// a URL can pass %0A. Each piece still wraps on its own if it is too long for
// the box, so a hand-break can improve a title but cannot break the layout.
export function titleSegments(title) {
  return String(title == null ? "" : title)
    .split(/\s*\/\/\s*|\s*[\r\n]+\s*/)
    .map((s) => s.trim().split(/\s+/).filter(Boolean))
    .filter((seg) => seg.length);
}

// The largest size at which the title, growing upward from 826, still clears
// the pill.
export function titleLayout(title) {
  let segments = titleSegments(title);
  if (!segments.length) segments = [["Job", "Title"]];
  const countAt = (size) => segments.reduce(
    (n, seg, i) => n + lineCountAt(seg, size, i === segments.length - 1), 0);
  for (const size of TITLE_STEPS) {
    const lines = countAt(size);
    if (TITLE_BOTTOM - lines * TITLE_LH * size >= TITLE_TOP_LIMIT) {
      return { size, lines, segments };
    }
  }
  const size = TITLE_STEPS[TITLE_STEPS.length - 1];
  return { size, lines: countAt(size), segments };
}

export function titleSizeFor(title) {
  return titleLayout(title).size;
}

const h = React.createElement;

export function buildAd({ background, logo, linkIcon, ink, division, title, meta }) {
  const { size: titleSize, lines, segments } = titleLayout(title);
  const titleH = lines * TITLE_LH * titleSize;
  const titleLine = TITLE_LH * titleSize;
  // Pinned by its bottom edge, exactly as the Figma box's justify-end does,
  // less the ink correction above.
  const titleY = TITLE_BOTTOM - titleH - TITLE_INK_FIX * titleSize;
  const textColour = ink || PAPER;

  const children = [
    // One full-bleed image. Figma rounds the frame by 5px, which is ignored
    // here: the export is an opaque rectangle and a rounded corner would only
    // show as white notches once LinkedIn draws it on a white card.
    h("img", {
      key: "bg", src: background, width: CANVAS_W, height: CANVAS_H,
      style: { position: "absolute", top: 0, left: 0, width: CANVAS_W + "px",
        height: CANVAS_H + "px", objectFit: "cover" },
    }),
  ];

  // The division pill. Width grows with the wording — "Technology &
  // Transformation" needs far more room than "Sales" — so only the height and
  // the padding are fixed.
  if (division) {
    children.push(h("div", {
      key: "pill",
      style: {
        position: "absolute", left: CONTENT_X + "px", top: PILL_Y + "px",
        height: PILL_H + "px", display: "flex", alignItems: "center",
        padding: "0 " + PILL_PAD_X + "px", backgroundColor: LIME,
        borderRadius: PILL_RADIUS + "px",
      },
    }, h("div", {
      style: { display: "flex", color: INK, fontFamily: FONT_SMALL,
        fontSize: PILL_SIZE + "px", fontWeight: FONT_WEIGHT, lineHeight: PILL_LH },
    }, String(division).toUpperCase())));
  }

  // The job title, with the brand's full stop in lime after the last word.
  children.push(h("div", {
    key: "title",
    style: {
      position: "absolute", left: CONTENT_X + "px", top: titleY + "px",
      // Each word carries a trailing margin, and satori counts that margin
      // against the line even when the word ends it — so a title that measures
      // exactly 880px wraps anyway. Figma, laying the title out as one text
      // run, drops the trailing space at a line end. Widening the box by
      // exactly one word gap restores that: the text still breaks at 880, and
      // a margin hanging past the edge draws nothing.
      width: (CONTENT_W + WORD_GAP * titleSize) + "px",
      // A COLUMN of wrapping rows, one per hand-broken piece of the title. A
      // single wrapping box cannot be told where to break; a row each can, and
      // each row still wraps on its own if its piece is too long for the box.
      display: "flex", flexDirection: "column",
      alignItems: "flex-start", color: textColour, fontFamily: FONT_DISPLAY,
      fontSize: titleSize + "px", fontWeight: FONT_WEIGHT,
      // In pixels, not the unitless 1.2: given a bare number satori adds the
      // font's own line gap on top, which came out as a 157px pitch instead of
      // 150 and walked the third line 20px down the canvas.
      lineHeight: (TITLE_LH * titleSize) + "px",
    },
  }, segments.map((segment, si) => {
    const segWords = segment.slice();
    const lastWord = segWords.pop();
    const isLastSegment = si === segments.length - 1;
    return h("div", {
      key: "row" + si,
      style: {
        display: "flex", flexWrap: "wrap", alignItems: "flex-start",
        width: (CONTENT_W + WORD_GAP * titleSize) + "px",
      },
    }, [
      // Each word needs an EXPLICIT height. The lines here come from flex-wrap,
      // not from text wrapping, so the row pitch is the tallest item in the row
      // — and satori sizes a bare text span by the font's ascent plus descent,
      // not by line-height. That gave a 157px pitch against the brand file's
      // 150px, and walked the third line 20px down the canvas.
      ...segWords.map((w, i) => h("span", {
        key: "w" + i,
        style: { height: titleLine + "px", marginRight: WORD_GAP + "em" },
      }, w)),
      // The last word carries the same trailing margin as the others, so that
      // every line ends with one and the widened box above compensates exactly.
      h("span", {
        key: "last",
        style: { display: "flex", height: titleLine + "px", marginRight: WORD_GAP + "em" },
      }, isLastSegment
        ? [lastWord, h("span", { key: "dot", style: { color: LIME } }, ".")]
        : [lastWord]),
    ]);
  })));

  // salary | contract type | location. Fixed position: the Figma title box is
  // a fixed height, so this does not move when the title grows.
  if (meta) {
    children.push(h("div", {
      key: "meta",
      style: {
        position: "absolute", left: CONTENT_X + "px", top: META_Y + "px",
        width: CONTENT_W + "px", height: (META_SIZE * META_LH) + "px",
        display: "flex", alignItems: "center", color: textColour,
        fontFamily: FONT_META, fontSize: META_SIZE + "px", fontWeight: FONT_WEIGHT,
      },
    }, meta));
  }

  // Logo, link icon and web address. Assembled from the vector assets rather
  // than one flat export: exporting the footer as a single image gave a picture
  // with a white background baked in, which hid the white wordmark completely.
  // The logo comes in two cuts — a white wordmark and a #161616 one — because
  // one of the four backgrounds is light. The lime link dot suits both.
  children.push(h("img", {
    key: "logo", src: logo, width: LOGO_W, height: LOGO_H,
    style: { position: "absolute", left: LOGO_X + "px", top: LOGO_Y + "px",
      width: LOGO_W + "px", height: LOGO_H + "px" },
  }));
  children.push(h("img", {
    key: "icon", src: linkIcon, width: ICON_W, height: ICON_H,
    style: { position: "absolute", left: ICON_X + "px", top: ICON_Y + "px",
      width: ICON_W + "px", height: ICON_H + "px" },
  }));
  children.push(h("div", {
    key: "url",
    style: { position: "absolute", left: URL_X + "px", top: ICON_Y + "px",
      height: ICON_H + "px", display: "flex", alignItems: "center",
      color: textColour, fontFamily: FONT_SMALL, fontSize: URL_SIZE + "px",
      fontWeight: FONT_WEIGHT, letterSpacing: URL_TRACK + "px" },
  }, SITE_URL));

  return h("div", {
    style: {
      position: "relative", width: CANVAS_W + "px", height: CANVAS_H + "px",
      display: "flex", backgroundColor: INK, fontFamily: FONT_DISPLAY,
    },
  }, children);
}
