// ---- Brand + content configuration ----
// ---- The background artwork -----------------------------------------------
// public/bg holds the four pieces of artwork from Brand System > "Automated
// Ads" (node 724:49), exported flat at 1080x1350 so each one's own cropping and
// scaling is already baked in.
//
// Until 2 December 2026 the advert carried a photograph across its top 647px,
// drawn from a 34-shot library in public/photos with a separate pool for
// Leadership & Executive. The new design is full-bleed artwork with no picture
// slot, so the photographs, their crop script and the three panel textures were
// all retired with it.
export const GREEN = "#93BF20";

export const BACKGROUND_BASE_URL =
  process.env.NEXT_PUBLIC_BACKGROUND_BASE_URL || "/bg/";

// Text used on the second version of each ad, where the salary is withheld.
export const COMPETITIVE_LABEL = "Competitive";

export const SECTORS = [
  "ACCOUNTANCY & FINANCE",
  "BUSINESS SUPPORT",
  "ENGINEERING",
  "HSE & QUALITY",
  "LEADERSHIP & EXECUTIVE",
  "MAINTENANCE",
  "MANUFACTURING",
  "MARKETING",
  // Renamed from "PEOPLE & HR" on 24 November 2026.
  "PEOPLE & CULTURE",
  "PROCUREMENT & SUPPLY CHAIN",
  "SALES",
  "SKILLED SHOP FLOOR",
  "TECHNOLOGY & TRANSFORMATION",
];

// ---- The four backgrounds --------------------------------------------------
// Three are dark and carry white text; bg-02 is the light one and carries
// #161616 text and the dark cut of the logo. `ink` is the colour the title, the
// salary line and the web address take on that background — the pill is lime
// with black text on all four.
//
// Adverts step through this list in order rather than drawing at random, so a
// run of adverts does not repeat the same artwork.
export const BACKGROUNDS = [
  { file: "bg-01.png", ink: "light" },   // black, lime arc
  { file: "bg-02.png", ink: "dark" },    // white
  { file: "bg-03.png", ink: "light" },   // mid grey
  { file: "bg-04.png", ink: "light" },   // dark grey
];

// Every division draws from the same four. The previous design gave Leadership
// & Executive its own pool of boardroom photographs; with artwork rather than
// photographs there is nothing division-specific left to choose between.
export function backgroundsFor() {
  return BACKGROUNDS;
}

// Accepts a file name or a 1-based index, so ?image=bg-02.png and ?image=2 both
// work from the manual generator and from a preview link.
export function backgroundByName(name) {
  const s = String(name || "").trim();
  if (!s) return null;
  const byFile = BACKGROUNDS.find((b) => b.file === s || b.file === s + ".png");
  if (byFile) return byFile;
  const n = parseInt(s, 10);
  if (Number.isFinite(n) && n >= 1 && n <= BACKGROUNDS.length) return BACKGROUNDS[n - 1];
  return null;
}

// ---- Tracker department -> division shown on the ad -----------------------
// A department listed here is used as-is and settles the division outright.
// Anything NOT listed falls through to a consultant-based guess, which is why
// Construction has to be here even though it maps to itself: without the
// entry, a Construction role run by an Engineering & Manufacturing consultant
// would print THEIR division on the ad instead.
export const DEPARTMENT_DIVISION = {
  "ACCOUNTANCY & FINANCE": "ACCOUNTANCY & FINANCE",
  "BUSINESS SUPPORT": "BUSINESS SUPPORT",
  "CONSTRUCTION": "CONSTRUCTION",
  "HR": "PEOPLE & CULTURE",
  // Tracker's department for this desk. It has to be here, mapping to itself,
  // for the same reason Construction does: without the entry it falls through
  // to a consultant guess, and a People & Culture job run by a consultant with
  // no entry printed the raw department and missed the desk's resourcer. That
  // is why Gemma Chapman stopped seeing Sarah Barron's and Michelle
  // Fergusson's ads while still getting Demi Fearn's, who has an override.
  "PEOPLE & CULTURE": "PEOPLE & CULTURE",
  "IT": "TECHNOLOGY & TRANSFORMATION",
  "MARKETING": "MARKETING",
  "PROCUREMENT & SUPPLY CHAIN": "PROCUREMENT & SUPPLY CHAIN",
  "SALES": "SALES",
  // Tracker's own wording is long; the ad says Senior Finance. Both spellings
  // of the ampersand are listed because the lookup is a literal match.
  "SENIOR ACCOUNTANCY & FINANCE": "SENIOR FINANCE",
  "SENIOR ACCOUNTANCY AND FINANCE": "SENIOR FINANCE",
  "SF": "ACCOUNTANCY & FINANCE",
  "TF": "ACCOUNTANCY & FINANCE",
  "INTERNAL OFFICE": "",   // deliberately blank — no division line
};

// Parkinson Lee is a separate company — no ads for its jobs.
export const EXCLUDED_DEPARTMENTS = ["PARKINSON LEE"];

// Departments covering several divisions, where the consultant decides.
export const CONSULTANT_LED_DEPARTMENTS = ["ENGINEERING & MANUFACTURING"];

// Departments that always show no division, whoever the consultant is.
export const NO_DIVISION_DEPARTMENTS = ["INTERNAL OFFICE"];

// ---- Test and training records --------------------------------------------
// Internal test jobs sit in Tracker alongside real ones and carry advertStatus
// "A" like everything else, so they have to be excluded by name.
//
// These match the WHOLE title only — "Test Engineer", "Test Technician" and
// "Software Tester" are real vacancies and must not be caught. "Test Job" and
// "Test Job 2" are.
export const EXCLUDED_TITLE_PATTERNS = [
  /^test(\s+job)?\s*\d*$/i,      // "Test", "Test Job", "Test Job 2"
  /^dummy(\s+job)?\s*\d*$/i,     // "Dummy", "Dummy Job 3"
  /^(please\s+)?ignore\b/i,      // "Ignore", "Please ignore this"
  /\bdo not use\b/i,
  /\btraining\s+(record|example)\b/i,
];

// Clients used only for training or testing.
export const EXCLUDED_CLIENT_PATTERNS = [
  /charlotte training/i,
];

export function isExcludedDepartment(department) {
  return EXCLUDED_DEPARTMENTS.includes(String(department || "").trim().toUpperCase());
}

export function isTestRecord(title, client) {
  const t = String(title || "").trim();
  const c = String(client || "").trim();
  return (
    EXCLUDED_TITLE_PATTERNS.some((re) => re.test(t)) ||
    EXCLUDED_CLIENT_PATTERNS.some((re) => re.test(c))
  );
}

// ---- Consultant -> division -----------------------------------------------
// The consultant name is NEVER printed on the ad. It decides the division, and
// travels through the feed so the notification email can say who it is for.
//
// These are the Engineering & Manufacturing consultants. That department spans
// several divisions, so the consultant is the only way to tell them apart, and
// their entry takes priority over the department.
export const CONSULTANT_DIVISION = {
  "Carl Walker": "LEADERSHIP & EXECUTIVE",
  "Ian Bruce": "LEADERSHIP & EXECUTIVE",
  "John Bohan": "LEADERSHIP & EXECUTIVE",

  "Frankie Parker": "MANUFACTURING",
  "Jonny Powell": "MANUFACTURING",
  "Emma Bartholomew": "MANUFACTURING",
  "Cameron Davies": "MANUFACTURING",

  "Kerry Hill": "MAINTENANCE",
  "Jake Shaw": "MAINTENANCE",
  "Beth Roberts": "MAINTENANCE",
  "Eleanor Crummey": "MAINTENANCE",
  "Anna Morgan": "MAINTENANCE",

  "Ellie Danson": "HSE & QUALITY",
  "Chris Savage": "HSE & QUALITY",

  "Jack Heffren": "ENGINEERING",
  "Steve Barnett": "ENGINEERING",
  "Katy Emmott": "ENGINEERING",
  "Lauren Marsh": "ENGINEERING",
  "Tim Rudkin": "ENGINEERING",

  "Nicola Jackson": "SKILLED SHOP FLOOR",
  "Amy Scrafield": "SKILLED SHOP FLOOR",
  "Lauren Gormanly": "SKILLED SHOP FLOOR",
};

// Consultants outside Engineering & Manufacturing. Their department already
// gives the right answer, so these are only a FALLBACK for a blank or
// unrecognised department — they do not override a known one.
//
// Sarah-Lee Neesam is deliberately absent: her division varies by department.
export const CONSULTANT_FALLBACK = {
  "Kelly West": "BUSINESS SUPPORT",
  "Helenna Bell": "TECHNOLOGY & TRANSFORMATION",
  "Sarah Mahon": "SALES",
  "Matt Goddard": "ACCOUNTANCY & FINANCE",
  "Demi Fearn": "PEOPLE & CULTURE",
  // Joined 12 November 2026, Transactional Finance. TF resolves to
  // "ACCOUNTANCY & FINANCE" on the advert like the rest of the finance desks.
  "Sarah Skott": "ACCOUNTANCY & FINANCE",
};


// ===========================================================================
// EMAIL RECIPIENTS
// ---------------------------------------------------------------------------
// Who gets each advert. The app works the full list out and hands Zapier two
// ready-made fields, emailTo and emailCc, so the rules live here rather than
// being spread across Zapier steps.
//
// The PUBLISHING consultant's own address comes from Tracker on the job
// record, so it never needs to be listed below. EMAILS is only for people who
// are NOT on the job — desk partners and resourcers.
// ===========================================================================

// Copied in on every advert.
export const ALWAYS_CC = ["sophiep@elevationrecruitment.com"];

// Resourcers go in CC. Change to true to put them on the To line instead.
export const RESOURCERS_IN_TO = false;

// ---- Extra people copied on particular consultants' adverts ---------------
// Nothing to do with divisions or desks: these are named individuals who are
// copied whenever one of the listed consultants advertises, whatever the role
// or division. Added to Cc, same as resourcers.
//
// Names are matched the same way as everywhere else — case-insensitively and
// ignoring the "(12345 - 67890)" suffix Tracker appends — so they must be
// spelled as TRACKER reports them, not as anyone types them in an email.
export const EXTRA_RECIPIENTS = [
  {
    // Added 21 October 2026.
    name: "Rebecca Lilley",
    email: "rebeccal@elevationrecruitment.com",
    consultants: [
      "Tim Rudkin",
      "Jack Heffren",
      "Chris Savage",
      "Ellie Danson",
      "Lauren Marsh",
      "Katy Emmott",
    ],
  },
];

// ---- People who should never be emailed an advert -------------------------
// Checked against every address before it goes on the To or Cc line, whatever
// put it there — the consultant on the job record, a desk partner, or a
// resourcer. It has to work this way because a consultant's address comes
// from Tracker itself, so simply deleting them from CONSULTANT_EMAILS below
// would not stop ads for their own jobs reaching them.
//
// Jonny Powell left the business, removed 14 October 2026. His desk pairing
// with Frankie Parker was removed at the same time, so Frankie receives only
// his own adverts. Delete a line here to put someone back.
export const SUPPRESSED_RECIPIENTS = [
  "jonnyp@elevationrecruitment.com",
];

const SUPPRESSED = SUPPRESSED_RECIPIENTS.map((e) => String(e).trim().toLowerCase());

export function isSuppressed(email) {
  return SUPPRESSED.includes(String(email || "").trim().toLowerCase());
}

// ---- Desk partners --------------------------------------------------------
// People who work the same jobs. If either one advertises, BOTH are emailed.
// Names must match how Tracker reports the consultant.
// Frankie Parker was paired with Jonny Powell until 14 October 2026, when
// Jonny left the business. Frankie now receives only his own adverts.
export const CONSULTANT_PAIRS = [
  ["Rob Simpson",    "Matt Goddard"],
  ["Beth Batty",     "Megana Juceviciute"],
  ["Beth Roberts",   "Jake Shaw"],
  ["Chris Savage",   "Ellie Danson"],
  ["Steve Barnett",  "Jack Heffren"],
  ["Simon Ensor",    "Steve Bruce"],
  ["Katy Emmott",    "Tim Rudkin"],
];

// ---- Resourcers by the area they support ----------------------------------
// Matched against BOTH the Tracker department and the resolved division, so
// either wording works. This matters for finance: Senior Finance (SF) and
// Transactional Finance (TF) are separate departments but BOTH resolve to
// "ACCOUNTANCY & FINANCE" on the advert, so they can only be told apart by the
// department — which is why SF and TF appear here rather than the division.
export const RESOURCER_AREAS = {
  "Bethany Vaines": [
    "SF", "Senior Finance",
    "TF", "Transactional Finance",
    "Business Support",
    "Procurement & Supply Chain",
    "IT", "Technology & Transformation",
  ],
  // "People & HR" kept alongside the new name so nothing regresses if an older
  // department value turns up on a long-running record.
  "Gemma Chapman": ["HR", "People & HR", "People & Culture"],
  "Ella Beaumont": ["TF", "Transactional Finance", "Business Support"],
  "Charlotte Bates": ["Sales", "Marketing"],
  "Amber Davies": [
    "Engineering", "Manufacturing",
    "HSEQ", "HSE & Quality",
    "Skilled Shop Floor", "Maintenance",
  ],
  "Chris Ridgway": ["SF", "Senior Finance"],
};

// ---- Address book ---------------------------------------------------------
// Only needed for people who are not the publishing consultant.
//
// Addresses do NOT follow a reliable pattern — Jack Heffren is "Jackheffren",
// Sarah Mahon is "sarahmahon", Sophie Hodgson is capitalised. Guessing is also
// unsafe: the obvious guess for Steve Bruce collides with Steve Barnett's real
// address. So every entry here is confirmed, and a blank one is reported in the
// feed as emailMissing rather than being invented.
export const EMAILS = {
  // --- confirmed from Tracker job records ---
  "Matt Goddard":   "mattg@elevationrecruitment.com",
  "Beth Roberts":   "bethr@elevationrecruitment.com",
  "Jake Shaw":      "jakes@elevationrecruitment.com",
  "Chris Savage":   "chriss@elevationrecruitment.com",
  "Frankie Parker": "frankiep@elevationrecruitment.com",
  "Jonny Powell":   "jonnyp@elevationrecruitment.com",
  "Steve Barnett":  "steveb@elevationrecruitment.com",
  "Jack Heffren":   "Jackheffren@elevationrecruitment.com",
  "Simon Ensor":    "simone@elevationrecruitment.com",
  "Tim Rudkin":     "timr@elevationrecruitment.com",
  "Ella Beaumont":  "ellab@elevationrecruitment.com",
  "Chris Ridgway":  "chrisr@elevationrecruitment.com",

  // --- confirmed 2 October 2026 ---
  // Note Steve Bruce is "stevebruce", NOT "steveb" — that is Steve Barnett.
  "Rob Simpson":        "RobS@elevationrecruitment.com",
  "Beth Batty":         "bethb@elevationrecruitment.com",
  "Megana Juceviciute": "meganaj@elevationrecruitment.com",
  "Ellie Danson":       "ellied@elevationrecruitment.com",
  "Steve Bruce":        "stevebruce@elevationrecruitment.com",
  "Katy Emmott":        "katye@elevationrecruitment.com",

  // --- confirmed 18 November 2026 ---
  // His Tracker job records carry no address, so without this line he was
  // dropped from the recipients of his own adverts while everyone else on
  // them was emailed as normal.
  "John Bohan":         "johnb@elevationrecruitment.com",

  // --- joined 12 November 2026 ---
  // Transactional Finance. Her own adverts carry her Tracker address, so this
  // is only a backstop for a job record with no address on it.
  "Sarah Skott":        "sarahskott@elevationrecruitment.com",

  // --- resourcers ---
  "Bethany Vaines":     "bethanyv@elevationrecruitment.com",
  "Gemma Chapman":      "gemmac@elevationrecruitment.com",
  "Charlotte Bates":    "charlotteb@elevationrecruitment.com",
  "Amber Davies":       "amberd@elevationrecruitment.com",
};

function normName(s) {
  return String(s || "").split("(")[0].trim().toUpperCase();
}

// area -> [resourcer names], built once from RESOURCER_AREAS above
const AREA_TO_RESOURCERS = (() => {
  const m = {};
  for (const person of Object.keys(RESOURCER_AREAS)) {
    for (const area of RESOURCER_AREAS[person]) {
      const k = normName(area);
      if (!m[k]) m[k] = [];
      if (!m[k].includes(person)) m[k].push(person);
    }
  }
  return m;
})();

export function partnerFor(name) {
  const n = normName(name);
  if (!n) return null;
  for (const [a, b] of CONSULTANT_PAIRS) {
    if (normName(a) === n) return b;
    if (normName(b) === n) return a;
  }
  return null;
}

export function emailFor(name) {
  const n = normName(name);
  if (!n) return "";
  for (const k in EMAILS) {
    if (normName(k) === n) return String(EMAILS[k] || "").trim();
  }
  return "";
}

// Works out everyone who should receive this advert.
// Returns { to, cc, missing } — missing names anyone whose address is blank,
// so a gap shows up in the feed instead of silently dropping someone.
export function recipientsFor(job) {
  const to = [];
  const cc = [];
  const missing = [];

  const add = (list, email) => {
    const e = String(email || "").trim();
    if (!e) return;
    const low = e.toLowerCase();
    // Deliberately excluded — not reported as missing, because nothing has
    // gone wrong and it should not look like a gap to chase.
    if (SUPPRESSED.includes(low)) return;
    const seen = to.concat(cc).some((x) => x.toLowerCase() === low);
    if (!seen) list.push(e);
  };

  const note = (name) => {
    if (name && !missing.includes(name)) missing.push(name);
  };

  // 1) The consultant who advertised it. Address comes from the job record.
  if (job.consultantEmail) add(to, job.consultantEmail);
  else if (job.consultant) {
    const e = emailFor(job.consultant);
    if (e) add(to, e); else note(job.consultant);
  }

  // 2) Their desk partner.
  const partner = partnerFor(job.consultant);
  if (partner) {
    const e = emailFor(partner);
    if (e) add(to, e); else note(partner);
  }

  // 3) Resourcers covering this area — department or division, either spelling.
  const names = [];
  for (const key of [normName(job.department), normName(job.division)]) {
    for (const p of (AREA_TO_RESOURCERS[key] || [])) {
      if (!names.includes(p)) names.push(p);
    }
  }
  for (const p of names) {
    const e = emailFor(p);
    if (e) add(RESOURCERS_IN_TO ? to : cc, e); else note(p);
  }

  // 4) Anyone copied on this particular consultant's adverts.
  for (const rule of EXTRA_RECIPIENTS) {
    const match = (rule.consultants || []).some((c) => normName(c) === normName(job.consultant));
    if (!match) continue;
    if (rule.email) add(cc, rule.email); else note(rule.name);
  }

  // 5) Always copied.
  for (const e of ALWAYS_CC) add(cc, e);

  // An advert must have someone on the To line. A consultant who is
  // suppressed and has no desk partner would otherwise leave it empty and
  // the send would fail, so the copies are promoted instead.
  if (!to.length && cc.length) {
    while (cc.length) to.push(cc.shift());
  }

  return { to, cc, missing };
}

function cleanName(name) {
  return (name || "").split("(")[0].trim();
}

function lookupConsultant(map, consultant) {
  const name = cleanName(consultant).toLowerCase();
  if (!name) return null;
  for (const k in map) {
    if (k.toLowerCase() === name) return map[k];
  }
  return null;
}

// Resolution order:
//   1. Departments that never show a division
//   2. Engineering & Manufacturing -> consultant decides
//   3. A known department
//   4. Unknown department -> any consultant we recognise
//   5. Otherwise print the department as Tracker has it
export function resolveDivision(department, consultant) {
  const dept = String(department || "").trim();
  const deptKey = dept.toUpperCase();

  if (NO_DIVISION_DEPARTMENTS.includes(deptKey)) return "";

  if (CONSULTANT_LED_DEPARTMENTS.includes(deptKey)) {
    const byConsultant = lookupConsultant(CONSULTANT_DIVISION, consultant);
    if (byConsultant) return byConsultant;
    return "";
  }

  if (Object.prototype.hasOwnProperty.call(DEPARTMENT_DIVISION, deptKey)) {
    return DEPARTMENT_DIVISION[deptKey];
  }

  const fallback =
    lookupConsultant(CONSULTANT_DIVISION, consultant) ||
    lookupConsultant(CONSULTANT_FALLBACK, consultant);
  if (fallback) return fallback;

  return dept;
}

// ---- Work Type -> third segment after Location | Salary -------------------
// ORDER MATTERS: "Temp to Perm" and "Fixed Term Contract" contain words caught
// by the broader rules below them, so they are checked first.
export function resolveType(employmentType, workingPattern) {
  const t = (employmentType || "").toLowerCase().trim();
  const p = (workingPattern || "").toLowerCase().trim();

  if (t.includes("temp to perm") || t.includes("temp-to-perm")) return "Temp to Perm";
  if (t.includes("fixed term") || t.includes("fixed-term") || t.includes("ftc")) return "FTC";
  if (t.includes("part")) return "Part-time";
  if (t.includes("apprentice")) return "Apprenticeship";
  if (t.includes("intern")) return "Internship";
  if (t.includes("volunteer")) return "Volunteer";
  if (t.includes("commission")) return "Commission";
  if (t.includes("contract")) return "Contract";
  if (t.includes("temp")) return "Temporary";

  if (t.includes("permanent") || t.includes("full")) return null;

  if (p.includes("part")) return "Part-time";
  return null;
}


// ===========================================================================
// AD FINGERPRINT + DE-DUPLICATION KEY
//
// Lives here, not in the routes, because three places must produce byte
// identical keys: the live webhook, the jobs feed, and the one-off store
// seeder. If they ever disagree the seeding is worthless and every advert
// floods back through as if it were new.
// ===========================================================================

// ---------------------------------------------------------------------------
// De-duplication key. Zapier stores this and blocks anything it has seen.
//
//   45175-k3f9c1
//   ^^^^^ ^^^^^^
//   job   what the ad actually says
//
// publishDate is deliberately NOT part of this, despite being the obvious
// candidate. Tracker bumps publishDate whenever a record with advertStatus
// "A" is saved, not when a consultant advertises a job — job 43414 was
// filled on 3 July 2026 and still carried a publishDate of 2 October after
// an unrelated edit. Across a two-day sample, 291 records were updated and
// 55 came back with a fresh publishDate, nearly all of them advertStatus
// "A". Keying on it would send a new ad roughly 27 times a day for jobs
// nobody had re-advertised, which is the September complaint.
//
// So the key answers one question only: would this advert LOOK different
// from the last one we sent for this job?
//
//   * salary, title, location, type,
//     division or consultant changed -> new key -> new ad
//   * anything else changed, however
//     many times Tracker pings us    -> same key -> silent
//
// The gap this leaves is a job re-advertised with identical details.
// Nothing in the API distinguishes that from an ordinary edit, so it stays
// silent — use ?force=1 to send one by hand when that happens.
//
// Kept short: Storage by Zapier limits keys to 32 characters; this is 13.
// ---------------------------------------------------------------------------
function normText(v) {
  return String(v == null ? "" : v).replace(/\s+/g, " ").trim().toLowerCase();
}

// "80000", 80000 and "£80,000.00" all have to come out the same, or a
// harmless reformat in Tracker would read as a new advert.
function normNum(v) {
  if (v == null || v === "") return "";
  const n = Number(String(v).replace(/[^0-9.]/g, ""));
  return isNaN(n) ? normText(v) : String(n);
}

export function adFingerprint(f, division) {
  // Only fields the ad actually renders. resolveType is used rather than the
  // raw work type because Permanent and Full-time both print nothing, so
  // switching between them must not count as a change.
  const s = [
    normText(f.title),
    normText(f.location),
    normNum(f.salaryFrom),
    normNum(f.salaryTo),
    normText(f.salaryPeriod),
    normText(resolveType(f.employmentType, "")),
    normText(division),
    // Not printed on the ad, but it decides who the email goes to — if a job
    // is reassigned, the new consultant has never had it.
    normText(f.consultant),
  ].join("|");

  // FNV-1a, 32-bit. Deterministic, no async, and short in base 36.
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

export function dedupeKeyFor(f, division, force) {
  const base = String(f.id) + "-" + adFingerprint(f, division);
  // ?force=1 makes the key unique so Zapier cannot have seen it. For sending
  // an ad on demand — a consultant re-advertises an unchanged job, or one
  // needs re-sending after a Gmail failure.
  return force ? base + "-" + Date.now().toString(36).slice(-5) : base;
}

// ---------------------------------------------------------------------------
// WHAT DID WE LAST SEND FOR THIS JOB?
//
// The de-duplication key above answers one question — "would this advert look
// different from the last one?" — and it answers it as a bare flag whose own
// name changes whenever the advert changes. So it cannot answer the question
// that caught job 45223: "when did we last advertise this job, and for which
// publish date?"
//
// 45223 went out on 6 October. It was re-published on 24 November with the
// title, location, salary, type, division and consultant all unchanged, so it
// produced the identical key, which was still sitting in the store on its
// 90-day life. The webhook found it and went quiet. No email, no error, and
// nothing anywhere said the advert had been skipped.
//
// This is one record per job, independent of what the advert says, written
// whenever an advert actually goes out. It carries the publish date that
// advert was sent for, so a later publish date means the job has been
// re-advertised since.
//
// REPORTING ONLY. Nothing decides whether to send from this, because
// publishDate is not a trustworthy signal of re-advertising — Tracker bumps it
// when a record with advertStatus "A" is saved, which measured out at 55 of
// 291 updated records across two days. Keying sends on it would email roughly
// 27 adverts a day for jobs nobody had re-advertised, which is the September
// complaint this de-duplication was built to fix. See the note above
// adFingerprint. The sweep reports these so a human can decide.
export function lastSentKeyFor(id) {
  return "lastsent:" + String(id);
}

// ---------------------------------------------------------------------------
// DID TRACKER EVEN TELL US?
//
// Every missing advert has started with the same unanswerable question. A job
// Tracker never pinged us about and a job we received and skipped looked
// exactly alike from outside, because nothing was written unless an advert
// actually went out.
//
// This is written the moment a webhook arrives, before the Tracker look-up
// that might fail, so it records the ping itself rather than the outcome of
// acting on it. Diagnostic only — nothing reads it to decide whether to send.
export function hookSeenKeyFor(id) {
  return "hookseen:" + String(id);
}

// ---------------------------------------------------------------------------
// THE "PUBLISH ON MY WEBSITE?" TOGGLE, AS WE LAST SAW IT
//
// From 11 December 2026 that toggle is what fires an advert: Elevation's
// process requires it to be set to Yes for a job to reach the company
// website, so it is an explicit human action at the moment the job goes live.
//
// It fires on the toggle CHANGING to Yes, not on it being Yes, which is why
// the last value has to be remembered. Without that, every job already
// sitting on Yes would send an advert the next time anyone touched it.
//
// Written on EVERY webhook, including ones where the toggle is off and ones
// the gate rejects. Recording it only for jobs that pass would miss the
// moment it goes to No, and the next Yes would not look like a change.
export function toggleStateKeyFor(id) {
  return "toggle:" + String(id);
}

// Longer than any plausible gap between a job being toggled off and back on.
export const TOGGLE_STATE_TTL_S = 365 * 24 * 60 * 60;

// Long enough to cover any "why didn't this come through last month?".
export const HOOK_SEEN_TTL_S = 90 * 24 * 60 * 60;

// Longer than the de-duplication TTL on purpose: a job can come back round
// well after its dedupe key has expired, and this still needs to be able to
// say when it last went out.
export const LAST_SENT_TTL_S = 365 * 24 * 60 * 60;


// ===========================================================================
// WHICH PIPELINE STATUSES MEAN "DON'T ADVERTISE"
//
// Tracker's opportunity statuses, as seen in one day's records:
//   live     Open · CV Sent To Client · First Interview · Second Interview
//            Further Interview · Offer Extended
//   paused   On Hold
//   finished Placed / Filled · Filled Internally · Lost - Direct
//            Lost - Agency · Withdrawn
//
// This has to be judged on the CURRENT status, never on the history dates.
// Tracker stamps history.filled when a job is filled and never clears it when
// the job reopens, so job 43414 — filled 3 July, candidate fell through, back
// at First Interview and re-advertised — was being refused an ad on the
// strength of a date from months earlier. Reading the live status is what
// makes a re-advertised job work.
//
// "On Hold" counts as don't-advertise: the client has paused it, so there is
// no point putting a fresh ad out.
// ===========================================================================
export const DO_NOT_ADVERTISE_STATUSES = [
  /placed/i,
  /\bfilled\b/i,          // "Placed / Filled", "Filled Internally"
  /^lost\b/i,              // "Lost - Direct", "Lost - Agency"
  /withdrawn/i,
  /cancell?ed/i,
  /\bclosed\b/i,
  /\bdead\b/i,
  /on hold/i,
];

export function isDeadStatus(status) {
  const s = String(status || "").trim();
  if (!s) return false;                     // no status — let other checks decide
  return DO_NOT_ADVERTISE_STATUSES.some((re) => re.test(s));
}
