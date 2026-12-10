import { FEE, buildGatewayPaymentSummary, calculateApplicationPay, verifyPayMongoCheckoutSessionResult } from "../../js/logic.js";
import { isTrustedGigletOrigin } from "../_cors.js";

const SB_URL = "https://hqyasaqcvmziooegipap.supabase.co";
const SB_PK = "sb_publishable_Pl1BXfn2IXsx3pQD3Ognqg_Ezx8ZApQ";

function safeReturnBase(reqUrl, originHeader) {
  const u = new URL(reqUrl);
  if (originHeader) {
    try {
      const o = new URL(originHeader);
      if ((o.protocol === "https:" || o.protocol === "http:") && (o.host === u.host || isTrustedGigletOrigin(o.origin))) {
        return o.origin;
      }
    } catch {}
  }
  return u.origin;
}

async function createPayMongoSession({ secret, description, itemName, amountPhp, paymentMethods, successUrl, cancelUrl, referenceNumber, metadata }) {
  const pmAuth = btoa(`${secret}:`);
  const pmRes = await fetch("https://api.paymongo.com/v1/checkout_sessions", {
    method: "POST",
    headers: {
      Authorization: `Basic ${pmAuth}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      data: {
        attributes: {
          send_email_receipt: true,
          show_description: true,
          show_line_items: true,
          description,
          line_items: [
            {
              currency: "PHP",
              amount: Math.round(amountPhp * 100),
              name: itemName.slice(0, 120),
              quantity: 1,
            },
          ],
          payment_method_types: paymentMethods,
          success_url: successUrl,
          cancel_url: cancelUrl,
          reference_number: referenceNumber,
          metadata,
        },
      },
    }),
  });
  const pmJson = await pmRes.json();
  const checkoutUrl = pmJson?.data?.attributes?.checkout_url;
  if (!pmRes.ok || !checkoutUrl) {
    return { ok: false, error: pmJson?.errors?.[0]?.detail || "PayMongo checkout failed" };
  }
  return {
    ok: true,
    checkoutUrl,
    sessionId: pmJson?.data?.id || "",
    amountPhp,
    referenceNumber,
  };
}

export async function onRequestGet({ env }) {
  const hasPayMongo = !!env.PAYMONGO_SECRET_KEY;
  return Response.json({
    ok: true,
    hasPayMongo,
    gatewayName: hasPayMongo ? "PayMongo Instant + QR Ph Gateway" : "Built-In QR Ph / e-Wallet Gateway",
    methods: ["gcash", "paymaya", "qrph", "dob", "card"],
  });
}

export async function onRequestPost({ request, env }) {
  const secret = env.PAYMONGO_SECRET_KEY;
  if (!secret) {
    return Response.json(
      { error: "PayMongo online checkout key is not set on this host. Use the Built-In QR Ph / e-Wallet Gateway tab for ₱0 transfer fees." },
      { status: 503 }
    );
  }

  const auth = request.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ")) {
    return Response.json({ error: "Sign in required" }, { status: 401 });
  }
  const token = auth.slice(7).trim();
  if (!token) return Response.json({ error: "Sign in required" }, { status: 401 });

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const kind = String(body?.kind || "payout");
  if (!["payout", "fee_settlement", "verify_session"].includes(kind)) {
    return Response.json({ error: "Unsupported payment gateway action" }, { status: 400 });
  }

  try {
    const uRes = await fetch(`${SB_URL}/auth/v1/user`, {
      headers: { apikey: SB_PK, Authorization: `Bearer ${token}` },
    });
    if (!uRes.ok) return Response.json({ error: "Invalid session" }, { status: 401 });
    const user = await uRes.json();
    if (!user?.id) return Response.json({ error: "Invalid session" }, { status: 401 });

    const base = safeReturnBase(request.url, request.headers.get("origin"));

    if (kind === "verify_session") {
      const sessionId = String(body?.sessionId || "").trim();
      if (!/^[a-zA-Z0-9_-]{8,90}$/.test(sessionId)) {
        return Response.json({ error: "Invalid checkout session ID" }, { status: 400 });
      }
      const pmAuth = btoa(`${secret}:`);
      const vRes = await fetch(`https://api.paymongo.com/v1/checkout_sessions/${encodeURIComponent(sessionId)}`, {
        headers: { Authorization: `Basic ${pmAuth}`, Accept: "application/json" },
      });
      if (!vRes.ok) {
        return Response.json({ error: "Could not verify PayMongo checkout session" }, { status: 502 });
      }
      const vJson = await vRes.json();
      const attrs = vJson?.data?.attributes || {};
      const expectedKind = body?.expectedKind ? String(body.expectedKind) : "";
      const verdict = verifyPayMongoCheckoutSessionResult(attrs, user.id, expectedKind);
      if (!verdict.ok) {
        return Response.json({ error: verdict.error }, { status: verdict.status });
      }
      return Response.json({
        ok: true,
        paid: verdict.paid,
        status: verdict.payState,
        kind: verdict.kind,
        amountPhp: verdict.amountPhp,
        gigsCount: verdict.gigsCount,
        appId: verdict.appId,
        sessionId,
        referenceNumber: verdict.referenceNumber,
        metadata: verdict.metadata,
      });
    }

    if (kind === "fee_settlement") {
      const aRes = await fetch(
        `${SB_URL}/rest/v1/applications?status=eq.Completed&fee_paid=eq.false&select=id,pay_status,fee_waived,note,gig_id,gigs!inner(id,employer_id)&gigs.employer_id=eq.${encodeURIComponent(user.id)}`,
        { headers: { apikey: SB_PK, Authorization: `Bearer ${token}` } }
      );
      if (!aRes.ok) return Response.json({ error: "Could not compute unpaid platform fees" }, { status: 403 });
      const rows = await aRes.json();
      const billable = (Array.isArray(rows) ? rows : []).filter(
        (r) => r.pay_status !== "no_show" && !r.fee_waived && !String(r.note || "").includes("[FEE_WAIVED]")
      );
      const dueCount = billable.length;
      const summary = buildGatewayPaymentSummary("fee_settlement", { gigsCount: dueCount, feePerGig: FEE });
      if (!dueCount || summary.amountPhp < 20) {
        return Response.json({ error: "No eligible unpaid platform fees (minimum ₱20)" }, { status: 400 });
      }
      const ref = `GIGFEE-${Date.now().toString().slice(-6)}`;
      const out = await createPayMongoSession({
        secret,
        description: summary.label,
        itemName: summary.label,
        amountPhp: summary.amountPhp,
        paymentMethods: ["gcash", "paymaya", "qrph", "dob", "card"],
        successUrl: `${base}/employer?fee_paid=1&session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl: `${base}/employer`,
        referenceNumber: ref,
        metadata: {
          kind: "fee_settlement",
          uid: user.id,
          gigsCount: String(dueCount),
          expectedAmountPhp: String(summary.amountPhp),
          ref,
        },
      });
      if (!out.ok) return Response.json({ error: out.error }, { status: 502 });
      return Response.json(out);
    }

    // Default: kind === "payout"
    const appId = Number(body?.applicationId);
    if (!Number.isInteger(appId) || appId <= 0) {
      return Response.json({ error: "Invalid application ID" }, { status: 400 });
    }
    let aRes = await fetch(
      `${SB_URL}/rest/v1/applications?id=eq.${appId}&select=id,status,pay_status,availability,avail_start,avail_end,assigned_start,assigned_end,actual_hours,gig_id,student_id,gigs(id,title,employer_id,rate,hours,hours_text,start_time,end_time,comp_type,scheduling_mode)`,
      { headers: { apikey: SB_PK, Authorization: `Bearer ${token}` } }
    );
    if (!aRes.ok) {
      aRes = await fetch(
        `${SB_URL}/rest/v1/applications?id=eq.${appId}&select=id,status,pay_status,availability,gig_id,student_id,gigs(id,title,employer_id,rate,hours,hours_text,start_time,end_time,comp_type)`,
        { headers: { apikey: SB_PK, Authorization: `Bearer ${token}` } }
      );
    }
    if (!aRes.ok) return Response.json({ error: "Could not verify gig application" }, { status: 403 });
    const rows = await aRes.json();
    const appRow = Array.isArray(rows) ? rows[0] : null;
    if (!appRow || !appRow.gigs || appRow.gigs.employer_id !== user.id) {
      return Response.json({ error: "Only the gig employer can initiate checkout" }, { status: 403 });
    }
    if (appRow.status !== "Completed") {
      return Response.json({ error: "Mark the gig as Completed before paying" }, { status: 400 });
    }
    if (appRow.pay_status === "confirmed") {
      return Response.json({ error: "This payout is already confirmed" }, { status: 400 });
    }

    const amountPhp = calculateApplicationPay(appRow, appRow.gigs);
    if (amountPhp < 20) {
      return Response.json({ error: "Online checkout requires at least ₱20" }, { status: 400 });
    }

    const gigTitle = String(appRow.gigs.title || "Giglet Payout").slice(0, 100);
    const out = await createPayMongoSession({
      secret,
      description: `Giglet Payout #${appId} — ${gigTitle}`,
      itemName: `Giglet Payout: ${gigTitle}`,
      amountPhp,
      paymentMethods: ["gcash", "paymaya", "qrph", "dob", "card"],
      successUrl: `${base}/employer?paid=${appId}&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${base}/employer`,
      referenceNumber: `GIGLET-${appId}`,
      metadata: {
        kind: "payout",
        uid: user.id,
        appId: String(appId),
        expectedAmountPhp: String(amountPhp),
      },
    });
    if (!out.ok) return Response.json({ error: out.error }, { status: 502 });
    return Response.json(out);
  } catch (e) {
    return Response.json({ error: e?.message || "Checkout failed" }, { status: 502 });
  }
}
