# Elevation Ad Generator

A small Next.js app that renders on-brand vacancy adverts (1080×1350 PNG) and a
few endpoints for working out why one did or did not go out.

It has two faces, both using the **same renderer**, so a hand-made advert and an
automated one are identical:

- **A form** (the home page) for making one by hand, plus a "why hasn't this job
  come through?" lookup.
- **An API** (`/api/og`) that returns the finished PNG from a URL.

## How an advert actually reaches a consultant

1. A consultant sets **"Publish On My Website?" to Yes** on a vacancy in
   **TrackerRMS**. That toggle is Elevation's own step for putting a job on the
   company website, so it marks the moment the job goes live.
2. Tracker fires a webhook at **`/api/tracker-hook`**.
3. That route fetches the job live from Tracker, decides whether it should
   produce an advert at all, checks it has not already been sent, and forwards
   the job plus two image URLs to a **Zapier** webhook.
4. Zapier emails the images to the consultant and their desk, from Gmail.

`/api/og` only draws a picture. Everything about *who gets it* and *whether it
is a repeat* is decided in `app/api/tracker-hook/route.js` and `lib/config.js`.

---

## The design

Every number comes from Brand System > **"Automated Ads"**
(Figma file `dQpO0rDkzxM9bmGr0aDWqR`, node `724:49`), read out of the file
rather than measured off a screenshot:

| Element       | Position                                          |
|---------------|---------------------------------------------------|
| Background    | full bleed 1080×1350, one of four                 |
| Division pill | 100, 100 · height 74 · lime, black text           |
| Title         | left 100, width 880 · 125px · **bottom-pinned at 826**, grows upward |
| Salary line   | 100, 856 · 35px                                   |
| Footer        | centred, 100px off the bottom · logo 390×81       |

The title growing *upward* matters: the thing above it is the pill, 652px away,
so a long title has room. The previous design grew downward into the salary
line, and on 12 November a live advert had its third line sitting on the salary.

Titles are measured word by word against a real glyph-width table before
rendering, and step down through 125 → 108 → 94 → 82 → 72 → 62px until they
clear the pill. `scripts/check-titles.mjs` proves the measurement matches what
actually renders.

### Assets

| What | Where | Regenerate with |
|------|-------|-----------------|
| Four backgrounds | `public/bg/bg-0*.png` | export nodes 724:51 / 64 / 77 / 90 flat at 1080×1350, **then `python3 scripts/square-corners.py public/bg/*.png`** |
| Logo, two cuts | `public/frames/logo-light.png` (white), `logo-dark.png` (#161616) | from the Figma SVGs — `bg-02` is light and needs the dark one |
| Link dot | `public/frames/link-dot.png` | one cut suits both |
| Fonts | `app/fonts/GSF-*.ttf` | `python3 scripts/font-widths.py` |

Google Sans Flex has an **optical-size axis** that Figma drives from the font
size. That is not cosmetic: at the font's default `opsz` of 18 the title renders
about 6% wider than the brand file and loses a line break. So the font ships as
three static cuts — `opsz` 125 for the title, 35 for the salary line, 25 for the
pill and the web address — and `scripts/font-widths.py` cuts them and prints the
glyph-width table that `lib/ad-layout.js` measures with. Change a font size in
the design and that script has to be re-run.

**Squaring the corners is not optional.** The Figma frames carry a 5px corner
radius, and Figma bakes it into an export by compositing the rounded corner over
the white canvas behind it — so a fresh export arrives with a handful of opaque
white pixels in each corner. On a 1080×1350 advert that is about 2px along each
edge, and it still reads as four little white notches in a feed. One went out
that way on 2 December 2026. `scripts/render-local.mjs` warns if it sees one.

Until 2 December 2026 the advert carried a photograph across its top 647px with
a textured panel beneath. The 34-photograph library, its face-detecting crop
script and the three panel textures were retired with that design; they are all
still in the git history.

---

## `/api/og` — the picture

| Param             | Example                      | Notes |
|-------------------|------------------------------|-------|
| `division`        | `Accountancy & Finance`      | The pill. Resolved via `lib/config.js`, so a Tracker department works too. |
| `consultant`      | `Frankie Parker`             | Only used where the department alone cannot settle the division. |
| `title`           | `Head of // Supply Chain`    | The lime full stop is added automatically. `//` (or a newline, `%0A`) forces a line break; each piece still wraps on its own if it is too long. |
| `location`        | `West Yorkshire`             | Second segment of the salary line. |
| `salary_from` / `salary_to` | `90000` / `110000` | Becomes `£90,000 - £110,000`. |
| `salary_period`   | `per Hour`                   | An hourly rate becomes `£20ph`. |
| `hide_salary`     | `yes`                        | Shows `Competitive`. |
| `salary_text`     | `Competitive`                | Overrides the salary outright. |
| `employment_type` | `Contract`                   | Third segment. Permanent prints nothing. |
| `working_pattern` | `Part-time`                  | Third segment. Full-time prints nothing. |
| `image`           | `auto`, `bg-02.png`, `2`     | `auto` steps through the four in order. |
| `seq`             | `41`                         | The counter that makes `auto` step rather than repeat. |
| `token`           | secret                       | Required when `SHARE_TOKEN` is set. |

The salary line reads **salary | location | type**, which is the order the
Automated Ads frames use.

## The other endpoints

| Endpoint | What it answers |
|----------|-----------------|
| `/api/tracker-hook?id=NNNNN&dry=1` | Why did this job not produce an advert? Reports the recipients, every reason it was skipped, and whether it is already recorded as sent. Sends nothing. |
| `/api/tracker-hook?id=NNNNN&force=1` | Send it now, bypassing the repeat check. |
| `/api/ad?ids=1,2,3` | The adverts for several jobs on one page, each with a verdict. Sends nothing. |
| `/api/sweep?days=10` | Every advert published in the window, with a verdict each. `&verdict=missing` is the one that matters: jobs no advert has ever been sent for. |
| `/api/health` | Is Tracker answering? Reports what its token says about itself. `&fields=1` lists a record's date fields. |

## Environment

| Variable | Why |
|----------|-----|
| `TRACKER_BEARER_TOKEN` | Exchanged for a JWT on every Tracker call. |
| `ZAPIER_HOOK_URL` | Where a finished advert is forwarded. |
| `UPSTASH_REDIS_REST_URL` / `_TOKEN` | The de-duplication memory and the shared Tracker token. |
| `SHARE_TOKEN` | Guards every endpoint. |
| `ADVERTS_PUBLISHED_FROM` | Adverts published before this date are ignored. |

### Two things that will bite

**The Tracker token lasts seven days and Tracker does not replace it.** It hands
back the same token until the API key is regenerated — on 24 November it was
still returning one that had died on the 19th, with a 200 on the exchange and a
bare 401 on every lookup after it. `/api/sweep` warns from three days out.

**The advert fires on the toggle CHANGING to Yes, not on it being Yes.** So a
job already live does not re-send every time somebody edits it — and to
advertise one again you set the toggle to No and back to Yes. The last value is
remembered per job for a year.

Until 11 December 2026 the gate was `advertStatus == "A"` and the repeat check
was a fingerprint of what the advert *said*. That fingerprint could not tell a
job re-advertised with identical details from one nobody had touched — it
produced the same key either way — so those went out silently and were only
ever found by hand: 45223, 45296, 45773. `publishDate` could not fix it either,
because Tracker bumps it whenever an advertised record is saved, measured at 55
of 291 updated records across two days. A toggle has no such blind spot,
because the event is the change itself.

`/api/sweep`'s verdicts still describe the old rule; `/api/tracker-hook?dry=1`
is authoritative for a single job.

## Working on the layout

```bash
npm install --no-save satori@0.10.13 @resvg/resvg-js@2.6.2 pngjs@7.0.0

node scripts/render-local.mjs <outDir>            # the four designs, as Figma has them
node scripts/check-titles.mjs <outDir>            # every real title, measured vs rendered
```

Both render the *same element tree* `lib/ad-layout.js` hands to next/og, so a
local render can be diffed against the Figma frames pixel for pixel. Duplicating
the markup in a test is what lets a layout drift from the design unnoticed.
