import { mapOpportunity } from "../../../lib/mapping";
import { COMPETITIVE_LABEL, isExcludedDepartment, isTestRecord, resolveDivision, recipientsFor,
  dedupeKeyFor, lastSentKeyFor, LAST_SENT_TTL_S, hookSeenKeyFor, HOOK_SEEN_TTL_S, toggleStateKeyFor, TOGGLE_STATE_TTL_S } from "../../../lib/config";
import { getOpportunityResult } from "../../../lib/tracker";
import { claim, release, seen, kvConfigured, nextSequence, kvSet, kvGet } from "../../../lib/kv";

export const runtime = "edge";
export const dynamic = "force-dynamic";

// ---------------------------------------------------------------------------
// Receives Tracker's webhook ping, fetches the job LIVE, checks whether it is
// genuinely a NEW advert, and forwards it to Zapier if so.
//
// Uses the shared client in lib/tracker.js, which caches the JWT. Exchanging a
// token on every ping caused Tracker to reject requests with 401 — each new
// token appeared to invalidate the last.
// ---------------------------------------------------------------------------

const ZAPIER_HOOK =
  process.env.ZAPIER_HOOK_URL || "https://hooks.zapier.com/hooks/catch/20911531/4hr9bki/";

// ---------------------------------------------------------------------------
// Tracker fires a webhook on EVERY change to an opportunity, including changes
// to jobs that were advertised long before this automation existed. Those jobs
// are still open and still advertStatus "A", so without a floor, touching a
// job from February would email an ad nobody is waiting for.
//
// This was a rolling 3-day window, which blocked late corrections — a salary
// fixed a month after advertising never reached anyone.
//
// Be clear about how much this gate is worth now: because Tracker bumps
// publishDate when a live record is saved, an advert from March jumps to
// today the moment anyone touches it and sails past any cut-off. The gate
// only catches adverts whose publishDate has NOT been bumped. The real
// protection against repeat ads is the fingerprint key above.
//
// It is kept as a cheap backstop, set loose enough not to block corrections:
// 1 September 2026 is when this automation's webhook was registered, so
// everything it has ever handled stays eligible. Override per-request with
// ?from= or set ADVERTS_PUBLISHED_FROM in Vercel.
// ---------------------------------------------------------------------------
const ADVERTS_PUBLISHED_FROM = process.env.ADVERTS_PUBLISHED_FROM || "2026-09-01";

function findRecordId(body, url) {
  const fromQuery =
    url.searchParams.get("id") ||
    url.searchParams.get("recordId") ||
    url.searchParams.get("RecordId");
  if (fromQuery) return String(fromQuery);

  if (!body || typeof body !== "object") return null;
  const candidates = [
    "recordId", "RecordId", "id", "Id",
    "opportunityId", "OpportunityId",
    "recordID", "entityId",
  ];
  for (const k of candidates) {
    if (body[k] != null && body[k] !== "") return String(body[k]);
  }
  for (const k of Object.keys(body)) {
    const v = body[k];
    if (v && typeof v === "object") {
      for (const c of candidates) {
        if (v[c] != null && v[c] !== "") return String(v[c]);
      }
    }
  }
  return null;
}


// Tracker publish dates arrive as "2026-10-01T09:14:00". Comparing the first
// ten characters as strings is enough for an ISO date and avoids timezone
// drift around midnight. A blank publish date sorts below any floor, so a
// record with no publish date is treated as not advertised — which is right,
// because we cannot tell when it went out.
function publishedOnOrAfter(publishDate, floor) {
  return String(publishDate || "").slice(0, 10) >= floor;
}

function buildPayload(f, origin, token, force, seq) {
  const division = resolveDivision(f.department, f.consultant);

  const base = new URLSearchParams();
  if (f.department) base.set("division", f.department);
  if (f.consultant) base.set("consultant", f.consultant);
  if (f.title) base.set("title", f.title);
  if (f.location) base.set("location", f.location);
  if (f.employmentType) base.set("employment_type", f.employmentType);
  base.set("image", "auto");
  // Decides which of the three panel styles and which photo this advert gets.
  if (seq != null) base.set("seq", String(seq));
  if (token) base.set("token", token);

  const withSalary = new URLSearchParams(base);
  if (f.salaryFrom != null && f.salaryFrom !== "") withSalary.set("salary_from", String(f.salaryFrom));
  if (f.salaryTo != null && f.salaryTo !== "") withSalary.set("salary_to", String(f.salaryTo));
  if (f.salaryPeriod) withSalary.set("salary_period", f.salaryPeriod);

  const competitive = new URLSearchParams(base);
  competitive.set("salary_text", COMPETITIVE_LABEL);

  // Everyone who should receive this advert: the consultant, their desk
  // partner, the resourcers covering the area, and Sophie on CC.
  const recipients = recipientsFor({
    consultant: f.consultant,
    consultantEmail: f.consultantEmail,
    department: f.department,
    division,
  });

  return {
    id: f.id,
    // Use THIS as the de-duplication key in Zapier, not id.
    dedupeKey: dedupeKeyFor(f, division, force),
    title: f.title,
    consultant: f.consultant,
    consultantEmail: f.consultantEmail,
    // Map these straight into the Gmail step's To and CC fields.
    emailTo: recipients.to.join(", "),
    emailCc: recipients.cc.join(", "),
    // Names with no address on file — nobody is silently dropped.
    emailMissing: recipients.missing.join(", "),
    consultantSource: f.consultantSource,
    department: f.department,
    division,
    needsReview: !division && String(f.department || "").toUpperCase() !== "INTERNAL OFFICE",
    location: f.location,
    client: f.client,
    reference: f.reference,
    publishDate: f.publishDate,
    status: f.status,
    advertStatus: f.advertStatus,
    // The "Publish On My Website?" toggle. Reported but NOT acted on: it is
    // here to settle whether consultants actually set it, because toggling it
    // has been proposed as the thing that should fire an advert.
    publishOnline: f.publishOnline,
    imageUrl: origin + "/api/og?" + withSalary.toString(),
    imageUrlCompetitive: origin + "/api/og?" + competitive.toString(),
  };
}

async function handle(req, body) {
  const url = new URL(req.url);
  const token = process.env.SHARE_TOKEN;

  if (token && url.searchParams.get("token") !== token) {
    return new Response("Unauthorized", { status: 401 });
  }

  const dryRun = url.searchParams.get("dry") === "1";
  const floor = url.searchParams.get("from") || ADVERTS_PUBLISHED_FROM;
  // ?force=1 — send this ad even if Zapier has already seen it. Skips the
  // publish-date gate too, so an old advert can be re-sent on request.
  const force = url.searchParams.get("force") === "1";
  const recordId = findRecordId(body, url);

  // Always answer 200 so Tracker does not retry or disable the webhook.
  const ok = (obj, status) => new Response(JSON.stringify(obj, null, 2), {
    status: status || 200, headers: { "content-type": "application/json" },
  });

  if (!recordId) {
    return ok({ ok: true, skipped: "no record id found in payload", received: body });
  }

  // ---- Did Tracker tell us about this job, and when? ------------------------
  // Every time an advert has gone missing, the first question has been
  // "did Tracker even ping us?" — and there has been no way to answer it,
  // because nothing was written for a job that got skipped or whose look-up
  // failed. So a job Tracker never mentioned and a job we rejected looked
  // identical from outside.
  //
  // One record per job, written on arrival, before anything can go wrong. It
  // is also what will settle whether Tracker fires when only the "Publish On
  // My Website?" toggle changes, which decides whether that toggle can become
  // the trigger.
  //
  // Diagnostic only: nothing reads this to decide whether to send. A failure
  // here must never cost an advert, hence the catch.
  const noteHook = async (outcome, fields) => {
    if (!kvConfigured() || dryRun) return;
    try {
      await kvSet(hookSeenKeyFor(recordId), JSON.stringify({
        at: new Date().toISOString(), outcome, ...(fields || {}),
      }), HOOK_SEEN_TTL_S);
    } catch { /* diagnostics must never break the send */ }
  };
  await noteHook("received");

  // A dry run reports the PREVIOUS ping rather than recording one of its own —
  // it is a question, not an event, which is why noteHook skips writing above.
  let lastWebhook = null;
  if (dryRun && kvConfigured()) {
    try {
      const raw = await kvGet(hookSeenKeyFor(recordId));
      if (raw) { try { lastWebhook = JSON.parse(raw); } catch { lastWebhook = null; } }
    } catch { lastWebhook = null; }
  }

  // A rejected look-up used to be reported as "record not found", which is
  // the same lie the preview page told: the advert was dropped silently and
  // the job looked like it simply did not exist. Tracker invalidates the
  // previous token on every exchange, so a burst of pings can leave one
  // instance holding a dead token — worth retrying before giving up.
  let result;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      result = await getOpportunityResult(recordId);
    } catch (e) {
      result = { ok: false, status: 0, data: null, reason: String((e && e.message) || e) };
    }
    if (result.ok || result.status === 404) break;
    if (attempt < 2) await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
  }

  if (!result.ok && result.status !== 404) {
    // ok:false so this shows as a failure rather than a quiet skip. Nothing
    // has been claimed, so the next ping on this job will try again.
    await noteHook("could not read the job from Tracker", { reason: result.reason });
    return ok({
      ok: false,
      id: recordId,
      error: "could not read the job from Tracker: " + result.reason,
      note: "No advert was sent and nothing was recorded, so this job is not marked as done.",
    }, 200);
  }

  const opp = result.data;
  if (!opp) {
    await noteHook("record not found in Tracker");
    return ok({ ok: true, id: recordId, skipped: "record not found" });
  }

  const f = mapOpportunity(opp);

  // ---- The toggle, as we last saw it --------------------------------------
  // Read BEFORE the gate below and written on every webhook, whatever the
  // toggle says and whatever the gate decides. Recording it only for jobs
  // that pass the gate would miss the moment it goes to No — and then the
  // next Yes would not look like a change, and no advert would fire.
  let previousToggle = null;
  if (kvConfigured()) {
    try {
      const raw = await kvGet(toggleStateKeyFor(f.id));
      if (raw) { try { previousToggle = JSON.parse(raw); } catch { previousToggle = null; } }
    } catch { previousToggle = null; }
    if (!dryRun) {
      // Written before the advert is sent, not after: a second webhook
      // arriving while this one is still working then sees the toggle as
      // already Yes and does not send a second advert.
      try {
        await kvSet(toggleStateKeyFor(f.id), JSON.stringify({
          publishOnline: f.publishOnline, at: new Date().toISOString(),
        }), TOGGLE_STATE_TTL_S);
      } catch { /* a lost note is better than a lost advert */ }
    }
  }
  const wasOn = previousToggle ? previousToggle.publishOnline === true : null;

  const reasons = [];
  // THE GATE, from 11 December 2026: the "Publish On My Website?" toggle.
  // It replaced advertStatus "A". Elevation's process now requires the toggle
  // to be set to Yes for a job to reach the company website, so it marks the
  // moment a consultant means the job to go live — where advertStatus only
  // said the Tracker advert record existed, and said nothing about when.
  if (!f.publishOnline) reasons.push('"Publish On My Website?" is not set to Yes');
  // Current pipeline status, not the historical filled date — a job filled in
  // July and re-advertised in October must still get an ad.
  if (f.dead) reasons.push("status is " + (f.status || "(none)") + " — not advertising");
  if (!f.title) reasons.push("no advert title");
  if (isExcludedDepartment(f.department)) reasons.push("excluded department");
  if (isTestRecord(f.title, f.client)) reasons.push("test or training record");

  if (!force && !publishedOnOrAfter(f.publishDate, floor)) {
    reasons.push(
      "advert published " + (String(f.publishDate || "").slice(0, 10) || "(no date)") +
      ", before the " + floor + " cut-off — this advert predates the automation"
    );
  }

  if (reasons.length) {
    await noteHook("skipped", {
      reasons, advertStatus: f.advertStatus || "", publishOnline: f.publishOnline,
    });
    // The fields that decide this are reported alongside the reasons. A bare
    // "advertStatus is not A" leaves the obvious next question — well, what IS
    // it, and what is the website toggle set to? — needing another round trip,
    // and that is exactly the question being asked of this endpoint.
    return ok({
      ok: true,
      id: recordId,
      title: f.title,
      skipped: reasons,
      advertStatus: f.advertStatus || "(blank)",
      publishOnline: f.publishOnline,
      publishDate: f.publishDate,
      status: f.status,
      lastWebhook: lastWebhook || "no record of Tracker ever pinging us about this job",
    });
  }

  // One counter shared by every advert, so the styles rotate 1, 2, 3 rather
  // than each advert picking at random and repeating. A failure here must not
  // stop the advert — it only costs the rotation.
  let seq = null;
  if (kvConfigured()) {
    try { seq = await nextSequence(); } catch { seq = null; }
  }

  const payload = buildPayload(f, url.origin, token, force, seq);

  if (dryRun) {
    // The dry run used to stop here, which made it answer "why did this job
    // not produce an advert?" while skipping the likeliest reason: the advert
    // was recorded as sent and the email then never arrived. That leaves no
    // trace anywhere else, and the job looks perfectly healthy.
    //
    // Read-only — seen() never claims a key, so a dry run still cannot stop a
    // real advert later. ?force=1 makes the key deliberately unique, so the
    // check uses the plain key the webhook would actually have claimed.
    let alreadySent = null;
    let lastSent = null;
    if (kvConfigured()) {
      const division = resolveDivision(f.department, f.consultant);
      try { alreadySent = await seen(dedupeKeyFor(f, division)); } catch { alreadySent = null; }
      // What did the last advert for this job actually go out for? A publish
      // date older than the job's current one means it has been re-advertised
      // since, and if nothing on the advert changed the de-duplication key is
      // identical, so the webhook skipped it without a word. That is what
      // happened to job 45223 and it is the question this endpoint gets asked.
      try {
        const raw = await kvGet(lastSentKeyFor(f.id));
        if (raw) { try { lastSent = JSON.parse(raw); } catch { lastSent = null; } }
      } catch { lastSent = null; }
    }

    const publishDate = String(f.publishDate || "").slice(0, 10);
    const lastFor = lastSent ? String(lastSent.publishDate || "").slice(0, 10) : "";
    const reAdvertised = !!(alreadySent === true && lastFor && publishDate > lastFor);

    // What the TOGGLE rule would do. This has to describe the live rule, not
    // the one it replaced, or the endpoint people use to ask "why didn't this
    // come through?" answers about a rule that is no longer running.
    const everSent = alreadySent === true || !!lastSent;
    const verdict =
      wasOn === false
        ? "the toggle has just been set to Yes — the webhook would send this advert"
        : wasOn === true
          ? "the toggle was already Yes, so a webhook now is some other edit and would NOT send." +
            " To advertise it again, set the toggle to No and back to Yes — or use the link below."
          : everSent
            ? "first time we have seen this job since the toggle became the trigger, and an advert" +
              " has already gone out for it, so a webhook now would NOT send. Toggle it off and on" +
              " to advertise it again, or use the link below."
            : "first time we have seen this job and no advert has ever gone out for it — the" +
              " webhook would send this advert";

    return ok({
      ok: true,
      dryRun: true,
      publishOnline: f.publishOnline,
      toggleWasLastSeenAs: wasOn === null ? "never seen before" : (wasOn ? "Yes" : "No"),
      advertStatus: f.advertStatus || "(blank)",
      verdict,
      // Kept for history: these drove the rule until 11 December 2026 and
      // still answer "has this job ever had an advert, and for what?".
      everSentAnAdvert: everSent,
      lastAdvertSentFor: lastFor || null,
      lastAdvertSentAt: lastSent ? String(lastSent.sentAt || "").slice(0, 10) || null : null,
      lastWebhook: lastWebhook || "no record of Tracker ever pinging us about this job",
      resend: url.origin + "/api/tracker-hook?id=" + recordId + "&force=1" + (token ? "&token=" + token : ""),
      wouldSend: payload,
    });
  }

  // --- Has the toggle just been set to Yes? ---
  // The advert fires on the CHANGE, not on the toggle being on, so a webhook
  // for any other edit to a job that is already live does not re-send.
  //
  // This replaced a fingerprint of what the advert said. That fingerprint
  // could not tell a job re-advertised with identical details from a job
  // nobody had touched — it produced the same key either way — so those went
  // out silently and were only ever found by hand: 45223, 45296, 45773. A
  // toggle has no such blind spot, because the event is the change itself.
  if (!force && kvConfigured()) {
    let fire, why;
    if (wasOn === false) {
      fire = true;
      why = "the toggle has just been set to Yes";
    } else if (wasOn === true) {
      fire = false;
      why = "the toggle was already Yes — this webhook is some other edit";
    } else {
      // Never seen this job before, so there is no previous value to compare
      // against and no way to tell a toggle just set from one that has been
      // Yes for weeks. Fall back to the only other evidence there is: whether
      // an advert has ever gone out for this job. That keeps a genuine first
      // toggle working from day one, without every job already sitting on Yes
      // firing the next time somebody edits it.
      let everSent = false;
      try { everSent = !!(await kvGet(lastSentKeyFor(f.id))); } catch { everSent = false; }
      if (!everSent) {
        try { everSent = (await seen(payload.dedupeKey)) === true; } catch { /* leave as false */ }
      }
      fire = !everSent;
      why = everSent
        ? "first time we have seen this job, and an advert has already gone out for it"
        : "first time we have seen this job and no advert has ever gone out for it";
    }

    if (!fire) {
      await noteHook("skipped", {
        reasons: [why], advertStatus: f.advertStatus || "", publishOnline: f.publishOnline,
      });
      return ok({ ok: true, id: recordId, title: f.title, skipped: [why] });
    }
  }

  let forwarded = { ok: false };
  try {
    const r = await fetch(ZAPIER_HOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    forwarded = { ok: r.ok, status: r.status };
  } catch (e) {
    forwarded = { ok: false, error: String((e && e.message) || e) };
  }

  // Hand the reservation back if the send failed, so the next ping retries
  // instead of the job being marked done and going quiet for good.
  if (!forwarded.ok && !force && kvConfigured()) {
    try { await release(payload.dedupeKey); } catch { /* nothing useful to do */ }
  }

  // Record WHAT was advertised, not just that something was. The dedupe key
  // cannot tell a job re-advertised unchanged from one nobody has touched, so
  // the publish date this advert went out for is kept separately and the sweep
  // compares it against the job's current one. Written after the send, so a
  // failed send leaves no trace claiming otherwise. Reporting only — a failure
  // here must never cost an advert that has already gone out.
  if (forwarded.ok && kvConfigured()) {
    try {
      await kvSet(lastSentKeyFor(f.id), JSON.stringify({
        publishDate: String(f.publishDate || "").slice(0, 10),
        sentAt: new Date().toISOString(),
        title: f.title,
        forced: !!force,
      }), LAST_SENT_TTL_S);
    } catch { /* the advert is out; this is only the record of it */ }
  }

  await noteHook(forwarded.ok ? "advert sent" : "forwarding failed", {
    advertStatus: f.advertStatus || "", publishOnline: f.publishOnline,
  });
  return ok({ ok: true, id: recordId, title: f.title, sent: forwarded.ok, forwarded });
}

export async function POST(req) {
  let body = null;
  try {
    const text = await req.text();
    if (text) { try { body = JSON.parse(text); } catch { body = { raw: text }; } }
  } catch { body = null; }
  return handle(req, body);
}

export async function GET(req) {
  return handle(req, null);
}
