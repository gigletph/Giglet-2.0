// Pure, testable application logic for Giglet (shared by browser UI and Node tests)

export const FEE = 20;
export const MIN_RATE = 65;

export const MUNICIPALITIES = {
  "Koronadal City": [6.503, 124.847],
  "Banga": [6.414, 124.869],
  "Tantangan": [6.605, 124.745],
  "Norala": [6.526, 124.664],
  "Surallah": [6.367, 124.738],
  "Tupi": [6.332, 125.032],
  "Polomolok": [6.216, 125.068],
  "T'boli": [6.150, 124.583],
  "Lake Sebu": [6.200, 124.698],
  "Sto. Niño": [6.480, 124.730],
  "Tampakan": [6.450, 125.070],
};

export function parseTimeToken(tok) {
  if (!tok) return null;
  const s = String(tok).trim().toUpperCase().replace(/\./g, "");
  if (s === "12NN" || s === "12 NN" || s === "NOON") return 12 * 60;
  if (s === "12MN" || s === "12 MN" || s === "MIDNIGHT") return 0;
  const m = s.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM|NN|MN)?$/);
  if (!m) return null;
  let h = Number(m[1]);
  const mins = Number(m[2] || 0);
  const ap = m[3];
  if (Number.isNaN(h) || Number.isNaN(mins) || mins < 0 || mins >= 60) return null;
  if (ap === "NN" && h === 12) return 12 * 60 + mins;
  if (ap === "MN" && h === 12) return mins;
  if (ap === "PM" && h < 12) h += 12;
  if (ap === "AM" && h === 12) h = 0;
  if (h < 0 || h > 24) return null;
  return h * 60 + mins;
}

export function parseHoursFromText(hoursText) {
  if (!hoursText || typeof hoursText !== "string") return null;
  const parts = hoursText.split(/\s*(?:-|–|—|to)\s*/i);
  if (parts.length !== 2) return null;
  const start = parseTimeToken(parts[0]);
  const end = parseTimeToken(parts[1]);
  if (start == null || end == null || end <= start) return null;
  const hrs = Math.round(((end - start) / 60) * 100) / 100;
  return hrs > 0 && hrs <= 16 ? hrs : null;
}

export function computeEffectiveHours(gig) {
  if (!gig) return 0;
  if (gig.stt && gig.ett) {
    const s = parseTimeToken(gig.stt);
    const e = parseTimeToken(gig.ett);
    if (s != null && e != null && e > s) {
      return Math.round(((e - s) / 60) * 100) / 100;
    }
  }
  const parsed = parseHoursFromText(gig.h || gig.hours_text);
  if (parsed != null) return parsed;
  return Number(gig.hr ?? gig.hours ?? 0) || 0;
}

export function calculatePay(gig, customHours = null) {
  if (!gig) return 0;
  const rate = Number(gig.r ?? gig.rate ?? 0) || 0;
  const hrs = customHours != null ? Number(customHours) || 0 : computeEffectiveHours(gig);
  return Math.round(rate * hrs);
}

export function ageOf(birthdate, now = new Date()) {
  if (!birthdate) return null;
  const dob = new Date(birthdate + (String(birthdate).length === 10 ? "T00:00:00" : ""));
  if (Number.isNaN(dob.getTime())) return null;
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age--;
  return age;
}

export function assembleBirthdate(year, month, day) {
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  if (!y || !m || !d) return "";
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return "";
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function isValidPHPhone(val) {
  return /^09\d{9}$/.test(String(val || "").trim());
}

export function trustScore(st) {
  if (!st || !Number(st.done)) return null;
  const avg = Number(st.avg_rating) || 3;
  const done = Number(st.done) || 0;
  const noShows = Number(st.no_shows) || 0;
  return Math.max(0, Math.min(100, Math.round(avg * 14 + done * 4 + 20 - noShows * 25)));
}

export function explainTrustScore(st) {
  if (!st || !Number(st.done)) {
    return { score: null, summary: "Complete 1 verified gig to unlock your Trust Score (starts from 20 base + rating + completed gigs)." };
  }
  const avg = Number(st.avg_rating) || 3;
  const done = Number(st.done) || 0;
  const noShows = Number(st.no_shows) || 0;
  const ratingPts = Math.round(avg * 14);
  const donePts = done * 4;
  const penalty = noShows * 25;
  const score = Math.max(0, Math.min(100, Math.round(20 + ratingPts + donePts - penalty)));
  return {
    score,
    base: 20,
    ratingPts,
    donePts,
    penalty,
    summary: `20 base + ${ratingPts} rating (${avg.toFixed(1)}/5) + ${donePts} gigs (${done})${penalty ? ` − ${penalty} no-show(s)` : ""} = ${score}/100`,
  };
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

export function distanceBetweenTowns(fromTownOrCoords, toTown) {
  const dest = MUNICIPALITIES[toTown];
  if (!dest) return null;
  let origin = null;
  if (Array.isArray(fromTownOrCoords) && fromTownOrCoords.length === 2) {
    origin = fromTownOrCoords;
  } else if (typeof fromTownOrCoords === "string" && MUNICIPALITIES[fromTownOrCoords]) {
    origin = MUNICIPALITIES[fromTownOrCoords];
  }
  if (!origin) return null;
  return haversineKm(origin[0], origin[1], dest[0], dest[1]);
}

export function hasScheduleConflict(candidateGig, existingGigs = []) {
  if (!candidateGig || !candidateGig.d) return null;
  const cs = parseTimeToken(candidateGig.stt || "08:00") ?? 480;
  const ce = parseTimeToken(candidateGig.ett || "17:00") ?? 1020;
  return (
    existingGigs.find((eg) => {
      if (!eg || eg.d !== candidateGig.d || eg.id === candidateGig.id) return false;
      const es = parseTimeToken(eg.stt || "08:00") ?? 480;
      const ee = parseTimeToken(eg.ett || "17:00") ?? 1020;
      return cs < ee && es < ce;
    }) || null
  );
}

export function scoreSmartMatch(gig, prefs = {}, empMap = {}) {
  if (!gig) return { score: 0, reasons: [] };
  let score = 50;
  const reasons = [];
  if (prefs.town && gig.m === prefs.town) {
    score += 22;
    reasons.push(`📍 In ${gig.m}`);
  }
  if (prefs.category && gig.c === prefs.category) {
    score += 18;
    reasons.push(`🧰 Matches ${gig.c}`);
  }
  if (prefs.minRate && gig.r >= Number(prefs.minRate)) {
    score += 10;
    reasons.push(`₱${gig.r}/hr meets goal`);
  }
  if (prefs.window === "weekend" && gig.d) {
    const day = new Date(gig.d + "T00:00:00").getDay();
    if (day === 0 || day === 6) {
      score += 12;
      reasons.push("📅 Weekend schedule");
    }
  } else if (prefs.window === "after_class" && gig.stt) {
    const st = parseTimeToken(gig.stt);
    if (st != null && st >= 15 * 60) {
      score += 12;
      reasons.push("🕒 After-class shift");
    }
  }
  if (Array.isArray(prefs.skills) && prefs.skills.length) {
    const hay = `${gig.t} ${gig.c} ${gig.q || ""} ${gig.x || ""}`.toLowerCase();
    const skillHit = prefs.skills.find((s) => hay.includes(String(s).toLowerCase().split(" ")[0]));
    if (skillHit) {
      score += 10;
      reasons.push(`✨ Uses ${skillHit}`);
    }
  }
  if (empMap[gig.eid]?.verified) {
    score += 8;
    reasons.push("✔ Verified employer");
  }
  return { score: Math.min(99, score), reasons };
}

export function formatRating(r) {
  if (r == null || r === "" || Number.isNaN(Number(r))) return null;
  const num = Number(r);
  return `${num.toFixed(1)}/5`;
}

export function generateCheckInCode(gigId, studentId) {
  const seed = `${gigId || 0}:${studentId || "guest"}`;
  let hash = 5381;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) + hash + seed.charCodeAt(i)) >>> 0;
  }
  return String((hash % 9000) + 1000);
}

export function matchGigiGigs(query, gigs, empMap = {}) {
  const q = String(query || "").toLowerCase();
  if (!Array.isArray(gigs) || !gigs.length) return [];

  const matchedTown = Object.keys(MUNICIPALITIES).find((m) => q.includes(m.toLowerCase()));
  const minRateMatch = q.match(/(?:p|₱|php)\s*(\d{2,4})/);
  const minRate = minRateMatch ? Number(minRateMatch[1]) : 0;
  const wantsOnline = /\bonline\b|\bremote\b|\bwfh\b/.test(q);
  const wantsWeekend = /\bweekend\b|\bsaturday\b|\bsunday\b|\bsabado\b|\blinggo\b/.test(q);

  const keywords = q
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !["gig", "gigs", "find", "free", "need", "near", "what", "when", "can", "the", "for", "with", "this", "that", "any", "show", "suggest", "recommend"].includes(w));

  const scored = gigs.map((g) => {
    let score = 0;
    const empName = empMap[g.eid]?.name || "";
    const text = `${g.t} ${g.c} ${g.m} ${g.x} ${g.q} ${empName}`.toLowerCase();

    if (matchedTown && g.m === matchedTown) score += 40;
    if (minRate && g.r >= minRate) score += 20;
    if (wantsOnline && g.mode === "online") score += 25;
    if (wantsWeekend && g.d) {
      const day = new Date(g.d + "T00:00:00").getDay();
      if (day === 0 || day === 6) score += 25;
    }
    for (const kw of keywords) {
      if (text.includes(kw)) score += 15;
    }
    if (empMap[g.eid]?.verified) score += 5;
    return { gig: g, score };
  });

  const filtered = scored.filter((x) => x.score > 10).sort((a, b) => b.score - a.score || b.gig.r - a.gig.r);
  if (filtered.length) return filtered.slice(0, 3).map((x) => x.gig);

  // If user asked generally for top/best/available gigs, return top 3
  if (/recommend|suggest|best|top|open|available|find|hanap|pangita|mangita|gig/.test(q)) {
    return [...gigs]
      .sort((a, b) => (empMap[b.eid]?.verified ? 1 : 0) - (empMap[a.eid]?.verified ? 1 : 0) || b.r - a.r)
      .slice(0, 3);
  }
  return [];
}

export function inferNotificationTarget(note, context = {}) {
  if (!note) return { type: "dash" };
  if (note.link) {
    const idx = note.link.indexOf(":");
    const k = idx >= 0 ? note.link.slice(0, idx) : note.link;
    const v = idx >= 0 ? note.link.slice(idx + 1) : "";
    if (k === "gig" && v) return { type: "gig", id: Number(v) };
    if (k === "chat" && v) return { type: "chat", thread: v };
    if (k === "app") return { type: "app" };
    if (k === "pay") return { type: "pay" };
    if (k === "queue") return { type: "queue" };
  }

  const body = String(note.body || "").toLowerCase();
  const { gigs = [], apps = [], msgs = [], role = "student" } = context;

  // Try matching a specific gig mentioned in the notification body
  const matchedGig = gigs.find((g) => g.t && body.includes(g.t.toLowerCase()));

  if (/message|messaged|chat|replied|sent you a note/.test(body)) {
    if (matchedGig) {
      const app = apps.find((a) => a.gig_id === matchedGig.id);
      if (app) return { type: "chat", thread: `${matchedGig.id}|${app.student_id}` };
      const msg = msgs.find((m) => m.gig_id === matchedGig.id);
      if (msg) return { type: "chat", thread: `${matchedGig.id}|${msg.student_id}` };
    }
    return { type: "inbox" };
  }

  if (/payment|paid|confirm you received|confirmed receiving/.test(body)) {
    return { type: "pay", gigId: matchedGig?.id };
  }

  if (/applied|application|accepted|rejected|withdrawn|checked in|checked out/.test(body)) {
    return { type: "app", gigId: matchedGig?.id };
  }

  if (/consent|verified|flag|report|queue/.test(body) && role === "admin") {
    return { type: "queue" };
  }

  if (matchedGig) return { type: "gig", id: matchedGig.id };
  return { type: "dash" };
}
