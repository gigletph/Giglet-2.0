import {
  buildCoverageTimelineFromPublicRows,
  buildShiftCoverageTimeline,
  canAcceptPartialCoverage,
  canMarkGigFullyStaffed,
  classifyAccountAge,
  computePinAttemptThrottle,
  evaluateApplicantCoverageFit,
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
import { hmacSha256Hex, timingSafeHexEqual } from "./sms-verify.js";

const SB_URL = "https://hqyasaqcvmziooegipap.supabase.co";
const SB_PK = "sb_publishable_Pl1BXfn2IXsx3pQD3Ognqg_Ezx8ZApQ";
const PIN_FAIL_BUCKETS = new Map();

export function validateManilaCheckInWindow(gig, app, nowDate = new Date()) {
  if (!gig || !app) return { ok: false, status: "invalid", lateMinutes: 0, isLate: false, reason: "Shift record missing." };
  if (app.status !== "Accepted") {
    return { ok: false, status: "not_accepted", lateMinutes: 0, isLate: false, reason: "Only Accepted shifts can be checked in." };
  }
  if (app.checked_in) {
    return { ok: false, status: "already_used", lateMinutes: 0, isLate: false, reason: "4-digit check-in PIN already used for this shift." };
  }
  const ds = String(gig.d ?? gig.work_date ?? "");
  const win = parseAppTimeWindow(app, gig);
  const st = win.startTime || String(gig.stt ?? gig.start_time ?? "08:00");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ds)) {
    return { ok: true, status: "on_time", lateMinutes: 0, isLate: false, reason: "" };
  }
  const sMin = win.startMin ?? 8 * 60;
  const eMin = win.endMin ?? 17 * 60;
  const [y, m, d] = ds.split("-").map(Number);
  const manilaOffsetMs = 8 * 3600 * 1000;
  const startUtcMs = Date.UTC(y, m - 1, d, Math.floor(sMin / 60), sMin % 60, 0) - manilaOffsetMs;
  let endUtcMs = Date.UTC(y, m - 1, d, Math.floor(eMin / 60), eMin % 60, 0) - manilaOffsetMs;
  if (endUtcMs <= startUtcMs) endUtcMs += 24 * 3600 * 1000;
  const nowMs = nowDate.getTime();
  const earliestMs = startUtcMs - 30 * 60 * 1000;
  const latestMs = endUtcMs + 120 * 60 * 1000;
  if (nowMs < earliestMs) {
    return {
      ok: false,
      status: "too_early",
      lateMinutes: 0,
      isLate: false,
      reason: `Check-in opens 30 minutes before shift start (${st} on ${ds}, PHT).`,
    };
  }
  if (nowMs > latestMs) {
    return {
      ok: false,
      status: "expired",
      lateMinutes: 0,
      isLate: false,
      reason: "Shift check-in window has closed (more than 2 hours past shift end, PHT).",
    };
  }
  const lateMinutes = Math.max(0, Math.round((nowMs - startUtcMs) / 60000));
  return {
    ok: true,
    status: lateMinutes > 15 ? "late" : "on_time",
    lateMinutes,
    isLate: lateMinutes > 15,
    reason: lateMinutes > 15 ? `Checked in ${lateMinutes} min after start time.` : "Checked in on time.",
  };
}

async function deriveServerSecretPin(gigId, studentId, appId, workDate, secret) {
  const hex = await hmacSha256Hex(secret, `checkin:${gigId}:${studentId}:${appId}:${workDate || ""}`);
  const num = parseInt(hex.slice(0, 8), 16) % 9000;
  return String(1000 + num);
}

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
    `${SB_URL}/rest/v1/applications?gig_id=eq.${gigId}&select=id,gig_id,student_id,status,availability,avail_start,avail_end,assigned_start,assigned_end,actual_hours,no_show,checked_in`,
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

function normPhone(p) {
  const d = String(p || "").replace(/\D/g, "");
  if (d.startsWith("639") && d.length === 12) return "0" + d.slice(2);
  if (d.startsWith("9") && d.length === 10) return "0" + d;
  return d;
}

async function checkCrossRoleWithServiceRole(gig, user, token, serviceKey) {
  // 1. Try SECURITY DEFINER RPC first
  const rpcRes = await fetch(`${SB_URL}/rest/v1/rpc/check_cross_role_conflict`, {
    method: "POST",
    headers: { apikey: SB_PK, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_gig_id: gig.id }),
  });
  if (rpcRes.ok) {
    const out = await rpcRes.json().catch(() => null);
    if (out && typeof out.conflict === "boolean") {
      return out.conflict ? { conflict: true, reason: out.reason || "Cannot apply to a listing posted from your own email or mobile number." } : { conflict: false };
    }
  }
  if (!serviceKey || !gig?.employer_id || !user?.id) return { conflict: false };
  const myEmail = String(user.email || "").trim().toLowerCase();
  const [empAuthRes, profsRes] = await Promise.all([
    fetch(`${SB_URL}/auth/v1/admin/users/${encodeURIComponent(gig.employer_id)}`, {
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
    }),
    fetch(`${SB_URL}/rest/v1/profiles?id=in.(${encodeURIComponent(user.id)},${encodeURIComponent(gig.employer_id)})&select=id,phone`, {
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
    }),
  ]);
  const empUser = empAuthRes.ok ? await empAuthRes.json().catch(() => null) : null;
  const empEmail = String(empUser?.email || "").trim().toLowerCase();
  if (myEmail && empEmail && myEmail === empEmail) {
    return { conflict: true, reason: "Self-dealing blocked: this gig belongs to an employer account sharing your email address." };
  }
  const profRows = profsRes.ok ? await profsRes.json().catch(() => []) : [];
  if (Array.isArray(profRows) && profRows.length === 2) {
    const myPhone = normPhone(profRows.find((r) => r.id === user.id)?.phone);
    const empPhone = normPhone(profRows.find((r) => r.id === gig.employer_id)?.phone);
    if (myPhone && empPhone && myPhone === empPhone) {
      return { conflict: true, reason: "Self-dealing blocked: employer and worker accounts cannot share the same mobile number." };
    }
  }
  return { conflict: false };
}

export async function handleShiftValidateRequest(request, env = {}, bodyOverride = null) {
  const auth = String(request.headers.get("authorization") || "");
  if (!auth.startsWith("Bearer ")) {
    return { status: 401, body: { ok: false, error: "Sign in required" } };
  }
  const token = auth.slice(7).trim();
  if (!token) return { status: 401, body: { ok: false, error: "Sign in required" } };

  const body = bodyOverride ?? (await request.json().catch(() => null));
  if (!body || typeof body !== "object") {
    return { status: 400, body: { ok: false, error: "Invalid JSON payload" } };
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
    "get_pin",
  ];
  const gigId = Number(body?.gigId);
  if (
    !allowedActions.includes(action) ||
    (!["validate_post", "get_pin"].includes(action) && (!Number.isInteger(gigId) || gigId <= 0))
  ) {
    return { status: 400, body: { ok: false, error: "Invalid validation request" } };
  }

  const serviceKey = String(env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const pinSecret = String(env.SMS_OTP_SECRET || serviceKey || "").trim();

  try {
    const uRes = await fetch(`${SB_URL}/auth/v1/user`, {
      headers: { apikey: SB_PK, Authorization: `Bearer ${token}` },
    });
    if (!uRes.ok) return { status: 401, body: { ok: false, error: "Invalid session" } };
    const user = await uRes.json();
    if (!user?.id) return { status: 401, body: { ok: false, error: "Invalid session" } };

    if (action === "validate_post") {
      const check = validateGigPostingInput(body?.gig || {}, null, []);
      return {
        status: check.ok ? 200 : 400,
        body: {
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
      };
    }

    if (action === "get_pin") {
      // Employer/Admin fetch PINs via SECURITY DEFINER RPC or service-role table/secret fallback
      const rpcRes = await fetch(`${SB_URL}/rest/v1/rpc/get_employer_application_pins`, {
        method: "POST",
        headers: { apikey: SB_PK, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ p_gig_id: Number.isInteger(gigId) && gigId > 0 ? gigId : null }),
      });
      if (rpcRes.ok) {
        const rows = await rpcRes.json().catch(() => []);
        const pins = {};
        if (Array.isArray(rows)) {
          for (const row of rows) {
            if (row?.application_id && row?.pin_code) pins[String(row.application_id)] = String(row.pin_code);
          }
        }
        return { status: 200, body: { ok: true, pins } };
      }

      if (!pinSecret) {
        return { status: 200, body: { ok: true, pins: {} } };
      }
      const pins = {};
      if (Number.isInteger(gigId) && gigId > 0) {
        const gig = await fetchSupabaseGigById(gigId, token);
        if (!gig || gig.employer_id !== user.id) {
          return { status: 403, body: { ok: false, error: "Only the gig employer can view worker check-in PINs." } };
        }
        const gigApps = await fetchSupabaseAppsForGig(gigId, token);
        if (serviceKey) {
          const ckRes = await fetch(
            `${SB_URL}/rest/v1/application_checkins?gig_id=eq.${gigId}&select=application_id,pin_code`,
            { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
          );
          if (ckRes.ok) {
            const ckRows = await ckRes.json().catch(() => []);
            for (const row of Array.isArray(ckRows) ? ckRows : []) {
              if (row?.application_id && row?.pin_code) pins[String(row.application_id)] = String(row.pin_code);
            }
          }
        }
        for (const a of gigApps) {
          if (a.status === "Accepted" && !pins[String(a.id)]) {
            pins[String(a.id)] = await deriveServerSecretPin(gig.id, a.student_id, a.id, gig.work_date, pinSecret);
          }
        }
        return { status: 200, body: { ok: true, pins } };
      }

      // Bulk lookup across all gigs owned by the signed-in employer
      const myGigsRes = await fetch(
        `${SB_URL}/rest/v1/gigs?employer_id=eq.${encodeURIComponent(user.id)}&select=id,work_date`,
        { headers: { apikey: SB_PK, Authorization: `Bearer ${token}` } }
      );
      const myGigs = myGigsRes.ok ? await myGigsRes.json().catch(() => []) : [];
      const gigMap = new Map((Array.isArray(myGigs) ? myGigs : []).map((g) => [Number(g.id), g]));
      if (gigMap.size) {
        const ids = [...gigMap.keys()].join(",");
        if (serviceKey) {
          const ckRes = await fetch(
            `${SB_URL}/rest/v1/application_checkins?gig_id=in.(${ids})&select=application_id,pin_code`,
            { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
          );
          if (ckRes.ok) {
            const ckRows = await ckRes.json().catch(() => []);
            for (const row of Array.isArray(ckRows) ? ckRows : []) {
              if (row?.application_id && row?.pin_code) pins[String(row.application_id)] = String(row.pin_code);
            }
          }
        }
        const appsRes = await fetch(
          `${SB_URL}/rest/v1/applications?gig_id=in.(${ids})&status=eq.Accepted&select=id,gig_id,student_id`,
          { headers: { apikey: SB_PK, Authorization: `Bearer ${token}` } }
        );
        const acceptedApps = appsRes.ok ? await appsRes.json().catch(() => []) : [];
        for (const a of Array.isArray(acceptedApps) ? acceptedApps : []) {
          if (!pins[String(a.id)]) {
            const gRow = gigMap.get(Number(a.gig_id));
            pins[String(a.id)] = await deriveServerSecretPin(a.gig_id, a.student_id, a.id, gRow?.work_date || "", pinSecret);
          }
        }
      }
      return { status: 200, body: { ok: true, pins } };
    }

    const gig = await fetchSupabaseGigById(gigId, token);
    if (!gig) return { status: 404, body: { ok: false, error: "Gig not found" } };
    const headers = { apikey: SB_PK, Authorization: `Bearer ${token}` };

    if (action === "apply") {
      const conflict = await checkCrossRoleWithServiceRole(gig, user, token, serviceKey);
      if (conflict.conflict) {
        return { status: 403, body: { ok: false, error: conflict.reason } };
      }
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
      return {
        status: check.ok ? 200 : 409,
        body: {
          ok: check.ok,
          error: check.errors[0] || "",
          validation: check,
          coverage: sanitizeCoverageForPublic(timeline),
        },
      };
    }

    if (action === "verify_pin") {
      const appId = Number(body?.applicationId ?? body?.appId);
      const pin = String(body?.pin || "").replace(/\D/g, "").slice(0, 4);
      if (!Number.isInteger(appId) || appId <= 0 || pin.length !== 4) {
        return { status: 400, body: { ok: false, error: "Valid 4-digit PIN and application ID required" } };
      }

      const key = `${user.id}:${appId}`;
      const existing = PIN_FAIL_BUCKETS.get(key) || [];
      const preLock = computePinAttemptThrottle(existing, Date.now());
      if (preLock.locked) {
        return {
          status: 429,
          body: { ok: false, error: `Too many wrong check-in PIN attempts. Try again in ${preLock.remainingMinutes} min.` },
        };
      }

      const appRes = await fetch(
        `${SB_URL}/rest/v1/applications?id=eq.${appId}&gig_id=eq.${gigId}&student_id=eq.${encodeURIComponent(user.id)}&select=id,status,checked_in,avail_start,avail_end,assigned_start,assigned_end`,
        { headers }
      );
      const appRows = appRes.ok ? await appRes.json().catch(() => []) : [];
      const stuApp = Array.isArray(appRows) ? appRows[0] : null;
      if (!stuApp || stuApp.status !== "Accepted") {
        return { status: 403, body: { ok: false, error: "Only accepted applicants can verify a shift check-in PIN." } };
      }

      // 1. Server-side Manila clock check (prevents client clock tampering)
      const winCheck = validateManilaCheckInWindow(gig, stuApp, new Date());
      if (!winCheck.ok) {
        return { status: 409, body: { ok: false, status: winCheck.status, error: winCheck.reason } };
      }

      // 2. Try database SECURITY DEFINER RPC `verify_application_checkin_pin`
      const rpcPinRes = await fetch(`${SB_URL}/rest/v1/rpc/verify_application_checkin_pin`, {
        method: "POST",
        headers: { ...headers, "content-type": "application/json" },
        body: JSON.stringify({ p_app_id: appId, p_pin: pin }),
      });
      if (rpcPinRes.ok) {
        const verdict = await rpcPinRes.json().catch(() => null);
        if (verdict && verdict.ok === true) {
          PIN_FAIL_BUCKETS.delete(key);
          return { status: 200, body: { ok: true, winCheck } };
        }
        const errMsg = verdict?.error || "Check-in PIN verification failed.";
        return { status: verdict?.locked ? 429 : 403, body: { ok: false, error: errMsg } };
      }

      // 3. Fallback when SQL migration hasn't added RPC yet: verify via service_role application_checkins or server-only HMAC secret
      if (!pinSecret) {
        return { status: 503, body: { ok: false, error: "Server check-in PIN secret is not configured." } };
      }
      let storedPin = "";
      if (serviceKey) {
        const ckRes = await fetch(
          `${SB_URL}/rest/v1/application_checkins?application_id=eq.${appId}&select=pin_code&limit=1`,
          { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
        );
        if (ckRes.ok) {
          const ckRows = await ckRes.json().catch(() => []);
          if (Array.isArray(ckRows) && ckRows[0]?.pin_code) storedPin = String(ckRows[0].pin_code);
        }
      }
      const expectedServerPin =
        storedPin || (await deriveServerSecretPin(gig.id, user.id, appId, gig.work_date, pinSecret));
      if (!timingSafeHexEqual(pin, expectedServerPin)) {
        const nextFails = [...existing.filter((t) => Date.now() - t < 900000), Date.now()];
        PIN_FAIL_BUCKETS.set(key, nextFails);
        const postLock = computePinAttemptThrottle(nextFails, Date.now());
        return {
          status: postLock.locked ? 429 : 403,
          body: {
            ok: false,
            error: postLock.locked
              ? `Too many wrong PIN attempts. Locked for ${postLock.remainingMinutes} min.`
              : `Check-in PIN doesn't match (${postLock.attemptsRemaining} tries left).`,
          },
        };
      }
      PIN_FAIL_BUCKETS.delete(key);
      return { status: 200, body: { ok: true, winCheck } };
    }

    if (gig.employer_id !== user.id && action !== "modify_schedule") {
      return { status: 403, body: { ok: false, error: "Only the gig employer can validate staffing actions" } };
    }

    const gigApps = await fetchSupabaseAppsForGig(gigId, token);

    if (action === "mark_filled") {
      const verdict = canMarkGigFullyStaffed(gig, gigApps);
      return {
        status: verdict.allowed ? 200 : 409,
        body: {
          ok: verdict.allowed,
          error: verdict.reason,
          uncoveredGaps: verdict.uncoveredGaps,
          coverage: sanitizeCoverageForPublic(verdict.timeline),
        },
      };
    }

    if (action === "increase_limit") {
      const verdict = validateTotalWorkerLimitIncrease(
        gig,
        body?.newLimit,
        gigApps,
        body?.explicitApproval === true || body?.approvedExplicitly === true
      );
      return {
        status: verdict.ok ? 200 : 409,
        body: { ok: verdict.ok, error: verdict.reason, verdict },
      };
    }

    if (action === "accept_partial") {
      const verdict = canAcceptPartialCoverage(gig, gigApps);
      return {
        status: verdict.allowed ? 200 : 409,
        body: {
          ok: verdict.allowed,
          error: verdict.reason,
          estimatedServiceFeePhp: verdict.estimatedServiceFeePhp || 0,
          uncoveredGaps: verdict.uncoveredGaps || [],
          coverage: sanitizeCoverageForPublic(verdict.timeline),
        },
      };
    }

    const appId = Number(body?.applicationId ?? body?.appId);
    const targetApp = gigApps.find((a) => Number(a.id) === appId);
    if (!targetApp) {
      return { status: 404, body: { ok: false, error: "Application not found" } };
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
          return { status: 409, body: { ok: false, error: "This 18+ night/adult shift can only accept verified 18+ workers." } };
        }
        if (ageInfo.isMinor && (win.startMin < 6 * 60 || win.endMin > 20 * 60)) {
          return { status: 409, body: { ok: false, error: "Minors (15–17) may only be assigned daytime hours before 8:00 PM." } };
        }
      }
      const fit = evaluateApplicantCoverageFit(candidate, gig, gigApps, [], {});
      return {
        status: fit.canAccept ? 200 : 409,
        body: {
          ok: fit.canAccept,
          error: fit.blockReason,
          fit,
          settings: getGigStaffingSettings(gig),
        },
      };
    }

    if (action === "modify_schedule" || action === "adjust_schedule") {
      const check = validateScheduleModificationRequest(
        targetApp,
        gig,
        body?.newStart ?? body?.startTime,
        body?.newEnd ?? body?.endTime,
        { checkCapacity: action === "adjust_schedule" ? true : !!body?.checkCapacity, gigApps }
      );
      return {
        status: check.ok ? 200 : 409,
        body: { ok: check.ok, error: check.reason, modification: check },
      };
    }

    return { status: 200, body: { ok: true } };
  } catch {
    return { status: 502, body: { ok: false, error: "Validation service unavailable" } };
  }
}

export async function onRequestPost({ request, env }) {
  const res = await handleShiftValidateRequest(request, env);
  return Response.json(res.body, { status: res.status, headers: res.headers || {} });
}
