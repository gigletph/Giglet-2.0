import { buildShiftCoverageTimeline, sanitizeCoverageForPublic } from "../../js/logic.js";

export async function onRequestPost({ request }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON payload" }, { status: 400 });
  }
  const gig = body?.gig;
  const apps = Array.isArray(body?.apps) ? body.apps : [];
  if (!gig || typeof gig !== "object") {
    return Response.json({ ok: false, error: "Gig schedule payload is required" }, { status: 400 });
  }
  const tl = buildShiftCoverageTimeline(gig, apps);
  return Response.json({ ok: true, coverage: sanitizeCoverageForPublic(tl) });
}
