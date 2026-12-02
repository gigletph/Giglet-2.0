import { calculatePay } from "../../js/logic.js";

const SB_URL = "https://hqyasaqcvmziooegipap.supabase.co";
const SB_PK = "sb_publishable_Pl1BXfn2IXsx3pQD3Ognqg_Ezx8ZApQ";

function safeReturnBase(reqUrl, originHeader) {
  const u = new URL(reqUrl);
  if (originHeader) {
    try {
      const o = new URL(originHeader);
      if ((o.protocol === "https:" || o.protocol === "http:") && o.host === u.host) {
        return o.origin;
      }
    } catch {}
  }
  return u.origin;
}

export async function onRequestGet({ env }) {
  return Response.json({ ok: true, hasPayMongo: !!env.PAYMONGO_SECRET_KEY });
}

export async function onRequestPost({ request, env }) {
  const secret = env.PAYMONGO_SECRET_KEY;
  if (!secret) {
    return Response.json(
      { error: "PayMongo online checkout is not configured. Use Direct Transfer (GCash, Maya, MariBank, or Cash) for ₱0 fees." },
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
  const appId = Number(body?.applicationId);
  if (!Number.isInteger(appId) || appId <= 0) {
    return Response.json({ error: "Invalid application ID" }, { status: 400 });
  }

  try {
    const uRes = await fetch(`${SB_URL}/auth/v1/user`, {
      headers: { apikey: SB_PK, Authorization: `Bearer ${token}` },
    });
    if (!uRes.ok) return Response.json({ error: "Invalid session" }, { status: 401 });
    const user = await uRes.json();

    const aRes = await fetch(
      `${SB_URL}/rest/v1/applications?id=eq.${appId}&select=id,status,pay_status,gig_id,student_id,gigs(id,title,employer_id,rate,hours,hours_text,start_time,end_time)`,
      { headers: { apikey: SB_PK, Authorization: `Bearer ${token}` } }
    );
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

    const amountPhp = calculatePay(appRow.gigs);
    if (amountPhp < 20) {
      return Response.json({ error: "Online checkout requires at least ₱20" }, { status: 400 });
    }

    const base = safeReturnBase(request.url, request.headers.get("origin"));
    const pmAuth = btoa(`${secret}:`);
    const gigTitle = String(appRow.gigs.title || "Giglet Payout").slice(0, 100);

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
            description: `Giglet Payout #${appId} — ${gigTitle}`,
            line_items: [
              {
                currency: "PHP",
                amount: Math.round(amountPhp * 100),
                name: `Giglet Payout: ${gigTitle}`,
                quantity: 1,
              },
            ],
            payment_method_types: ["gcash", "paymaya", "qrph", "dob", "card"],
            success_url: `${base}/#employer?paid=${appId}`,
            cancel_url: `${base}/#employer`,
            reference_number: `GIGLET-${appId}`,
          },
        },
      }),
    });
    const pmJson = await pmRes.json();
    const checkoutUrl = pmJson?.data?.attributes?.checkout_url;
    if (!pmRes.ok || !checkoutUrl) {
      return Response.json({ error: pmJson?.errors?.[0]?.detail || "PayMongo checkout failed" }, { status: 502 });
    }
    return Response.json({
      ok: true,
      checkoutUrl,
      sessionId: pmJson?.data?.id || "",
      amountPhp,
    });
  } catch (e) {
    return Response.json({ error: e?.message || "Checkout failed" }, { status: 502 });
  }
}
