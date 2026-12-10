import {
  buildCoverageTimelineFromPublicRows,
  buildShiftCoverageTimeline,
  canAcceptPartialCoverage,
  canMarkGigFullyStaffed,
  classifyAccountAge,
  computePinAttemptThrottle,
  evaluateApplicantCoverageFit,
  generateCheckInCode,
  getGigAgePolicy,
  getGigStaffingSettings,
  hydrateGigStaffingForCalc,
  parseAppTimeWindow,
  sanitizeCoverageForPublic,
  validateGigPostingInput,
  validateScheduleModificationRequest,
  validateStudentShiftSelection,
  validateTotalWorkerLimitIncrease,
} from "../../js/logic.js";

const SB_URL = "https://hqyasaqcvmziooegipap.supabase.co";
const SB_PK = "sb_publishable_Pl1BXfn2IXsx3pQD3Ognqg_Ezx8ZApQ";
const PIN_FAIL_BUCKETS = new Map();

async function fetchSupabaseGigById(gigId, token = "") {
  const headers = { apikey: SB_PK, ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  let r = await fetch(
    `${SB_URL}/rest/v1/gigs?id=eq.${gigId}&select=id,employer_id,title,mode,work_date,hours,hours_text,start_time,end_time,slots,simultaneous_staff,total_worker_limit,partial_coverage_accepted,rate,comp_type,scheduling_mode,age_policy,status,description,requirements`,
    { headers }
  );
  if (!r.ok) {
    r = await fetch(
      `${SB_URL}/rest/v1/gigs?id=eq.${gigId}&select=id,employer_id,title,mode,work_date,hours,hours_text,start_time,end_time,slots,simultaneous_staff,total_worker_limit,partial_coverage_accepted,rate,comp_type,scheduling_mode,status,description,requirements`,
      { headers }
    );
  }
  if (!r.ok) {
    r = await fetch(
      `${SB_URL}/rest/v1/gigs?id=eq.${gigId}&select=id,employer_id,title,mode,work_date,hours,hours_text,start_time,end_time,slots,rate,comp_type,status,description,requirements`,
      { headers }
    );
  }
  if (!r.ok) return null;
  const rows = await r.json().catch(() => []);
  const row = Array.isArray(rows) ? rows[0] || null : null;
  return row ? hydrateGigStaffingForCalc(row) : null;
}

async function fetchProfileAgeContext(userId, token) {
  if (!userId || !token) return null;
  const r = await fetch(
    `${SB_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=id,role,birthdate,consent_status`,
    { headers: { apikey: SB_PK, Authorization: `Bearer ${token}` } }
  );
  if (!r.ok) return null;
  const rows = await r.json().catch(() => []);
  return Array.isArray(rows) ? rows[0] || null : null;
}

async function fetchSupabaseAppsForGig(gigId, token) {
  if (!token) return [];
  const headers = { apikey: SB_PK, Authorization: `Bearer ${token}` };
  let r = await fetch(
    `${SB_URL}/rest/v1/applications?gig_id=eq.${gigId}&select=id,gig_id,student_id,status,availability,avail_start,avail_end,assigned_start,assigned_end,actual_hours,no_show`,
    { headers }
  );
  if (!r.ok) {
    r = await fetch(
      `${SB_URL}/rest/v1/applications?gig_id=eq.${gigId}&select=id,gig_id,student_id,status,availability,no_show`,
      { headers }
    );
  }
  if (!r.ok) return [];
  const rows = await r.json().catch(() => []);
  return Array.isArray(rows) ? rows : [];
}

export async function onRequestPost({ request }) {
  const auth = String(request.headers.get("authorization") || "");
  if (!auth.startsWith("Bearer ")) {
    return Response.json({ ok: false, error: "Sign in required" }, { status: 401 });
  }
  const token = auth.slice(7).trim();
  if (!token) return Response.json({ ok: false, error: "Sign in required" }, { status: 401 });

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON payload" }, { status: 400 });
  }

  const action = String(body?.action || "");
  const allowedActions = [
    "validate_post",
    "apply",
    "accept",
    "mark_filled",
    "modify_schedule",
    "increase_limit",
    "accept_partial",
    "adjust_schedule",
    "verify_pin",
  ];
  const gigId = Number(body?.gigId);
  if (!allowedActions.includes(action) || (action !== "validate_post" && (!Number.isInteger(gigId) || gigId <= 0))) {
    return Response.json({ ok: false, error: "Invalid validation request" }, { status: 400 });
  }

  try {
    const uRes = await fetch(`${SB_URL}/auth/v1/user`, {
      headers: { apikey: SB_PK, Authorization: `Bearer ${token}` },
    });
    if (!uRes.ok) return Response.json({ ok: false, error: "Invalid session" }, { status: 401 });
    const user = await uRes.json();
    if (!user?.id) return Response.json({ ok: false, error: "Invalid session" }, { status: 401 });

    if (action === "validate_post") {
      const check = validateGigPostingInput(body?.gig || {}, null, []);
      return Response.json(
        {
          ok: check.ok,
          error: check.errors[0] || "",
          errors: check.errors,
          agePolicy: check.agePolicy,
          schedulingMode: check.schedulingMode,
          simultaneousStaff: check.simultaneousStaff,
          totalWorkerLimit: check.totalWorkerLimit,
          feePerCompletedWorker: check.feePerCompletedWorker,
          estimatedMaxFeePhp: check.estimatedMaxFeePhp,
          capacitySummary: check.capacitySummary,
        },
        { status: check.ok ? 200 : 400 }
      );
    }

    const gig = await fetchSupabaseGigById(gigId, token);
    if (!gig) return Response.json({ ok: false, error: "Gig not found" }, { status: 404 });
    const headers = { apikey: SB_PK, Authorization: `Bearer ${token}` };

    if (action === "apply") {
      let timeline = null;
      const rpcRes = await fetch(`${SB_URL}/rest/v1/rpc/get_gig_coverage`, {
        method: "POST",
        headers: { ...headers, "content-type": "application/json" },
        body: JSON.stringify({ p_gig_id: gigId }),
      });
      if (rpcRes.ok) {
        const rows = await rpcRes.json().catch(() => []);
        if (Array.isArray(rows) && rows.length) timeline = buildCoverageTimelineFromPublicRows(gig, rows);
      }
      let stuAppsRes = await fetch(
        `${SB_URL}/rest/v1/applications?student_id=eq.${encodeURIComponent(user.id)}&select=id,gig_id,student_id,status,availability,avail_start,avail_end,assigned_start,assigned_end,gigs(id,title,mode,work_date,hours,hours_text,start_time,end_time,scheduling_mode,age_policy)`,
        { headers }
      );
      if (!stuAppsRes.ok) {
        stuAppsRes = await fetch(
          `${SB_URL}/rest/v1/applications?student_id=eq.${encodeURIComponent(user.id)}&select=id,gig_id,student_id,status,availability,gigs(id,title,mode,work_date,hours,hours_text,start_time,end_time)`,
          { headers }
        );
      }
      const stuApps = stuAppsRes.ok ? await stuAppsRes.json().catch(() => []) : [];
      const studentProfile = await fetchProfileAgeContext(user.id, token);
      const gigLookup = {};
      for (const sa of Array.isArray(stuApps) ? stuApps : []) {
        if (sa?.gigs?.id) gigLookup[sa.gigs.id] = { ...sa.gigs, d: sa.gigs.work_date, t: sa.gigs.title };
      }
      const check = validateStudentShiftSelection(
        gig,
        { startTime: body?.startTime, endTime: body?.endTime, workDate: gig.work_date },
        {
          timeline: timeline || buildShiftCoverageTimeline(gig, []),
          studentApps: Array.isArray(stuApps) ? stuApps : [],
          gigLookup,
          studentProfile,
        }
      );
      return Response.json(
        {
          ok: check.ok,
          error: check.errors[0] || "",
          validation: check,
          coverage: sanitizeCoverageForPublic(timeline),
        },
        { status: check.ok ? 200 : 409 }
      );
    }

    if (action === "verify_pin") {
      const appId = Number(body?.applicationId ?? body?.appId);
      const pin = String(body?.pin || "").replace(/\D/g, "").slice(0, 4);
      if (!Number.isInteger(appId) || appId <= 0 || pin.length !== 4) {
        return Response.json({ ok: false, error: "Valid 4-digit PIN and application ID required" }, { status: 400 });
      }
      const key = `${user.id}:${appId}`;
      const existing = PIN_FAIL_BUCKETS.get(key) || [];
      const preLock = computePinAttemptThrottle(existing, Date.now());
      if (preLock.locked) {
        return Response.json({ ok: false, error: `Too many wrong check-in PIN attempts. Try again in ${preLock.remainingMinutes} min.` }, { status: 429 });
      }
      const appRes = await fetch(
        `${SB_URL}/rest/v1/applications?id=eq.${appId}&gig_id=eq.${gigId}&student_id=eq.${encodeURIComponent(user.id)}&select=id,status`,
        { headers }
      );
      const appRows = appRes.ok ? await appRes.json().catch(() => []) : [];
      const stuApp = Array.isArray(appRows) ? appRows[0] : null;
      if (!stuApp || stuApp.status !== "Accepted") {
        return Response.json({ ok: false, error: "Only accepted applicants can verify a shift check-in PIN." }, { status: 403 });
      }
      const expectedDated = generateCheckInCode(gig.id, user.id, appId, gig.work_date);
      const expectedLegacy = generateCheckInCode(gig.id, user.id, appId);
      if (pin !== expectedDated && pin !== expectedLegacy) {
        const nextFails = [...existing.filter((t) => Date.now() - t < 900000), Date.now()];
        PIN_FAIL_BUCKETS.set(key, nextFails);
        const postLock = computePinAttemptThrottle(nextFails, Date.now());
        return Response.json(
          { ok: false, error: postLock.locked ? `Too many wrong PIN attempts. Locked for ${postLock.remainingMinutes} min.` : `Check-in PIN doesn't match (${postLock.attemptsRemaining} tries left).` },
          { status: postLock.locked ? 429 : 403 }
        );
      }
      PIN_FAIL_BUCKETS.delete(key);
      return Response.json({ ok: true });
    }

    if (gig.employer_id !== user.id && action !== "modify_schedule") {
      return Response.json({ ok: false, error: "Only the gig employer can validate staffing actions" }, { status: 403 });
    }

    const gigApps = await fetchSupabaseAppsForGig(gigId, token);

    if (action === "mark_filled") {
      const verdict = canMarkGigFullyStaffed(gig, gigApps);
      return Response.json(
        {
          ok: verdict.allowed,
          error: verdict.reason,
          uncoveredGaps: verdict.uncoveredGaps,
          coverage: sanitizeCoverageForPublic(verdict.timeline),
        },
        { status: verdict.allowed ? 200 : 409 }
      );
    }

    if (action === "increase_limit") {
      const verdict = validateTotalWorkerLimitIncrease(
        gig,
        body?.newLimit,
        gigApps,
        body?.explicitApproval === true || body?.approvedExplicitly === true
      );
      return Response.json({ ok: verdict.ok, error: verdict.reason, verdict }, { status: verdict.ok ? 200 : 409 });
    }

    if (action === "accept_partial") {
      const verdict = canAcceptPartialCoverage(gig, gigApps);
      return Response.json(
        {
          ok: verdict.allowed,
          error: verdict.reason,
          estimatedServiceFeePhp: verdict.estimatedServiceFeePhp || 0,
          uncoveredGaps: verdict.uncoveredGaps || [],
          coverage: sanitizeCoverageForPublic(verdict.timeline),
        },
        { status: verdict.allowed ? 200 : 409 }
      );
    }

    const appId = Number(body?.applicationId ?? body?.appId);
    const targetApp = gigApps.find((a) => Number(a.id) === appId);
    if (!targetApp) {
      return Response.json({ ok: false, error: "Application not found" }, { status: 404 });
    }

    if (action === "accept") {
      const candidate = {
        ...targetApp,
        assigned_start: body?.startTime || targetApp.assigned_start || targetApp.avail_start,
        assigned_end: body?.endTime || targetApp.assigned_end || targetApp.avail_end,
      };
      const ap = getGigAgePolicy(gig);
      const stuProf = await fetchProfileAgeContext(targetApp.student_id, token);
      if (stuProf) {
        const ageInfo = classifyAccountAge(stuProf);
        const win = parseAppTimeWindow(candidate, gig);
        if (ap === "adults_18_plus" && !ageInfo.isAdult) {
          return Response.json({ ok: false, error: "This 18+ night/adult shift can only accept verified 18+ workers." }, { status: 409 });
        }
        if (ageInfo.isMinor && (win.startMin < 6 * 60 || win.endMin > 20 * 60)) {
          return Response.json({ ok: false, error: "Minors (15–17) may only be assigned daytime hours before 8:00 PM." }, { status: 409 });
        }
      }
      const fit = evaluateApplicantCoverageFit(candidate, gig, gigApps, [], {});
      return Response.json(
        {
          ok: fit.canAccept,
          error: fit.blockReason,
          fit,
          settings: getGigStaffingSettings(gig),
        },
        { status: fit.canAccept ? 200 : 409 }
      );
    }

    if (action === "modify_schedule" || action === "adjust_schedule") {
      const check = validateScheduleModificationRequest(
        targetApp,
        gig,
        body?.newStart ?? body?.startTime,
        body?.newEnd ?? body?.endTime,
        { checkCapacity: action === "adjust_schedule" ? true : !!body?.checkCapacity, gigApps }
      );
      return Response.json({ ok: check.ok, error: check.reason, modification: check }, { status: check.ok ? 200 : 409 });
    }

    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false, error: "Validation service unavailable" }, { status: 502 });
  }
}
