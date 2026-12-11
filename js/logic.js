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

export function parseHoursFromText(hoursText, allowCrossMidnight = false) {
  if (!hoursText || typeof hoursText !== "string") return null;
  const parts = hoursText.split(/\s*(?:-|–|—|to)\s*/i);
  if (parts.length !== 2) return null;
  const start = parseTimeToken(parts[0]);
  let end = parseTimeToken(parts[1]);
  if (start == null || end == null) return null;
  if (end <= start) {
    if (allowCrossMidnight && end + 1440 > start) {
      end += 1440;
    } else {
      return null;
    }
  }
  const hrs = Math.round(((end - start) / 60) * 100) / 100;
  return hrs > 0 && hrs <= 16 ? hrs : null;
}

export function computeEffectiveHours(gig) {
  if (!gig) return 0;
  const ap = getGigAgePolicy(gig);
  const allowCrossMidnight = ap === "adults_18_plus";
  const stt = gig.stt || gig.start_time;
  const ett = gig.ett || gig.end_time;
  if (stt && ett) {
    const s = parseTimeToken(stt);
    let e = parseTimeToken(ett);
    if (s != null && e != null) {
      if (e <= s && allowCrossMidnight && e + 1440 > s) e += 1440;
      if (e > s) {
        return Math.round(((e - s) / 60) * 100) / 100;
      }
    }
  }
  const parsed = parseHoursFromText(gig.h || gig.hours_text, allowCrossMidnight);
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

export function distanceToGig(fromTownOrCoords, gig) {
  if (!gig) return null;
  const dest =
    gig.lat != null && gig.lng != null && !Number.isNaN(Number(gig.lat)) && !Number.isNaN(Number(gig.lng))
      ? [Number(gig.lat), Number(gig.lng)]
      : MUNICIPALITIES[gig.m];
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

export function generateCheckInCode(gigId, studentId, appId = null, workDate = null) {
  const datePart = workDate ? `:${String(workDate).trim()}` : "";
  const seed = appId != null && Number(appId) > 0
    ? `${gigId || 0}:${studentId || "guest"}:${Number(appId)}${datePart}`
    : `${gigId || 0}:${studentId || "guest"}${datePart}`;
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

  const STOP_WORDS = new Set([
    "gig", "gigs", "find", "free", "need", "near", "what", "when", "can", "the", "for", "with", "this", "that", "any",
    "show", "suggest", "recommend", "hello", "hellooo", "hey", "gigi", "did", "miss", "missed", "you", "your", "are",
    "was", "were", "have", "has", "had", "not", "but", "just", "really", "very", "too", "much", "more", "how", "who",
    "why", "please", "pls", "po", "naman", "lang", "ako", "ikaw", "ka", "din", "rin", "nga", "ba", "like", "love",
    "cute", "nice", "good", "great", "day", "today", "there", "here", "about", "from", "into", "some", "want",
  ]);
  const keywords = q
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w) && !/^(.)\1+$/.test(w));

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
      const safeKw = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (new RegExp(`\\b${safeKw}`, "i").test(text)) score += 15;
    }
    if (empMap[g.eid]?.verified) score += 5;
    return { gig: g, score };
  });

  const filtered = scored.filter((x) => x.score > 10).sort((a, b) => b.score - a.score || b.gig.r - a.gig.r);
  if (filtered.length) return filtered.slice(0, 3).map((x) => x.gig);

  // If user asked generally for top/best/available gigs, return top 3
  if (/recommend|suggest|best|top|open|available|find|hanap|pangita|mangita|\bgigs?\b/.test(q)) {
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
    if (k === "verify") return { type: "verify" };
    if (k === "gigs") return { type: "gigs" };
    if (k === "alerts") return { type: "alerts" };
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

  if (/re-upload|verification requires|document.*verif|identity.*verif/.test(body) && role !== "admin") {
    return { type: "verify" };
  }

  if (/applied|application|accepted|rejected|withdrawn|checked in|checked out/.test(body)) {
    return { type: "app", gigId: matchedGig?.id };
  }

  if (/consent|verified|flag|report|queue/.test(body) && role === "admin") {
    return { type: "queue" };
  }

  if (matchedGig) return { type: "gig", id: matchedGig.id };
  if (/available for gigs|new gig posted|gigs open/.test(body)) {
    return role === "employer" ? { type: "dash" } : { type: "gigs" };
  }
  return { type: "dash" };
}

export const PAYOUT_METHODS = [
  {
    id: "GCash",
    label: "GCash",
    short: "GCash",
    icon: "💙",
    kind: "ewallet",
    needsAccount: true,
    placeholder: "09XXXXXXXXX",
    hint: "11-digit GCash mobile number (Express Send or QR Ph)",
    steps: "Open GCash → Express Send (to GCash) or Transfer via QR Ph / InstaPay (to Maya/MariBank).",
  },
  {
    id: "Maya (PayMaya)",
    label: "Maya (PayMaya)",
    short: "Maya",
    icon: "💚",
    kind: "ewallet",
    needsAccount: true,
    placeholder: "09XXXXXXXXX",
    hint: "11-digit Maya / PayMaya mobile number",
    steps: "Open Maya → Send Money (to Maya) or Wallet Transfer / QR Ph (to GCash/MariBank).",
  },
  {
    id: "MariBank",
    label: "MariBank",
    short: "MariBank",
    icon: "🧡",
    kind: "ewallet",
    needsAccount: true,
    placeholder: "11-digit account or 09XXXXXXXXX",
    hint: "MariBank (SeaBank PH) mobile number or wallet ID — free InstaPay transfers",
    steps: "Open MariBank → Transfer → Select GCash or Maya via InstaPay (₱0 fee) and enter the exact amount.",
  },
  {
    id: "Cash",
    label: "Cash",
    short: "Cash",
    icon: "💵",
    kind: "cash",
    needsAccount: false,
    placeholder: "Paid in person",
    hint: "Hand cash directly at the gig meetup — both sides confirm inside Giglet",
    steps: "Pay the exact cash amount directly at check-out, generate or enter a Cash Receipt Code, and both sides confirm.",
  },
];

export function normalizePayoutMethod(method) {
  const s = String(method || "").trim();
  if (!s) return "";
  const low = s.toLowerCase();
  if (low === "gcash") return "GCash";
  if (low === "maya" || low === "paymaya" || low === "maya (paymaya)") return "Maya (PayMaya)";
  if (low === "maribank" || low === "seabank" || low === "mari bank") return "MariBank";
  if (low === "cash") return "Cash";
  if (low.includes("bank")) return "";
  return s;
}

export function getPayoutMethodMeta(method) {
  const norm = normalizePayoutMethod(method);
  return PAYOUT_METHODS.find((m) => m.id === norm) || null;
}

export function isPayoutConfigured(profile) {
  if (!profile) return false;
  const norm = normalizePayoutMethod(profile.payout_method);
  if (norm === "Cash") return true;
  return !!(norm && String(profile.payout_number || "").trim().length >= 8);
}

export function computePayoutSummary(apps = [], gigLookup = {}) {
  const list = Array.isArray(apps) ? apps : [];
  const getGig = typeof gigLookup === "function" ? gigLookup : (id) => gigLookup?.[id] || null;
  const byMethod = {};
  PAYOUT_METHODS.forEach((m) => {
    byMethod[m.id] = { count: 0, amount: 0 };
  });

  let completedCount = 0;
  let confirmedCount = 0;
  let awaitingConfirmCount = 0;
  let unpaidCount = 0;
  let upcomingCount = 0;
  let confirmed = 0;
  let awaitingConfirm = 0;
  let unpaid = 0;
  let upcoming = 0;

  for (const a of list) {
    if (!a) continue;
    const g = getGig(a.gig_id);
    const amount = g ? calculateApplicationPay(a, g) : 0;
    if (a.status === "Accepted") {
      upcomingCount += 1;
      upcoming += amount;
      continue;
    }
    if (a.status !== "Completed") continue;

    completedCount += 1;
    const ps = a.pay_status || "unpaid";
    if (ps === "confirmed") {
      confirmedCount += 1;
      confirmed += amount;
    } else if (ps === "paid") {
      awaitingConfirmCount += 1;
      awaitingConfirm += amount;
    } else {
      unpaidCount += 1;
      unpaid += amount;
    }

    const mNorm = normalizePayoutMethod(a.pay_method);
    if (mNorm && (ps === "paid" || ps === "confirmed")) {
      if (!byMethod[mNorm]) byMethod[mNorm] = { count: 0, amount: 0 };
      byMethod[mNorm].count += 1;
      byMethod[mNorm].amount += amount;
    }
  }

  const totalCompleted = confirmed + awaitingConfirm + unpaid;
  return {
    completedCount,
    confirmedCount,
    awaitingConfirmCount,
    unpaidCount,
    upcomingCount,
    confirmed,
    awaitingConfirm,
    unpaid,
    pendingTotal: unpaid + awaitingConfirm,
    totalPaidOut: confirmed + awaitingConfirm,
    totalCompleted,
    upcoming,
    avgPerGig: completedCount ? Math.round(totalCompleted / completedCount) : 0,
    byMethod,
  };
}

export const POND_REWARDS = [
  {
    id: "lily_hopper",
    icon: "🪷",
    hat: "cap",
    title: "Lily Hopper",
    reqLabel: "Collect 30 Pond Coins",
    metric: "coins",
    target: 30,
    bonusXp: 15,
    perk: "Unlocks Gigi Explorer Cap 🎓 on your profile + +15 Passport XP",
  },
  {
    id: "scam_spotter",
    icon: "🛡️",
    hat: "shield",
    title: "Scam-Spotter Ready",
    reqLabel: "Reach 120+ Best Score",
    metric: "best",
    target: 120,
    bonusXp: 25,
    perk: "Shows '🛡️ Scam-Spotter Ready' badge to employers when you apply",
  },
  {
    id: "golden_lotus",
    icon: "👑",
    hat: "crown",
    title: "Golden Lotus",
    reqLabel: "Collect 120 Pond Coins",
    metric: "coins",
    target: 120,
    bonusXp: 40,
    perk: "Unlocks Gigi Golden Crown 👑 on your Passport + +40 Passport XP",
  },
  {
    id: "pond_star",
    icon: "🌟",
    hat: "star",
    title: "Pond Star",
    reqLabel: "Reach 300+ Best Score or 300 Coins",
    metric: "star",
    target: 300,
    bonusXp: 60,
    perk: "VIP 🌟 Pond Star badge on your public Passport CV + +60 Passport XP",
  },
];

export function computePondRewards(gameStats = {}) {
  const s = {
    best: Number(gameStats?.best || 0),
    coins: Number(gameStats?.coins || 0),
    xp: Number(gameStats?.xp || 0),
    plays: Number(gameStats?.plays || 0),
    hat: gameStats?.hat || "",
  };
  const unlocked = [];
  let bonusXp = 0;
  let next = null;
  for (const r of POND_REWARDS) {
    const val = r.metric === "star" ? Math.max(s.best, s.coins) : s[r.metric] || 0;
    const done = val >= r.target;
    if (done) {
      unlocked.push(r);
      bonusXp += r.bonusXp;
    } else if (!next) {
      next = {
        ...r,
        current: val,
        pct: Math.min(99, Math.max(4, Math.round((val / r.target) * 100))),
      };
    }
  }
  const availableHats = unlocked.map((u) => u.hat).filter(Boolean);
  const equippedHat = availableHats.includes(s.hat) ? s.hat : availableHats[availableHats.length - 1] || "";
  return {
    stats: s,
    unlocked,
    unlockedIds: unlocked.map((u) => u.id),
    bonusXp,
    next,
    availableHats,
    equippedHat,
    scamSpotterReady: unlocked.some((u) => u.id === "scam_spotter"),
  };
}

export function computePassportRank(doneCount = 0, certsCount = 0, gameStats = {}) {
  const rewards = computePondRewards(gameStats);
  const done = Number(doneCount) || 0;
  const certs = Number(certsCount) || 0;
  const gameXp = Number(gameStats?.xp || 0);
  const xp = done * 35 + certs * 50 + gameXp + rewards.bonusXp;

  let rank = "Tadpole 🌱";
  let nextRank = "Tree Frog 🐸";
  let prevXp = 0;
  let nextXp = 40;
  if (xp >= 400 || done >= 10) {
    rank = "Pond Legend 🌟";
    nextRank = "Max Pond Rank";
    prevXp = 400;
    nextXp = Math.max(500, Math.ceil((xp + 50) / 100) * 100);
  } else if (xp >= 220 || done >= 6) {
    rank = "Pond Champion 🏆";
    nextRank = "Pond Legend 🌟";
    prevXp = 220;
    nextXp = 400;
  } else if (xp >= 110 || done >= 3) {
    rank = "Rising Hopper ⭐";
    nextRank = "Pond Champion 🏆";
    prevXp = 110;
    nextXp = 220;
  } else if (xp >= 40 || done >= 1) {
    rank = "Tree Frog 🐸";
    nextRank = "Rising Hopper ⭐";
    prevXp = 40;
    nextXp = 110;
  }
  const xpPct = xp >= 400 && done >= 10 ? 100 : Math.min(100, Math.max(8, Math.round(((xp - prevXp) / Math.max(1, nextXp - prevXp)) * 100)));
  return { xp, rank, nextRank, prevXp, nextXp, xpPct, rewards };
}

export function hasAllConsentDocs(consentReq) {
  return Boolean(
    consentReq &&
      !consentReq.revoked &&
      String(consentReq.id_path || "").trim() &&
      String(consentReq.photo_path || "").trim() &&
      String(consentReq.signature_path || "").trim()
  );
}

export function isMinorConsentVerified(profile, consentReq = null, enforceDocs = true) {
  if (!profile) return false;
  const age = ageOf(profile.birthdate);
  if (age == null || Number.isNaN(age) || age < 15) return false;
  if (age >= 18) return true;
  if (profile.consent_status !== "verified") return false;
  if (!enforceDocs) return true;
  return Boolean(consentReq && consentReq.status === "approved" && hasAllConsentDocs(consentReq));
}

export function isStudentEligibleToApply(profile, consentReq = null) {
  if (!profile || profile.suspended) return false;
  if (profile.role && profile.role !== "student") return false;
  return isMinorConsentVerified(profile, consentReq, true);
}

function toClockMinutes(val) {
  if (!val || typeof val !== "string") return null;
  const m = val.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

export function classifyAccountAge(profile) {
  if (!profile) {
    return {
      kind: "guest",
      age: null,
      isMinor: false,
      isAdult: false,
      label: "Visitor",
      shortBadge: "Guest",
      rulesSummary: "",
    };
  }
  const role = profile.role || "student";
  if (role === "employer") {
    return {
      kind: "employer",
      age: null,
      isMinor: false,
      isAdult: true,
      label: "Employer Account",
      shortBadge: "Employer",
      rulesSummary: "Verified employers post safe, ₱65+/hr gigs and respect 15–17 minor rules.",
    };
  }
  if (role === "admin") {
    return {
      kind: "admin",
      age: null,
      isMinor: false,
      isAdult: true,
      label: "Admin Moderator",
      shortBadge: "Admin",
      rulesSummary: "Platform moderation and minor safety oversight.",
    };
  }
  const age = ageOf(profile.birthdate);
  if (age == null || Number.isNaN(age)) {
    return {
      kind: "unverified",
      age: null,
      isMinor: false,
      isAdult: false,
      label: "Age Unverified",
      shortBadge: "⚠ Age unverified",
      rulesSummary: "Add your birthdate to confirm 15+ eligibility and minor protection status.",
    };
  }
  if (age < 15) {
    return {
      kind: "underage",
      age,
      isMinor: true,
      isAdult: false,
      label: `Under 15 (Age ${age} · Not Eligible)`,
      shortBadge: "Under 15",
      rulesSummary: "Under 15 cannot apply for work on Giglet (RA 9231).",
    };
  }
  if (age < 18) {
    return {
      kind: "minor",
      age,
      isMinor: true,
      isAdult: false,
      label: `Minor (Age ${age} · Protected Mode)`,
      shortBadge: `🛡️ Minor (${age})`,
      rulesSummary:
        "Strict Minor Protocol: Verified 3-doc guardian consent required · Safe daytime physical or online shifts (6:00 AM – 8:00 PM) · Max 8 hrs/day · AI Safety Monitor active.",
    };
  }
  return {
    kind: "adult",
    age,
    isMinor: false,
    isAdult: true,
    label: `Adult (Age ${age} · Full Access)`,
    shortBadge: "✔ Adult (18+)",
    rulesSummary: "Adult status confirmed (18+, including non-student adult Giglers): No guardian consent needed; full physical & online gig access.",
  };
}

export const AGE_POLICIES = {
  daytime_15_plus: {
    id: "daytime_15_plus",
    label: "15+ Daytime Minor-Friendly (6 AM – 8 PM)",
    shortLabel: "☀️ 15+ Daytime",
    badge: "☀️ 15+ Daytime (6 AM–8 PM)",
    description: "Safe daytime shift between 6:00 AM and 8:00 PM open to verified 15–17 minors and 18+ adults.",
  },
  split_8pm_adults: {
    id: "split_8pm_adults",
    label: "Split Curfew: 15–17 Before 8 PM · 18+ After 8 PM",
    shortLabel: "🌓 15–17 <8 PM · 18+ ≥8 PM",
    badge: "🌓 Split Curfew (8 PM Cutoff)",
    description: "15–17 minors may apply/cover daytime hours before 8:00 PM; hours past 8:00 PM are strictly 18+ adults only.",
  },
  adults_18_plus: {
    id: "adults_18_plus",
    label: "18+ Adults Only (Night / Evening Shifts)",
    shortLabel: "🔞 18+ Adults Only",
    badge: "🔞 18+ Night / Adult Shift",
    description: "Strictly 18+ verified adults only. Minors (15–17) cannot apply; supports night & cross-midnight shifts up to 8 hrs.",
  },
};

export function normalizeGigAgePolicy(val) {
  const s = String(val || "").trim().toLowerCase();
  if (s === "adults_18_plus" || s === "18+" || s === "adults" || s === "night_18_plus") return "adults_18_plus";
  if (s === "split_8pm_adults" || s === "split_8pm" || s === "split_curfew") return "split_8pm_adults";
  return "daytime_15_plus";
}

export function getGigAgePolicy(gig) {
  if (!gig || typeof gig !== "object") return "daytime_15_plus";
  const explicit = gig.age_policy ?? gig.ap ?? gig.agePolicy;
  if (explicit) return normalizeGigAgePolicy(explicit);
  const req = String(gig.requirements ?? gig.q ?? "");
  if (/\[AGE:18\+\]/i.test(req)) return "adults_18_plus";
  if (/\[AGE:SPLIT_8PM\]/i.test(req)) return "split_8pm_adults";
  return "daytime_15_plus";
}

export function isNightOrAdultShift(gig) {
  if (!gig) return false;
  const ap = getGigAgePolicy(gig);
  if (ap === "adults_18_plus" || ap === "split_8pm_adults") return true;
  const stMin = toClockMinutes(String(gig.stt || gig.start_time || ""));
  const etMin = toClockMinutes(String(gig.ett || gig.end_time || ""));
  if (stMin != null && (stMin < 6 * 60 || stMin >= 20 * 60)) return true;
  if (etMin != null && etMin > 20 * 60) return true;
  if (stMin != null && etMin != null && etMin <= stMin) return true;
  return false;
}

export function filterEmployerGigsByShiftCategory(gigs = [], category = "all") {
  const list = Array.isArray(gigs) ? gigs : [];
  const cat = String(category || "all").trim().toLowerCase();
  if (cat === "adults_night") {
    return list.filter((g) => {
      if (!g) return false;
      const ap = getGigAgePolicy(g);
      const stMin = toClockMinutes(String(g.stt || g.start_time || ""));
      const etMin = toClockMinutes(String(g.ett || g.end_time || ""));
      const crosses8pm = (etMin != null && etMin > 20 * 60) || (stMin != null && (stMin < 6 * 60 || stMin >= 20 * 60)) || (stMin != null && etMin != null && etMin <= stMin);
      return ap === "adults_18_plus" || ap === "split_8pm_adults" || crosses8pm;
    });
  }
  if (cat === "minor_daytime") {
    return list.filter((g) => {
      if (!g) return false;
      const ap = getGigAgePolicy(g);
      if (ap === "adults_18_plus") return false;
      if (ap === "split_8pm_adults") return true;
      const stMin = toClockMinutes(String(g.stt || g.start_time || ""));
      const etMin = toClockMinutes(String(g.ett || g.end_time || ""));
      if (stMin != null && stMin < 6 * 60) return false;
      if (etMin != null && (etMin > 20 * 60 || (stMin != null && etMin <= stMin))) return false;
      return true;
    });
  }
  return list;
}

const MINOR_HAZARD_RE =
  /\b(alcohol|liquor|beer|nightclub|clubbing|bar\s+tender|bartender|casino|gambling|betting|welding|chainsaw|scaffolding|rooftop|excavation|chemical|pesticide|overnight|graveyard|night\s*shift|escort|bikini|lingerie|registration\s*fee|placement\s*fee)\b/i;

export function checkMinorGigSafety(gig, profile, sameDayBookedHours = 0) {
  const ageInfo = classifyAccountAge(profile);
  if (ageInfo.isAdult) return { allowed: true, isMinor: false, reasons: [] };
  if (ageInfo.kind === "unverified") {
    return { allowed: false, isMinor: false, reasons: ["Add your birthdate first so we can verify 15+ / minor rules."] };
  }
  if (ageInfo.kind === "underage") {
    return { allowed: false, isMinor: true, reasons: ["Giglet work is restricted to ages 15 and up (RA 9231)."] };
  }

  const reasons = [];
  if (!gig) return { allowed: false, isMinor: true, reasons: ["Gig not found."] };
  const ap = getGigAgePolicy(gig);
  if (ap === "adults_18_plus") {
    return {
      allowed: false,
      isMinor: true,
      reasons: ["This listing is restricted to 18+ verified adults only (night/adult shift policy)."],
    };
  }
  const stMin = toClockMinutes(gig.stt || gig.start_time || "");
  const etMin = toClockMinutes(gig.ett || gig.end_time || "");
  if (stMin != null && stMin < 6 * 60) {
    reasons.push("Minor shifts cannot start before 6:00 AM.");
  }
  if (ap !== "split_8pm_adults" && etMin != null && etMin > 20 * 60) {
    reasons.push("Minor shifts must end by 8:00 PM (daytime curfew).");
  }
  if (ap === "split_8pm_adults" && getGigSchedulingMode(gig) === "full" && etMin != null && etMin > 20 * 60) {
    reasons.push("After-8:00 PM hours require 18+ adults; switch to Split-Shift or choose hours ending by 8:00 PM.");
  }
  const shiftHrs = computeEffectiveHours(gig);
  if (ap !== "split_8pm_adults" && shiftHrs > 8) {
    reasons.push("Minors cannot take shifts longer than 8 hours.");
  }
  const effectiveMinorShiftHrs =
    ap === "split_8pm_adults" && getGigSchedulingMode(gig) === "flexible" && stMin != null && etMin != null && etMin > 20 * 60
      ? Math.max(
          0.5,
          Math.round(((Math.max(stMin, 6 * 60) < 20 * 60 ? 20 * 60 - Math.max(stMin, 6 * 60) : 0) / 60) * 100) / 100 || shiftHrs
        )
      : shiftHrs;
  if ((Number(sameDayBookedHours) || 0) + effectiveMinorShiftHrs > 8) {
    reasons.push("Combined gigs on the same day cannot exceed 8 hours for minors.");
  }
  const blob = `${gig.t || gig.title || ""} ${gig.x || gig.description || ""} ${gig.q || gig.requirements || ""}`;
  if (MINOR_HAZARD_RE.test(blob)) {
    reasons.push("This listing contains restricted or hazardous terms for minors under 18.");
  }
  return { allowed: reasons.length === 0, isMinor: true, reasons };
}

export function analyzeMinorSafetyText(text = "") {
  const raw = String(text || "").trim();
  if (!raw) return { risk: "safe", categories: [], reason: "" };

  const categories = [];
  let risk = "safe";
  const reasons = [];

  if (/(registration\s*fee|placement\s*fee|processing\s*fee|deposit\s*first|pay.*before|send\s*(gcash|maya|money|load)|cash\s*bond)/i.test(raw)) {
    risk = "block";
    categories.push("fee_scam");
    reasons.push("Asking a minor for fees, deposits, or money is strictly prohibited.");
  }
  if (/(send.*(pic|photo|selfie|video|nude|body)|private\s*photo|hotel|motel|alone\s*in\s*(my|a)\s*room|don'?t\s*tell\s*(your\s*)?(mom|dad|parent|guardian)|keep.*secret)/i.test(raw)) {
    risk = "block";
    categories.push("minor_grooming_risk");
    reasons.push("Blocked by Minor Safety Protocol: inappropriate meetup, secrecy, or private photo request.");
  }
  if (/(overnight|graveyard|midnight|11\s*pm|12\s*am|1\s*am|2\s*am|3\s*am|4\s*am|alcohol|liquor|drinking\s*session|bar\s*job)/i.test(raw)) {
    risk = "block";
    categories.push("minor_curfew_hazard");
    reasons.push("Blocked by Minor Safety Protocol: late-night hours or age-restricted setting for under-18.");
  }
  if (risk !== "block" && /(09\d{9}|\+639\d{9}|telegram|viber|whatsapp|dm\s*me\s*on|add\s*me\s*on\s*(fb|facebook|ig|tiktok|snap)|home\s*address)/i.test(raw)) {
    risk = "caution";
    categories.push("off_platform_contact");
    reasons.push("Safety reminder for minors: keep conversations inside Giglet and do not share personal phone numbers or home addresses.");
  }

  return {
    risk,
    categories,
    reason: reasons[0] || "",
  };
}

export const GIG_REWARDS = [
  {
    id: "first_hop",
    icon: "🌱",
    title: "First Gig Starter",
    reqLabel: "Complete 1 verified gig",
    target: 1,
    metric: "done",
    bonusXp: 35,
    perk: "Unlocks Stamp #1 on your Passport + Trust Score activation",
  },
  {
    id: "triple_hopper",
    icon: "⚡",
    title: "3-Gig Achiever",
    reqLabel: "Complete 3 verified gigs",
    target: 3,
    metric: "done",
    bonusXp: 75,
    perk: "Unlocks Rising Hopper tier + Priority Smart Match badge",
  },
  {
    id: "five_pro",
    icon: "🏆",
    title: "5-Gig Rising Pro",
    reqLabel: "Complete 5 verified gigs",
    target: 5,
    metric: "done",
    bonusXp: 125,
    perk: "Unlocks 'Pro Earner' highlight for employers reviewing applicants",
  },
  {
    id: "five_star",
    icon: "⭐",
    title: "5★ Community Favorite",
    reqLabel: "Earn a 5-star employer rating",
    target: 5,
    metric: "fiveStar",
    bonusXp: 50,
    perk: "Displays '5★ Rated' standout mark on your Giglet Passport",
  },
  {
    id: "scholar_earner",
    icon: "🎓",
    title: "Certified Safe Earner",
    reqLabel: "1+ gig & 2+ Learning micro-certs",
    target: 2,
    metric: "scholar",
    bonusXp: 100,
    perk: "Unlocks Verified Safe Earner ribbon on your public CV",
  },
];

export function computeGigRewards(completedApps = [], certsCount = 0) {
  const apps = Array.isArray(completedApps) ? completedApps : [];
  const doneCount = apps.length;
  const certs = Number(certsCount) || 0;
  const hasFiveStar = apps.some((a) => {
    const q = Number(a?.rating_quality || 0);
    const p = Number(a?.rating_punctuality || 0);
    const t = Number(a?.rating_attitude || 0);
    return q + p + t > 0 && Math.round((q + p + t) / 3) >= 5;
  });

  const unlocked = [];
  const locked = [];
  let totalBonusXp = 0;

  for (const r of GIG_REWARDS) {
    let current = 0;
    if (r.metric === "done") current = doneCount;
    else if (r.metric === "fiveStar") current = hasFiveStar ? 5 : 0;
    else if (r.metric === "scholar") current = doneCount >= 1 ? Math.min(2, certs) : 0;

    const done = current >= r.target;
    const item = {
      ...r,
      current,
      done,
      pct: done ? 100 : Math.min(95, Math.max(4, Math.round((current / Math.max(1, r.target)) * 100))),
    };
    if (done) {
      unlocked.push(item);
      totalBonusXp += r.bonusXp;
    } else {
      locked.push(item);
    }
  }

  return {
    unlocked,
    locked,
    next: locked[0] || null,
    unlockedIds: unlocked.map((x) => x.id),
    totalBonusXp,
    doneCount,
    hasFiveStar,
  };
}

export function formatCashOutRef(seed = Date.now()) {
  const num = Math.abs(Math.floor(Number(seed) || Date.now())) % 9000 + 1000;
  return `CO-${num}`;
}

export function parseFeeSettlementNote(fb) {
  if (!fb) return null;
  const msg = String(fb.message || "").trim();
  const isTag = msg.startsWith("[FEE_SETTLEMENT]");
  if (!isTag && fb.topic !== "Platform Fee Settlement") return null;

  const raw = isTag ? msg.slice("[FEE_SETTLEMENT]".length).trim() : msg;
  const parts = {};
  raw.split("|").forEach((seg) => {
    const idx = seg.indexOf(":");
    if (idx > 0) {
      const k = seg.slice(0, idx).trim().toLowerCase();
      const v = seg.slice(idx + 1).trim();
      parts[k] = v;
    }
  });

  const amount = Number(String(parts.amount || "").replace(/[^\d.]/g, "")) || 0;
  const gigsCount = Number(String(parts.gigs || "").replace(/[^\d]/g, "")) || 0;
  return {
    id: fb.id,
    empId: parts.emp || "",
    gigsCount,
    amount,
    channel: parts.channel || "Direct Transfer",
    ref: parts.ref || "",
    note: parts.note || "",
    name: fb.name || "Employer",
    email: fb.email || "",
    status: fb.status || "New",
    createdAt: fb.created_at || null,
  };
}

export function computeAdminRevenueSummary(apps = [], gigs = [], employers = [], feePerGig = 20) {
  const appList = Array.isArray(apps) ? apps : [];
  const gigList = Array.isArray(gigs) ? gigs : [];
  const empList = Array.isArray(employers) ? employers : [];
  const gigById = new Map();
  for (const g of gigList) {
    if (g && g.id != null) gigById.set(g.id, g);
  }

  const perEmpMap = new Map();
  for (const e of empList) {
    if (!e || !e.id) continue;
    perEmpMap.set(e.id, {
      empId: e.id,
      name: e.business_name || e.full_name || "Employer",
      municipality: e.municipality || "",
      verified: !!e.verified,
      completedCount: 0,
      paidCount: 0,
      unpaidCount: 0,
      gmv: 0,
      feesPaid: 0,
      feesPending: 0,
    });
  }

  let completedCount = 0;
  let collectedCount = 0;
  let pendingCount = 0;
  let totalGmv = 0;

  for (const a of appList) {
    if (!a || a.status !== "Completed") continue;
    completedCount += 1;
    const g = gigById.get(a.gig_id);
    const pay = g ? calculateApplicationPay(a, g) : 0;
    totalGmv += pay;
    const isPaid = Boolean(a.fee_paid);
    if (isPaid) collectedCount += 1;
    else pendingCount += 1;

    const eid = g?.eid ?? g?.employer_id;
    if (eid) {
      if (!perEmpMap.has(eid)) {
        perEmpMap.set(eid, {
          empId: eid,
          name: "Employer",
          municipality: g?.m || "",
          verified: false,
          completedCount: 0,
          paidCount: 0,
          unpaidCount: 0,
          gmv: 0,
          feesPaid: 0,
          feesPending: 0,
        });
      }
      const row = perEmpMap.get(eid);
      row.completedCount += 1;
      row.gmv += pay;
      if (isPaid) {
        row.paidCount += 1;
        row.feesPaid += feePerGig;
      } else {
        row.unpaidCount += 1;
        row.feesPending += feePerGig;
      }
    }
  }

  const perEmployer = Array.from(perEmpMap.values()).sort(
    (a, b) => b.feesPending - a.feesPending || b.gmv - a.gmv || a.name.localeCompare(b.name)
  );

  return {
    completedCount,
    collectedCount,
    pendingCount,
    collectedFees: collectedCount * feePerGig,
    pendingFees: pendingCount * feePerGig,
    totalFees: completedCount * feePerGig,
    totalGmv,
    collectionRate: completedCount ? Math.round((collectedCount / completedCount) * 100) : 0,
    perEmployer,
  };
}

const TROLL_TEXT_RE = /\b(asdf+|qwer+|zxcv+|test\s*gig|sample\s*post|fake\s*gig|lorem\s*ipsum|troll|prank|scam|budol|free\s*money|easy\s*millions)\b/i;
const SCAM_PHRASE_RE = /(registration\s*fee|placement\s*fee|processing\s*fee|send\s*(gcash|maya|money|load)|deposit\s*first|pay\s*before|cash\s*bond|networking|pyramiding|crypto\s*signal|binary\s*option|telegram\s*only|pm\s*for\s*fee|investment\s*slot)/i;
const VAGUE_ADDR_RE = /^(anywhere|secret|tba|to be announced|dm me|pm me|pm|n\/a|none|unknown|test|sample|home|my house|secret place|\.+|-+)$/i;

export function detectTrollOrFakeGig(gig = {}, employerProfile = null, existingGigs = []) {
  const title = String(gig.title ?? gig.t ?? "").trim();
  const desc = String(gig.description ?? gig.x ?? "").trim();
  const reqs = String(gig.requirements ?? gig.q ?? "").trim();
  const perks = String(gig.perks ?? gig.p ?? "").trim();
  const mode = gig.mode || "physical";
  const addr = String(gig.location_address ?? gig.loc ?? "").trim();
  const rate = Number(gig.rate ?? gig.r ?? 0) || 0;
  const dateStr = String(gig.work_date ?? gig.d ?? "");
  const eid = gig.employer_id ?? gig.eid ?? employerProfile?.id ?? "";
  const gigId = gig.id ?? null;

  const blockReasons = [];
  const flagReasons = [];

  if (title.length < 5) {
    blockReasons.push("Gig title must be at least 5 meaningful characters.");
  }
  if (desc.length < 12) {
    blockReasons.push("Please add a clear description (at least 12 characters) explaining the actual tasks.");
  }
  if (rate < MIN_RATE) {
    blockReasons.push(`Minimum rate is ₱${MIN_RATE}/hr (Region XII minimum wage).`);
  }

  const combined = `${title} ${desc} ${reqs} ${perks}`.trim();
  if (SCAM_PHRASE_RE.test(combined)) {
    blockReasons.push("Blocked by Anti-Scam Filter: requesting registration/placement fees, GCash deposits, networking, or Telegram-only off-platform solicitation is prohibited.");
  }
  if (TROLL_TEXT_RE.test(combined) || /(.)\1{4,}/.test(combined)) {
    flagReasons.push("Contains placeholder, repeated characters, or troll/spam wording.");
  }
  if (rate > 1200) {
    flagReasons.push(`Unusually high rate (₱${rate}/hr) flagged for admin verification against clickbait/fake pay.`);
  }
  if (mode !== "online") {
    if (!addr || addr.length < 5 || VAGUE_ADDR_RE.test(addr)) {
      flagReasons.push("Physical booth/venue address looks vague or fake; provide a verifiable store, mall, street, or barangay.");
    }
  }

  const mine = (Array.isArray(existingGigs) ? existingGigs : []).filter((g) => g && (g.eid ?? g.employer_id) === eid && g.id !== gigId);
  const normTitle = title.toLowerCase().replace(/\s+/g, " ");
  const hasDuplicate = normTitle && dateStr && mine.some((g) => String(g.t ?? g.title ?? "").trim().toLowerCase().replace(/\s+/g, " ") === normTitle && String(g.d ?? g.work_date ?? "") === dateStr && (g.st ?? g.status ?? "open") === "open");
  if (hasDuplicate) {
    blockReasons.push("Duplicate listing detected for the same gig title and date.");
  }

  const openCount = mine.filter((g) => (g.st ?? g.status ?? "open") === "open").length;
  if (!gigId && employerProfile && !employerProfile.verified && openCount >= 2) {
    blockReasons.push("Unverified employers can keep at most 2 active booths/listings at once. Upload a permit or valid ID for Verified ✔ status.");
  }

  if (employerProfile && !employerProfile.verified && !employerProfile.verification_path && flagReasons.length) {
    flagReasons.push("Employer has not uploaded verification documents yet.");
  }

  const reasons = [...blockReasons, ...flagReasons];
  const risk = blockReasons.length ? "block" : flagReasons.length ? "flag" : "safe";
  return {
    risk,
    autoReviewStatus: risk === "safe" ? "approved" : "flagged",
    reasons,
    summary: reasons.join(" "),
    unverifiedOpenCount: openCount,
  };
}

export function computeEmployerRiskProfile(employer = {}, employerGigs = [], employerApps = [], openReports = [], feePerGig = FEE) {
  const gigs = Array.isArray(employerGigs) ? employerGigs : [];
  const apps = Array.isArray(employerApps) ? employerApps : [];
  const reps = Array.isArray(openReports) ? openReports : [];
  const gigIds = new Set(gigs.map((g) => g.id));

  const unpaidCount = apps.filter((a) => a && gigIds.has(a.gig_id) && a.status === "Completed" && !a.fee_paid).length;
  const flaggedGigsCount = gigs.filter((g) => (g.rs ?? g.review_status) === "flagged").length;
  const openGigsCount = gigs.filter((g) => (g.st ?? g.status) === "open").length;
  const openReportsCount = reps.filter((r) => r && r.status === "Open" && gigIds.has(r.gig_id)).length;
  const feeLocked = unpaidCount >= 5;

  let riskLevel = "low";
  if (employer.suspended || openReportsCount > 0 || feeLocked || flaggedGigsCount >= 2) riskLevel = "high";
  else if (!employer.verified || unpaidCount >= 2 || flaggedGigsCount === 1) riskLevel = "medium";

  return {
    unpaidCount,
    pendingFees: unpaidCount * feePerGig,
    openGigsCount,
    flaggedGigsCount,
    openReportsCount,
    feeLocked,
    riskLevel,
  };
}

export function computePlatformUnitEconomics({ completedGigsMonth = 0, feePerGig = FEE, fixedMonthlyCostPhp = 1500 } = {}) {
  const gigs = Math.max(0, Number(completedGigsMonth) || 0);
  const fee = Math.max(0, Number(feePerGig) || 0);
  const fixedCost = Math.max(0, Number(fixedMonthlyCostPhp) || 0);
  const grossRevenue = Math.round(gigs * fee);
  const estimatedTax = Math.round(grossRevenue * 0.03);
  const netProfit = Math.round(grossRevenue - fixedCost - estimatedTax);
  const netPerGig = fee * 0.97;
  const breakEvenGigs = netPerGig > 0 ? Math.ceil(fixedCost / netPerGig) : 0;
  const profitMarginPct = grossRevenue > 0 ? Math.round((netProfit / grossRevenue) * 100) : 0;

  return {
    completedGigsMonth: gigs,
    feePerGig: fee,
    fixedCost,
    grossRevenue,
    estimatedTax,
    netProfit,
    breakEvenGigs,
    profitMarginPct,
  };
}

export const CHAT_EDIT_WINDOW_MS = 15 * 60 * 1000;
export const CHAT_REACTION_EMOJIS = ["👍", "❤️", "😂", "😮", "🙏", "🐸"];

export function canModifyChatMessage(msg, userId, nowMs = Date.now()) {
  if (!msg || !userId) {
    return { canEdit: false, canUnsendAll: false, canHideForMe: false, remainingMins: 0, reason: "Sign in to manage messages." };
  }
  if (msg.sender_id !== userId) {
    return {
      canEdit: false,
      canUnsendAll: false,
      canHideForMe: true,
      remainingMins: 0,
      reason: "Only the sender can edit or unsend for everyone.",
    };
  }
  if (msg.deleted_for_all || msg.body === "__UNSENT__") {
    return {
      canEdit: false,
      canUnsendAll: false,
      canHideForMe: true,
      remainingMins: 0,
      reason: "Already unsent for everyone.",
    };
  }
  const createdMs = new Date(msg.created_at || nowMs).getTime();
  const elapsed = Number.isFinite(createdMs) ? Math.max(0, nowMs - createdMs) : 0;
  const withinWindow = elapsed <= CHAT_EDIT_WINDOW_MS;
  const remainingMins = withinWindow ? Math.max(1, Math.ceil((CHAT_EDIT_WINDOW_MS - elapsed) / 60000)) : 0;
  return {
    canEdit: withinWindow,
    canUnsendAll: withinWindow,
    canHideForMe: true,
    remainingMins,
    reason: withinWindow ? "" : "Locked after 15 minutes to keep gig agreements reliable.",
  };
}

export function toggleReactionMap(reactionsMap = {}, emoji, userId) {
  const safeMap = reactionsMap && typeof reactionsMap === "object" && !Array.isArray(reactionsMap) ? { ...reactionsMap } : {};
  if (!emoji || !userId) return safeMap;
  const uid = String(userId);
  const current = Array.isArray(safeMap[emoji]) ? safeMap[emoji].map(String) : [];
  const exists = current.includes(uid);
  const nextUsers = exists ? current.filter((x) => x !== uid) : [...new Set([...current, uid])];
  if (nextUsers.length) safeMap[emoji] = nextUsers;
  else delete safeMap[emoji];
  return safeMap;
}

export function maskPayoutAccount(method, accountNum) {
  const norm = normalizePayoutMethod(method);
  if (norm === "Cash") return "Cash (in-person)";
  const raw = String(accountNum || "").trim();
  if (!raw) return "saved wallet";
  if (raw.length <= 4) return `••••${raw}`;
  return `••••${raw.slice(-4)}`;
}

export function formatClockLabel(hhmm) {
  const m = String(hhmm || "").trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return "Set time";
  const h0 = Math.min(23, Math.max(0, Number(m[1])));
  const min = Math.min(59, Math.max(0, Number(m[2])));
  const ap = h0 >= 12 ? "PM" : "AM";
  const h = h0 % 12 || 12;
  return `${h}:${String(min).padStart(2, "0")} ${ap}`;
}

export function formatDateChipLabel(isoDate) {
  const s = String(isoDate || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return "Pick date";
  const dt = new Date(`${s}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return "Pick date";
  return dt.toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}

export const SITE_SUBSCRIPTION_REMOVED = true;

export const FAIR_USAGE_LIMITS = {
  studentDailyApply: 15,
  employerOpenUnverified: 2,
  employerOpenVerified: 15,
};

export function checkFairUsageQuota(kind, items = [], opts = {}) {
  const list = Array.isArray(items) ? items : [];
  if (kind === "student_daily_apply") {
    const todayKey = String(opts.todayKey || new Date().toISOString().slice(0, 10));
    const used = list.filter((a) => {
      if (!a || ["Withdrawn", "Cancelled"].includes(a.status)) return false;
      const dt = String(a.created_at || a.d || "").slice(0, 10);
      return dt === todayKey;
    }).length;
    const limit = FAIR_USAGE_LIMITS.studentDailyApply;
    return {
      allowed: used < limit,
      used,
      limit,
      remaining: Math.max(0, limit - used),
      tierName: "Free Forever",
    };
  }
  if (kind === "employer_open_gigs") {
    const verified = !!opts.verified;
    const used = list.filter((g) => g && (g.st === "open" || g.status === "open")).length;
    const limit = verified ? FAIR_USAGE_LIMITS.employerOpenVerified : FAIR_USAGE_LIMITS.employerOpenUnverified;
    return {
      allowed: used < limit,
      used,
      limit,
      remaining: Math.max(0, limit - used),
      tierName: verified ? "Verified Employer (Free)" : "Pending Verification",
    };
  }
  return { allowed: true, used: 0, limit: null, remaining: Infinity, tierName: "Free Forever" };
}

export function buildGatewayPaymentSummary(kind = "payout", opts = {}) {
  if (kind === "fee_settlement") {
    const gigsCount = Math.max(0, Number(opts.gigsCount) || 0);
    const feePerGig = Math.max(1, Number(opts.feePerGig) || FEE);
    const amountPhp = Math.round(gigsCount * feePerGig);
    return {
      kind: "fee_settlement",
      gigsCount,
      feePerGig,
      amountPhp,
      label: `Giglet Employer Service Fee (${gigsCount} completed worker-gig${gigsCount === 1 ? "" : "s"} × ₱${feePerGig})`,
      refPrefix: "GIGFEE",
      supportsPayMongo: amountPhp >= 20,
    };
  }
  const amountPhp = Math.max(0, Math.round(Number(opts.amountPhp) || 0));
  return {
    kind: "payout",
    amountPhp,
    label: String(opts.label || "Giglet Worker Wage Payout"),
    refPrefix: "GIGLET",
    supportsPayMongo: amountPhp >= 20,
  };
}

export function buildSouthCotabatoPayInsights(gigs = [], completedApps = [], opts = {}) {
  const gigList = Array.isArray(gigs) ? gigs : [];
  const apps = Array.isArray(completedApps) ? completedApps : [];
  const goalPhp = Math.max(500, Math.min(50000, Number(opts.goalPhp) || 2500));

  const openGigs = gigList.filter((g) => g && (g.st || g.status) === "open");
  const byCategory = new Map();
  const byTown = new Map();
  let totalRates = 0;
  let rateCount = 0;

  for (const g of openGigs) {
    const rate = Number(g.r ?? g.rate ?? 0) || 0;
    if (rate <= 0) continue;
    rateCount += 1;
    totalRates += rate;
    const cat = String(g.c || g.category || "Other");
    const town = String(g.m || g.municipality || "South Cotabato");
    const cRec = byCategory.get(cat) || { category: cat, count: 0, sumRate: 0, maxRate: 0 };
    cRec.count += 1;
    cRec.sumRate += rate;
    cRec.maxRate = Math.max(cRec.maxRate, rate);
    byCategory.set(cat, cRec);

    const tRec = byTown.get(town) || { town, count: 0, sumRate: 0 };
    tRec.count += 1;
    tRec.sumRate += rate;
    byTown.set(town, tRec);
  }

  const topCategories = Array.from(byCategory.values())
    .map((x) => ({ ...x, avgRate: Math.round(x.sumRate / x.count) }))
    .sort((a, b) => b.avgRate - a.avgRate || b.count - a.count)
    .slice(0, 4);

  const topTowns = Array.from(byTown.values())
    .map((x) => ({ ...x, avgRate: Math.round(x.sumRate / x.count) }))
    .sort((a, b) => b.count - a.count || b.avgRate - a.avgRate)
    .slice(0, 4);

  const gigMap = new Map(gigList.filter(Boolean).map((g) => [g.id, g]));
  let earnedPhp = 0;
  for (const a of apps) {
    if (!a || a.status !== "Completed") continue;
    const g = gigMap.get(a.gig_id);
    if (g) earnedPhp += calculateApplicationPay(a, g);
  }

  return {
    goalPhp,
    earnedPhp,
    goalPct: Math.min(100, Math.round((earnedPhp / goalPhp) * 100)),
    remainingToGoal: Math.max(0, goalPhp - earnedPhp),
    avgMarketRate: rateCount ? Math.round(totalRates / rateCount) : MIN_RATE,
    openGigCount: openGigs.length,
    topCategories,
    topTowns,
  };
}

export const PRIVATE_VENUE_TAG = "[PRIVATE_VENUE]";

export function parseVenuePrivacy(rawLoc) {
  const txt = String(rawLoc || "").trim();
  if (txt.startsWith(PRIVATE_VENUE_TAG)) {
    return {
      isPrivate: true,
      address: txt.slice(PRIVATE_VENUE_TAG.length).trim(),
    };
  }
  return {
    isPrivate: false,
    address: txt,
  };
}

export function buildLocationStorageValue(address, isPrivate = false) {
  const clean = String(address || "").replace(/^\[PRIVATE_VENUE\]\s*/i, "").trim();
  if (!isPrivate) return clean;
  return clean ? `${PRIVATE_VENUE_TAG} ${clean}` : PRIVATE_VENUE_TAG;
}

export function buildPublicLocationValue(address, isPrivate = false) {
  const clean = String(address || "").replace(/^\[PRIVATE_VENUE\]\s*/i, "").trim();
  return isPrivate ? PRIVATE_VENUE_TAG : clean;
}

export function sanitizePublicContactMessage(message = "") {
  return String(message || "")
    .replace(/\[(FEE_SETTLEMENT|WAGE_DISPUTE|REVIEW_DISPUTE|PASSPORT_ERROR|AI_REPORT|SUSPENSION_APPEAL|DELETE_ACCOUNT|ATTENDANCE_OVERRIDE|ADMIN)\]/gi, "")
    .trim();
}

export function formatPublicLocation(gig, unlocked = false) {
  if (!gig) return "";
  if (gig.mode === "online") return "Online · Remote (15+ Safe)";
  const parsed = parseVenuePrivacy(gig.loc ?? gig.location_address ?? "");
  if (parsed.isPrivate && !unlocked) {
    return `🔒 Private address in ${gig.m || gig.municipality || "South Cotabato"} (shared in chat after acceptance)`;
  }
  return parsed.address || `${gig.m || gig.municipality || "South Cotabato"} town area`;
}

export const DEFAULT_CLASS_SCHEDULE = {
  enabled: false,
  days: [1, 2, 3, 4, 5],
  start: "07:30",
  end: "15:30",
  schoolName: "",
  gradeLevel: "Grade 11 / 12 SHS",
};

export function checkClassScheduleConflict(gig, schedule = DEFAULT_CLASS_SCHEDULE) {
  if (!gig || !schedule || !schedule.enabled) {
    return { conflict: false, reason: "" };
  }
  const ds = String(gig.d || gig.work_date || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ds)) return { conflict: false, reason: "" };
  const dow = new Date(`${ds}T00:00:00`).getDay();
  const classDays = Array.isArray(schedule.days) ? schedule.days.map(Number) : [1, 2, 3, 4, 5];
  if (!classDays.includes(dow)) {
    return { conflict: false, reason: "Outside declared school days (weekend / free day)." };
  }
  const gStart = parseTimeToken(gig.stt || gig.start_time || "");
  const gEnd = parseTimeToken(gig.ett || gig.end_time || "");
  const cStart = parseTimeToken(schedule.start || "07:30");
  const cEnd = parseTimeToken(schedule.end || "15:30");
  if (gStart == null || gEnd == null || cStart == null || cEnd == null) {
    return { conflict: false, reason: "" };
  }
  const overlaps = gStart < cEnd && gEnd > cStart;
  if (!overlaps) {
    return { conflict: false, reason: "Fits cleanly before/after your declared class hours." };
  }
  return {
    conflict: true,
    reason: `Overlaps your declared class schedule (${formatClockLabel(schedule.start)}–${formatClockLabel(schedule.end)}). Students work strictly before/after class or on vacant days.`,
  };
}

export function checkGmailTypo(email = "") {
  const raw = String(email || "").trim().toLowerCase();
  const atIdx = raw.lastIndexOf("@");
  if (atIdx <= 0) return null;
  const local = raw.slice(0, atIdx);
  const domain = raw.slice(atIdx + 1);
  const gmailTypos = new Set([
    "gmial.com",
    "gmal.com",
    "gamil.com",
    "gnail.com",
    "gmai.com",
    "gmail.con",
    "gmail.co",
    "gmail.cm",
    "gmail.om",
    "gmaill.com",
    "gimail.com",
  ]);
  if (!gmailTypos.has(domain)) return null;
  return {
    hasTypo: true,
    domain,
    suggestion: `${local}@gmail.com`,
  };
}

export function computeEffectiveFeeDue(completedApps = [], _unused = {}, feePerGig = FEE) {
  const list = Array.isArray(completedApps) ? completedApps.filter((a) => a && a.status !== "Cancelled" && !a.no_show) : [];
  const unpaidCount = list.filter((a) => !a.fee_paid && !a.fee_waived).length;
  const paidCount = list.filter((a) => !!a.fee_paid).length;
  const waivedCount = list.filter((a) => !a.fee_paid && !!a.fee_waived).length;
  return {
    unpaidCount,
    rawUnpaidCount: unpaidCount,
    duePhp: unpaidCount * feePerGig,
    paidCount,
    paidPhp: paidCount * feePerGig,
    waivedCount,
    waivedByPlus: false,
  };
}

export const SITE_THEME_PRESETS = [
  {
    id: "meadow",
    group: "default",
    mode: "light",
    name: "Default Light",
    subtitle: "Meadow Classic",
    tag: "Default · Light",
    bg: "#FAF8F2",
    card: "#FFFFFF",
    pale: "#E8F2E2",
    forest: "#2F6844",
    sun: "#F6C453",
  },
  {
    id: "midnight",
    group: "default",
    mode: "dark",
    name: "Default Dark",
    subtitle: "Firefly Night",
    tag: "Default · Dark",
    bg: "#0F1722",
    card: "#172231",
    pale: "#203044",
    forest: "#5FD38D",
    sun: "#F6C453",
  },
  {
    id: "sakura",
    group: "custom",
    mode: "light",
    name: "Sakura Pond",
    subtitle: "Rose Blossom",
    tag: "Customized",
    bg: "#FFF5F8",
    card: "#FFFFFF",
    pale: "#FCE7F0",
    forest: "#9D295B",
    sun: "#F7A8C4",
  },
  {
    id: "sunset",
    group: "custom",
    mode: "light",
    name: "Mango Sunset",
    subtitle: "Warm Harvest",
    tag: "Customized",
    bg: "#FFF8EC",
    card: "#FFFFFF",
    pale: "#FCEBD2",
    forest: "#9E4716",
    sun: "#F59E0B",
  },
  {
    id: "ocean",
    group: "custom",
    mode: "light",
    name: "Lake Sebu Mist",
    subtitle: "Cool Lagoon",
    tag: "Customized",
    bg: "#F1FAFC",
    card: "#FFFFFF",
    pale: "#DDF3F8",
    forest: "#135D73",
    sun: "#38BDF8",
  },
  {
    id: "lavender",
    group: "custom",
    mode: "light",
    name: "T'boli Twilight",
    subtitle: "Soft Orchid",
    tag: "Customized",
    bg: "#F7F3FF",
    card: "#FFFFFF",
    pale: "#ECE3FC",
    forest: "#5B32A3",
    sun: "#FBBF24",
  },
];

export function getGroupedThemePresets() {
  return {
    defaultThemes: SITE_THEME_PRESETS.filter((p) => p.group === "default"),
    customThemes: SITE_THEME_PRESETS.filter((p) => p.group === "custom"),
  };
}

export function isThemeDark(raw = null) {
  const norm = normalizeSiteTheme(raw);
  if (!norm) return false;
  return relLuminance(norm.bg) < 0.22 || relLuminance(norm.card) < 0.22;
}

function sanitizeHexColor(v, fallback) {
  const s = String(v || "").trim();
  if (/^#[0-9a-f]{6}$/i.test(s)) return s.toUpperCase();
  if (/^#[0-9a-f]{3}$/i.test(s)) {
    const r = s[1], g = s[2], b = s[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

function hexToRgb(hex) {
  const h = sanitizeHexColor(hex, "#FFFFFF").slice(1);
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function rgbToHex(r, g, b) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${clamp(r).toString(16).padStart(2, "0")}${clamp(g).toString(16).padStart(2, "0")}${clamp(b).toString(16).padStart(2, "0")}`.toUpperCase();
}

function mixHex(a, b, t = 0.5) {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

function relLuminance(hex) {
  const toLin = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

export function normalizeSiteTheme(raw = null) {
  if (!raw || typeof raw !== "object") return null;
  const preset = SITE_THEME_PRESETS.find((p) => p.id === raw.presetId) || SITE_THEME_PRESETS[0];
  if (preset.id === "meadow" && !raw.custom) return null;
  const bg = sanitizeHexColor(raw.bg, preset.bg);
  const darkBg = relLuminance(bg) < 0.22;
  const card = sanitizeHexColor(raw.card, darkBg ? mixHex(bg, "#FFFFFF", 0.08) : "#FFFFFF");
  const forest = sanitizeHexColor(raw.forest, preset.forest);
  const pale = sanitizeHexColor(raw.pale, darkBg ? mixHex(bg, forest, 0.18) : mixHex(bg, forest, 0.14));
  const sun = sanitizeHexColor(raw.sun, preset.sun);
  return {
    presetId: preset.id,
    custom: Boolean(raw.custom),
    bg,
    card,
    pale,
    forest,
    sun,
  };
}

export function computeReadableThemeVars(raw = null) {
  const norm = normalizeSiteTheme(raw);
  if (!norm) return null;
  const { bg, card, pale, forest, sun } = norm;
  const bgLum = relLuminance(bg);
  const cardLum = relLuminance(card);
  const forestLum = relLuminance(forest);
  const isDark = bgLum < 0.22 || cardLum < 0.22;
  const ink = isDark ? "#F4F7EF" : "#152415";
  const mute = isDark ? "#BAC8B6" : "#4E5F4C";
  const onForest = forestLum > 0.42 ? "#152415" : "#FFFFFF";
  const forestDeep = isDark ? mixHex(forest, "#FFFFFF", 0.25) : mixHex(forest, "#09180D", 0.28);
  const sunDeep = mixHex(sun, "#8A5400", 0.22);
  const bd = isDark ? mixHex(card, "#FFFFFF", 0.2) : mixHex(bg, forest, 0.24);
  const bdLip = mixHex(bd, isDark ? "#000000" : forest, 0.25);
  const inputBg = isDark ? mixHex(bg, "#000000", 0.2) : "#FFFFFF";
  const altBg = isDark ? mixHex(card, "#FFFFFF", 0.06) : "#FFFFFF";
  const altInk = isDark ? "#F4F7EF" : forestDeep;
  const bandStart = isDark ? mixHex(forest, "#06100A", 0.58) : mixHex(forest, "#0D2414", 0.34);
  const bandEnd = isDark ? mixHex(forest, "#163522", 0.32) : forest;
  return {
    "--bg": bg,
    "--card": card,
    "--pale": pale,
    "--forest": forest,
    "--forest-deep": forestDeep,
    "--sage": mixHex(forest, "#9CE08D", 0.35),
    "--sun": sun,
    "--sun-deep": sunDeep,
    "--ink": ink,
    "--mute": mute,
    "--on": onForest,
    "--bd": bd,
    "--bd-lip": bdLip,
    "--input-bg": inputBg,
    "--input-bd": bd,
    "--alt-bg": altBg,
    "--alt-ink": altInk,
    "--bub-bg": card,
    "--band-bg": `linear-gradient(135deg, ${bandStart} 0%, ${bandEnd} 100%)`,
    "--band-bd": isDark ? forest : bandStart,
  };
}

/* ============================================================================
 * 14-Category Loophole Hardening Helpers (Pure & Testable)
 * ============================================================================ */

export const PROHIBITED_JOB_CATEGORIES = [
  {
    id: "alcohol_nightlife",
    label: "Alcohol Sales, Bars & Nightlife Hosting",
    re: /\b(alcohol|liquor|beer|nightclub|clubbing|videoke\s*host|bar\s*tender|bartender|shot\s*girl|promo\s*girl.*beer|drinking\s*session)\b/i,
  },
  {
    id: "gambling_betting",
    label: "Gambling, Casino & Betting",
    re: /\b(casino|gambling|betting|sabong|e-?sabong|scatter|jueteng|pera\s*swerte|poker\s*dealer)\b/i,
  },
  {
    id: "hazardous_labor",
    label: "Heavy Machinery, Working at Heights & Toxic Chemicals",
    re: /\b(welding|chainsaw|scaffolding|rooftop\s*repair|excavation|high\s*voltage|chemical\s*spray|pesticide|asbestos|demolition|forklift)\b/i,
  },
  {
    id: "overnight_isolated",
    label: "Unsupervised Overnight Shifts or Isolated Lodging",
    re: /\b(overnight|graveyard\s*shift|12\s*am\s*-\s*6\s*am|hotel\s*room|motel|private\s*bedroom|stay-?in\s*night)\b/i,
  },
  {
    id: "adult_explicit",
    label: "Adult, Escort or Explicit Modeling",
    re: /\b(escort|bikini\s*model|lingerie|sensual\s*massage|onlyfans|adult\s*content)\b/i,
  },
  {
    id: "upfront_fee_mlm",
    label: "Upfront Fee Schemes, Networking or Recruitment Pyramids",
    re: /\b(registration\s*fee|placement\s*fee|processing\s*fee|cash\s*bond|deposit\s*first|networking|pyramiding|binary\s*option|crypto\s*signal|investment\s*slot)\b/i,
  },
];

const BARE_VAGUE_DESC_RE =
  /^(helper\s*needed|need\s*helper|need\s*worker|need\s*staff|looking\s*for\s*helper|urgent\s*hiring|assistant\s*needed|tulong\s*po|dm\s*for\s*details|pm\s*for\s*details|see\s*details|tba|n\/a)\.?$/i;

const ISOLATED_LODGING_RE = /\b(hotel\s*room|motel|private\s*bedroom|stay-?in\s*night)\b/i;

export function checkProhibitedCategory(text = "", opts = {}) {
  const s = String(text || "");
  const agePolicy = normalizeGigAgePolicy(opts?.agePolicy ?? opts?.age_policy);
  for (const cat of PROHIBITED_JOB_CATEGORIES) {
    if (cat.id === "overnight_isolated" && agePolicy === "adults_18_plus" && !ISOLATED_LODGING_RE.test(s)) {
      continue;
    }
    if (cat.re.test(s)) return { prohibited: true, id: cat.id, label: cat.label };
  }
  return { prohibited: false, id: "", label: "" };
}

export function isGigExpired(gig, todayIso = new Date().toISOString().slice(0, 10)) {
  if (!gig) return true;
  const st = String(gig.st ?? gig.status ?? "open").toLowerCase();
  if (st === "closed" || st === "completed") return true;
  const workDate = String(gig.d ?? gig.work_date ?? "");
  if (workDate && workDate < todayIso) return true;
  const dl = String(gig.application_deadline ?? gig.dl ?? "");
  if (dl && dl < todayIso) return true;
  return false;
}

export function validateGigPostingInput(input = {}, employerProfile = null, existingGigs = [], todayIso = new Date().toISOString().slice(0, 10)) {
  const errors = [];
  const title = String(input.title ?? input.t ?? "").trim();
  const desc = String(input.description ?? input.x ?? "").trim();
  const reqs = String(input.requirements ?? input.q ?? "").trim();
  const mode = input.mode === "online" ? "online" : "physical";
  const addr = String(input.location_address ?? input.loc ?? "").replace(/^\[PRIVATE_VENUE\]\s*/i, "").trim();
  const workDate = String(input.work_date ?? input.d ?? "").trim();
  const deadline = String(input.application_deadline ?? input.dl ?? workDate).trim();
  const startTime = String(input.start_time ?? input.stt ?? "").trim();
  const endTime = String(input.end_time ?? input.ett ?? "").trim();
  const rate = Number(input.rate ?? input.r ?? 0);
  const rawSlots = Number(input.slots ?? input.n ?? 0);
  const hasExplicitSim = input.simultaneous_staff != null || input.sim != null;
  const hasExplicitTwl = input.total_worker_limit != null || input.twl != null;
  const rawSim = hasExplicitSim
    ? Number(input.simultaneous_staff ?? input.sim)
    : hasExplicitTwl
      ? (input.slots != null && Number(input.slots) > 0 && Number(input.slots) !== Number(input.total_worker_limit ?? input.twl) ? Number(input.slots) : 1)
      : rawSlots;
  const rawTwl = hasExplicitTwl
    ? Number(input.total_worker_limit ?? input.twl)
    : rawSlots;
  const simultaneousStaff = Number.isFinite(rawSim) && rawSim > 0 ? Math.round(rawSim) : 0;
  const totalWorkerLimit = Number.isFinite(rawTwl) && rawTwl > 0 ? Math.round(rawTwl) : 0;
  const schedulingMode = normalizeSchedulingMode(input.scheduling_mode ?? input.sm);
  const agePolicy = normalizeGigAgePolicy(input.age_policy ?? input.ap);

  if (employerProfile && employerProfile.email_verified === false) {
    errors.push("Verify your email address first before publishing a gig.");
  }
  if (employerProfile && employerProfile.verified === false) {
    errors.push("Business identity verification (supporting permit/ID approved by Admin) is required before publishing gigs.");
  }
  if (title.length < 5) {
    errors.push("Add a clear, specific gig title (at least 5 characters).");
  }
  if (BARE_VAGUE_DESC_RE.test(desc) || desc.length < 25) {
    errors.push("Write a clear job description (25+ characters explaining actual duties — vague phrases like 'helper needed' alone are blocked).");
  }
  if (reqs.length < 3) {
    errors.push("Disclose job requirements before posting (write 'None / beginner-friendly' if no prerequisites).");
  }
  if (!Number.isInteger(simultaneousStaff) || simultaneousStaff < 1 || simultaneousStaff > 50) {
    errors.push("Specify simultaneous workers needed per interval (between 1 and 50).");
  }
  if (!Number.isInteger(totalWorkerLimit) || totalWorkerLimit < 1 || totalWorkerLimit > 50) {
    errors.push("Specify your Total Worker Limit (maximum unique students to hire, between 1 and 50).");
  }
  if (
    Number.isInteger(simultaneousStaff) &&
    Number.isInteger(totalWorkerLimit) &&
    simultaneousStaff >= 1 &&
    totalWorkerLimit >= 1 &&
    totalWorkerLimit < simultaneousStaff
  ) {
    errors.push("Total Worker Limit must be at least equal to your Simultaneous Staffing Requirement.");
  }
  if (!["full", "flexible"].includes(schedulingMode)) {
    errors.push("Choose Full-Shift or Flexible/Split-Shift scheduling.");
  }
  if (!Number.isFinite(rate) || rate < MIN_RATE) {
    errors.push(`Minimum hourly rate is ₱${MIN_RATE}/hr.`);
  }
  const sMin = toClockMinutes(startTime);
  let eMin = toClockMinutes(endTime);
  let hrs = 0;
  if (sMin == null || eMin == null) {
    errors.push("Provide valid start and end times (end time must be after start time).");
  } else {
    if (eMin <= sMin) {
      if (agePolicy === "adults_18_plus" && eMin + 1440 > sMin) {
        eMin += 1440;
      } else {
        errors.push(
          agePolicy === "adults_18_plus"
            ? "Provide valid start and end times (night shifts can wrap past midnight up to 8 hours)."
            : "Provide valid start and end times (end time must be after start time — choose '18+ Adults Only' for cross-midnight night shifts)."
        );
      }
    }
    if (eMin > sMin) {
      hrs = Math.round(((eMin - sMin) / 60) * 100) / 100;
      if (hrs < 0.5 || hrs > 8) errors.push("Shift length must be between 0.5 and 8 hours.");
      if (agePolicy === "daytime_15_plus" && (sMin < 6 * 60 || eMin > 20 * 60)) {
        errors.push("Daytime 15+ Minor-Friendly shifts must stay within 6:00 AM – 8:00 PM. Switch to 'Split Curfew (15–17 <8 PM · 18+ ≥8 PM)' or '18+ Adults Only' for shifts after 8:00 PM.");
      }
      if (agePolicy === "split_8pm_adults") {
        if (sMin < 6 * 60) {
          errors.push("Split Curfew shifts cannot start before 6:00 AM (use 18+ Adults Only for early-morning/graveyard shifts).");
        }
        if (eMin > 20 * 60 && schedulingMode !== "flexible") {
          errors.push("Split Curfew shifts running past 8:00 PM must use Flexible / Split-Shift scheduling so 15–17 workers can take daytime blocks before 8:00 PM and 18+ adults cover after 8:00 PM.");
        }
      }
    }
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(workDate) || workDate < todayIso) {
    errors.push("Pick today or a future shift date.");
  }
  if (deadline && (!/^\d{4}-\d{2}-\d{2}$/.test(deadline) || (workDate && deadline > workDate))) {
    errors.push("Application deadline cannot be after the shift date.");
  }
  if (mode === "physical" && (addr.length < 6 || VAGUE_ADDR_RE.test(addr))) {
    errors.push("Provide the exact venue/work location (barangay, street, stall, or store name).");
  }
  if (input.affordability_confirmed !== true) {
    errors.push("Confirm you have funds ready to pay workers directly in full or fund Digital Escrow plus ₱20 per completed worker-gig.");
  }
  const prob = checkProhibitedCategory(`${title} ${desc} ${reqs}`, { agePolicy });
  if (prob.prohibited) {
    errors.push(`Prohibited job category blocked: ${prob.label}.`);
  }

  const safety = detectTrollOrFakeGig({ ...input, title, description: desc, requirements: reqs, location_address: addr, mode, rate, work_date: workDate }, employerProfile, existingGigs);
  if (safety.risk === "block") {
    errors.push(...safety.reasons);
  }
  const safeSim = Number.isInteger(simultaneousStaff) && simultaneousStaff > 0 ? simultaneousStaff : 1;
  const safeTwl = Number.isInteger(totalWorkerLimit) && totalWorkerLimit > 0 ? Math.max(safeSim, totalWorkerLimit) : safeSim;
  return {
    ok: errors.length === 0,
    errors: [...new Set(errors)],
    flagReasons: safety.risk === "flag" ? safety.reasons : [],
    agePolicy,
    schedulingMode,
    simultaneousStaff: safeSim,
    totalWorkerLimit: safeTwl,
    feePerCompletedWorker: FEE,
    estimatedMaxFeePhp: safeTwl * FEE,
    capacitySummary: {
      hours: hrs,
      slots: safeSim,
      simultaneousStaff: safeSim,
      totalWorkerLimit: safeTwl,
      totalWorkerHours: Math.round(hrs * safeSim * 100) / 100,
      estimatedMaxFeePhp: safeTwl * FEE,
    },
  };
}

export function canEditGigCommercialTerms(gig, apps = []) {
  if (!gig) return { locked: false, lockedFields: [], reason: "" };
  const activeAccepted = (Array.isArray(apps) ? apps : []).filter(
    (a) => a && a.gig_id === gig.id && (a.status === "Accepted" || a.status === "Completed") && !a.no_show
  );
  if (!activeAccepted.length) {
    return { locked: false, lockedFields: [], reason: "" };
  }
  return {
    locked: true,
    lockedFields: ["rate", "hours", "start_time", "end_time", "work_date", "slots", "simultaneous_staff", "total_worker_limit", "description"],
    acceptedCount: activeAccepted.length,
    reason: `Wage rate, shift schedule, simultaneous staffing, and Total Worker Limit are locked once ${activeAccepted.length} Gigler${activeAccepted.length === 1 ? " is" : "s are"} Accepted. Increasing Total Worker Limit requires explicit approval.`,
  };
}

export function computeSlotAvailability(gig, apps = [], publicCoverage = null) {
  const settings = getGigStaffingSettings(gig);
  const slots = settings.simultaneousStaff;
  const totalWorkerLimit = settings.totalWorkerLimit;
  const sm = getGigSchedulingMode(gig);
  const forGig = (Array.isArray(apps) ? apps : []).filter((a) => a && a.gig_id === gig?.id);
  const hasFullAppVisibility = forGig.some((a) => ["Accepted", "Completed"].includes(a.status));

  if (sm === "flexible") {
    const timeline =
      publicCoverage && Array.isArray(publicCoverage.intervals) && publicCoverage.intervals.length
        ? publicCoverage
        : buildShiftCoverageTimeline(gig, forGig);
    const waitlistedCount = forGig.filter((a) => a.status === "Waitlisted").length;
    const uniqueAcceptedCount = timeline.uniqueAcceptedCount ?? timeline.acceptedAppsCount ?? forGig.filter((a) => (a.status === "Accepted" || a.status === "Completed") && !a.no_show).length;
    const remainingWorkerSlots = Math.max(0, totalWorkerLimit - uniqueAcceptedCount);
    const totalWorkerLimitReached = remainingWorkerSlots <= 0;
    const isFull = Boolean(timeline.isFullyStaffed);
    const partialCoverageAccepted = Boolean(settings.partialCoverageAccepted || timeline.partialCoverageAccepted);
    const minAccepted = timeline.intervals.length
      ? Math.min(...timeline.intervals.map((iv) => iv.acceptedCount))
      : 0;
    const maxRemaining = timeline.intervals.length
      ? Math.max(...timeline.intervals.map((iv) => iv.remainingPositions))
      : slots;
    return {
      slots,
      simultaneousStaff: slots,
      totalWorkerLimit,
      uniqueAcceptedCount,
      remainingWorkerSlots,
      totalWorkerLimitReached,
      partialCoverageAccepted,
      canCoverRemainingWithLimit: Boolean(timeline.canCoverRemainingWithLimit),
      cannotCoverReason: timeline.cannotCoverReason || "",
      schedulingMode: sm,
      acceptedCount: uniqueAcceptedCount,
      waitlistedCount,
      remainingSlots: isFull || totalWorkerLimitReached || partialCoverageAccepted ? 0 : Math.min(maxRemaining, remainingWorkerSlots),
      minOccupied: minAccepted,
      isFull: isFull || totalWorkerLimitReached || partialCoverageAccepted,
      isFullyStaffed: isFull,
      shouldWaitlist: isFull || totalWorkerLimitReached || partialCoverageAccepted,
      coveragePct: timeline.coveragePct,
      understaffedGaps: timeline.understaffedGaps,
      intervals: timeline.intervals,
    };
  }

  let acceptedCount = forGig.filter((a) => (a.status === "Accepted" || a.status === "Completed") && !a.no_show).length;
  if (!hasFullAppVisibility && publicCoverage && Number.isFinite(Number(publicCoverage.uniqueAcceptedCount ?? publicCoverage.acceptedCount))) {
    acceptedCount = Math.max(acceptedCount, Number(publicCoverage.uniqueAcceptedCount ?? publicCoverage.acceptedCount));
  }
  const waitlistedCount = forGig.filter((a) => a.status === "Waitlisted").length;
  const remainingWorkerSlots = Math.max(0, totalWorkerLimit - acceptedCount);
  const totalWorkerLimitReached = remainingWorkerSlots <= 0;
  const remainingSimultaneous = Math.max(0, slots - acceptedCount);
  const remainingSlots = settings.partialCoverageAccepted ? 0 : Math.min(remainingSimultaneous, remainingWorkerSlots);
  const isFull = acceptedCount >= slots;
  return {
    slots,
    simultaneousStaff: slots,
    totalWorkerLimit,
    uniqueAcceptedCount: acceptedCount,
    remainingWorkerSlots,
    totalWorkerLimitReached,
    partialCoverageAccepted: settings.partialCoverageAccepted,
    canCoverRemainingWithLimit: isFull || remainingWorkerSlots >= remainingSimultaneous,
    cannotCoverReason: !isFull && totalWorkerLimitReached ? `Total Worker Limit reached (${acceptedCount}/${totalWorkerLimit}).` : "",
    schedulingMode: sm,
    acceptedCount,
    waitlistedCount,
    remainingSlots,
    isFull: isFull || totalWorkerLimitReached || settings.partialCoverageAccepted,
    isFullyStaffed: isFull,
    shouldWaitlist: isFull || totalWorkerLimitReached || settings.partialCoverageAccepted,
    coveragePct: isFull ? 100 : Math.min(100, Math.round((acceptedCount / slots) * 100)),
    understaffedGaps: [],
    intervals: [],
  };
}

export function validateCheckInWindow(gig, app, nowDate = new Date()) {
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
  const et = win.endTime || String(gig.ett ?? gig.end_time ?? "17:00");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ds)) {
    return { ok: true, status: "on_time", lateMinutes: 0, isLate: false, reason: "" };
  }
  const sMin = win.startMin ?? toClockMinutes(st) ?? 8 * 60;
  const eMin = win.endMin ?? toClockMinutes(et) ?? 17 * 60;
  const [y, m, d] = ds.split("-").map(Number);
  const startMs = new Date(y, m - 1, d, Math.floor(sMin / 60), sMin % 60, 0).getTime();
  const endMs = new Date(y, m - 1, d, Math.floor(eMin / 60), eMin % 60, 0).getTime();
  const nowMs = nowDate.getTime();
  const earliestMs = startMs - 30 * 60 * 1000;
  const latestMs = endMs + 120 * 60 * 1000;
  if (nowMs < earliestMs) {
    return {
      ok: false,
      status: "too_early",
      lateMinutes: 0,
      isLate: false,
      reason: `Check-in opens 30 minutes before shift start (${formatClockLabel(st)} on ${ds}).`,
    };
  }
  if (nowMs > latestMs) {
    return {
      ok: false,
      status: "expired",
      lateMinutes: 0,
      isLate: false,
      reason: "Shift check-in window has closed (more than 2 hours past shift end).",
    };
  }
  const lateMinutes = Math.max(0, Math.round((nowMs - startMs) / 60000));
  return {
    ok: true,
    status: lateMinutes > 15 ? "late" : "on_time",
    lateMinutes,
    isLate: lateMinutes > 15,
    reason: lateMinutes > 15 ? `Checked in ${lateMinutes} min after start time.` : "Checked in on time.",
  };
}

export function canEmployerMarkCompleted(app, gig = null, nowDate = new Date()) {
  if (!app) return { allowed: false, reason: "Application not found." };
  if (app.no_show) {
    return { allowed: false, reason: "Absent / no-show workers cannot be marked Completed or billed." };
  }
  if (app.status !== "Accepted") {
    return { allowed: false, reason: "Only Accepted workers can be marked Completed." };
  }
  const hasCheckIn = Boolean(app.checked_in);
  const hasOverride = String(app.check_in_override_note || "").trim().length >= 8;
  if (!hasCheckIn && !hasOverride) {
    return {
      allowed: false,
      reason: "Verify the student's 4-digit Check-in PIN first (or record an 8+ char written attendance confirmation note).",
    };
  }
  if (gig && gig.d && /^\d{4}-\d{2}-\d{2}$/.test(String(gig.d))) {
    const win = parseAppTimeWindow(app, gig);
    const endMin = win.endMin ?? toClockMinutes(String(gig.ett || gig.end_time || "17:00")) ?? 17 * 60;
    const [y, m, d] = String(gig.d).split("-").map(Number);
    const endMs = new Date(y, m - 1, d, Math.floor(endMin / 60), endMin % 60, 0).getTime();
    if (nowDate instanceof Date && nowDate.getTime() < endMs - 15 * 60 * 1000 && !hasOverride) {
      return {
        allowed: false,
        earlyCompletion: true,
        reason: `Shift ends at ${formatClockLabel(win.endTime || gig.ett || "17:00")}. Wait until shift end or record an attendance/early-finish exception note first.`,
      };
    }
  }
  return { allowed: true, reason: "" };
}

export function computeInvoiceBillingSummary(apps = [], gigs = [], employerId = "", feePerGig = FEE, opts = {}) {
  const gigMap = new Map((Array.isArray(gigs) ? gigs : []).filter(Boolean).map((g) => [g.id, g]));
  const pendingSet = new Set((opts.pendingSettlementAppIds || []).map(Number));
  const todayIso = String(opts.todayIso || new Date().toISOString().slice(0, 10));
  const todayMs = new Date(`${todayIso}T00:00:00`).getTime();

  const lineItems = [];
  let studentWagesPhp = 0;
  let totalFeesPhp = 0;
  let paidFeesPhp = 0;
  let dueFeesPhp = 0;
  let overdueCount = 0;
  let unpaidCount = 0;
  let disputedCount = 0;
  let waivedCount = 0;

  const seenWorkerGigs = new Set();
  for (const a of Array.isArray(apps) ? apps : []) {
    if (!a) continue;
    const g = gigMap.get(a.gig_id);
    if (!g) continue;
    const eid = g.eid ?? g.employer_id;
    if (employerId && eid !== employerId) continue;
    if (a.status === "Cancelled" || a.no_show) {
      waivedCount += 1;
      continue;
    }
    if (a.status !== "Completed") continue;
    const wgKey = `${g.id}:${a.student_id || a.id}`;
    if (seenWorkerGigs.has(wgKey)) continue;
    seenWorkerGigs.add(wgKey);

    const wages = calculateApplicationPay(a, g);
    studentWagesPhp += wages;
    const isPaid = Boolean(a.fee_paid);
    const isWaived = Boolean(a.fee_waived);
    const isDisputed = String(a.dispute_status || "").toLowerCase() === "open";
    const isPendingSettlement = pendingSet.has(Number(a.id));
    const gDateMs = g.d ? new Date(`${g.d}T00:00:00`).getTime() : todayMs;
    const daysSince = Math.floor((todayMs - gDateMs) / 86400000);
    const isOverdue = !isPaid && !isWaived && daysSince > 14;

    let billingStatus = "Pending";
    if (isPaid) billingStatus = "Paid";
    else if (isWaived) billingStatus = "Waived";
    else if (isDisputed) billingStatus = "Disputed";
    else if (isPendingSettlement) billingStatus = "Verifying";
    else if (isOverdue) billingStatus = "Overdue";

    const fee = isWaived ? 0 : feePerGig;
    totalFeesPhp += fee;
    if (isPaid) paidFeesPhp += fee;
    else if (isWaived) waivedCount += 1;
    else {
      dueFeesPhp += fee;
      unpaidCount += 1;
      if (isOverdue) overdueCount += 1;
    }
    if (isDisputed) disputedCount += 1;

    const appWin = parseAppTimeWindow(a, g);
    lineItems.push({
      appId: a.id,
      txnId: `FEE-${g.id}-${a.id}`,
      gigId: g.id,
      gigTitle: g.t || g.title || "Gig",
      workDate: g.d || g.work_date || "",
      assignedSchedule: `${formatClockLabel(appWin.startTime)} – ${formatClockLabel(appWin.endTime)}`,
      workerHours: computeApplicationHours(a, g),
      studentId: a.student_id,
      wagesPhp: wages,
      feePhp: fee,
      billingStatus,
      alreadyCoveredBySettlement: isPaid || isPendingSettlement || isWaived,
    });
  }

  return {
    completedWorkersCount: lineItems.length,
    studentWagesPhp,
    totalFeesPhp,
    paidFeesPhp,
    dueFeesPhp,
    unpaidCount,
    overdueCount,
    disputedCount,
    waivedCount,
    isPostingLocked: unpaidCount >= 5 || overdueCount >= 3,
    lineItems,
  };
}

export function computeLoginThrottle(attempts = [], nowMs = Date.now(), maxAttempts = 5, windowMs = 15 * 60 * 1000) {
  const recent = (Array.isArray(attempts) ? attempts : [])
    .map(Number)
    .filter((ts) => Number.isFinite(ts) && nowMs - ts < windowMs && ts <= nowMs)
    .sort((a, b) => a - b);
  if (recent.length < maxAttempts) {
    return {
      locked: false,
      attemptsUsed: recent.length,
      remainingAttempts: maxAttempts - recent.length,
      remainingSeconds: 0,
      message: "",
    };
  }
  const oldestBlocking = recent[recent.length - maxAttempts];
  const remainingMs = Math.max(0, windowMs - (nowMs - oldestBlocking));
  const remainingSeconds = Math.ceil(remainingMs / 1000);
  const mins = Math.max(1, Math.ceil(remainingSeconds / 60));
  return {
    locked: remainingMs > 0,
    attemptsUsed: recent.length,
    remainingAttempts: 0,
    remainingSeconds,
    message: `Too many login attempts. Please wait ${mins} minute${mins === 1 ? "" : "s"} or reset your password.`,
  };
}

export function computePinAttemptThrottle(attempts = [], nowMs = Date.now(), maxAttempts = 5, windowMs = 15 * 60 * 1000) {
  const recent = (Array.isArray(attempts) ? attempts : [])
    .map(Number)
    .filter((ts) => Number.isFinite(ts) && nowMs - ts < windowMs && ts <= nowMs)
    .sort((a, b) => a - b);
  if (recent.length < maxAttempts) {
    const remaining = maxAttempts - recent.length;
    return {
      locked: false,
      attemptsUsed: recent.length,
      remainingAttempts: remaining,
      attemptsRemaining: remaining,
      remainingSeconds: 0,
      remainingMinutes: 0,
      message: "",
    };
  }
  const oldestBlocking = recent[recent.length - maxAttempts];
  const remainingMs = Math.max(0, windowMs - (nowMs - oldestBlocking));
  const remainingSeconds = Math.ceil(remainingMs / 1000);
  const mins = Math.max(1, Math.ceil(remainingSeconds / 60));
  const locked = remainingMs > 0;
  return {
    locked,
    attemptsUsed: recent.length,
    remainingAttempts: 0,
    attemptsRemaining: 0,
    remainingSeconds,
    remainingMinutes: locked ? mins : 0,
    message: `Too many incorrect check-in PIN attempts. Locked for ${mins} minute${mins === 1 ? "" : "s"} — ask your employer to verify your PIN directly.`,
  };
}

export function hasCrossRoleConflict({ userId = "", email = "", phone = "", targetUserId = "", existingProfiles = [] } = {}) {
  const uid = String(userId || "").trim();
  const tid = String(targetUserId || "").trim();
  if (uid && tid && uid === tid) {
    return { conflict: true, reason: "You cannot apply to or review your own account or gig." };
  }
  const normEmail = String(email || "").trim().toLowerCase();
  const normPhone = String(phone || "").trim();
  for (const p of Array.isArray(existingProfiles) ? existingProfiles : []) {
    if (!p) continue;
    if (tid && p.id !== tid) continue;
    if (normEmail && p.email && String(p.email).trim().toLowerCase() === normEmail && p.id !== uid) {
      return { conflict: true, reason: "Conflict detected: linked accounts sharing the same email cannot apply to or review each other." };
    }
    if (normPhone && p.phone && String(p.phone).trim() === normPhone && p.id !== uid) {
      return { conflict: true, reason: "Conflict detected: accounts sharing the same verified mobile number cannot apply to or review each other." };
    }
  }
  return { conflict: false, reason: "" };
}

export function validatePassportStamps(apps = [], gigLookup = {}) {
  const getGig = typeof gigLookup === "function" ? gigLookup : (id) => gigLookup?.[id] || null;
  const seen = new Set();
  const stamps = [];
  for (const a of Array.isArray(apps) ? apps : []) {
    if (!a || a.status !== "Completed" || a.no_show || seen.has(a.id)) continue;
    const g = getGig(a.gig_id);
    if (!g) continue;
    seen.add(a.id);
    stamps.push({
      appId: a.id,
      gigId: g.id,
      title: g.t || g.title || "Verified Gig",
      date: g.d || g.work_date || "",
      hours: computeEffectiveHours(g),
      payPhp: calculatePay(g),
      verifiedSeal: "Employer Confirmed · Immutable Platform Record",
    });
  }
  return stamps;
}

export function formatTrustDisplay(st) {
  const doneCount = Number(st?.done || 0);
  const score = trustScore(st);
  if (!doneCount || score == null) {
    return {
      isNewcomer: true,
      doneCount: 0,
      score: null,
      label: "Newcomer · 0 reviews yet",
      disclaimer: "New Giglers start with a neutral record (no penalty). Complete 1 verified gig to activate Trust Score.",
    };
  }
  return {
    isNewcomer: false,
    doneCount,
    score,
    label: `Trust ${score}/100 · ${doneCount} completed gig${doneCount === 1 ? "" : "s"}`,
    disclaimer: "Trust Score summarizes completed gigs, employer ratings, and attendance reliability — not a government background clearance.",
  };
}

export const escapeHtmlText = (s) =>
  String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const escMail = escapeHtmlText;

function cleanMailSiteUrl(site) {
  const raw = String(site || "https://giglet.site").trim().replace(/\/+$/, "");
  return /^https?:\/\//i.test(raw) ? raw : "https://giglet.site";
}

function cleanHexColor(val, fallback) {
  const s = String(val || "").trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toUpperCase() : fallback;
}

function cleanLogoUrl(val, baseUrl) {
  const raw = String(val || "").trim();
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("/")) return `${baseUrl}${raw}`;
  return `${baseUrl}/assets/gigi-logo.png`;
}

export const DEFAULT_EMAIL_BRANDING = {
  layoutStyle: "lilypad",
  senderName: "Giglet Official",
  senderEmail: "noreply@giglet.site",
  headerSubtitle: "Small gigs. Big opportunities.",
  logoUrl: "https://giglet.site/assets/gigi-logo.png",
  primaryColor: "#1B7A2B",
  accentColor: "#F6C453",
  greeting: "Hi there, Gigler!",
  signatureLine: "Respectfully yours,",
  signatureTeam: "The Giglet Verification & Safety Team",
  footerNotice: "Sent officially by Giglet · South Cotabato, Philippines · Protected under RA 10173 (Data Privacy Act of 2012).",
  templates: {
    confirmSignup: {
      subject: "Giglet Official — Confirm your email address",
      badge: "Official Account Verification",
      title: "Confirm your email address",
      intro: "To start applying or posting verified gigs on Giglet, please confirm your email address by clicking the button below.",
      ctaLabel: "Confirm Email Address",
      safetyNote: "This link will expire in 24 hours. If you didn't create a Giglet account, you can safely ignore this email.",
    },
    resetPassword: {
      subject: "Giglet Official — Password Reset Authorization",
      badge: "Account Security Notice",
      title: "Reset Your Giglet Account Password",
      intro: "We received a password reset request for {{ .Email }}. Select the secure button below to choose a new password and restore access to your Giglet dashboard.",
      ctaLabel: "Reset My Password",
      safetyNote: "If you did not initiate this request, no changes have been made to your account and your existing password remains secure.",
    },
    magicLink: {
      subject: "Giglet Official — Your One-Time Secure Sign-In Link",
      badge: "One-Time Sign-In Link",
      title: "Sign In Securely to Giglet",
      intro: "Use the authorized one-time sign-in button below to access your Giglet account without entering your password.",
      ctaLabel: "Sign In to Giglet",
      safetyNote: "Never forward or share this verification link. Giglet moderators will never ask for your sign-in link or OTP.",
    },
    emailChange: {
      subject: "Giglet Official — Confirm Your Updated Email Address",
      badge: "Email Update Verification",
      title: "Confirm Your New Giglet Email Address",
      intro: "Please verify changing your registered Giglet email address to {{ .NewEmail }}. Only verified email addresses may apply for or publish gigs.",
      ctaLabel: "Confirm Email Update",
      safetyNote: "If you did not authorize this email update, sign in immediately and contact Giglet Support at giglet.site/contact.",
    },
    gigPostedAlert: {
      subject: "Giglet Instant Alert — New Verified Gig Posted Near You",
      badge: "Instant Gig Alert",
      title: "A New Verified Gig Just Opened in Your Area",
      intro: "A verified South Cotabato employer just published a new shift matching your Giglet alert preferences. Review the schedule and apply early before slots fill.",
      ctaLabel: "View Gig & Apply",
      safetyNote: "Giglet students keep 100% of advertised wages (₱0 deduction). Never pay any registration or placement fee.",
    },
    employerAppAlert: {
      subject: "Giglet Dispatch — Student Application & Shift Update",
      badge: "Employer & Gigler Dispatch",
      title: "New Activity on Your Giglet Listing",
      intro: "A student Gigler has responded to your published gig or updated their shift availability. Open your Giglet dashboard to review their Trust Score and reply.",
      ctaLabel: "Open Giglet Dashboard",
      safetyNote: "Keep all scheduling, check-in PIN verification, and communications inside Giglet for RA 9231 & RA 10173 protection.",
    },
  },
};

export function normalizeEmailBranding(raw = {}) {
  const src = raw && typeof raw === "object" ? raw : {};
  const baseUrl = cleanMailSiteUrl(src.siteUrl || "https://giglet.site");
  const out = {
    layoutStyle: src.layoutStyle === "letterhead" ? "letterhead" : "lilypad",
    senderName: String(src.senderName || DEFAULT_EMAIL_BRANDING.senderName).trim().slice(0, 60) || DEFAULT_EMAIL_BRANDING.senderName,
    senderEmail: String(src.senderEmail || DEFAULT_EMAIL_BRANDING.senderEmail).trim().slice(0, 90) || DEFAULT_EMAIL_BRANDING.senderEmail,
    headerSubtitle: String(src.headerSubtitle || DEFAULT_EMAIL_BRANDING.headerSubtitle).trim().slice(0, 120) || DEFAULT_EMAIL_BRANDING.headerSubtitle,
    logoUrl: cleanLogoUrl(src.logoUrl || DEFAULT_EMAIL_BRANDING.logoUrl, baseUrl),
    primaryColor: cleanHexColor(src.primaryColor, DEFAULT_EMAIL_BRANDING.primaryColor),
    accentColor: cleanHexColor(src.accentColor, DEFAULT_EMAIL_BRANDING.accentColor),
    greeting: String(src.greeting || DEFAULT_EMAIL_BRANDING.greeting).trim().slice(0, 80) || DEFAULT_EMAIL_BRANDING.greeting,
    signatureLine: String(src.signatureLine || DEFAULT_EMAIL_BRANDING.signatureLine).trim().slice(0, 60) || DEFAULT_EMAIL_BRANDING.signatureLine,
    signatureTeam: String(src.signatureTeam || DEFAULT_EMAIL_BRANDING.signatureTeam).trim().slice(0, 80) || DEFAULT_EMAIL_BRANDING.signatureTeam,
    footerNotice: String(src.footerNotice || DEFAULT_EMAIL_BRANDING.footerNotice).trim().slice(0, 220) || DEFAULT_EMAIL_BRANDING.footerNotice,
    templates: {},
  };
  const srcTpls = src.templates && typeof src.templates === "object" ? src.templates : {};
  for (const [key, def] of Object.entries(DEFAULT_EMAIL_BRANDING.templates)) {
    const ov = srcTpls[key] && typeof srcTpls[key] === "object" ? srcTpls[key] : {};
    out.templates[key] = {
      subject: String(ov.subject || def.subject).trim().slice(0, 140) || def.subject,
      badge: String(ov.badge || def.badge).trim().slice(0, 60) || def.badge,
      title: String(ov.title || def.title).trim().slice(0, 120) || def.title,
      intro: String(ov.intro || def.intro).trim().slice(0, 520) || def.intro,
      ctaLabel: String(ov.ctaLabel || def.ctaLabel).trim().slice(0, 48) || def.ctaLabel,
      safetyNote: String(ov.safetyNote || def.safetyNote).trim().slice(0, 280) || def.safetyNote,
    };
  }
  return out;
}

function renderEmailHeaderHtml(b, logoUrl, badgeText = "") {
  if (b.layoutStyle === "letterhead") {
    return `<tr>
      <td style="background:${escMail(b.primaryColor)};padding:24px 28px;color:#FFFFFF;border-bottom:4px solid ${escMail(b.accentColor)};">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
          <tr>
            <td style="width:56px;vertical-align:middle;">
              <img src="${escMail(logoUrl)}" alt="${escMail(b.senderName)}" width="50" height="50" style="display:block;width:50px;height:50px;border-radius:14px;background:#FFFFFF;border:2px solid ${escMail(b.accentColor)};object-fit:cover;">
            </td>
            <td style="padding-left:14px;vertical-align:middle;">
              <div style="font-size:22px;font-weight:800;letter-spacing:-0.3px;line-height:1.15;color:#FFFFFF;">${escMail(b.senderName)}</div>
              <div style="font-size:12px;color:#E2F2E0;margin-top:3px;">${escMail(b.headerSubtitle)}</div>
            </td>
            <td align="right" style="vertical-align:middle;">
              <div style="font-size:10px;font-weight:700;letter-spacing:0.7px;text-transform:uppercase;color:${escMail(b.accentColor)};border:1px solid rgba(255,255,255,0.34);padding:4px 9px;border-radius:6px;white-space:nowrap;">Verified Domain</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>`;
  }
  return `<tr>
    <td style="background:#FDF8D8;background-image:linear-gradient(135deg,#FDF8D8 0%,#E8F5DD 55%,#CBEAC0 100%);padding:24px 28px 20px;border-bottom:3px solid ${escMail(b.accentColor)};">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
        <tr>
          <td style="vertical-align:middle;">
            <div style="font-size:10.5px;font-weight:800;letter-spacing:0.7px;text-transform:uppercase;color:${escMail(b.primaryColor)};margin-bottom:4px;">🌱 ${escMail(b.senderName)} · ${escMail(badgeText || "Official")}</div>
            <div style="font-size:30px;font-weight:900;letter-spacing:-0.5px;line-height:1.08;color:${escMail(b.primaryColor)};">Giglet <span style="color:${escMail(b.accentColor)};">✨</span></div>
            <div style="display:inline-block;margin-top:5px;font-size:13px;font-weight:700;color:#27442A;border-bottom:2.5px solid ${escMail(b.accentColor)};padding-bottom:2px;">${escMail(b.headerSubtitle)}</div>
          </td>
          <td align="right" style="width:90px;vertical-align:middle;">
            <img src="${escMail(logoUrl)}" alt="${escMail(b.senderName)}" width="72" height="72" style="display:block;width:72px;height:72px;border-radius:50%;background:#FFFFFF;border:3px solid ${escMail(b.primaryColor)};box-shadow:0 4px 12px rgba(27,122,43,0.18);object-fit:cover;">
          </td>
        </tr>
      </table>
    </td>
  </tr>`;
}

function buildSupabaseAuthTemplate({ siteUrl, badge, title, intro, ctaLabel, safetyNote, actionVar = "{{ .ConfirmationURL }}", branding = null, refLabel = "" }) {
  const baseUrl = cleanMailSiteUrl(siteUrl);
  const b = normalizeEmailBranding({ ...(branding || {}), siteUrl: baseUrl });
  const logoUrl = cleanLogoUrl(b.logoUrl, baseUrl);
  const refText = refLabel || "GIGLET-AUTH-VERIFIED";
  const isLily = b.layoutStyle !== "letterhead";

  if (isLily) {
    return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:30px 14px;background:#F1F6ED;font-family:'Plus Jakarta Sans','Segoe UI',Arial,sans-serif;color:#14281D;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;background:#FFFFFF;border:2px solid #D2E4CA;border-radius:24px;overflow:hidden;box-shadow:0 12px 32px rgba(27,122,43,0.10);">
    ${renderEmailHeaderHtml(b, logoUrl, badge)}
    <tr>
      <td align="center" style="padding:28px 28px 24px;text-align:center;">
        <div style="display:inline-block;background:#E8F5E3;border:1.5px solid #B7DDB0;border-radius:16px;padding:10px 16px;margin-bottom:14px;font-size:20px;line-height:1;">
          ✉️ <span style="display:inline-block;background:${escMail(b.primaryColor)};color:#FFFFFF;font-size:12px;font-weight:800;padding:3px 9px;border-radius:999px;vertical-align:middle;margin-left:4px;">✔ ${escMail(badge)}</span>
        </div>
        <h1 style="margin:0 0 10px;font-size:24px;line-height:1.25;font-weight:800;color:#19351E;">${escMail(title)}</h1>
        <p style="margin:0 0 8px;font-size:15px;font-weight:700;color:${escMail(b.primaryColor)};">${escMail(b.greeting)}</p>
        <p style="margin:0 auto 22px;max-width:460px;font-size:14.5px;line-height:1.65;color:#2E4632;">${escMail(intro)}</p>
        <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 auto 20px;">
          <tr>
            <td align="center">
              <a href="${actionVar}" style="display:inline-block;background:${escMail(b.primaryColor)};color:#FFFFFF;padding:14px 36px;border-radius:999px;text-decoration:none;font-weight:800;font-size:15.5px;box-shadow:0 4px 14px rgba(27,122,43,0.28);">${escMail(ctaLabel)}</a>
            </td>
          </tr>
        </table>
        <div style="font-size:12px;color:#6A7D6D;margin:0 0 8px;">— or —</div>
        <div style="font-size:12.5px;line-height:1.55;color:#475D4B;margin:0 0 20px;word-break:break-all;">
          Copy this link: <a href="${actionVar}" style="color:${escMail(b.primaryColor)};font-weight:700;text-decoration:underline;">${actionVar}</a>
        </div>
        <div style="background:#EEF7EA;border:1px solid #CEE3C6;border-radius:14px;padding:12px 16px;margin:0 0 18px;font-size:12.5px;line-height:1.5;color:#27472C;text-align:center;">
          🛡️ ${escMail(safetyNote)}
        </div>
        <div style="font-size:13px;line-height:1.5;color:#475D4B;margin:0 0 14px;">
          ${escMail(b.signatureLine)} <strong style="color:${escMail(b.primaryColor)};">${escMail(b.signatureTeam)}</strong><br>
          <span style="font-size:11.5px;color:#6A7D6D;">${escMail(b.senderEmail)} · ${escMail(refText)}</span>
        </div>
        <hr style="border:0;border-top:1px solid #E2ECE0;margin:14px 0;">
        <p style="margin:0;font-size:12px;line-height:1.55;color:#526A56;">
          🌱 <strong style="color:${escMail(b.primaryColor)};">${escMail(b.senderName)}</strong> &nbsp;|&nbsp; <a href="${escMail(baseUrl)}" style="color:${escMail(b.primaryColor)};font-weight:700;text-decoration:none;">${escMail(baseUrl.replace(/^https?:\/\//, ""))}</a><br>
          <span style="font-size:11px;color:#6E8271;">${escMail(b.footerNotice)}</span>
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:30px 14px;background:#EEF3EB;font-family:'Plus Jakarta Sans','Segoe UI',Arial,sans-serif;color:#14281D;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;background:#FFFFFF;border:2px solid #C8D7C4;border-radius:20px;overflow:hidden;box-shadow:0 12px 32px rgba(20,40,29,0.09);">
    ${renderEmailHeaderHtml(b, logoUrl, badge)}
    <tr>
      <td style="padding:28px;">
        <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.8px;color:${escMail(b.primaryColor)};margin-bottom:10px;">${escMail(badge)} · Official Dispatch</div>
        <h1 style="margin:0 0 14px;font-size:21px;line-height:1.3;color:#14281D;">${escMail(title)}</h1>
        <p style="margin:0 0 10px;font-size:14.5px;font-weight:700;color:#14281D;">${escMail(b.greeting)}</p>
        <p style="margin:0 0 22px;font-size:15px;line-height:1.68;color:#1F3327;">${escMail(intro)}</p>
        <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 22px;">
          <tr>
            <td>
              <a href="${actionVar}" style="display:inline-block;background:${escMail(b.accentColor)};color:#14281D;border:2px solid #14281D;padding:13px 28px;border-radius:14px;text-decoration:none;font-weight:800;font-size:15px;">${escMail(ctaLabel)} →</a>
            </td>
          </tr>
        </table>
        <div style="background:#F7FAF5;border:1px solid #D5E2D1;border-radius:12px;padding:12px 14px;margin:0 0 20px;font-size:12px;line-height:1.55;color:#4C6152;word-break:break-all;">
          <strong>Trouble with the button?</strong> Copy and paste this verified Giglet link into your browser:<br>
          <span style="color:${escMail(b.primaryColor)};font-weight:600;">${actionVar}</span>
        </div>
        <div style="margin:0 0 18px;font-size:14px;line-height:1.55;color:#1F3327;">
          <div>${escMail(b.signatureLine)}</div>
          <div style="font-weight:800;color:${escMail(b.primaryColor)};margin-top:2px;">${escMail(b.signatureTeam)}</div>
          <div style="font-size:12px;color:#55695A;">${escMail(b.senderEmail)} · ${escMail(baseUrl)}</div>
        </div>
        <hr style="border:0;border-top:1px dashed #C8D7C4;margin:18px 0;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:8px;font-size:11.5px;color:#4C6152;">
          <tr>
            <td><strong>Reference:</strong> ${escMail(refText)}</td>
            <td align="right"><strong>Official Host:</strong> giglet.site</td>
          </tr>
        </table>
        <p style="margin:0 0 6px;font-size:12px;line-height:1.55;color:#55695A;">${escMail(safetyNote)}</p>
        <p style="margin:0;font-size:12px;line-height:1.55;color:#55695A;">${escMail(b.footerNotice)}</p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildAuthEmailTemplates(siteUrl = "https://giglet.site", customBranding = null) {
  const clean = cleanMailSiteUrl(siteUrl);
  const b = normalizeEmailBranding({ ...(customBranding || {}), siteUrl: clean });
  const t = b.templates;
  return {
    confirmSignup: {
      subject: t.confirmSignup.subject,
      html: buildSupabaseAuthTemplate({
        siteUrl: clean,
        badge: t.confirmSignup.badge,
        title: t.confirmSignup.title,
        intro: t.confirmSignup.intro,
        ctaLabel: t.confirmSignup.ctaLabel,
        safetyNote: t.confirmSignup.safetyNote,
        branding: b,
        refLabel: "GIGLET-VERIFY-SIGNUP",
      }),
    },
    resetPassword: {
      subject: t.resetPassword.subject,
      html: buildSupabaseAuthTemplate({
        siteUrl: clean,
        badge: t.resetPassword.badge,
        title: t.resetPassword.title,
        intro: t.resetPassword.intro,
        ctaLabel: t.resetPassword.ctaLabel,
        safetyNote: t.resetPassword.safetyNote,
        branding: b,
        refLabel: "GIGLET-RESET-AUTH",
      }),
    },
    magicLink: {
      subject: t.magicLink.subject,
      html: buildSupabaseAuthTemplate({
        siteUrl: clean,
        badge: t.magicLink.badge,
        title: t.magicLink.title,
        intro: t.magicLink.intro,
        ctaLabel: t.magicLink.ctaLabel,
        safetyNote: t.magicLink.safetyNote,
        branding: b,
        refLabel: "GIGLET-MAGIC-LOGIN",
      }),
    },
    emailChange: {
      subject: t.emailChange.subject,
      html: buildSupabaseAuthTemplate({
        siteUrl: clean,
        badge: t.emailChange.badge,
        title: t.emailChange.title,
        intro: t.emailChange.intro,
        ctaLabel: t.emailChange.ctaLabel,
        safetyNote: t.emailChange.safetyNote,
        branding: b,
        refLabel: "GIGLET-EMAIL-CHANGE",
      }),
    },
    gigPostedAlert: {
      subject: t.gigPostedAlert.subject,
      html: buildSupabaseAuthTemplate({
        siteUrl: clean,
        badge: t.gigPostedAlert.badge,
        title: t.gigPostedAlert.title,
        intro: t.gigPostedAlert.intro,
        ctaLabel: t.gigPostedAlert.ctaLabel,
        safetyNote: t.gigPostedAlert.safetyNote,
        actionVar: `${clean}/gigs`,
        branding: b,
        refLabel: "GIGLET-INSTANT-ALERT",
      }),
    },
    employerAppAlert: {
      subject: t.employerAppAlert.subject,
      html: buildSupabaseAuthTemplate({
        siteUrl: clean,
        badge: t.employerAppAlert.badge,
        title: t.employerAppAlert.title,
        intro: t.employerAppAlert.intro,
        ctaLabel: t.employerAppAlert.ctaLabel,
        safetyNote: t.employerAppAlert.safetyNote,
        actionVar: `${clean}/notifications`,
        branding: b,
        refLabel: "GIGLET-DISPATCH",
      }),
    },
  };
}

export function buildBrandedNotificationEmailHtml(body, site = "https://giglet.site", opts = {}, customBranding = null) {
  const baseUrl = cleanMailSiteUrl(site);
  const b = normalizeEmailBranding({ ...(customBranding || {}), siteUrl: baseUrl });
  const logoUrl = cleanLogoUrl(opts.logoUrl || b.logoUrl, baseUrl);
  const badge = String(opts.badge || "Official Giglet Dispatch");
  const heading = String(opts.heading || "Account & Gig Update");
  const ctaText = String(opts.ctaText || "Open Giglet Dashboard");
  const rawCta = String(opts.ctaUrl || "");
  const ctaUrl = /^https?:\/\/|^\//i.test(rawCta)
    ? (rawCta.startsWith("http") ? rawCta : `${baseUrl}${rawCta}`)
    : `${baseUrl}/notifications`;
  const refCode = String(opts.ref || `GIG-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}`);

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:28px 14px;background:#F1F6ED;font-family:'Plus Jakarta Sans','Segoe UI',Arial,sans-serif;color:#14281D;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;background:#FFFFFF;border:2px solid #D2E4CA;border-radius:24px;overflow:hidden;box-shadow:0 12px 32px rgba(27,122,43,0.10);">
    ${renderEmailHeaderHtml(b, logoUrl, badge)}
    <tr>
      <td style="padding:28px;">
        <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.8px;color:${escMail(b.primaryColor)};margin-bottom:10px;">${escMail(badge)}</div>
        <h1 style="margin:0 0 12px;font-size:21px;line-height:1.3;color:#14281D;">${escMail(heading)}</h1>
        <p style="margin:0 0 10px;font-size:14.5px;font-weight:700;color:#14281D;">${escMail(b.greeting)}</p>
        <div style="background:#F7FAF5;border:1.5px solid #D5E2D1;border-radius:14px;padding:16px 18px;margin:0 0 22px;font-size:15px;line-height:1.65;color:#1F3327;">
          ${escMail(body)}
        </div>
        <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 22px;">
          <tr>
            <td>
              <a href="${escMail(ctaUrl)}" style="display:inline-block;background:${escMail(b.primaryColor)};color:#FFFFFF;padding:13px 28px;border-radius:999px;text-decoration:none;font-weight:800;font-size:15px;box-shadow:0 4px 12px rgba(27,122,43,0.22);">${escMail(ctaText)} →</a>
            </td>
          </tr>
        </table>
        <div style="margin:0 0 18px;font-size:14px;line-height:1.55;color:#1F3327;">
          <div>${escMail(b.signatureLine)}</div>
          <div style="font-weight:800;color:${escMail(b.primaryColor)};margin-top:2px;">${escMail(b.signatureTeam)}</div>
          <div style="font-size:12px;color:#55695A;">${escMail(b.senderEmail)} · ${escMail(baseUrl)}</div>
        </div>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#EEF7EA;border-radius:12px;padding:12px 14px;margin-bottom:18px;font-size:12px;color:#27472C;">
          <tr>
            <td><strong>Verification Reference:</strong> ${escMail(refCode)}</td>
            <td align="right"><strong>Official Domain:</strong> giglet.site</td>
          </tr>
        </table>
        <hr style="border:0;border-top:1px dashed #C8D7C4;margin:18px 0;">
        <p style="margin:0 0 6px;font-size:12px;line-height:1.55;color:#55695A;">
          <strong>Security &amp; Privacy Notice (RA 10173):</strong> Giglet will never ask for your password, OTP, or cash deposits via email. Always verify links open <strong>https://giglet.site</strong>.
        </p>
        <p style="margin:0;font-size:12px;line-height:1.55;color:#55695A;">
          ${escMail(b.footerNotice)} Visit <a href="${escMail(baseUrl)}/contact" style="color:${escMail(b.primaryColor)};font-weight:700;">giglet.site/contact</a> for support.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function computeVerificationProgress(profile, user, consentReq = null, opts = {}) {
  const p = profile || {};
  const roleVal = opts.role || p.role || "student";
  const emailVerified = !!user?.email_confirmed_at;
  const phoneVerified = !!(p.app_state?.phone_verified_at || user?.phone_confirmed_at);

  if (roleVal === "employer") {
    const bizComplete = !!(String(p.business_name || "").trim() && String(p.municipality || "").trim() && isValidPHPhone(p.phone || ""));
    const docUploaded = !!p.verification_path;
    const adminApproved = !!p.verified;
    const steps = [
      {
        id: "email",
        title: "Official Email Verified",
        detail: emailVerified ? `Confirmed (${user?.email || "verified"})` : "Click the Giglet Official confirmation link sent to your email.",
        state: emailVerified ? "verified" : "action",
        statusText: emailVerified ? "Verified" : "Action Needed",
        actionLabel: emailVerified ? "" : "Resend Email",
        actionKey: "verify_email",
      },
      {
        id: "biz_profile",
        title: "Business Name, Town & Mobile",
        detail: bizComplete ? `${p.business_name} · ${p.municipality} · ${p.phone}` : "Add your business name, municipality, and 11-digit mobile.",
        state: bizComplete ? "verified" : "action",
        statusText: bizComplete ? "Verified" : "Action Needed",
        actionLabel: bizComplete ? "" : "Complete Profile",
        actionKey: "open_profile",
      },
      {
        id: "biz_doc",
        title: "Permit / DTI / Gov ID Uploaded",
        detail: docUploaded ? "Supporting business document is on file." : "Upload DTI, Mayor's Permit, Barangay Clearance, or Gov ID.",
        state: docUploaded ? "verified" : "action",
        statusText: docUploaded ? "Uploaded" : "Action Needed",
        actionLabel: docUploaded ? "View Doc" : "Upload Doc",
        actionKey: docUploaded ? "view_doc" : "upload_biz_doc",
      },
      {
        id: "admin_approval",
        title: "Admin Verification Approval",
        detail: adminApproved
          ? "Verified Employer badge active — you can publish gigs & alert students."
          : docUploaded
            ? "Document submitted — queued for manual Admin review."
            : "Unlocks once your business document is uploaded and approved.",
        state: adminApproved ? "verified" : docUploaded ? "pending" : "action",
        statusText: adminApproved ? "Approved" : docUploaded ? "In Review" : "Locked",
        actionLabel: adminApproved ? "" : "Verify Mobile",
        actionKey: phoneVerified || adminApproved ? "" : "verify_phone",
      },
    ];
    const completedCount = steps.filter((s) => s.state === "verified").length;
    const totalCount = steps.length;
    const percent = Math.round((completedCount / totalCount) * 100);
    return {
      role: "employer",
      percent,
      completedCount,
      totalCount,
      isFullyVerified: completedCount === totalCount,
      canTransact: emailVerified && adminApproved && !p.suspended,
      statusLabel: adminApproved && emailVerified ? "Verified Employer · Ready to Hire & Alert Students" : docUploaded ? "Verification In Progress · Awaiting Admin Review" : "Verification Incomplete",
      steps,
    };
  }

  const ageSt = classifyAccountAge(p);
  const dobOk = ageSt.kind === "minor" || ageSt.kind === "adult";
  const idVerified = !!p.verified;
  const idUploaded = !!p.verification_path;
  const consentOk = isMinorConsentVerified(p, consentReq, true);
  const consentDocsSubmitted = !!(consentReq && hasAllConsentDocs(consentReq));

  const steps = [
    {
      id: "email",
      title: "Official Email Verified",
      detail: emailVerified ? `Confirmed (${user?.email || "verified"})` : "Verify your email using the Giglet Official confirmation link before applying.",
      state: emailVerified ? "verified" : "action",
      statusText: emailVerified ? "Verified" : "Action Needed",
      actionLabel: emailVerified ? "" : "Resend Email",
      actionKey: "verify_email",
    },
    {
      id: "age",
      title: "Birthdate & 15+ Age Verification",
      detail: ageSt.kind === "adult"
        ? `Verified Adult (${ageSt.age} yrs · 18+)`
        : ageSt.kind === "minor"
          ? `Verified Minor (${ageSt.age} yrs · RA 9231 Protection Active)`
          : ageSt.kind === "underage"
            ? "Account restricted under RA 9231 (minimum age 15)."
            : "Confirm your birthdate to verify 15+ eligibility.",
      state: dobOk ? "verified" : "action",
      statusText: dobOk ? "Verified" : "Action Needed",
      actionLabel: dobOk ? "" : "Add Birthdate",
      actionKey: "setup_dob",
    },
    {
      id: "phone",
      title: "Mobile Number Ownership",
      detail: phoneVerified ? "11-digit mobile number confirmed for shift coordination." : "Verify your mobile number for faster employer check-in trust.",
      state: phoneVerified ? "verified" : "optional",
      statusText: phoneVerified ? "Verified" : "Recommended",
      actionLabel: phoneVerified ? "Update" : "Verify Mobile",
      actionKey: "verify_phone",
    },
    {
      id: "school_id",
      title: "School ID / National ID Proof",
      detail: idVerified
        ? "Admin verified your School ID / Proof of Age badge."
        : idUploaded
          ? "Submitted — pending Admin anti-spoofing check."
          : "Upload School ID, PhilSys ID, or PSA Birth Certificate for your ✔ ID Verified badge.",
      state: idVerified ? "verified" : idUploaded ? "pending" : "optional",
      statusText: idVerified ? "Verified" : idUploaded ? "In Review" : "Recommended",
      actionLabel: idVerified ? "View ID" : idUploaded ? "Replace ID" : "Upload ID",
      actionKey: "upload_stu_id",
    },
    {
      id: "consent",
      title: ageSt.isAdult ? "Guardian Consent (18+ Exempt)" : "3-Doc Guardian Consent (Ages 15–17)",
      detail: ageSt.isAdult
        ? "Adults 18+ are automatically cleared — no parent documents required."
        : consentOk
          ? "Parent Valid ID, Picture & E-Signature approved."
          : consentDocsSubmitted
            ? "All 3 guardian documents submitted — awaiting Admin approval."
            : "Upload Guardian Valid ID, Picture & Signature so minors can apply.",
      state: consentOk ? "verified" : consentDocsSubmitted ? "pending" : "action",
      statusText: consentOk ? "Verified" : consentDocsSubmitted ? "In Review" : "Action Needed",
      actionLabel: ageSt.isAdult ? "" : consentDocsSubmitted ? "View Consent" : "Attach Docs",
      actionKey: ageSt.isAdult ? "" : "open_consent",
    },
  ];

  const requiredSteps = steps.filter((s) => s.state !== "optional" || s.id === "school_id" || s.id === "phone");
  const completedCount = requiredSteps.filter((s) => s.state === "verified").length;
  const totalCount = requiredSteps.length;
  const percent = Math.round((completedCount / totalCount) * 100);
  const canApply = emailVerified && dobOk && consentOk && !p.suspended;

  return {
    role: "student",
    percent,
    completedCount,
    totalCount,
    isFullyVerified: completedCount === totalCount,
    canTransact: canApply,
    statusLabel: canApply
      ? (idVerified && phoneVerified ? "100% Fully Verified Gigler · Ready to Apply" : "Eligible to Apply · Complete Optional ID/Mobile for Higher Trust")
      : "Complete Required Verification Steps to Apply",
    steps,
  };
}

export const DEFAULT_ALERT_PREFS = {
  inApp: true,
  push: false,
  email: false,
  sound: true,
  towns: [],
  categories: [],
  minRate: 65,
  compType: "",
  scheduleWindow: "",
  mode: "",
};

export const DEFAULT_NOTIFICATION_SETTINGS = {
  ...DEFAULT_ALERT_PREFS,
  studentEnabled: true,
  empNewApp: true,
  empCheckInOut: true,
  empNearbyGiglers: true,
  empBilling: true,
};

export function normalizeAlertPrefs(raw = {}, profile = null) {
  const src = raw && typeof raw === "object" ? raw : {};
  const towns = Array.isArray(src.towns)
    ? [...new Set(src.towns.map((x) => String(x || "").trim()).filter(Boolean))]
    : (profile?.municipality ? [String(profile.municipality).trim()] : []);
  const categories = Array.isArray(src.categories)
    ? [...new Set(src.categories.map((x) => String(x || "").trim()).filter(Boolean))]
    : [];
  const minRateNum = Number(src.minRate);
  const compType = ["hourly", "fixed"].includes(String(src.compType || "")) ? String(src.compType) : "";
  const scheduleWindow = ["morning", "afternoon", "after_class", "weekend"].includes(String(src.scheduleWindow || "")) ? String(src.scheduleWindow) : "";
  const mode = ["physical", "online"].includes(String(src.mode || "")) ? String(src.mode) : "";
  return {
    inApp: src.inApp !== false,
    push: !!src.push,
    email: typeof profile?.gig_alerts === "boolean" ? profile.gig_alerts : !!src.email,
    sound: src.sound !== false,
    towns,
    categories,
    minRate: Number.isFinite(minRateNum) && minRateNum >= MIN_RATE ? minRateNum : MIN_RATE,
    compType,
    scheduleWindow,
    mode,
  };
}

export function normalizeNotificationSettings(raw = {}, profile = null) {
  const src = raw && typeof raw === "object" ? raw : {};
  const base = normalizeAlertPrefs(src, profile);
  return {
    ...base,
    studentEnabled: src.studentEnabled !== false,
    empNewApp: src.empNewApp !== false,
    empCheckInOut: src.empCheckInOut !== false,
    empNearbyGiglers: src.empNearbyGiglers !== false,
    empBilling: src.empBilling !== false,
  };
}

export function getScheduleWindowMatch(gig, win = "") {
  if (!win || !gig) return true;
  if (win === "weekend") {
    if (!gig.d) return false;
    const day = new Date(String(gig.d) + "T00:00:00").getDay();
    return day === 0 || day === 6;
  }
  const st = parseTimeToken(gig.stt || gig.start_time || "");
  if (st == null) return true;
  if (win === "morning") return st < 12 * 60;
  if (win === "afternoon") return st >= 12 * 60 && st < 17 * 60;
  if (win === "after_class") return st >= 15 * 60;
  return true;
}

export function doesGigMatchAlertPrefs(gig, prefs = DEFAULT_ALERT_PREFS, profile = null, opts = {}) {
  if (!gig || gig.st !== "open" || (gig.rs && gig.rs !== "approved")) return false;
  if (opts.todayIso && isGigExpired(gig, opts.todayIso)) return false;
  if (profile?.id && gig.eid === profile.id) return false;
  const ageSt = profile ? classifyAccountAge(profile) : { kind: "unknown" };
  if (ageSt.kind === "underage") return false;
  if (ageSt.isMinor) {
    const minorCheck = checkMinorGigSafety(gig, profile, 0);
    if (!minorCheck.allowed) return false;
  }
  const p = normalizeAlertPrefs(prefs, profile);
  if (prefs?.studentEnabled === false) return false;
  if (Number(gig.r || 0) < p.minRate) return false;
  if (p.towns.length > 0 && gig.mode !== "online" && !p.towns.includes(gig.m)) return false;
  if (p.categories.length > 0 && !p.categories.includes(gig.c)) return false;
  if (p.mode && (gig.mode || "physical") !== p.mode) return false;
  if (p.compType && (gig.comp_type || gig.ct || "hourly") !== p.compType) return false;
  if (p.scheduleWindow && !getScheduleWindowMatch(gig, p.scheduleWindow)) return false;
  return true;
}

export function buildGigBroadcastMessage(gig, employerName = "Verified Employer", customNote = "") {
  const title = String(gig?.t || gig?.title || "New Gig").trim();
  const town = gig?.mode === "online" ? "Online (Remote)" : String(gig?.m || gig?.municipality || "South Cotabato").trim();
  const rate = Number(gig?.r ?? gig?.rate ?? MIN_RATE) || MIN_RATE;
  const dateStr = String(gig?.d || gig?.work_date || "").trim();
  const note = String(customNote || "").trim().slice(0, 140);
  return {
    studentAlert: `📢 New Gig Posted: "${title}" by ${employerName} in ${town} · ₱${rate}/hr${dateStr ? ` (${dateStr})` : ""}${note ? ` — "${note}"` : ""}`,
    employerReceipt: `✔ Gig Published & Students Informed: "${title}" in ${town} is live and matching students have been alerted.`,
  };
}

export function isEmailRateLimitError(err) {
  if (!err) return false;
  if (typeof err === "object" && (Number(err.status) === 429 || String(err.code || "") === "over_email_send_rate_limit")) {
    return true;
  }
  const msg = typeof err === "string" ? err : String(err?.message || err?.error_description || "");
  return /429|rate\s*limit|over_email_send_rate_limit|email rate limit exceeded|too many requests|for security purposes, you can only request this after/i.test(msg);
}

export function computeResendCooldown(lastSentAtMs, nowMs = Date.now(), cooldownMs = 65000) {
  const last = Number(lastSentAtMs) || 0;
  const now = Number(nowMs) || Date.now();
  const span = Math.max(1000, Number(cooldownMs) || 65000);
  if (!last || now - last >= span) {
    return { allowed: true, remainingSec: 0, retryAfterAt: now };
  }
  const remainingMs = span - Math.max(0, now - last);
  return {
    allowed: false,
    remainingSec: Math.ceil(remainingMs / 1000),
    retryAfterAt: last + span,
  };
}

export function dedupeErrorMessage(raw) {
  const txt = String(raw || "").trim();
  if (!txt) return "";
  const parts = txt.split(/\s*,\s*/).map((s) => s.trim()).filter(Boolean);
  if (parts.length > 1 && new Set(parts.map((p) => p.toLowerCase())).size === 1) {
    return parts[0];
  }
  return txt;
}

export function detectUpfrontCostRisk(gig) {
  if (!gig) return { hasRisk: false, matchedTerms: [], warning: "" };
  const haystack = `${gig.t || gig.title || ""} ${gig.x || gig.description || ""} ${gig.q || gig.requirements || ""} ${gig.p || gig.perks || ""}`.toLowerCase();
  const patterns = [
    ["registration fee", /registration\s*fee|joining\s*fee|training\s*fee|placement\s*fee/i],
    ["security deposit", /security\s*deposit|cash\s*bond|deposit\s*first/i],
    ["starter kit / materials purchase", /buy\s*(?:your|own)?\s*(?:kit|materials|supplies|starter|stock|uniform|shirt)|purchase\s*(?:materials|supplies|kit)|own\s*expense|shoulder\s*materials/i],
    ["upfront GCash/payment", /send\s*(?:gcash|maya|money|payment)\s*(?:first|before)|pay\s*(?:first|upfront)/i],
  ];
  const matchedTerms = patterns.filter(([, re]) => re.test(haystack)).map(([lbl]) => lbl);
  if (!matchedTerms.length) return { hasRisk: false, matchedTerms: [], warning: "" };
  return {
    hasRisk: true,
    matchedTerms,
    warning: "Safety Notice: This listing mentions buying materials or paying upfront (" + matchedTerms.join(", ") + "). Legitimate Giglet gigs NEVER require registration fees, deposits, or paid starter kits.",
  };
}

export function formatCompensationSummary(gig) {
  if (!gig) return { compType: "hourly", rateLabel: "₱0/hr", totalPay: 0, summary: "₱0" };
  const hours = computeEffectiveHours(gig);
  const totalPay = calculatePay(gig, hours);
  const compType = (gig.ct || gig.comp_type) === "fixed" ? "fixed" : "hourly";
  const rate = Number(gig.r ?? gig.rate ?? 0) || 0;
  if (compType === "fixed") {
    return {
      compType: "fixed",
      rateLabel: `Fixed-Task · ₱${totalPay.toLocaleString()} total`,
      totalPay,
      hours,
      summary: `Fixed-Task: ₱${totalPay.toLocaleString()} total (~₱${rate}/hr · ${hours}h)`,
    };
  }
  return {
    compType: "hourly",
    rateLabel: `₱${rate}/hr`,
    totalPay,
    hours,
    summary: `Hourly: ₱${rate}/hr × ${hours}h = Est. ₱${totalPay.toLocaleString()}`,
  };
}

export function filterAndSortGigs(gigs = [], filters = {}, opts = {}) {
  const {
    q = "",
    town = "",
    category = "",
    mode = "",
    compType = "",
    scheduleWindow = "",
    date = "",
    minRate = "",
    skill = "",
    verifiedOnly = false,
    savedOnly = false,
    sort = "newest",
  } = filters || {};
  const {
    empMap = {},
    savedIds = [],
    todayIso = new Date().toISOString().slice(0, 10),
    origin = "Koronadal City",
    hideExpired = true,
  } = opts || {};

  const query = String(q || "").trim().toLowerCase();
  const skillQuery = String(skill || "").trim().toLowerCase();
  const minR = Number(minRate || 0);

  let list = (Array.isArray(gigs) ? gigs : []).filter((g) => {
    if (!g || g.st !== "open") return false;
    if (g.rs && g.rs !== "approved") return false;
    if (hideExpired && isGigExpired(g, todayIso)) return false;
    if (town && g.m !== town) return false;
    if (category && g.c !== category) return false;
    if (mode && (g.mode || "physical") !== mode) return false;
    if (compType && (g.ct || g.comp_type || "hourly") !== compType) return false;
    if (scheduleWindow && !getScheduleWindowMatch(g, scheduleWindow)) return false;
    if (date && g.d !== date) return false;
    if (minR && Number(g.r || 0) < minR) return false;
    if (verifiedOnly && !empMap[g.eid]?.verified) return false;
    if (savedOnly && !savedIds.includes(g.id)) return false;
    if (skillQuery) {
      const skillsArr = Array.isArray(g.sk || g.required_skills) ? (g.sk || g.required_skills) : [];
      const skillHay = `${skillsArr.join(" ")} ${g.q || ""} ${g.x || ""} ${g.t || ""}`.toLowerCase();
      if (!skillHay.includes(skillQuery)) return false;
    }
    if (query) {
      const empBiz = empMap[g.eid]?.business_name || empMap[g.eid]?.full_name || "";
      const hay = `${g.t || ""} ${g.m || ""} ${g.c || ""} ${g.x || ""} ${g.q || ""} ${empBiz}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const payOf = (g) => calculatePay(g);
  const createdTs = (g) => {
    const ts = Date.parse(g.ca || g.created_at || "");
    return Number.isFinite(ts) ? ts : Number(g.id || 0);
  };

  list = [...list].sort((a, b) => {
    if (sort === "nearest") {
      const da = a.mode === "online" ? 9999 : (distanceToGig(origin, a) ?? 999);
      const db = b.mode === "online" ? 9999 : (distanceToGig(origin, b) ?? 999);
      return da - db || Number(b.r || 0) - Number(a.r || 0);
    }
    if (sort === "rate") return Number(b.r || 0) - Number(a.r || 0) || Number(b.f) - Number(a.f);
    if (sort === "pay") return payOf(b) - payOf(a) || Number(b.r || 0) - Number(a.r || 0);
    if (sort === "date") return String(a.d || "").localeCompare(String(b.d || "")) || Number(b.r || 0) - Number(a.r || 0);
    return createdTs(b) - createdTs(a) || Number(b.id || 0) - Number(a.id || 0);
  });

  return list;
}

export function computeDispatchItems(apps = [], gigs = [], roleName = "student", opts = {}) {
  const { userId = "", empMap = {}, stuMap = {} } = opts || {};
  const gigById = new Map((Array.isArray(gigs) ? gigs : []).map((g) => [Number(g.id), g]));
  const items = [];

  for (const a of Array.isArray(apps) ? apps : []) {
    if (!a) continue;
    const g = gigById.get(Number(a.gig_id));
    if (!g) continue;
    if (roleName === "student" && userId && a.student_id !== userId) continue;
    if (roleName === "employer" && userId && g.eid !== userId) continue;

    let bucket = "pending";
    if (a.no_show || a.status === "Cancelled" || a.status === "Withdrawn" || a.status === "Rejected") {
      bucket = "cancelled";
    } else if (a.status === "Completed") {
      bucket = "completed";
    } else if (a.status === "Accepted" && (a.checked_in || a.checked_out)) {
      bucket = "active";
    } else if (a.status === "Accepted") {
      bucket = "confirmed";
    } else {
      bucket = "pending";
    }

    const stepIndex =
      bucket === "cancelled"
        ? -1
        : a.status === "Completed" && a.pay_status === "confirmed"
          ? 4
          : a.status === "Completed" || a.checked_out
            ? 3
            : a.checked_in
              ? 2
              : a.status === "Accepted"
                ? 1
                : 0;

    const workerProfile = stuMap[a.student_id] || {};
    const empProfile = empMap[g.eid] || {};
    items.push({
      app: a,
      gig: g,
      bucket,
      stepIndex,
      workerName: workerProfile.full_name || "Gigler",
      employerName: empProfile.business_name || empProfile.full_name || "Employer",
      payAmount: calculateApplicationPay(a, g),
      assignedWindow: parseAppTimeWindow(a, g),
      pin: roleName === "employer" ? String(opts?.pinMap?.[a.id] || a.check_in_code || "") : "",
    });
  }

  const order = { active: 0, confirmed: 1, pending: 2, completed: 3, cancelled: 4 };
  return items.sort((x, y) => {
    const ox = order[x.bucket] ?? 9;
    const oy = order[y.bucket] ?? 9;
    if (ox !== oy) return ox - oy;
    return String(y.gig.d || "").localeCompare(String(x.gig.d || ""));
  });
}

export function computeDispatchStats(items = []) {
  const stats = { total: 0, pending: 0, confirmed: 0, active: 0, completed: 0, cancelled: 0 };
  for (const it of Array.isArray(items) ? items : []) {
    stats.total += 1;
    if (it.bucket && Object.prototype.hasOwnProperty.call(stats, it.bucket)) {
      stats[it.bucket] += 1;
    }
  }
  return stats;
}

export function computeEmployerFeeSamples(counts = [1, 2, 3, 5], feePerGig = FEE) {
  const fee = Math.max(0, Number(feePerGig) || FEE);
  return (Array.isArray(counts) ? counts : [1, 2, 3, 5]).map((workers) => {
    const n = Math.max(0, Math.round(Number(workers) || 0));
    return {
      workers: n,
      feePerWorker: fee,
      totalFeePhp: n * fee,
      label: `${n} completed worker${n === 1 ? "" : "s"} = ₱${(n * fee).toLocaleString()}`,
    };
  });
}

export function estimateGigCostBreakdown({ rate = MIN_RATE, hours = 4, workers = 1, simultaneousStaff = null, totalWorkerLimit = null, expectedWorkers = null, feePerGig = FEE } = {}) {
  const r = Math.max(0, Number(rate) || 0);
  const h = Math.max(0, Number(hours) || 0);
  const sim = Math.max(1, Math.round(Number(simultaneousStaff ?? workers) || 1));
  const twl = Math.max(sim, Math.round(Number(totalWorkerLimit ?? workers ?? sim) || sim));
  const exp = expectedWorkers != null ? Math.max(0, Math.round(Number(expectedWorkers) || 0)) : twl;
  const f = Math.max(0, Number(feePerGig) || FEE);
  const wagePerFullShift = Math.round(r * h);
  const totalStudentWages = wagePerFullShift * sim;
  const maxPlatformFee = exp * f;
  return {
    rate: r,
    hours: h,
    workers: exp,
    simultaneousStaff: sim,
    totalWorkerLimit: twl,
    expectedWorkers: exp,
    wagePerWorker: wagePerFullShift,
    totalStudentWages,
    feePerWorker: f,
    maxPlatformFee,
    estimatedServiceFeePhp: maxPlatformFee,
    totalOutlayIfAllComplete: totalStudentWages + maxPlatformFee,
  };
}

export function evaluateQuizWithExplanations(course, chosenAnswers = {}) {
  const quiz = Array.isArray(course?.quiz) ? course.quiz : [];
  const results = quiz.map((q, idx) => {
    const raw = chosenAnswers[idx] ?? chosenAnswers["q" + idx];
    const selected = raw === undefined || raw === null || raw === "" ? -1 : Number(raw);
    const correct = selected === Number(q.ans);
    return {
      index: idx,
      question: q.q,
      selected,
      correctIndex: Number(q.ans),
      correct,
      correctAnswerText: q.opts?.[q.ans] || "",
      explanation: q.explanation || `Review lesson tip #${idx + 1} in ${course?.title || "this module"}.`,
    };
  });
  const wrongIndices = results.filter((r) => !r.correct).map((r) => r.index);
  return {
    passed: results.length > 0 && wrongIndices.length === 0,
    score: results.filter((r) => r.correct).length,
    total: results.length,
    wrongIndices,
    results,
  };
}

export function generateSupportTicketRef(now = new Date()) {
  const d = now instanceof Date ? now : new Date();
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `SUP-${y}${m}${day}-${suffix}`;
}

export function canSubmitGigReview(app, reviewerId, gig = null) {
  if (!app || !reviewerId) return { allowed: false, reason: "Sign in to submit a review." };
  if (app.status !== "Completed") {
    return { allowed: false, reason: "Reviews unlock only after work is marked Completed." };
  }
  const empId = gig?.eid || gig?.employer_id || app.employer_id || "";
  if (empId && app.student_id && empId === app.student_id) {
    return { allowed: false, reason: "Self-reviews are blocked on Giglet." };
  }
  if (reviewerId !== app.student_id && (!empId || reviewerId !== empId)) {
    return { allowed: false, reason: "Only the assigned worker or employer may review this gig." };
  }
  return { allowed: true, reason: "" };
}

/* ============================================================================
 * Smart Shift Coverage & Live Shift Availability Engine
 * ============================================================================ */

export const SCHEDULING_MODES = {
  full: {
    id: "full",
    label: "Full-Shift",
    shortLabel: "Full-Shift",
    description: "Workers must cover the entire posted schedule from start to end.",
  },
  flexible: {
    id: "flexible",
    label: "Flexible / Split-Shift",
    shortLabel: "Split-Shift",
    description: "Applicants choose their available time range within your shift; Giglet tracks interval staffing.",
  },
};

export const SHIFT_INTERVAL_STEP_MIN = 30;

export function normalizeSchedulingMode(mode) {
  const s = String(mode || "full").trim().toLowerCase();
  return s === "flexible" || s === "split" || s === "split_shift" ? "flexible" : "full";
}

export function getGigSchedulingMode(gig) {
  return normalizeSchedulingMode(gig?.scheduling_mode ?? gig?.sm ?? "full");
}

export function minutesToHHMM(mins) {
  const raw = Math.max(0, Math.round(Number(mins) || 0));
  const wrapped = ((raw % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const r = wrapped % 60;
  return `${String(h).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function getGigBoundsMinutes(gig) {
  if (!gig) return { startMin: 9 * 60, endMin: 12 * 60, startTime: "09:00", endTime: "12:00", hours: 3, crossesMidnight: false };
  const allowCrossMidnight = getGigAgePolicy(gig) === "adults_18_plus";
  let startMin = parseTimeToken(gig.stt || gig.start_time);
  let endMin = parseTimeToken(gig.ett || gig.end_time);
  if (startMin == null || endMin == null || (endMin <= startMin && !allowCrossMidnight)) {
    const ht = String(gig.h || gig.hours_text || "");
    const parts = ht.split(/\s*(?:-|–|—|to)\s*/i);
    if (parts.length === 2) {
      startMin = parseTimeToken(parts[0]);
      endMin = parseTimeToken(parts[1]);
    }
  }
  if (startMin != null && endMin != null && endMin <= startMin && allowCrossMidnight && endMin + 1440 - startMin >= 30 && endMin + 1440 - startMin <= 480) {
    endMin += 1440;
  }
  if (startMin == null || endMin == null || endMin <= startMin) {
    startMin = 9 * 60;
    const hrs = Math.max(0.5, Number(gig.hr ?? gig.hours ?? 3) || 3);
    endMin = Math.min(23 * 60 + 30, startMin + Math.round(hrs * 60));
  }
  return {
    startMin,
    endMin,
    startTime: minutesToHHMM(startMin),
    endTime: minutesToHHMM(endMin),
    hours: Math.round(((endMin - startMin) / 60) * 100) / 100,
    crossesMidnight: endMin > 1440,
  };
}

export function parseAppTimeWindow(app, gig = null) {
  const bounds = getGigBoundsMinutes(gig);
  if (!app) {
    return {
      startMin: bounds.startMin,
      endMin: bounds.endMin,
      startTime: bounds.startTime,
      endTime: bounds.endTime,
      hours: bounds.hours,
      isPartial: false,
      source: "gig_default",
    };
  }
  let sMin = parseTimeToken(app.assigned_start || app.avail_start || app.start_time);
  let eMin = parseTimeToken(app.assigned_end || app.avail_end || app.end_time);
  let source = app.assigned_start ? "assigned" : app.avail_start ? "selected" : "availability";

  if ((sMin == null || eMin == null || (eMin <= sMin && !bounds.crossesMidnight)) && app.availability) {
    const raw = String(app.availability);
    const rangeMatch = raw.match(/(\d{1,2}(?::\d{2})?\s*(?:AM|PM|NN|MN)?)\s*(?:-|–|—|to)\s*(\d{1,2}(?::\d{2})?\s*(?:AM|PM|NN|MN)?)/i);
    if (rangeMatch) {
      sMin = parseTimeToken(rangeMatch[1]);
      eMin = parseTimeToken(rangeMatch[2]);
    }
  }

  if (bounds.crossesMidnight && sMin != null && eMin != null) {
    if (sMin < bounds.startMin && sMin + 1440 <= bounds.endMin) sMin += 1440;
    if (eMin <= sMin && eMin + 1440 <= bounds.endMin) eMin += 1440;
  }

  if (sMin == null || eMin == null || eMin <= sMin) {
    sMin = bounds.startMin;
    eMin = bounds.endMin;
    source = "gig_default";
  } else if (gig) {
    sMin = Math.max(bounds.startMin, Math.min(bounds.endMin - 30, sMin));
    eMin = Math.min(bounds.endMin, Math.max(sMin + 15, eMin));
  }

  const hours = Math.round(((eMin - sMin) / 60) * 100) / 100;
  const isPartial = Boolean(gig && (sMin > bounds.startMin || eMin < bounds.endMin));
  return {
    startMin: sMin,
    endMin: eMin,
    startTime: minutesToHHMM(sMin),
    endTime: minutesToHHMM(eMin),
    hours,
    isPartial,
    source,
  };
}

export function computeApplicationHours(app, gig = null) {
  const recorded = Number(app?.actual_hours);
  if (Number.isFinite(recorded) && recorded > 0) {
    return Math.round(recorded * 100) / 100;
  }
  if (app && (app.assigned_start || app.avail_start || app.availability)) {
    const win = parseAppTimeWindow(app, gig);
    if (win.hours > 0) return win.hours;
  }
  return computeEffectiveHours(gig);
}

export function calculateApplicationPay(app, gig = null, customHours = null) {
  if (!gig) return 0;
  if (customHours != null) {
    return calculatePay(gig, customHours);
  }
  const compType = (gig.ct || gig.comp_type) === "fixed" ? "fixed" : "hourly";
  const hrs = computeApplicationHours(app, gig);
  if (compType === "fixed" && gig) {
    const fullHrs = Math.max(0.5, computeEffectiveHours(gig));
    const ratio = Math.min(1, hrs / fullHrs);
    return Math.round(calculatePay(gig, fullHrs) * ratio);
  }
  return calculatePay(gig, hrs);
}

export function getGigStaffingSettings(gig) {
  const explicitSim = gig?.simultaneous_staff ?? gig?.sim;
  const explicitTwl = gig?.total_worker_limit ?? gig?.twl;
  const legacyCount = gig?.n ?? gig?.slots;
  const simultaneousStaff = Math.max(
    1,
    Math.round(Number(explicitSim ?? (explicitTwl != null ? 1 : legacyCount) ?? 1) || 1)
  );
  const totalWorkerLimit = Math.max(
    1,
    Math.round(Number(explicitTwl ?? legacyCount ?? simultaneousStaff) || simultaneousStaff)
  );
  const partialCoverageAccepted = Boolean(gig?.partial_coverage_accepted ?? gig?.pca ?? false);
  return {
    simultaneousStaff,
    totalWorkerLimit,
    partialCoverageAccepted,
  };
}

function countUniqueWorkers(apps = []) {
  const seen = new Set();
  let anonymousCount = 0;
  for (const a of Array.isArray(apps) ? apps : []) {
    if (!a) continue;
    if (a.student_id != null && String(a.student_id).trim() !== "") {
      seen.add(String(a.student_id));
    } else {
      anonymousCount += 1;
    }
  }
  return seen.size + anonymousCount;
}

function buildFeasibilitySummary({ isFullyStaffed, intervals, understaffedGaps, simultaneousStaff, totalWorkerLimit, uniqueAcceptedCount, partialCoverageAccepted }) {
  const remainingWorkerSlots = Math.max(0, totalWorkerLimit - uniqueAcceptedCount);
  const totalWorkerLimitReached = remainingWorkerSlots <= 0;
  const maxIntervalGapNeed = intervals.length ? Math.max(...intervals.map((iv) => iv.remainingPositions), 0) : 0;
  const peakIntervalRemaining = maxIntervalGapNeed;

  let feasibilityStatus = "open";
  let canCoverRemainingWithLimit = true;
  let cannotCoverReason = "";

  if (isFullyStaffed) {
    feasibilityStatus = "full";
    canCoverRemainingWithLimit = true;
  } else if (totalWorkerLimit < simultaneousStaff) {
    feasibilityStatus = "limit_below_simultaneous";
    canCoverRemainingWithLimit = false;
    cannotCoverReason = `Total Worker Limit (${totalWorkerLimit}) is lower than your simultaneous staffing requirement (${simultaneousStaff}/interval).`;
  } else if (totalWorkerLimitReached) {
    feasibilityStatus = "limit_reached_partial";
    canCoverRemainingWithLimit = false;
    const gapPreview = understaffedGaps.slice(0, 2).map((g) => g.label).join(", ");
    const more = understaffedGaps.length > 2 ? ` + ${understaffedGaps.length - 2} more` : "";
    cannotCoverReason = `Total Worker Limit reached (${uniqueAcceptedCount}/${totalWorkerLimit} unique students hired), leaving ${understaffedGaps.length} uncovered interval${understaffedGaps.length === 1 ? "" : "s"}${gapPreview ? ` (${gapPreview}${more})` : ""}. Adjust worker schedules, explicitly approve a limit increase, or accept partial coverage.`;
  } else if (remainingWorkerSlots < maxIntervalGapNeed) {
    feasibilityStatus = "limit_insufficient";
    canCoverRemainingWithLimit = false;
    const hardest = intervals.find((iv) => iv.remainingPositions === maxIntervalGapNeed);
    cannotCoverReason = `Only ${remainingWorkerSlots} unique worker slot${remainingWorkerSlots === 1 ? "" : "s"} left (limit ${uniqueAcceptedCount}/${totalWorkerLimit}), but ${hardest ? hardest.label : "an interval"} needs ${maxIntervalGapNeed} more simultaneous workers. Adjust existing schedules or approve a higher Total Worker Limit.`;
  }

  return {
    totalWorkerLimit,
    simultaneousStaff,
    uniqueAcceptedCount,
    remainingWorkerSlots,
    totalWorkerLimitReached,
    maxIntervalGapNeed,
    peakIntervalRemaining,
    partialCoverageAccepted,
    canCoverRemainingWithLimit,
    feasibilityStatus,
    cannotCoverReason,
  };
}

export function buildShiftCoverageTimeline(gig, apps = [], opts = {}) {
  const stepMin = Math.max(15, Number(opts.stepMin) || SHIFT_INTERVAL_STEP_MIN);
  const bounds = getGigBoundsMinutes(gig);
  const settings = getGigStaffingSettings(gig);
  const requiredStaff = settings.simultaneousStaff;
  const totalWorkerLimit = settings.totalWorkerLimit;
  const schedulingMode = getGigSchedulingMode(gig);
  const forGig = (Array.isArray(apps) ? apps : []).filter((a) => a && (!gig?.id || a.gig_id === gig.id));

  const acceptedApps = forGig.filter((a) => (a.status === "Accepted" || a.status === "Completed") && !a.no_show);
  const pendingApps = forGig.filter((a) => a.status === "Pending");
  const waitlistedApps = forGig.filter((a) => a.status === "Waitlisted");
  const uniqueAcceptedCount = countUniqueWorkers(acceptedApps);

  const acceptedWindows = acceptedApps.map((a) => parseAppTimeWindow(a, gig));
  const pendingWindows = pendingApps.map((a) => parseAppTimeWindow(a, gig));
  const waitlistedWindows = waitlistedApps.map((a) => parseAppTimeWindow(a, gig));

  const intervals = [];
  for (let cur = bounds.startMin; cur < bounds.endMin; cur += stepMin) {
    const nxt = Math.min(bounds.endMin, cur + stepMin);
    const acceptedCount = acceptedWindows.filter((w) => w.startMin < nxt && w.endMin > cur).length;
    const pendingCount = pendingWindows.filter((w) => w.startMin < nxt && w.endMin > cur).length;
    const waitlistedCount = waitlistedWindows.filter((w) => w.startMin < nxt && w.endMin > cur).length;
    const remainingPositions = Math.max(0, requiredStaff - acceptedCount);
    const status = acceptedCount >= requiredStaff ? "full" : acceptedCount > 0 ? "partial" : "open";
    const startTime = minutesToHHMM(cur);
    const endTime = minutesToHHMM(nxt);
    intervals.push({
      startMin: cur,
      endMin: nxt,
      startTime,
      endTime,
      label: `${formatClockLabel(startTime)} – ${formatClockLabel(endTime)}`,
      requiredStaff,
      acceptedCount,
      pendingCount,
      waitlistedCount,
      remainingPositions,
      status,
    });
  }

  const understaffedGaps = [];
  for (const iv of intervals) {
    if (iv.remainingPositions <= 0) continue;
    const prev = understaffedGaps[understaffedGaps.length - 1];
    if (prev && prev.endMin === iv.startMin && prev.remainingPositions === iv.remainingPositions) {
      prev.endMin = iv.endMin;
      prev.endTime = iv.endTime;
      prev.label = `${formatClockLabel(prev.startTime)} – ${formatClockLabel(prev.endTime)}`;
      prev.hours = Math.round(((prev.endMin - prev.startMin) / 60) * 100) / 100;
    } else {
      understaffedGaps.push({
        startMin: iv.startMin,
        endMin: iv.endMin,
        startTime: iv.startTime,
        endTime: iv.endTime,
        label: `${formatClockLabel(iv.startTime)} – ${formatClockLabel(iv.endTime)}`,
        hours: Math.round(((iv.endMin - iv.startMin) / 60) * 100) / 100,
        acceptedCount: iv.acceptedCount,
        requiredStaff,
        remainingPositions: iv.remainingPositions,
      });
    }
  }

  const totalIntervals = intervals.length;
  const coveredIntervals = intervals.filter((iv) => iv.remainingPositions === 0).length;
  const totalSlotsCapacity = intervals.reduce((sum, iv) => sum + requiredStaff, 0);
  const coveredSlotsCapacity = intervals.reduce((sum, iv) => sum + Math.min(iv.acceptedCount, requiredStaff), 0);
  const coveragePct = totalSlotsCapacity > 0 ? Math.round((coveredSlotsCapacity / totalSlotsCapacity) * 100) : 0;
  const isFullyStaffed = totalIntervals > 0 && coveredIntervals === totalIntervals;
  const maxAcceptedSimultaneous = intervals.reduce((m, iv) => Math.max(m, iv.acceptedCount), 0);

  const feasibility = buildFeasibilitySummary({
    isFullyStaffed,
    intervals,
    understaffedGaps,
    simultaneousStaff: requiredStaff,
    totalWorkerLimit,
    uniqueAcceptedCount,
    partialCoverageAccepted: settings.partialCoverageAccepted,
  });

  const expectedFeeWorkers = uniqueAcceptedCount > 0 ? uniqueAcceptedCount : totalWorkerLimit;
  return {
    gigId: gig?.id ?? null,
    schedulingMode,
    startTime: bounds.startTime,
    endTime: bounds.endTime,
    totalHours: bounds.hours,
    requiredStaff,
    simultaneousStaff: requiredStaff,
    totalWorkerLimit,
    uniqueAcceptedCount,
    remainingWorkerSlots: feasibility.remainingWorkerSlots,
    totalWorkerLimitReached: feasibility.totalWorkerLimitReached,
    maxIntervalGapNeed: feasibility.maxIntervalGapNeed,
    partialCoverageAccepted: settings.partialCoverageAccepted,
    canCoverRemainingWithLimit: feasibility.canCoverRemainingWithLimit,
    feasibilityStatus: feasibility.feasibilityStatus,
    cannotCoverReason: feasibility.cannotCoverReason,
    feePerCompletedWorker: FEE,
    currentCommittedFeePhp: uniqueAcceptedCount * FEE,
    estimatedMaxFeePhp: totalWorkerLimit * FEE,
    estimatedServiceFeePhp: expectedFeeWorkers * FEE,
    totalWorkerHoursRequired: Math.round(bounds.hours * requiredStaff * 100) / 100,
    totalIntervals,
    coveredIntervals,
    understaffedCount: totalIntervals - coveredIntervals,
    isFullyStaffed,
    hasAnyCapacityLeft: !isFullyStaffed && !feasibility.totalWorkerLimitReached && !settings.partialCoverageAccepted,
    coveragePct,
    acceptedAppsCount: uniqueAcceptedCount,
    pendingAppsCount: pendingApps.length,
    waitlistedAppsCount: waitlistedApps.length,
    maxAcceptedSimultaneous,
    understaffedGaps,
    intervals,
  };
}

export function sanitizeCoverageForPublic(timeline) {
  if (!timeline) return null;
  return {
    gigId: timeline.gigId,
    schedulingMode: timeline.schedulingMode,
    startTime: timeline.startTime,
    endTime: timeline.endTime,
    totalHours: timeline.totalHours,
    requiredStaff: timeline.requiredStaff,
    simultaneousStaff: timeline.simultaneousStaff ?? timeline.requiredStaff,
    totalWorkerLimit: timeline.totalWorkerLimit ?? timeline.requiredStaff,
    uniqueAcceptedCount: timeline.uniqueAcceptedCount ?? timeline.acceptedAppsCount ?? 0,
    remainingWorkerSlots: timeline.remainingWorkerSlots ?? 0,
    totalWorkerLimitReached: Boolean(timeline.totalWorkerLimitReached),
    maxIntervalGapNeed: timeline.maxIntervalGapNeed ?? 0,
    partialCoverageAccepted: Boolean(timeline.partialCoverageAccepted),
    canCoverRemainingWithLimit: timeline.canCoverRemainingWithLimit ?? true,
    feasibilityStatus: timeline.feasibilityStatus || "open",
    cannotCoverReason: timeline.cannotCoverReason || "",
    feePerCompletedWorker: FEE,
    currentCommittedFeePhp: timeline.currentCommittedFeePhp ?? (timeline.uniqueAcceptedCount ?? 0) * FEE,
    estimatedMaxFeePhp: timeline.estimatedMaxFeePhp ?? (timeline.totalWorkerLimit ?? 1) * FEE,
    estimatedServiceFeePhp: timeline.estimatedServiceFeePhp ?? (timeline.totalWorkerLimit ?? 1) * FEE,
    totalIntervals: timeline.totalIntervals,
    coveredIntervals: timeline.coveredIntervals,
    understaffedCount: timeline.understaffedCount,
    isFullyStaffed: timeline.isFullyStaffed,
    hasAnyCapacityLeft: timeline.hasAnyCapacityLeft,
    coveragePct: timeline.coveragePct,
    acceptedCount: timeline.acceptedAppsCount,
    pendingCount: timeline.pendingAppsCount,
    waitlistedCount: timeline.waitlistedAppsCount,
    understaffedGaps: (timeline.understaffedGaps || []).map((g) => ({
      startTime: g.startTime,
      endTime: g.endTime,
      label: g.label,
      hours: g.hours,
      remainingPositions: g.remainingPositions,
      requiredStaff: g.requiredStaff,
    })),
    intervals: (timeline.intervals || []).map((iv) => ({
      startTime: iv.startTime,
      endTime: iv.endTime,
      label: iv.label,
      requiredStaff: iv.requiredStaff,
      acceptedCount: iv.acceptedCount,
      pendingCount: iv.pendingCount,
      remainingPositions: iv.remainingPositions,
      status: iv.status,
    })),
  };
}

export function buildCoverageTimelineFromPublicRows(gig, rows = []) {
  const bounds = getGigBoundsMinutes(gig);
  const settings = getGigStaffingSettings(gig);
  const requiredStaff = settings.simultaneousStaff;
  const schedulingMode = getGigSchedulingMode(gig);
  const list = Array.isArray(rows) ? rows : [];
  if (!list.length) return buildShiftCoverageTimeline(gig, []);

  const first = list[0] || {};
  const totalWorkerLimit = Math.max(1, Number(first.total_worker_limit ?? first.totalWorkerLimit ?? settings.totalWorkerLimit) || settings.totalWorkerLimit);
  const simultaneousStaff = Math.max(1, Number(first.simultaneous_staff ?? first.simultaneousStaff ?? requiredStaff) || requiredStaff);
  const partialCoverageAccepted = Boolean(first.partial_coverage_accepted ?? first.partialCoverageAccepted ?? settings.partialCoverageAccepted);

  const intervals = list.map((r) => {
    const startTime = String(r.interval_start || r.startTime || "09:00").slice(0, 5);
    const endTime = String(r.interval_end || r.endTime || "09:30").slice(0, 5);
    const sMin = toClockMinutes(startTime) ?? bounds.startMin;
    const eMin = toClockMinutes(endTime) ?? sMin + 30;
    const req = Math.max(1, Number(r.required_staff ?? r.requiredStaff ?? simultaneousStaff) || simultaneousStaff);
    const acc = Math.max(0, Number(r.accepted_count ?? r.acceptedCount ?? 0) || 0);
    const pen = Math.max(0, Number(r.pending_count ?? r.pendingCount ?? 0) || 0);
    const wait = Math.max(0, Number(r.waitlisted_count ?? r.waitlistedCount ?? 0) || 0);
    const rem = Math.max(0, req - acc);
    return {
      startMin: sMin,
      endMin: eMin,
      startTime,
      endTime,
      label: `${formatClockLabel(startTime)} – ${formatClockLabel(endTime)}`,
      requiredStaff: req,
      acceptedCount: acc,
      pendingCount: pen,
      waitlistedCount: wait,
      remainingPositions: rem,
      status: acc >= req ? "full" : acc > 0 ? "partial" : "open",
    };
  });

  const understaffedGaps = [];
  for (const iv of intervals) {
    if (iv.remainingPositions <= 0) continue;
    const prev = understaffedGaps[understaffedGaps.length - 1];
    if (prev && prev.endMin === iv.startMin && prev.remainingPositions === iv.remainingPositions) {
      prev.endMin = iv.endMin;
      prev.endTime = iv.endTime;
      prev.label = `${formatClockLabel(prev.startTime)} – ${formatClockLabel(prev.endTime)}`;
      prev.hours = Math.round(((prev.endMin - prev.startMin) / 60) * 100) / 100;
    } else {
      understaffedGaps.push({
        startMin: iv.startMin,
        endMin: iv.endMin,
        startTime: iv.startTime,
        endTime: iv.endTime,
        label: `${formatClockLabel(iv.startTime)} – ${formatClockLabel(iv.endTime)}`,
        hours: Math.round(((iv.endMin - iv.startMin) / 60) * 100) / 100,
        acceptedCount: iv.acceptedCount,
        requiredStaff: iv.requiredStaff,
        remainingPositions: iv.remainingPositions,
      });
    }
  }

  const totalIntervals = intervals.length;
  const coveredIntervals = intervals.filter((iv) => iv.remainingPositions === 0).length;
  const totalSlotsCapacity = intervals.reduce((sum, iv) => sum + iv.requiredStaff, 0);
  const coveredSlotsCapacity = intervals.reduce((sum, iv) => sum + Math.min(iv.acceptedCount, iv.requiredStaff), 0);
  const coveragePct = totalSlotsCapacity > 0 ? Math.round((coveredSlotsCapacity / totalSlotsCapacity) * 100) : 0;
  const isFullyStaffed = totalIntervals > 0 && coveredIntervals === totalIntervals;
  const maxAcc = Math.max(...intervals.map((iv) => iv.acceptedCount), 0);
  const uniqueAcceptedCount = Math.max(maxAcc, Number(first.unique_accepted_count ?? first.uniqueAcceptedCount ?? maxAcc) || 0);

  const feasibility = buildFeasibilitySummary({
    isFullyStaffed,
    intervals,
    understaffedGaps,
    simultaneousStaff,
    totalWorkerLimit,
    uniqueAcceptedCount,
    partialCoverageAccepted,
  });
  const expectedFeeWorkers = uniqueAcceptedCount > 0 ? uniqueAcceptedCount : totalWorkerLimit;

  return {
    gigId: gig?.id ?? null,
    schedulingMode,
    startTime: bounds.startTime,
    endTime: bounds.endTime,
    totalHours: bounds.hours,
    requiredStaff: simultaneousStaff,
    simultaneousStaff,
    totalWorkerLimit,
    uniqueAcceptedCount,
    remainingWorkerSlots: feasibility.remainingWorkerSlots,
    totalWorkerLimitReached: feasibility.totalWorkerLimitReached,
    maxIntervalGapNeed: feasibility.maxIntervalGapNeed,
    partialCoverageAccepted,
    canCoverRemainingWithLimit: feasibility.canCoverRemainingWithLimit,
    feasibilityStatus: feasibility.feasibilityStatus,
    cannotCoverReason: feasibility.cannotCoverReason,
    feePerCompletedWorker: FEE,
    currentCommittedFeePhp: uniqueAcceptedCount * FEE,
    estimatedMaxFeePhp: totalWorkerLimit * FEE,
    estimatedServiceFeePhp: expectedFeeWorkers * FEE,
    totalWorkerHoursRequired: Math.round(bounds.hours * simultaneousStaff * 100) / 100,
    totalIntervals,
    coveredIntervals,
    understaffedCount: totalIntervals - coveredIntervals,
    isFullyStaffed,
    hasAnyCapacityLeft: !isFullyStaffed && !feasibility.totalWorkerLimitReached && !partialCoverageAccepted,
    coveragePct,
    acceptedAppsCount: uniqueAcceptedCount,
    pendingAppsCount: Math.max(...intervals.map((iv) => iv.pendingCount), 0),
    waitlistedAppsCount: Math.max(...intervals.map((iv) => iv.waitlistedCount), 0),
    maxAcceptedSimultaneous: maxAcc,
    understaffedGaps,
    intervals,
  };
}

export const PHYSICAL_TRAVEL_BUFFER_MIN = 30;

export function findStudentOverlaps(workDate, startTime, endTime, studentApps = [], gigLookup = {}, excludeAppId = null, opts = {}) {
  const sMin = parseTimeToken(startTime);
  const eMin = parseTimeToken(endTime);
  if (!workDate || sMin == null || eMin == null || eMin <= sMin) {
    return { confirmedOverlap: null, pendingOverlap: null };
  }
  const getGig = typeof gigLookup === "function" ? gigLookup : (id) => gigLookup?.[id] || null;
  const targetGig = opts?.candidateGig || null;
  const targetIsOnline = targetGig?.mode === "online";
  const targetGigId = opts?.candidateGigId ?? targetGig?.id ?? null;
  let confirmedOverlap = null;
  let pendingOverlap = null;

  for (const a of Array.isArray(studentApps) ? studentApps : []) {
    if (!a || (excludeAppId != null && Number(a.id) === Number(excludeAppId))) continue;
    if (!["Accepted", "Pending", "Waitlisted"].includes(a.status)) continue;
    const g = getGig(a.gig_id);
    if (!g || g.d !== workDate) continue;
    const w = parseAppTimeWindow(a, g);
    const sameGig = targetGigId != null && Number(g.id) === Number(targetGigId);
    const needsTravelBuffer = !sameGig && !targetIsOnline && g.mode !== "online";
    const bufferMin = needsTravelBuffer ? PHYSICAL_TRAVEL_BUFFER_MIN : 0;
    const directOverlap = sMin < w.endMin && w.startMin < eMin;
    const travelOverlap = bufferMin > 0 && sMin < w.endMin + bufferMin && w.startMin < eMin + bufferMin;
    if (directOverlap || travelOverlap) {
      const hit = {
        app: a,
        gig: g,
        window: w,
        isTravelConflict: !directOverlap && travelOverlap,
        travelBufferMin: bufferMin,
      };
      if (a.status === "Accepted" && !confirmedOverlap) confirmedOverlap = hit;
      else if (!pendingOverlap) pendingOverlap = hit;
    }
  }
  return { confirmedOverlap, pendingOverlap };
}

export function validateStudentShiftSelection(gig, selection = {}, opts = {}) {
  const bounds = getGigBoundsMinutes(gig);
  const sm = getGigSchedulingMode(gig);
  const ap = getGigAgePolicy(gig);
  const startRaw = selection.startTime || selection.avail_start || bounds.startTime;
  const endRaw = selection.endTime || selection.avail_end || bounds.endTime;
  let sMin = parseTimeToken(startRaw);
  let eMin = parseTimeToken(endRaw);
  if (bounds.crossesMidnight && sMin != null && eMin != null) {
    if (sMin < bounds.startMin && sMin + 1440 <= bounds.endMin) sMin += 1440;
    if (eMin <= sMin && eMin + 1440 <= bounds.endMin) eMin += 1440;
  }
  const errors = [];

  if (opts?.studentProfile) {
    const ageInfo = classifyAccountAge(opts.studentProfile);
    if (ap === "adults_18_plus") {
      if (ageInfo.kind === "unverified") {
        errors.push("Add your birthdate in Profile before applying to 18+ Adult / Night shifts.");
      } else if (!ageInfo.isAdult) {
        errors.push("This listing is strictly 18+ Adults Only. Minors (15–17) cannot apply.");
      }
    } else if (ageInfo.isMinor && ap === "split_8pm_adults" && sMin != null && eMin != null) {
      if (sMin < 6 * 60 || eMin > 20 * 60) {
        errors.push("Minors (15–17) may only apply for hours before 8:00 PM; hours from 8:00 PM onward are strictly 18+ adults only.");
      }
    } else if (ageInfo.isMinor && ap === "daytime_15_plus" && sMin != null && eMin != null) {
      if (sMin < 6 * 60 || eMin > 20 * 60) {
        errors.push("Minor shifts must stay within 6:00 AM – 8:00 PM.");
      }
    }
  }

  if (sMin == null || eMin == null || eMin <= sMin) {
    errors.push("Select a valid start and end time (end must be after start).");
  } else if (sm === "full") {
    if (sMin !== bounds.startMin || eMin !== bounds.endMin) {
      errors.push(`This is a Full-Shift gig (${formatClockLabel(bounds.startTime)} – ${formatClockLabel(bounds.endTime)}). You must cover the entire shift.`);
    }
  } else {
    if (sMin < bounds.startMin || eMin > bounds.endMin) {
      errors.push(`Your selected hours must stay inside the posted shift (${formatClockLabel(bounds.startTime)} – ${formatClockLabel(bounds.endTime)}).`);
    }
    if (eMin - sMin < 30) {
      errors.push("Minimum split-shift block is 30 minutes.");
    }
  }

  const startTime = sMin != null ? minutesToHHMM(sMin) : bounds.startTime;
  const endTime = eMin != null ? minutesToHHMM(eMin) : bounds.endTime;
  const selectedHours = sMin != null && eMin != null && eMin > sMin ? Math.round(((eMin - sMin) / 60) * 100) / 100 : 0;
  const estimatedPay = calculateApplicationPay({ avail_start: startTime, avail_end: endTime }, gig);

  const timeline =
    opts.timeline ||
    buildShiftCoverageTimeline(gig, opts.gigApps || []);

  if (timeline.partialCoverageAccepted) {
    errors.push("This employer accepted partial coverage and closed hiring for this gig.");
  }

  const overlappingIntervals =
    sMin != null && eMin != null
      ? (timeline.intervals || []).filter((iv) => iv.startMin < eMin && iv.endMin > sMin)
      : [];
  const fullIntervals = overlappingIntervals.filter((iv) => iv.remainingPositions <= 0);
  const openIntervals = overlappingIntervals.filter((iv) => iv.remainingPositions > 0);
  const limitFull = Boolean(timeline.totalWorkerLimitReached);
  const shouldWaitlist = limitFull || (overlappingIntervals.length > 0 && openIntervals.length === 0);
  const hasPartialBlock = !limitFull && fullIntervals.length > 0 && openIntervals.length > 0;

  if (sm === "flexible" && hasPartialBlock) {
    errors.push(
      `Some hours in your selection are already filled (${fullIntervals[0].label}${fullIntervals.length > 1 ? ` + ${fullIntervals.length - 1} more` : ""}). Choose an open shift window instead.`
    );
  }

  const overlaps = findStudentOverlaps(
    selection.workDate || gig?.d,
    startTime,
    endTime,
    opts.studentApps || [],
    opts.gigLookup || {},
    opts.excludeAppId ?? null,
    { candidateGig: gig, candidateGigId: gig?.id }
  );
  if (overlaps.confirmedOverlap) {
    const cg = overlaps.confirmedOverlap.gig;
    const cw = overlaps.confirmedOverlap.window;
    errors.push(
      overlaps.confirmedOverlap.isTravelConflict
        ? `Travel buffer conflict: Allow at least ${PHYSICAL_TRAVEL_BUFFER_MIN} minutes travel time after/before "${cg.t}" (${formatClockLabel(cw.startTime)} – ${formatClockLabel(cw.endTime)}) on ${gig?.d || selection.workDate}.`
        : `Schedule conflict: You already have a confirmed shift "${cg.t}" (${formatClockLabel(cw.startTime)} – ${formatClockLabel(cw.endTime)}) on ${gig?.d || selection.workDate}.`
    );
  }

  return {
    ok: errors.length === 0,
    errors,
    schedulingMode: sm,
    startTime,
    endTime,
    selectedHours,
    estimatedPay,
    shouldWaitlist,
    totalWorkerLimitReached: limitFull,
    hasPartialBlock,
    fullIntervals,
    openIntervals,
    confirmedOverlap: overlaps.confirmedOverlap,
    pendingOverlap: overlaps.pendingOverlap,
  };
}

export function evaluateApplicantCoverageFit(candidateApp, gig, gigApps = [], studentApps = [], gigLookup = {}) {
  const otherGigApps = (Array.isArray(gigApps) ? gigApps : []).filter((a) => a && a.id !== candidateApp?.id);
  const timeline = buildShiftCoverageTimeline(gig, otherGigApps);
  const settings = getGigStaffingSettings(gig);

  // Check Total Worker Limit (unique accepted/completed students excluding candidate)
  const acceptedStudentIds = new Set(
    otherGigApps
      .filter((a) => (a.status === "Accepted" || a.status === "Completed") && !a.no_show && a.student_id != null)
      .map((a) => String(a.student_id))
  );
  const candidateAlreadyAccepted =
    candidateApp?.student_id != null && acceptedStudentIds.has(String(candidateApp.student_id));
  const currentUniqueAccepted = candidateAlreadyAccepted
    ? timeline.uniqueAcceptedCount
    : timeline.uniqueAcceptedCount;
  const exceedsWorkerLimit = !candidateAlreadyAccepted && currentUniqueAccepted >= settings.totalWorkerLimit;

  const win = parseAppTimeWindow(candidateApp, gig);
  const touched = timeline.intervals.filter((iv) => iv.startMin < win.endMin && iv.endMin > win.startMin);
  const overflowIntervals = touched.filter((iv) => iv.remainingPositions <= 0);
  const neededIntervals = touched.filter((iv) => iv.remainingPositions > 0);
  const fillsGapHours = Math.round((neededIntervals.reduce((s, iv) => s + (iv.endMin - iv.startMin), 0) / 60) * 100) / 100;

  const overlaps = findStudentOverlaps(
    gig?.d,
    win.startTime,
    win.endTime,
    studentApps,
    gigLookup,
    candidateApp?.id ?? null,
    { candidateGig: gig, candidateGigId: gig?.id }
  );

  const canAccept = !exceedsWorkerLimit && !settings.partialCoverageAccepted && overflowIntervals.length === 0 && !overlaps.confirmedOverlap;
  let blockReason = "";
  if (settings.partialCoverageAccepted) {
    blockReason = "Partial coverage was already accepted for this gig; hiring is closed.";
  } else if (exceedsWorkerLimit) {
    blockReason = `Total Worker Limit reached (${currentUniqueAccepted}/${settings.totalWorkerLimit} unique students). Approve a Total Worker Limit increase or adjust an accepted worker's schedule instead.`;
  } else if (overflowIntervals.length > 0) {
    blockReason = `Interval ${overflowIntervals[0].label} already has ${timeline.simultaneousStaff}/${timeline.simultaneousStaff} confirmed workers.`;
  } else if (overlaps.confirmedOverlap) {
    blockReason = overlaps.confirmedOverlap.isTravelConflict
      ? `Worker needs a ${PHYSICAL_TRAVEL_BUFFER_MIN}-min travel buffer around confirmed shift ("${overlaps.confirmedOverlap.gig.t}").`
      : `Worker already has an overlapping confirmed shift ("${overlaps.confirmedOverlap.gig.t}").`;
  }

  return {
    canAccept,
    exceedsWorkerLimit,
    isComplementary: canAccept && fillsGapHours > 0,
    fillsGapHours,
    totalWorkerLimit: settings.totalWorkerLimit,
    simultaneousStaff: settings.simultaneousStaff,
    uniqueAcceptedCount: currentUniqueAccepted,
    remainingWorkerSlots: Math.max(0, settings.totalWorkerLimit - currentUniqueAccepted),
    window: win,
    overflowIntervals,
    neededIntervals,
    confirmedOverlap: overlaps.confirmedOverlap,
    blockReason,
  };
}

export function validateTotalWorkerLimitIncrease(gig, newLimit, apps = [], approvedExplicitly = false) {
  if (!gig) return { ok: false, reason: "Gig not found." };
  const settings = getGigStaffingSettings(gig);
  const target = Number(newLimit);
  if (!Number.isInteger(target) || target < 1 || target > 50) {
    return { ok: false, reason: "Total Worker Limit must be an integer between 1 and 50." };
  }
  const forGig = (Array.isArray(apps) ? apps : []).filter(
    (a) => a && a.gig_id === gig.id && (a.status === "Accepted" || a.status === "Completed") && !a.no_show
  );
  const uniqueAccepted = countUniqueWorkers(forGig);
  if (target < uniqueAccepted) {
    return { ok: false, reason: `Cannot reduce Total Worker Limit below ${uniqueAccepted} already-accepted worker${uniqueAccepted === 1 ? "" : "s"}.` };
  }
  if (target < settings.simultaneousStaff) {
    return { ok: false, reason: `Total Worker Limit cannot be lower than Simultaneous Staffing (${settings.simultaneousStaff}).` };
  }
  if (target > settings.totalWorkerLimit && approvedExplicitly !== true) {
    return {
      ok: false,
      requiresExplicitApproval: true,
      reason: "Explicit employer approval is required before increasing Total Worker Limit.",
    };
  }
  return {
    ok: true,
    previousLimit: settings.totalWorkerLimit,
    newLimit: target,
    uniqueAcceptedCount: uniqueAccepted,
    previousMaxFeePhp: settings.totalWorkerLimit * FEE,
    newMaxFeePhp: target * FEE,
    additionalFeePerWorkerPhp: FEE,
    reason: "",
  };
}

export function canAcceptPartialCoverage(gig, apps = []) {
  if (!gig) return { allowed: false, reason: "Gig not found." };
  const timeline = buildShiftCoverageTimeline(gig, apps);
  if (timeline.uniqueAcceptedCount < 1) {
    return { allowed: false, reason: "Accept at least 1 worker before finalizing partial shift coverage." };
  }
  if (timeline.isFullyStaffed) {
    return { allowed: false, reason: "All intervals are already fully staffed — use Mark Fully Staffed instead." };
  }
  return {
    allowed: true,
    reason: "",
    timeline,
    estimatedServiceFeePhp: timeline.uniqueAcceptedCount * FEE,
    uncoveredGaps: timeline.understaffedGaps,
  };
}

export function canMarkGigFullyStaffed(gig, apps = []) {
  if (!gig) return { allowed: false, reason: "Gig not found.", uncoveredGaps: [] };
  const timeline = buildShiftCoverageTimeline(gig, apps);
  if (timeline.isFullyStaffed) {
    return { allowed: true, reason: "", uncoveredGaps: [], timeline };
  }
  const gapSummary = timeline.understaffedGaps
    .slice(0, 3)
    .map((g) => `${g.label} (needs ${g.remainingPositions})`)
    .join(", ");
  const more = timeline.understaffedGaps.length > 3 ? ` + ${timeline.understaffedGaps.length - 3} more` : "";
  return {
    allowed: false,
    reason: `Cannot mark fully staffed while required intervals remain uncovered: ${gapSummary}${more}.${timeline.totalWorkerLimitReached ? ` Total Worker Limit (${timeline.uniqueAcceptedCount}/${timeline.totalWorkerLimit}) reached — you can adjust schedules, approve a limit increase, or accept partial coverage.` : ""}`,
    uncoveredGaps: timeline.understaffedGaps,
    timeline,
  };
}

export function validateScheduleModificationRequest(app, gig, newStart, newEnd, opts = {}) {
  if (!app || !gig) return { ok: false, reason: "Shift or application missing." };
  if (app.status !== "Accepted") {
    return { ok: false, reason: "Schedule modifications apply only to Accepted shifts." };
  }
  const bounds = getGigBoundsMinutes(gig);
  const sm = getGigSchedulingMode(gig);
  let sMin = parseTimeToken(newStart);
  let eMin = parseTimeToken(newEnd);
  if (bounds.crossesMidnight && sMin != null && eMin != null) {
    if (sMin < bounds.startMin && sMin + 1440 <= bounds.endMin) sMin += 1440;
    if (eMin <= sMin && eMin + 1440 <= bounds.endMin) eMin += 1440;
  }
  if (sMin == null || eMin == null || eMin <= sMin) {
    return { ok: false, reason: "New end time must be after start time." };
  }
  if (sm === "full" && (sMin !== bounds.startMin || eMin !== bounds.endMin)) {
    return { ok: false, reason: "Full-Shift gigs cannot be converted to partial hours." };
  }
  if (sMin < bounds.startMin || eMin > bounds.endMin) {
    return { ok: false, reason: `Modified time must stay within ${formatClockLabel(bounds.startTime)} – ${formatClockLabel(bounds.endTime)}.` };
  }
  if (eMin - sMin < 30) {
    return { ok: false, reason: "Modified shift must be at least 30 minutes." };
  }
  const startTime = minutesToHHMM(sMin);
  const endTime = minutesToHHMM(eMin);

  if (opts.checkCapacity) {
    const timeline = buildShiftCoverageTimeline(
      gig,
      (opts.gigApps || []).filter((a) => a && a.id !== app.id)
    );
    const fullIv = timeline.intervals.find((iv) => iv.startMin < eMin && iv.endMin > sMin && iv.remainingPositions <= 0);
    if (fullIv) {
      return { ok: false, reason: `Cannot approve: ${fullIv.label} is already fully staffed (${timeline.simultaneousStaff}/${timeline.simultaneousStaff}).` };
    }
  }
  if (opts.studentApps) {
    const overlaps = findStudentOverlaps(
      gig.d,
      startTime,
      endTime,
      opts.studentApps,
      opts.gigLookup || {},
      app.id,
      { candidateGig: gig, candidateGigId: gig?.id }
    );
    if (overlaps.confirmedOverlap) {
      return {
        ok: false,
        reason: overlaps.confirmedOverlap.isTravelConflict
          ? `Requires ${PHYSICAL_TRAVEL_BUFFER_MIN}-min travel buffer around confirmed shift "${overlaps.confirmedOverlap.gig.t}".`
          : `Overlaps confirmed shift "${overlaps.confirmedOverlap.gig.t}".`,
      };
    }
  }

  return {
    ok: true,
    reason: "",
    startTime,
    endTime,
    hours: Math.round(((eMin - sMin) / 60) * 100) / 100,
    requiresEmployerApproval: true,
  };
}

export function hydrateGigStaffingForCalc(gig) {
  if (!gig || typeof gig !== "object") return null;
  const reqTxt = String(gig.requirements || gig.q || "");
  const tagMatch = reqTxt.match(/\[TWL:(\d+)\|SIM:(\d+)(?:\|(PCA))?\]/i);
  const rawSlots = Number(gig.slots ?? gig.n ?? 1) || 1;
  const rawSimVal = gig.simultaneous_staff ?? gig.sim;
  const rawTwlVal = gig.total_worker_limit ?? gig.twl;
  const legacyMismatchedSlots =
    !tagMatch &&
    rawSlots > 1 &&
    Number(rawSimVal ?? 1) === 1 &&
    Number(rawTwlVal ?? 1) === 1;
  const hasExplicitTwl = rawTwlVal != null || Boolean(tagMatch);
  const simRaw = legacyMismatchedSlots
    ? rawSlots
    : (rawSimVal ?? (tagMatch ? Number(tagMatch[2]) : (hasExplicitTwl ? 1 : rawSlots)));
  const sim = Math.max(1, Number(simRaw ?? 1) || 1);
  const twlRaw = legacyMismatchedSlots
    ? rawSlots
    : (rawTwlVal ?? (tagMatch ? Number(tagMatch[1]) : rawSlots));
  const twl = Math.max(sim, Number(twlRaw ?? sim) || sim);
  const pca = Boolean(gig.partial_coverage_accepted || gig.pca || (tagMatch && tagMatch[3]));
  const agePolicy = getGigAgePolicy(gig);
  return {
    ...gig,
    simultaneous_staff: sim,
    total_worker_limit: twl,
    partial_coverage_accepted: pca,
    age_policy: agePolicy,
    ap: agePolicy,
    d: gig.work_date ?? gig.d,
    n: sim,
    sim,
    twl,
    pca,
    r: gig.rate ?? gig.r,
    hr: gig.hours ?? gig.hr,
    h: gig.hours_text ?? gig.h,
    stt: gig.start_time ?? gig.stt,
    ett: gig.end_time ?? gig.ett,
    ct: gig.comp_type ?? gig.ct,
    scheduling_mode: gig.scheduling_mode || (/\[SPLIT_SHIFT\]/i.test(reqTxt) ? "flexible" : "full"),
  };
}

export function verifyPayMongoCheckoutSessionResult(attrs, expectedUserId, expectedKind = "") {
  if (!attrs || typeof attrs !== "object") {
    return { ok: false, status: 400, paid: false, error: "Invalid PayMongo session payload" };
  }
  const meta = attrs.metadata && typeof attrs.metadata === "object" ? attrs.metadata : {};
  if (!expectedUserId || !meta.uid || String(meta.uid) !== String(expectedUserId)) {
    return { ok: false, status: 403, paid: false, error: "Session ownership mismatch" };
  }
  const actualKind = String(meta.kind || "");
  if (expectedKind && actualKind !== String(expectedKind)) {
    return { ok: false, status: 400, paid: false, error: "Payment session type mismatch" };
  }
  const piStatus = attrs.payment_intent?.attributes?.status;
  const payments = Array.isArray(attrs.payments) ? attrs.payments : [];
  const paidPayment = payments.find((p) => p?.attributes?.status === "paid");
  const paid = piStatus === "succeeded" || Boolean(paidPayment);

  const lineItems = Array.isArray(attrs.line_items) ? attrs.line_items : [];
  const lineAmountCentavos = lineItems.reduce((sum, li) => sum + (Number(li?.amount || 0) * Math.max(1, Number(li?.quantity || 1))), 0);
  const paidAmountCentavos = Number(paidPayment?.attributes?.amount || attrs.payment_intent?.attributes?.amount || lineAmountCentavos || 0);
  const amountPhp = Math.round((paidAmountCentavos / 100) * 100) / 100;
  const expectedAmountPhp = meta.expectedAmountPhp != null ? Number(meta.expectedAmountPhp) : null;
  if (paid && expectedAmountPhp != null && Number.isFinite(expectedAmountPhp) && amountPhp + 0.01 < expectedAmountPhp) {
    return { ok: false, status: 400, paid: false, error: "Paid amount is lower than expected checkout total" };
  }

  return {
    ok: true,
    status: 200,
    paid,
    payState: piStatus || attrs.status || "unknown",
    kind: actualKind,
    amountPhp,
    gigsCount: Number(meta.gigsCount || 0) || 0,
    appId: Number(meta.appId || 0) || 0,
    gigId: Number(meta.gigId || 0) || 0,
    includeFee: meta.includeFee === false || meta.includeFee === "false" ? false : true,
    referenceNumber: String(attrs.reference_number || meta.ref || ""),
    metadata: meta,
  };
}

export function isSafeSvgBase64Payload(dataUrl = "") {
  const s = String(dataUrl || "").trim();
  const m = s.match(/^data:image\/svg\+xml;base64,([A-Za-z0-9+/=]+)$/i);
  if (!m || s.length > 60000) return false;
  try {
    const raw =
      typeof atob === "function"
        ? decodeURIComponent(escape(atob(m[1])))
        : Buffer.from(m[1], "base64").toString("utf8");
    const trimmed = raw.trim();
    if (!/^<svg[\s>]/i.test(trimmed)) return false;
    if (/<(?:script|foreignObject|iframe|object|embed|meta|link|base)\b/i.test(trimmed)) return false;
    if (/\bon[a-z]+\s*=|javascript:|vbscript:|data:text\/html/i.test(trimmed)) return false;
    return true;
  } catch {
    return false;
  }
}

export const PERK_PRESETS = [
  { id: "lunch", label: "Free Lunch", icon: "🍱" },
  { id: "lunch_snacks", label: "Free Lunch + Snacks", icon: "🍱🍪" },
  { id: "snacks", label: "Free Snacks / Merienda", icon: "🍪" },
  { id: "drinks", label: "Free Drinks / Water", icon: "🥤" },
  { id: "transpo", label: "Transport Allowance", icon: "🚌" },
  { id: "cert", label: "Certificate of Experience", icon: "📜" },
  { id: "uniform", label: "Shirt / Uniform Provided", icon: "👕" },
];

export function parsePerksValue(rawPerks = "") {
  const raw = String(rawPerks || "").trim();
  if (!raw || raw === "—") return { selected: [], custom: "" };
  const parts = raw
    .split(/\s*(?:,|·|\|)\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  const byLower = new Map(PERK_PRESETS.map((p) => [p.label.toLowerCase(), p.label]));
  const selected = [];
  const customParts = [];
  for (const part of parts) {
    const match = byLower.get(part.toLowerCase());
    if (match) {
      if (!selected.includes(match)) selected.push(match);
    } else {
      customParts.push(part);
    }
  }
  return { selected, custom: customParts.join(", ") };
}

export function composePerksValue(selectedPresets = [], customText = "") {
  const list = (Array.isArray(selectedPresets) ? selectedPresets : [])
    .map((x) => String(x || "").trim())
    .filter(Boolean);
  const hasLunchAndSnacks = list.includes("Free Lunch + Snacks");
  const deduped = [];
  for (const item of list) {
    if (hasLunchAndSnacks && (item === "Free Lunch" || item === "Free Snacks / Merienda")) continue;
    if (!deduped.includes(item)) deduped.push(item);
  }
  const extra = String(customText || "")
    .replace(/\s+/g, " ")
    .trim();
  if (extra) {
    const exists = deduped.some((d) => d.toLowerCase() === extra.toLowerCase());
    if (!exists) deduped.push(extra);
  }
  return deduped.join(", ");
}

export function summarizeGigStaffing(gig, apps = [], publicCoverage = null) {
  const forGig = (Array.isArray(apps) ? apps : []).filter((a) => a && a.gig_id === gig?.id);
  const settings = getGigStaffingSettings(gig);
  const sm = getGigSchedulingMode(gig);
  const bounds = getGigBoundsMinutes(gig);
  const timeline =
    publicCoverage && Array.isArray(publicCoverage.intervals) && publicCoverage.intervals.length
      ? publicCoverage
      : buildShiftCoverageTimeline(gig, forGig);

  const acceptedApps = forGig.filter((a) => (a.status === "Accepted" || a.status === "Completed") && !a.no_show);
  const pendingApps = forGig.filter((a) => a.status === "Pending");
  const waitlistedApps = forGig.filter((a) => a.status === "Waitlisted");

  const positionsRequested = settings.totalWorkerLimit;
  const acceptedCount = timeline.uniqueAcceptedCount ?? countUniqueWorkers(acceptedApps);
  const pendingCount = Math.max(pendingApps.length, timeline.pendingAppsCount ?? 0);
  const waitlistedCount = Math.max(waitlistedApps.length, timeline.waitlistedAppsCount ?? 0);
  const remainingPositions = settings.partialCoverageAccepted
    ? 0
    : Math.max(0, positionsRequested - acceptedCount);
  const isClosed = Boolean(
    settings.partialCoverageAccepted ||
    String(gig?.st ?? gig?.status ?? "open") !== "open" ||
    remainingPositions <= 0 ||
    (sm === "flexible" && timeline.isFullyStaffed && timeline.totalWorkerLimitReached)
  );

  return {
    gigId: gig?.id ?? null,
    schedulingMode: sm,
    startTime: bounds.startTime,
    endTime: bounds.endTime,
    totalHours: bounds.hours,
    positionsRequested,
    acceptedCount,
    pendingCount,
    waitlistedCount,
    remainingPositions,
    isFull: remainingPositions <= 0 || Boolean(timeline.isFullyStaffed && sm === "full"),
    isClosed,
    partialCoverageAccepted: settings.partialCoverageAccepted,
    openWindows: sm === "flexible" ? (timeline.understaffedGaps || []) : [],
    assignedShifts: acceptedApps.map((a) => {
      const w = parseAppTimeWindow(a, gig);
      return {
        appId: a.id,
        studentId: a.student_id,
        status: a.status,
        startTime: w.startTime,
        endTime: w.endTime,
        hours: w.hours,
      };
    }),
    feePerCompletedWorker: FEE,
    committedFeePhp: acceptedCount * FEE,
    maxFeePhp: positionsRequested * FEE,
    timeline,
  };
}

export function isApplicationExpired(app, gig, todayIso = new Date().toISOString().slice(0, 10)) {
  if (!app || !gig) return false;
  if (app.status !== "Pending" && app.status !== "Waitlisted") return false;
  return isGigExpired(gig, todayIso);
}

export function flagUnconfirmedCompletions(apps = [], gigLookup = {}, nowDate = new Date()) {
  const getGig = typeof gigLookup === "function" ? gigLookup : (id) => gigLookup?.[id] || null;
  const nowMs = nowDate instanceof Date ? nowDate.getTime() : Date.now();
  const flagged = [];
  for (const a of Array.isArray(apps) ? apps : []) {
    if (!a || a.status !== "Accepted" || a.no_show) continue;
    const g = getGig(a.gig_id);
    if (!g || !/^\d{4}-\d{2}-\d{2}$/.test(String(g.d || ""))) continue;
    const win = parseAppTimeWindow(a, g);
    const eMin = win.endMin ?? toClockMinutes(String(g.ett || "17:00")) ?? 17 * 60;
    const [y, m, d] = String(g.d).split("-").map(Number);
    const endMs = new Date(y, m - 1, d, Math.floor(eMin / 60), eMin % 60, 0).getTime();
    const hoursPastEnd = Math.round(((nowMs - endMs) / 3600000) * 10) / 10;
    if (hoursPastEnd >= 24) {
      flagged.push({
        appId: a.id,
        gigId: g.id,
        gigTitle: g.t || g.title || "Gig",
        hoursPastEnd,
        checkedIn: Boolean(a.checked_in),
        checkedOut: Boolean(a.checked_out),
        reason: a.checked_out
          ? `Student checked out ${hoursPastEnd}h ago — employer confirmation overdue.`
          : `Shift ended ${hoursPastEnd}h ago without employer completion confirmation or no-show report.`,
      });
    }
  }
  return flagged;
}

export function hasOverdueUnconfirmedShifts(apps = [], gigs = [], employerId = "", nowDate = new Date()) {
  const gigMap = new Map((Array.isArray(gigs) ? gigs : []).filter(Boolean).map((g) => [g.id, g]));
  const empApps = (Array.isArray(apps) ? apps : []).filter((a) => {
    const g = a ? gigMap.get(a.gig_id) : null;
    if (!g) return false;
    const eid = g.eid ?? g.employer_id;
    return !employerId || eid === employerId;
  });
  const items = flagUnconfirmedCompletions(empApps, (id) => gigMap.get(id) || null, nowDate).filter((x) => x.checkedIn);
  return {
    locked: items.length > 0,
    count: items.length,
    items,
  };
}

export function calculateEscrowQuote(wagePhp = 0, includeFee = true, feePerGig = FEE) {
  const wage = Math.max(0, Math.round((Number(wagePhp) || 0) * 100) / 100);
  const fee = includeFee ? Math.max(0, Math.round((Number(feePerGig) || FEE) * 100) / 100) : 0;
  return {
    wagePhp: wage,
    feePhp: fee,
    totalPhp: Math.round((wage + fee) * 100) / 100,
    includeFee: Boolean(includeFee),
  };
}

export function canFundEscrow(app, gig = null) {
  if (!app) return { allowed: false, reason: "Application not found." };
  if (app.no_show) return { allowed: false, reason: "Absent / no-show workers cannot use escrow." };
  if (app.status !== "Accepted") {
    return { allowed: false, reason: "Accept the worker first before locking Digital Escrow." };
  }
  const st = String(app.escrow_status || "none").toLowerCase();
  if (st === "held") return { allowed: false, reason: "Digital Escrow is already held for this shift." };
  if (st === "released") return { allowed: false, reason: "Digital Escrow was already released upon completion." };
  const wagePhp = gig ? calculateApplicationPay(app, gig) : 0;
  return {
    allowed: true,
    reason: "",
    quote: calculateEscrowQuote(wagePhp, !app.fee_paid && !app.fee_waived, FEE),
  };
}

export function summarizeEmployerEscrow(apps = [], gigs = [], employerId = "") {
  const gigMap = new Map((Array.isArray(gigs) ? gigs : []).filter(Boolean).map((g) => [Number(g.id), g]));
  let heldCount = 0;
  let heldWagesPhp = 0;
  let heldFeesPhp = 0;
  let releasedCount = 0;
  let releasedTotalPhp = 0;
  for (const a of Array.isArray(apps) ? apps : []) {
    if (!a) continue;
    const g = gigMap.get(Number(a.gig_id));
    if (!g) continue;
    const eid = g.eid ?? g.employer_id;
    if (employerId && eid !== employerId) continue;
    const st = String(a.escrow_status || "none").toLowerCase();
    const wAmt = Number(a.escrow_amount_php ?? 0) || calculateApplicationPay(a, g);
    const fAmt = Number(a.escrow_fee_php ?? (a.escrow_fee_included ? FEE : 0)) || 0;
    if (st === "held") {
      heldCount += 1;
      heldWagesPhp += wAmt;
      heldFeesPhp += fAmt;
    } else if (st === "released") {
      releasedCount += 1;
      releasedTotalPhp += wAmt + fAmt;
    }
  }
  return {
    heldCount,
    heldWagesPhp: Math.round(heldWagesPhp * 100) / 100,
    heldFeesPhp: Math.round(heldFeesPhp * 100) / 100,
    heldTotalPhp: Math.round((heldWagesPhp + heldFeesPhp) * 100) / 100,
    releasedCount,
    releasedTotalPhp: Math.round(releasedTotalPhp * 100) / 100,
  };
}

export function evaluateGigRemovalAction(gig, gigApps = [], roleName = "employer") {
  if (!gig) return { canDelete: false, shouldArchive: false, blockedReason: "Gig not found." };
  const list = Array.isArray(gigApps) ? gigApps : [];
  if (roleName === "admin") {
    return { canDelete: true, shouldArchive: false, blockedReason: "", hasCompletedRecords: false, hasUnsettledObligations: false, hasHeldEscrow: false, confirmWarning: "" };
  }
  const hasActiveCheckedIn = list.some((a) => a.status === "Accepted" && a.checked_in && !a.no_show);
  if (hasActiveCheckedIn) {
    return {
      canDelete: false,
      shouldArchive: false,
      blockedReason: "A worker has already checked in for this shift — confirm completion or log an attendance/no-show outcome first.",
      hasCompletedRecords: false,
      hasUnsettledObligations: false,
      hasHeldEscrow: false,
      confirmWarning: "",
    };
  }
  const hasCompletedRecords = list.some(
    (a) =>
      a.status === "Completed" ||
      a.checked_in ||
      ["paid", "confirmed"].includes(String(a.pay_status || "unpaid").toLowerCase()) ||
      Boolean(a.fee_paid)
  );
  const hasUnsettledObligations = list.some(
    (a) =>
      a.status === "Completed" &&
      (String(a.pay_status || "unpaid").toLowerCase() !== "confirmed" || (!a.fee_paid && !a.fee_waived))
  );
  const hasHeldEscrow = list.some((a) => String(a.escrow_status || "").toLowerCase() === "held");
  let confirmWarning = "";
  if (hasHeldEscrow) {
    confirmWarning = "This listing currently holds active Digital Escrow funds — deleting it will refund held escrow back to the employer and remove all shift records.";
  } else if (hasUnsettledObligations) {
    confirmWarning = "Note: This completed gig still has an unconfirmed worker payout or ₱20 platform fee. Deleting removes the listing and clears active records cleanly.";
  } else if (hasCompletedRecords) {
    confirmWarning = "Deleting this completed gig removes the listing from your dashboard and Gig Board cleanly.";
  }
  return {
    canDelete: true,
    shouldArchive: false,
    blockedReason: "",
    hasCompletedRecords,
    hasUnsettledObligations,
    hasHeldEscrow,
    confirmWarning,
  };
}

function manilaHHMM(ms) {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Manila",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(ms));
    return /^\d{2}:\d{2}$/.test(parts) ? parts : "12:00";
  } catch {
    const d = new Date(ms);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
}

export function evaluateCheckOutTiming(app, gig, nowDate = new Date()) {
  if (!app || !gig) {
    return {
      isEarlyExit: false,
      earlyMinutes: 0,
      scheduledHours: 0,
      actualWorkedHours: 0,
      proratedPayPhp: 0,
      fullScheduledPayPhp: 0,
      remainingHours: 0,
      actualEndTime: "",
      remainingWindow: null,
    };
  }
  const win = parseAppTimeWindow(app, gig);
  const scheduledHours = win.hours || computeApplicationHours(app, gig) || 0;
  const fullScheduledPayPhp = calculateApplicationPay(app, gig, scheduledHours);
  const dStr = String(gig.d || gig.work_date || "").trim();
  const outMs = nowDate instanceof Date ? nowDate.getTime() : Date.parse(String(nowDate || ""));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dStr) || !Number.isFinite(outMs)) {
    return {
      isEarlyExit: false,
      earlyMinutes: 0,
      scheduledHours,
      actualWorkedHours: scheduledHours,
      proratedPayPhp: fullScheduledPayPhp,
      fullScheduledPayPhp,
      remainingHours: 0,
      actualEndTime: win.endTime,
      remainingWindow: null,
    };
  }

  const schedStartMs = Date.parse(`${dStr}T${win.startTime}:00+08:00`);
  const schedEndMs = schedStartMs + Math.max(0, win.endMin - win.startMin) * 60000;
  const checkedInMs = app.checked_in ? Date.parse(String(app.checked_in)) : NaN;
  const startRefMs = Number.isFinite(checkedInMs) ? Math.max(checkedInMs, schedStartMs - 30 * 60000) : schedStartMs;
  const earlyMinutes = Number.isFinite(schedEndMs) ? Math.max(0, Math.round((schedEndMs - outMs) / 60000)) : 0;
  const isEarlyExit = earlyMinutes > 15 && outMs < schedEndMs && outMs >= schedStartMs - 120 * 60000;

  if (!isEarlyExit) {
    return {
      isEarlyExit: false,
      earlyMinutes: 0,
      scheduledHours,
      actualWorkedHours: scheduledHours,
      proratedPayPhp: fullScheduledPayPhp,
      fullScheduledPayPhp,
      remainingHours: 0,
      actualEndTime: win.endTime,
      remainingWindow: null,
    };
  }

  const workedHrsRaw = Math.max(0, outMs - startRefMs) / 3600000;
  const actualWorkedHours = Math.min(scheduledHours, Math.max(0.5, Math.round(workedHrsRaw * 2) / 2));
  const proratedPayPhp = calculateApplicationPay(app, gig, actualWorkedHours);
  const remainingHours = Math.max(0, Math.round((scheduledHours - actualWorkedHours) * 100) / 100);
  const actualEndTime = manilaHHMM(outMs);
  return {
    isEarlyExit: true,
    earlyMinutes,
    scheduledHours,
    actualWorkedHours,
    proratedPayPhp,
    fullScheduledPayPhp,
    remainingHours,
    actualEndTime,
    remainingWindow: remainingHours >= 0.5 ? { startTime: actualEndTime, endTime: win.endTime, hours: remainingHours } : null,
  };
}

export function checkGigFitsStudentSchedule(gig, prefs = {}, classSchedule = null, otherApps = [], gigLookup = {}) {
  if (!gig) return { fits: true, reasons: [], primaryReason: "" };
  const reasons = [];
  if (classSchedule && classSchedule.enabled) {
    const clash = checkClassScheduleConflict(gig, classSchedule);
    if (clash.conflict) {
      reasons.push(`Class hours conflict (${clash.dayName})`);
    }
  }
  const winPref = String(prefs?.window || "").trim();
  const bounds = getGigBoundsMinutes(gig);
  const dStr = String(gig.d || gig.work_date || "").trim();
  if (winPref && /^\d{4}-\d{2}-\d{2}$/.test(dStr)) {
    const dayIdx = new Date(`${dStr}T12:00:00+08:00`).getDay();
    const isWeekend = dayIdx === 0 || dayIdx === 6;
    if (winPref === "weekend" && !isWeekend) {
      reasons.push("Weekday gig (outside your Weekends preference)");
    } else if (winPref === "after_class" && !isWeekend && bounds.startMin < 15 * 60) {
      reasons.push("Starts before 3:00 PM (outside After-Class window)");
    } else if (winPref === "morning" && bounds.endMin > 13 * 60) {
      reasons.push("Runs past your Morning availability");
    }
  }
  if (Array.isArray(otherApps) && otherApps.length && /^\d{4}-\d{2}-\d{2}$/.test(dStr)) {
    const overlaps = findStudentOverlaps(dStr, bounds.startTime, bounds.endTime, otherApps, gigLookup, null, {
      candidateGig: gig,
      candidateGigId: gig.id,
    });
    if (overlaps.confirmedOverlap) {
      reasons.push(
        overlaps.confirmedOverlap.isTravelConflict
          ? `Less than ${PHYSICAL_TRAVEL_BUFFER_MIN}m travel time from "${overlaps.confirmedOverlap.gig.t}"`
          : `Overlaps confirmed shift "${overlaps.confirmedOverlap.gig.t}"`
      );
    }
  }
  return {
    fits: reasons.length === 0,
    reasons,
    primaryReason: reasons.length ? `Doesn't fit your schedule: ${reasons[0]}` : "",
  };
}

export function evaluateWithdrawalNotice(gig, nowDate = new Date(), hasEmergencyNote = false) {
  if (!gig) return { isLateDrop: false, hoursBeforeShift: null, requiresNoticeReason: false, warning: "" };
  const dStr = String(gig.d || gig.work_date || "").trim();
  const bounds = getGigBoundsMinutes(gig);
  const nowMs = nowDate instanceof Date ? nowDate.getTime() : Date.parse(String(nowDate || ""));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dStr) || !Number.isFinite(nowMs)) {
    return { isLateDrop: false, hoursBeforeShift: null, requiresNoticeReason: false, warning: "" };
  }
  const shiftStartMs = Date.parse(`${dStr}T${bounds.startTime}:00+08:00`);
  const hoursBeforeShift = Math.round(((shiftStartMs - nowMs) / 3600000) * 10) / 10;
  const isLateDrop = hoursBeforeShift < 24 && !hasEmergencyNote;
  return {
    isLateDrop,
    hoursBeforeShift,
    requiresNoticeReason: isLateDrop,
    warning: isLateDrop
      ? hoursBeforeShift <= 0
        ? "This shift has already started or passed — only withdraw with a genuine emergency reason (late drop affects Trust reliability)."
        : `Less than 24 hours (${Math.max(0, hoursBeforeShift)}h) before shift start — provide a valid/emergency reason so your employer can promote a backup worker.`
      : "",
  };
}

export function evaluateMinorBreakNeed(hours, breakPolicy = "", requirementsText = "") {
  const hrs = Number(hours) || 0;
  const blob = `${breakPolicy} ${requirementsText}`.toLowerCase();
  const hasMealBreak = /(unpaid.*break|meal\s*break|lunch\s*break|30-min.*break|60-min.*break)/i.test(blob);
  const needsMealBreak = hrs >= 8;
  return {
    needsMealBreak,
    hasMealBreak,
    compliantForEightHours: !needsMealBreak || hasMealBreak,
    advisory: needsMealBreak && !hasMealBreak
      ? "8-hour shifts (e.g. 10:00 AM – 6:00 PM) require a scheduled unpaid meal break under RA 9231 so active minor work stays within 8 hours."
      : "",
  };
}

export function shouldSuppressSelfNotification(note, userId = "", roleName = "", ownedGigIds = []) {
  if (!note) return false;
  const roleLow = String(roleName || "").toLowerCase();
  const body = String(note.body || "");
  const kind = String(note.kind || "").toLowerCase();
  const link = String(note.link || "");
  if (roleLow === "employer") {
    if (/^\s*✔\s*Students Informed\b/i.test(body)) return true;
    if (kind === "gig") return true;
    const gigMatch = link.match(/^gig:(\d+)$/i);
    if (gigMatch) {
      const gid = Number(gigMatch[1]);
      if (Array.isArray(ownedGigIds) && ownedGigIds.map(Number).includes(gid) && /New Gig Posted|Students Informed/i.test(body)) {
        return true;
      }
    }
  }
  return false;
}

export function normalizePhMobileE164(rawPhone = "") {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  let local = "";
  if (/^09\d{9}$/.test(digits)) {
    local = digits;
  } else if (/^639\d{9}$/.test(digits)) {
    local = "0" + digits.slice(2);
  } else if (/^9\d{9}$/.test(digits)) {
    local = "0" + digits;
  }
  if (!/^09\d{9}$/.test(local)) {
    return {
      ok: false,
      local: "",
      e164: "",
      masked: "",
      error: "Enter a valid Philippine mobile number (09XXXXXXXXX or +639XXXXXXXXX).",
    };
  }
  return {
    ok: true,
    local,
    e164: `+63${local.slice(1)}`,
    masked: `${local.slice(0, 4)}•••${local.slice(-4)}`,
    error: "",
  };
}

export function parseMailFrom(rawMailFrom = "", fallbackName = "Giglet Official") {
  const raw = String(rawMailFrom || "").trim();
  const m = raw.match(/^(?:"?([^"<>]*)"?\s*)?<([^@\s<>]+@[^@\s<>]+\.[^@\s<>]+)>$/);
  if (m) {
    return {
      name: String(m[1] || fallbackName).trim() || fallbackName,
      email: String(m[2] || "").trim(),
    };
  }
  if (/^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(raw)) {
    return { name: String(fallbackName || "Giglet Official").trim() || "Giglet Official", email: raw };
  }
  return { name: String(fallbackName || "Giglet Official").trim() || "Giglet Official", email: "" };
}

function getTxGig(gigLookup, gigId) {
  if (typeof gigLookup === "function") return gigLookup(gigId);
  if (gigLookup && typeof gigLookup === "object") return gigLookup[gigId] || null;
  return null;
}

function txEscrowLabel(st) {
  const v = String(st || "none").toLowerCase();
  if (v === "held") return "Escrow Held";
  if (v === "released") return "Escrow Released";
  if (v === "refunded") return "Escrow Refunded";
  return "Direct Pay";
}

function normalizePayStatus(status) {
  const v = String(status || "unpaid").trim().toLowerCase();
  if (v === "confirmed" || v === "completed" || v === "settled") return "confirmed";
  if (v === "paid" || v === "sent") return "paid";
  return "unpaid";
}

function txPayLabel(st) {
  const v = normalizePayStatus(st);
  if (v === "confirmed") return "Completed Payout";
  if (v === "paid") return "Sent · Confirm Receipt";
  return "Unpaid / Pending";
}

export function buildStudentTransactionHistory(
  apps = [],
  escrowTxns = [],
  cashOuts = [],
  gigLookup = {},
  employerLookup = {}
) {
  const appList = Array.isArray(apps) ? apps : [];
  const txnList = Array.isArray(escrowTxns) ? escrowTxns : [];
  const coList = Array.isArray(cashOuts) ? cashOuts : [];
  const appById = Object.fromEntries(appList.map((a) => [Number(a.id), a]));

  const rows = [];
  const coveredApps = new Set();

  // 1. Add itemized ledger records from escrow_transactions (digital escrow holds, releases, refunds, cashouts)
  for (const tx of txnList) {
    if (!tx) continue;
    const kind = String(tx.kind || "").toLowerCase();
    if (kind === "fee_settlement") continue; // employer ₱20 platform fee ledger item, not student payout
    const appId = Number(tx.application_id || 0);
    const a = appId ? appById[appId] : null;
    const g = getTxGig(gigLookup, tx.gig_id || a?.gig_id);
    const channel = normalizePayoutMethod(tx.channel || a?.pay_method || a?.escrow_channel || "GCash") || String(tx.channel || "GCash");
    const escrowStatus = String(
      tx.status === "held" || tx.status === "released" || tx.status === "refunded"
        ? tx.status
        : a?.escrow_status || (kind === "escrow_fund" ? "held" : kind === "escrow_release" ? "released" : "none")
    ).toLowerCase();
    const payStatus = normalizePayStatus(a?.pay_status);
    const amountPhp = Math.max(0, Math.round(Number(tx.wages_php ?? tx.total_php ?? 0) || (a && g ? calculateApplicationPay(a, g) : 0)));
    const isGcash = /gcash/i.test(channel);
    const timestamp = tx.created_at || a?.escrow_released_at || a?.escrow_funded_at || a?.paid_at || g?.d || "";
    const kindLabel =
      kind === "escrow_fund"
        ? "Escrow Funded & Locked"
        : kind === "escrow_release"
          ? payStatus === "confirmed"
            ? "Completed Payout (Escrow Released)"
            : "Escrow Released · Confirm Receipt"
          : kind === "cashout_request"
            ? payStatus === "confirmed"
              ? "Cash Out Completed"
              : "Cash Out Requested"
            : kind === "refund" || escrowStatus === "refunded"
              ? "Escrow Refunded"
              : txPayLabel(payStatus);

    if (appId && ["escrow_fund", "escrow_release"].includes(kind)) {
      coveredApps.add(appId);
    }

    rows.push({
      id: `tx-${tx.id || `${appId}-${kind}`}`,
      source: "escrow_transactions",
      appId: appId || null,
      gigId: Number(tx.gig_id || a?.gig_id || 0) || null,
      gigTitle: g?.t || g?.title || `Gig #${tx.gig_id || appId}`,
      employerName: employerLookup[tx.employer_id || g?.eid]?.business_name || employerLookup[tx.employer_id || g?.eid]?.full_name || g?.en || "Verified Employer",
      workDate: g?.d || g?.work_date || "",
      createdAt: timestamp,
      amountPhp,
      feePhp: 0,
      netPhp: amountPhp,
      channel,
      isGcash,
      reference: String(tx.reference || a?.pay_ref || a?.escrow_ref || "").trim(),
      escrowStatus,
      escrowLabel: txEscrowLabel(escrowStatus),
      payStatus,
      payLabel: txPayLabel(payStatus),
      kind,
      kindLabel,
      note: String(tx.note || "").trim(),
      statusTone: escrowStatus === "held" ? "sun" : payStatus === "confirmed" || escrowStatus === "released" ? "v" : escrowStatus === "refunded" ? "warn" : "alt",
    });
  }

  // 2. Include applications with escrow/payout state not already represented in escrow_transactions
  for (const a of appList) {
    if (!a || (a.status !== "Completed" && String(a.escrow_status || "none").toLowerCase() === "none")) continue;
    const appId = Number(a.id);
    if (coveredApps.has(appId) && String(a.pay_status || "unpaid").toLowerCase() !== "confirmed") continue;
    const hasConfirmedAlready = rows.some((r) => r.appId === appId && r.payStatus === "confirmed");
    const escrowStatus = String(a.escrow_status || "none").toLowerCase();
    const payStatus = normalizePayStatus(a.pay_status);
    if (coveredApps.has(appId) && (!hasConfirmedAlready ? payStatus !== "confirmed" : true)) continue;
    if (coveredApps.has(appId) && payStatus === "confirmed" && rows.some((r) => r.appId === appId && r.kind === "escrow_release")) continue;

    const g = getTxGig(gigLookup, a.gig_id);
    const amountPhp = Math.max(0, Math.round(Number(a.escrow_amount_php || a.escrow_amount || 0) || (g ? calculateApplicationPay(a, g) : 0)));
    const channel = normalizePayoutMethod(a.pay_method || a.escrow_channel || "GCash") || "GCash";
    const isGcash = /gcash/i.test(channel);
    const ref = String(a.pay_ref || a.escrow_ref || a.cashout_ref || "").trim();
    rows.push({
      id: `app-${appId}`,
      source: "application",
      appId,
      gigId: Number(a.gig_id || 0) || null,
      gigTitle: g?.t || g?.title || `Gig #${a.gig_id}`,
      employerName: employerLookup[g?.eid]?.business_name || employerLookup[g?.eid]?.full_name || g?.en || "Verified Employer",
      workDate: g?.d || g?.work_date || "",
      createdAt: a.paid_at || a.escrow_released_at || a.escrow_funded_at || a.created_at || g?.d || "",
      amountPhp,
      feePhp: 0,
      netPhp: amountPhp,
      channel,
      isGcash,
      reference: ref,
      escrowStatus,
      escrowLabel: txEscrowLabel(escrowStatus),
      payStatus,
      payLabel: txPayLabel(payStatus),
      kind: escrowStatus !== "none" ? `escrow_${escrowStatus}` : "payout",
      kindLabel:
        payStatus === "confirmed"
          ? isGcash
            ? "Completed GCash Payout"
            : `Completed ${channel} Payout`
          : escrowStatus === "held"
            ? "Held in Digital Escrow"
            : escrowStatus === "released"
              ? "Escrow Released · Confirm Receipt"
              : txPayLabel(payStatus),
      note: "",
      statusTone: escrowStatus === "held" ? "sun" : payStatus === "confirmed" || escrowStatus === "released" ? "v" : escrowStatus === "refunded" ? "warn" : "alt",
    });
  }

  // 3. Fallback local cashout records if not already tracked in escrow_transactions
  for (const co of coList) {
    if (!co || !co.ref) continue;
    if (rows.some((r) => r.reference === co.ref)) continue;
    const channel = normalizePayoutMethod(co.method || "GCash") || String(co.method || "GCash");
    rows.push({
      id: `co-${co.ref}`,
      source: "cashout_local",
      appId: Array.isArray(co.appIds) ? co.appIds[0] || null : null,
      gigId: null,
      gigTitle: Array.isArray(co.gigTitles) && co.gigTitles.length ? co.gigTitles.join(", ") : "Cash Out Request",
      employerName: "Giglet Employer Payout",
      workDate: "",
      createdAt: co.createdAt || "",
      amountPhp: Math.max(0, Math.round(Number(co.amount || 0))),
      feePhp: 0,
      netPhp: Math.max(0, Math.round(Number(co.amount || 0))),
      channel,
      isGcash: /gcash/i.test(channel),
      reference: String(co.ref),
      escrowStatus: "none",
      escrowLabel: "Direct Pay",
      payStatus: "unpaid",
      payLabel: "Cash Out Requested",
      kind: "cashout_request",
      kindLabel: "Cash Out Requested",
      note: co.accountNum ? `Wallet: ${co.accountNum}` : "",
      statusTone: "alt",
    });
  }

  rows.sort((a, b) => String(b.createdAt || b.workDate || "").localeCompare(String(a.createdAt || a.workDate || "")));

  // Deduplicate summary by application id for crisp totals
  let escrowHeldPhp = 0;
  let escrowHeldCount = 0;
  let escrowReleasedPhp = 0;
  let completedGcashPhp = 0;
  let completedGcashCount = 0;
  let completedAllPhp = 0;
  let pendingConfirmPhp = 0;
  let refundedPhp = 0;

  for (const a of appList) {
    if (!a) continue;
    const g = getTxGig(gigLookup, a.gig_id);
    const amt = Math.max(0, Math.round(Number(a.escrow_amount_php || a.escrow_amount || 0) || (g ? calculateApplicationPay(a, g) : 0)));
    const esc = String(a.escrow_status || "none").toLowerCase();
    const ps = normalizePayStatus(a.pay_status);
    const ch = normalizePayoutMethod(a.pay_method || a.escrow_channel || "") || "";

    if (esc === "held") {
      escrowHeldPhp += amt;
      escrowHeldCount += 1;
    } else if (esc === "released") {
      escrowReleasedPhp += amt;
    } else if (esc === "refunded") {
      refundedPhp += amt;
    }
    if (a.status === "Completed") {
      if (ps === "confirmed") {
        completedAllPhp += amt;
        if (/gcash/i.test(ch)) {
          completedGcashPhp += amt;
          completedGcashCount += 1;
        }
      } else if (ps === "paid") {
        pendingConfirmPhp += amt;
      }
    }
  }

  return {
    rows,
    summary: {
      escrowHeldPhp,
      escrowHeldCount,
      escrowReleasedPhp,
      completedGcashPhp,
      completedGcashCount,
      completedAllPhp,
      pendingConfirmPhp,
      refundedPhp,
    },
  };
}

function getIsoWeekKey(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ""))) return "";
  const d = new Date(`${dateStr}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return "";
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function formatAnalyticsBucketLabel(key, granularity) {
  if (!key) return "—";
  if (granularity === "month") {
    const [y, m] = key.split("-");
    const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${names[(Number(m) || 1) - 1] || m} ${y}`;
  }
  if (granularity === "week") {
    return key.replace(/^(\d{4})-W(\d{2})$/, "W$2 '$1").replace("'20", "'");
  }
  const [, mm, dd] = key.split("-");
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${names[(Number(mm) || 1) - 1] || mm} ${Number(dd) || dd}`;
}

export function buildEmployerAnalyticsSeries(apps = [], gigs = [], options = {}) {
  const granularity = ["day", "week", "month"].includes(options?.granularity) ? options.granularity : "week";
  const employerId = options?.employerId || "";
  const feePerGig = Number(options?.feePerGig ?? FEE) || 20;
  const gigList = Array.isArray(gigs) ? gigs.filter((g) => !employerId || (g.eid || g.employer_id) === employerId) : [];
  const gigMap = Object.fromEntries(gigList.map((g) => [Number(g.id), g]));
  const appList = Array.isArray(apps) ? apps : [];

  const bucketsMap = new Map();
  const categoryWages = new Map();
  let completedShifts = 0;
  let totalWagePhp = 0;
  let totalFeesPhp = 0;
  let escrowReleasedPhp = 0;

  for (const a of appList) {
    if (!a || a.status !== "Completed" || a.no_show) continue;
    const g = gigMap[Number(a.gig_id)];
    if (!g) continue;
    const rawDate = String(g.d || g.work_date || a.paid_at || a.created_at || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) continue;
    const bucketKey =
      granularity === "month"
        ? rawDate.slice(0, 7)
        : granularity === "week"
          ? getIsoWeekKey(rawDate)
          : rawDate;
    if (!bucketKey) continue;

    const wage = Math.max(0, Math.round(Number(calculateApplicationPay(a, g) || 0)));
    const fee = a.fee_waived ? 0 : feePerGig;
    const isEscrowReleased = String(a.escrow_status || "").toLowerCase() === "released";

    completedShifts += 1;
    totalWagePhp += wage;
    totalFeesPhp += fee;
    if (isEscrowReleased) escrowReleasedPhp += wage;

    const cat = String(g.c || g.category || "General").trim() || "General";
    categoryWages.set(cat, (categoryWages.get(cat) || 0) + wage);

    if (!bucketsMap.has(bucketKey)) {
      bucketsMap.set(bucketKey, {
        key: bucketKey,
        label: formatAnalyticsBucketLabel(bucketKey, granularity),
        completedGigs: 0,
        wageExpenditure: 0,
        platformFees: 0,
        escrowProtectedWage: 0,
        gigIds: new Set(),
      });
    }
    const row = bucketsMap.get(bucketKey);
    row.completedGigs += 1;
    row.wageExpenditure += wage;
    row.platformFees += fee;
    if (isEscrowReleased) row.escrowProtectedWage += wage;
    row.gigIds.add(Number(g.id));
  }

  const buckets = [...bucketsMap.values()]
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((b) => ({
      key: b.key,
      label: b.label,
      completedGigs: b.completedGigs,
      uniqueListings: b.gigIds.size,
      wageExpenditure: b.wageExpenditure,
      platformFees: b.platformFees,
      escrowProtectedWage: b.escrowProtectedWage,
    }));

  let topCategory = "";
  let topCatVal = -1;
  for (const [cat, val] of categoryWages.entries()) {
    if (val > topCatVal) {
      topCatVal = val;
      topCategory = cat;
    }
  }

  return {
    granularity,
    buckets,
    totals: {
      completedShifts,
      totalWagePhp,
      totalFeesPhp,
      escrowReleasedPhp,
      avgWagePerShiftPhp: completedShifts ? Math.round(totalWagePhp / completedShifts) : 0,
      topCategory: topCategory || "—",
    },
  };
}

