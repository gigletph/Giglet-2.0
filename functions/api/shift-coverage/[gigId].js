import {
  buildCoverageTimelineFromPublicRows,
  buildShiftCoverageTimeline,
  hydrateGigStaffingForCalc,
  sanitizeCoverageForPublic,
} from "../../../js/logic.js";

const SB_URL = "https://hqyasaqcvmziooegipap.supabase.co";
const SB_PK = "sb_publishable_Pl1BXfn2IXsx3pQD3Ognqg_Ezx8ZApQ";

async function fetchSupabaseGigById(gigId, token = "") {
  const headers = { apikey: SB_PK, ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  let r = await fetch(
    `${SB_URL}/rest/v1/gigs?id=eq.${gigId}&select=id,employer_id,title,work_date,hours,hours_text,start_time,end_time,slots,simultaneous_staff,total_worker_limit,partial_coverage_accepted,rate,comp_type,scheduling_mode,age_policy,status,description,requirements`,
    { headers }
  );
  if (!r.ok) {
    r = await fetch(
      `${SB_URL}/rest/v1/gigs?id=eq.${gigId}&select=id,employer_id,title,work_date,hours,hours_text,start_time,end_time,slots,rate,comp_type,status,description,requirements`,
      { headers }
    );
  }
  if (!r.ok) return null;
  const rows = await r.json().catch(() => []);
  const row = Array.isArray(rows) ? rows[0] || null : null;
  return row ? hydrateGigStaffingForCalc(row) : null;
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

export async function onRequestGet({ request, params }) {
  const gigId = Number(params?.gigId);
  if (!Number.isInteger(gigId) || gigId <= 0) {
    return Response.json({ ok: false, error: "Invalid gig ID" }, { status: 400 });
  }
  const auth = String(request.headers.get("authorization") || "");
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  try {
    const gig = await fetchSupabaseGigById(gigId, token);
    if (!gig) return Response.json({ ok: false, error: "Gig not found" }, { status: 404 });

    const rpcRes = await fetch(`${SB_URL}/rest/v1/rpc/get_gig_coverage`, {
      method: "POST",
      headers: {
        apikey: SB_PK,
        "content-type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ p_gig_id: gigId }),
    });
    if (rpcRes.ok) {
      const rows = await rpcRes.json().catch(() => []);
      if (Array.isArray(rows) && rows.length) {
        const tl = buildCoverageTimelineFromPublicRows(gig, rows);
        return Response.json({ ok: true, source: "rpc", coverage: sanitizeCoverageForPublic(tl) });
      }
    }

    const apps = await fetchSupabaseAppsForGig(gigId, token);
    const tl = buildShiftCoverageTimeline(gig, apps);
    return Response.json({
      ok: true,
      source: apps.length ? "applications" : "default",
      coverage: sanitizeCoverageForPublic(tl),
    });
  } catch {
    return Response.json({ ok: false, error: "Failed to compute live shift coverage" }, { status: 502 });
  }
}
