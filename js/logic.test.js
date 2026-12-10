import test from "node:test";
import assert from "node:assert/strict";
import {
  parseTimeToken,
  parseHoursFromText,
  computeEffectiveHours,
  calculatePay,
  ageOf,
  assembleBirthdate,
  isValidPHPhone,
  trustScore,
  explainTrustScore,
  distanceBetweenTowns,
  distanceToGig,
  hasScheduleConflict,
  scoreSmartMatch,
  formatRating,
  generateCheckInCode,
  matchGigiGigs,
  inferNotificationTarget,
  PAYOUT_METHODS,
  normalizePayoutMethod,
  isPayoutConfigured,
  computePayoutSummary,
  POND_REWARDS,
  computePondRewards,
  computePassportRank,
  hasAllConsentDocs,
  isMinorConsentVerified,
  isStudentEligibleToApply,
  classifyAccountAge,
  checkMinorGigSafety,
  analyzeMinorSafetyText,
  GIG_REWARDS,
  computeGigRewards,
  formatCashOutRef,
  parseFeeSettlementNote,
  computeAdminRevenueSummary,
  detectTrollOrFakeGig,
  computeEmployerRiskProfile,
  computePlatformUnitEconomics,
  CHAT_EDIT_WINDOW_MS,
  CHAT_REACTION_EMOJIS,
  canModifyChatMessage,
  toggleReactionMap,
  maskPayoutAccount,
  formatClockLabel,
  formatDateChipLabel,
  SITE_SUBSCRIPTION_REMOVED,
  checkFairUsageQuota,
  PROHIBITED_JOB_CATEGORIES,
  checkProhibitedCategory,
  isGigExpired,
  validateGigPostingInput,
  canEditGigCommercialTerms,
  computeSlotAvailability,
  validateCheckInWindow,
  canEmployerMarkCompleted,
  computeInvoiceBillingSummary,
  computeLoginThrottle,
  hasCrossRoleConflict,
  validatePassportStamps,
  formatTrustDisplay,
  DEFAULT_EMAIL_BRANDING,
  normalizeEmailBranding,
  buildAuthEmailTemplates,
  buildBrandedNotificationEmailHtml,
  computeVerificationProgress,
  DEFAULT_ALERT_PREFS,
  normalizeAlertPrefs,
  doesGigMatchAlertPrefs,
  buildGigBroadcastMessage,
  buildGatewayPaymentSummary,
  buildSouthCotabatoPayInsights,
  parseVenuePrivacy,
  buildLocationStorageValue,
  formatPublicLocation,
  checkClassScheduleConflict,
  checkGmailTypo,
  computeEffectiveFeeDue,
  SITE_THEME_PRESETS,
  normalizeSiteTheme,
  computeReadableThemeVars,
  isEmailRateLimitError,
  computeResendCooldown,
  dedupeErrorMessage,
} from "./logic.js";
import { TX } from "./i18n.js";
import { encodeQrMatrix, renderQrSvg } from "./qr.js";
import { getSeoMetaForPath, applySeoToHtml } from "../functions/_seo.js";
import { buildGigiSystemPrompt } from "../functions/api/gigi.js";

test("parseHoursFromText parses Flyer Helper 9AM-12NN as 3 hours", () => {
  assert.equal(parseTimeToken("9AM"), 9 * 60);
  assert.equal(parseTimeToken("12NN"), 12 * 60);
  assert.equal(parseHoursFromText("9AM-12NN"), 3);
  assert.equal(parseHoursFromText("8 AM - 4 PM"), 8);
});

test("computeEffectiveHours & calculatePay fix Flyer Helper mismatch", () => {
  const flyerHelper = {
    h: "9AM-12NN",
    hr: 5,
    r: 100,
    stt: null,
    ett: null,
  };
  assert.equal(computeEffectiveHours(flyerHelper), 3);
  assert.equal(calculatePay(flyerHelper), 300);

  const explicitTimes = {
    h: "9AM-12NN",
    hr: 5,
    r: 120,
    stt: "09:00",
    ett: "13:00",
  };
  assert.equal(computeEffectiveHours(explicitTimes), 4);
  assert.equal(calculatePay(explicitTimes), 480);
});

test("assembleBirthdate & ageOf handle 3-part Month/Day/Year accurately", () => {
  assert.equal(assembleBirthdate(2008, 5, 15), "2008-05-15");
  assert.equal(assembleBirthdate(2008, 2, 30), ""); // invalid calendar date
  const now = new Date("2026-11-27T12:00:00");
  assert.equal(ageOf("2010-11-27", now), 16);
  assert.equal(ageOf("2010-11-28", now), 15);
  assert.equal(ageOf("2012-01-01", now), 14);
});

test("isValidPHPhone validates 11-digit 09XXXXXXXXX numbers", () => {
  assert.equal(isValidPHPhone("09171234567"), true);
  assert.equal(isValidPHPhone("9171234567"), false);
  assert.equal(isValidPHPhone("091712345"), false);
});

test("formatRating prevents ambiguous 1-star pill", () => {
  assert.equal(formatRating(1), "1.0/5");
  assert.equal(formatRating(4.5), "4.5/5");
  assert.equal(formatRating(null), null);
});

test("trustScore & explainTrustScore calculate bounded 0-100 score with breakdown", () => {
  assert.equal(trustScore({ done: 0 }), null);
  assert.equal(trustScore({ done: 3, avg_rating: 5, no_shows: 0 }), 100);
  assert.equal(trustScore({ done: 1, avg_rating: 3, no_shows: 2 }), 16);
  const exp = explainTrustScore({ done: 2, avg_rating: 5, no_shows: 0 });
  assert.equal(exp.score, 98);
  assert.equal(exp.donePts, 8);
});

test("distanceBetweenTowns & distanceToGig compute exact coordinate and fallback town distances", () => {
  assert.equal(distanceBetweenTowns("Koronadal City", "Koronadal City"), 0);
  const km = distanceBetweenTowns("Koronadal City", "Polomolok");
  assert.ok(km > 30 && km < 48);

  const exactGig = { m: "Koronadal City", lat: 6.493, lng: 124.857 };
  const exactKm = distanceToGig("Koronadal City", exactGig);
  assert.ok(exactKm > 0 && exactKm < 4);

  const legacyGig = { m: "Polomolok" };
  assert.equal(distanceToGig("Koronadal City", legacyGig), km);
});

test("hasScheduleConflict detects overlapping time shifts on the same date", () => {
  const existing = [{ id: 1, t: "Booth", d: "2026-11-28", stt: "09:00", ett: "12:00" }];
  assert.ok(hasScheduleConflict({ id: 2, d: "2026-11-28", stt: "11:00", ett: "14:00" }, existing));
  assert.equal(hasScheduleConflict({ id: 2, d: "2026-11-28", stt: "13:00", ett: "16:00" }, existing), null);
});

test("scoreSmartMatch returns compatibility score and human-readable reasons", () => {
  const gig = { id: 1, eid: "e1", t: "Event Booth", c: "Events & Bazaars", m: "Koronadal City", d: "2026-11-28", r: 120, stt: "09:00" };
  const res = scoreSmartMatch(gig, { town: "Koronadal City", category: "Events & Bazaars", minRate: 100 }, { e1: { verified: true } });
  assert.equal(res.score, 99);
  assert.ok(res.reasons.some((r) => r.includes("Koronadal City")));
  assert.ok(res.reasons.some((r) => r.includes("Verified employer")));
});

test("generateCheckInCode is deterministic 4-digit code", () => {
  const c1 = generateCheckInCode(4, "student-abc");
  const c2 = generateCheckInCode(4, "student-abc");
  assert.equal(c1, c2);
  assert.match(c1, /^\d{4}$/);
});

test("matchGigiGigs returns matching gigs by town and keyword", () => {
  const gigs = [
    { id: 1, eid: "e1", t: "Fiesta Booth Assistant", c: "Events & Bazaars", m: "Koronadal City", d: "2026-11-28", r: 120, mode: "physical", x: "Booth setup", q: "" },
    { id: 4, eid: "e1", t: "Flyer Helper", c: "Store Helper", m: "Lake Sebu", d: "2026-11-27", r: 100, mode: "physical", x: "Hand out flyers", q: "" },
  ];
  const empMap = { e1: { name: "Hop & Shop", verified: true } };
  const res = matchGigiGigs("gigs in Lake Sebu", gigs, empMap);
  assert.equal(res[0].id, 4);
});

test("inferNotificationTarget routes SQL trigger notifications accurately", () => {
  const ctx = {
    gigs: [{ id: 1, t: "Fiesta Booth Assistant" }],
    apps: [{ id: 10, gig_id: 1, student_id: "stu-1" }],
    msgs: [],
    role: "student",
  };
  assert.deepEqual(inferNotificationTarget({ body: "Your application for Fiesta Booth Assistant is now Accepted." }, ctx), { type: "app", gigId: 1 });
  assert.deepEqual(inferNotificationTarget({ body: "Payment recorded for Fiesta Booth Assistant. Please confirm you received it." }, ctx), { type: "pay", gigId: 1 });
  assert.deepEqual(inferNotificationTarget({ body: "New message about Fiesta Booth Assistant", link: "chat:1|stu-1" }, ctx), { type: "chat", thread: "1|stu-1" });
});

test("payout channels include GCash, Maya (PayMaya), MariBank, Bank transfer, Cash & computePayoutSummary counts accurately", () => {
  assert.ok(PAYOUT_METHODS.some((m) => m.id === "MariBank"));
  assert.equal(normalizePayoutMethod("PayMaya"), "Maya (PayMaya)");
  assert.equal(normalizePayoutMethod("seabank"), "MariBank");
  assert.equal(isPayoutConfigured({ payout_method: "Cash", payout_number: "" }), true);
  assert.equal(isPayoutConfigured({ payout_method: "MariBank", payout_number: "09171234567" }), true);
  assert.equal(isPayoutConfigured({ payout_method: "GCash", payout_number: "" }), false);

  const gigs = {
    1: { id: 1, r: 100, hr: 4, stt: "08:00", ett: "12:00" }, // P400
    2: { id: 2, r: 90, hr: 4, stt: "08:00", ett: "12:00" },  // P360
    3: { id: 3, r: 80, hr: 3, stt: "09:00", ett: "12:00" },  // P240
    4: { id: 4, r: 100, hr: 2, stt: "13:00", ett: "15:00" }, // P200
  };
  const apps = [
    { id: 10, gig_id: 1, status: "Completed", pay_status: "confirmed", pay_method: "GCash" },
    { id: 11, gig_id: 2, status: "Completed", pay_status: "paid", pay_method: "MariBank" },
    { id: 12, gig_id: 3, status: "Completed", pay_status: null, pay_method: null },
    { id: 13, gig_id: 4, status: "Accepted", pay_status: "unpaid" },
  ];
  const s = computePayoutSummary(apps, gigs);
  assert.equal(s.confirmed, 400);
  assert.equal(s.awaitingConfirm, 360);
  assert.equal(s.unpaid, 240);
  assert.equal(s.pendingTotal, 600);
  assert.equal(s.upcoming, 200);
  assert.equal(s.totalCompleted, 1000);
  assert.equal(s.byMethod.GCash.amount, 400);
  assert.equal(s.byMethod.MariBank.amount, 360);
});

test("computePondRewards & computePassportRank unlock tangible perks and advance rank", () => {
  assert.equal(POND_REWARDS.length, 4);

  const starter = computePondRewards({ best: 0, coins: 0, xp: 0 });
  assert.equal(starter.unlocked.length, 0);
  assert.equal(starter.scamSpotterReady, false);
  assert.equal(starter.next.id, "lily_hopper");

  const mid = computePondRewards({ best: 140, coins: 40, xp: 25, hat: "cap" });
  assert.ok(mid.unlockedIds.includes("lily_hopper"));
  assert.ok(mid.unlockedIds.includes("scam_spotter"));
  assert.equal(mid.scamSpotterReady, true);
  assert.equal(mid.bonusXp, 40);
  assert.equal(mid.equippedHat, "cap");

  const top = computePassportRank(0, 1, { best: 320, coins: 150, xp: 260 });
  assert.equal(top.rank, "Pond Legend 🌟");
  assert.equal(top.rewards.unlocked.length, 4);
  assert.equal(top.rewards.equippedHat, "star");
});

test("isMinorConsentVerified & isStudentEligibleToApply reject minor accounts without submitted 3-doc approval", () => {
  const minorNoDocs = { role: "student", birthdate: "2010-05-01", consent_status: "verified" };
  assert.equal(hasAllConsentDocs(null), false);
  assert.equal(isMinorConsentVerified(minorNoDocs, null), false);
  assert.equal(isStudentEligibleToApply(minorNoDocs, null), false);

  const partialDocs = { status: "approved", revoked: false, id_path: "a", photo_path: "b", signature_path: "" };
  assert.equal(isMinorConsentVerified(minorNoDocs, partialDocs), false);

  const revokedDocs = { status: "approved", revoked: true, id_path: "a", photo_path: "b", signature_path: "c" };
  assert.equal(isMinorConsentVerified(minorNoDocs, revokedDocs), false);

  const unreviewedDocs = { status: "submitted", revoked: false, id_path: "a", photo_path: "b", signature_path: "c" };
  assert.equal(isMinorConsentVerified(minorNoDocs, unreviewedDocs), false);

  const approvedDocs = { status: "approved", revoked: false, id_path: "a", photo_path: "b", signature_path: "c" };
  assert.equal(isMinorConsentVerified(minorNoDocs, approvedDocs), true);
  assert.equal(isStudentEligibleToApply(minorNoDocs, approvedDocs), true);

  const missingDob = { role: "student", birthdate: null, consent_status: "verified" };
  assert.equal(isMinorConsentVerified(missingDob, null), false);

  const adult = { role: "student", birthdate: "2002-01-01", consent_status: "verified" };
  assert.equal(isMinorConsentVerified(adult, null), true);
  assert.equal(isStudentEligibleToApply({ ...adult, suspended: true }, null), false);
});

test("classifyAccountAge & checkMinorGigSafety enforce strict minor vs adult boundaries", () => {
  const minor = { role: "student", birthdate: "2010-05-01" };
  const adult = { role: "student", birthdate: "2001-05-01" };
  const unverified = { role: "student", birthdate: null };

  assert.equal(classifyAccountAge(minor).kind, "minor");
  assert.equal(classifyAccountAge(minor).isMinor, true);
  assert.equal(classifyAccountAge(adult).kind, "adult");
  assert.equal(classifyAccountAge(adult).isAdult, true);
  assert.equal(classifyAccountAge(unverified).kind, "unverified");

  const onlineGig = { mode: "online", stt: "09:00", ett: "12:00", hr: 3, t: "Data Entry" };
  assert.equal(checkMinorGigSafety(onlineGig, minor).allowed, true);
  assert.equal(checkMinorGigSafety(onlineGig, adult).allowed, true);
  const lateOnlineGig = { mode: "online", stt: "19:00", ett: "21:30", hr: 2.5, t: "Night Video Edit" };
  assert.equal(checkMinorGigSafety(lateOnlineGig, minor).allowed, false);

  const lateGig = { mode: "physical", stt: "18:00", ett: "21:30", hr: 3.5, t: "Event Crew" };
  assert.equal(checkMinorGigSafety(lateGig, minor).allowed, false);

  const safeDayGig = { mode: "physical", stt: "09:00", ett: "13:00", hr: 4, t: "Booth Assistant" };
  assert.equal(checkMinorGigSafety(safeDayGig, minor, 2).allowed, true);
  assert.equal(checkMinorGigSafety(safeDayGig, minor, 5).allowed, false);

  assert.equal(analyzeMinorSafetyText("Please send ₱200 registration fee on GCash first").risk, "block");
  assert.equal(analyzeMinorSafetyText("Don't tell your mom, send a selfie tonight").risk, "block");
  assert.equal(analyzeMinorSafetyText("Message me on Telegram 09171234567").risk, "caution");
  assert.equal(analyzeMinorSafetyText("See you at Koronadal City Hall booth at 9 AM!").risk, "safe");
});

test("computeGigRewards tracks completed gig milestones and bonus perks", () => {
  assert.equal(GIG_REWARDS.length, 5);
  const zero = computeGigRewards([], 0);
  assert.equal(zero.unlocked.length, 0);
  assert.equal(zero.next.id, "first_hop");

  const three = computeGigRewards(
    [
      { rating_quality: 5, rating_punctuality: 5, rating_attitude: 5 },
      { rating_quality: 4, rating_punctuality: 4, rating_attitude: 4 },
      { rating_quality: 5, rating_punctuality: 4, rating_attitude: 5 },
    ],
    2
  );
  assert.ok(three.unlockedIds.includes("first_hop"));
  assert.ok(three.unlockedIds.includes("triple_hopper"));
  assert.ok(three.unlockedIds.includes("five_star"));
  assert.ok(three.unlockedIds.includes("scholar_earner"));
  assert.equal(three.unlockedIds.includes("five_pro"), false);
});

test("i18n translations have full key parity across en, fil, ceb, hil", () => {
  const baseSections = Object.keys(TX.en);
  for (const lang of ["fil", "ceb", "hil"]) {
    assert.deepEqual(Object.keys(TX[lang]), baseSections, `Missing top-level sections in ${lang}`);
    for (const sec of baseSections) {
      if (typeof TX.en[sec] === "object") {
        assert.deepEqual(
          Object.keys(TX[lang][sec]),
          Object.keys(TX.en[sec]),
          `Missing keys in ${lang}.${sec}`
        );
      }
    }
  }
});

test("parseFeeSettlementNote & computeAdminRevenueSummary accurately track revenue, GMV, and settlements", () => {
  assert.match(formatCashOutRef(1234), /^CO-\d{4}$/);

  const parsed = parseFeeSettlementNote({
    id: 55,
    name: "Mang Ben Bakery",
    email: "ben@bakery.ph",
    topic: "Platform Fee Settlement",
    status: "New",
    message: "[FEE_SETTLEMENT] emp:emp-1 | gigs:3 | amount:60 | channel:GCash | ref:GC-998811 | note:Paid via Express Send",
    created_at: "2026-12-01T08:00:00Z",
  });
  assert.equal(parsed.empId, "emp-1");
  assert.equal(parsed.gigsCount, 3);
  assert.equal(parsed.amount, 60);
  assert.equal(parsed.channel, "GCash");
  assert.equal(parsed.ref, "GC-998811");
  assert.equal(parseFeeSettlementNote({ topic: "Bug", message: "hello" }), null);

  const rev = computeAdminRevenueSummary(
    [
      { id: 1, gig_id: 10, status: "Completed", fee_paid: true },
      { id: 2, gig_id: 11, status: "Completed", fee_paid: false },
      { id: 3, gig_id: 12, status: "Completed", fee_paid: false },
      { id: 4, gig_id: 13, status: "Accepted", fee_paid: false },
    ],
    [
      { id: 10, eid: "emp-1", r: 100, hr: 4, stt: "08:00", ett: "12:00" }, // 400
      { id: 11, eid: "emp-1", r: 100, hr: 3, stt: "09:00", ett: "12:00" }, // 300
      { id: 12, eid: "emp-2", r: 150, hr: 4, stt: "13:00", ett: "17:00" }, // 600
      { id: 13, eid: "emp-2", r: 100, hr: 4, stt: "08:00", ett: "12:00" }, // ignored (not completed)
    ],
    [
      { id: "emp-1", business_name: "Mang Ben Bakery", municipality: "Surallah", verified: true },
      { id: "emp-2", business_name: "Koronadal Print", municipality: "Koronadal City", verified: true },
    ],
    20
  );

  assert.equal(rev.completedCount, 3);
  assert.equal(rev.collectedCount, 1);
  assert.equal(rev.pendingCount, 2);
  assert.equal(rev.collectedFees, 20);
  assert.equal(rev.pendingFees, 40);
  assert.equal(rev.totalFees, 60);
  assert.equal(rev.totalGmv, 1300);
  assert.equal(rev.collectionRate, 33);
  assert.equal(rev.perEmployer[0].empId, "emp-1"); // both have 20 pending, emp-1 has 700 GMV > 600 GMV
  assert.equal(rev.perEmployer[0].feesPaid, 20);
  assert.equal(rev.perEmployer[0].feesPending, 20);
});

test("detectTrollOrFakeGig blocks scams/duplicates/spam and flags vague or gibberish booth posts", () => {
  const empVerified = { id: "e1", verified: true, verification_path: "doc.jpg" };
  const empUnverified = { id: "e2", verified: false, verification_path: "" };

  const clean = detectTrollOrFakeGig(
    {
      title: "Weekend Bakery Booth Crew",
      description: "Assist customers and pack bread boxes at Koronadal Public Market.",
      mode: "physical",
      location_address: "Koronadal Public Market Stall 14",
      rate: 90,
      work_date: "2026-12-20",
      employer_id: "e1",
    },
    empVerified,
    []
  );
  assert.equal(clean.risk, "safe");
  assert.equal(clean.autoReviewStatus, "approved");

  const scam = detectTrollOrFakeGig(
    {
      title: "Easy Money Encoder",
      description: "Send GCash ₱200 registration fee first to activate your account.",
      mode: "online",
      rate: 150,
      work_date: "2026-12-20",
      employer_id: "e2",
    },
    empUnverified,
    []
  );
  assert.equal(scam.risk, "block");
  assert.equal(scam.autoReviewStatus, "flagged");

  const troll = detectTrollOrFakeGig(
    {
      title: "asdfg qwert booth",
      description: "haha sample test gigggggg at anywhere",
      mode: "physical",
      location_address: "anywhere",
      rate: 5000,
      work_date: "2026-12-20",
      employer_id: "e2",
    },
    empUnverified,
    []
  );
  assert.equal(troll.risk, "flag");
  assert.equal(troll.autoReviewStatus, "flagged");
  assert.ok(troll.reasons.length >= 3);

  const unverifiedFlood = detectTrollOrFakeGig(
    {
      title: "Booth Helper 3",
      description: "Help set up drinks stall for weekend school bazaar.",
      mode: "physical",
      location_address: "Gensan Drive Booth 3",
      rate: 80,
      work_date: "2026-12-22",
      employer_id: "e2",
    },
    empUnverified,
    [
      { id: 1, eid: "e2", t: "Booth 1", d: "2026-12-20", st: "open" },
      { id: 2, eid: "e2", t: "Booth 2", d: "2026-12-21", st: "open" },
    ]
  );
  assert.equal(unverifiedFlood.risk, "block");
});

test("computeEmployerRiskProfile & computePlatformUnitEconomics compute break-even & fee debt", () => {
  const risk = computeEmployerRiskProfile(
    { id: "e1", verified: false },
    [{ id: 1, st: "open", rs: "flagged" }],
    [
      { gig_id: 1, status: "Completed", fee_paid: false },
      { gig_id: 1, status: "Completed", fee_paid: false },
      { gig_id: 1, status: "Completed", fee_paid: false },
      { gig_id: 1, status: "Completed", fee_paid: false },
      { gig_id: 1, status: "Completed", fee_paid: false },
    ],
    [{ gig_id: 1, status: "Open" }],
    20
  );
  assert.equal(risk.unpaidCount, 5);
  assert.equal(risk.pendingFees, 100);
  assert.equal(risk.feeLocked, true);
  assert.equal(risk.riskLevel, "high");

  const econ = computePlatformUnitEconomics({ completedGigsMonth: 1000, feePerGig: 20, fixedMonthlyCostPhp: 1500 });
  assert.equal(econ.grossRevenue, 20000);
  assert.equal(econ.estimatedTax, 600);
  assert.equal(econ.netProfit, 17900);
  assert.equal(econ.breakEvenGigs, 78);
  assert.ok(econ.profitMarginPct >= 85);
});

test("canModifyChatMessage enforces 15-minute integrity lock for Edit & Unsend for Everyone while allowing Remove for You", () => {
  const baseMs = Date.parse("2026-12-06T10:00:00.000Z");
  const msg = { id: 1, sender_id: "u1", body: "Meet at KCC atrium", created_at: new Date(baseMs).toISOString(), deleted_for_all: false };

  const fresh = canModifyChatMessage(msg, "u1", baseMs + 5 * 60 * 1000);
  assert.equal(fresh.canEdit, true);
  assert.equal(fresh.canUnsendAll, true);
  assert.equal(fresh.canHideForMe, true);
  assert.equal(fresh.remainingMins, 10);

  const expired = canModifyChatMessage(msg, "u1", baseMs + CHAT_EDIT_WINDOW_MS + 1000);
  assert.equal(expired.canEdit, false);
  assert.equal(expired.canUnsendAll, false);
  assert.equal(expired.canHideForMe, true);
  assert.match(expired.reason, /15 minutes/);

  const recipient = canModifyChatMessage(msg, "u2", baseMs + 1000);
  assert.equal(recipient.canEdit, false);
  assert.equal(recipient.canUnsendAll, false);
  assert.equal(recipient.canHideForMe, true);

  assert.equal(canModifyChatMessage({ ...msg, deleted_for_all: true }, "u1", baseMs + 1000).canEdit, false);
});

test("toggleReactionMap, maskPayoutAccount, formatClockLabel, and formatDateChipLabel behave accurately", () => {
  assert.ok(CHAT_REACTION_EMOJIS.includes("🐸"));
  const r1 = toggleReactionMap({}, "❤️", "stu-1");
  assert.deepEqual(r1, { "❤️": ["stu-1"] });
  const r2 = toggleReactionMap(r1, "❤️", "emp-1");
  assert.deepEqual(r2, { "❤️": ["stu-1", "emp-1"] });
  const r3 = toggleReactionMap(r2, "❤️", "stu-1");
  assert.deepEqual(r3, { "❤️": ["emp-1"] });

  const masked = maskPayoutAccount("GCash", "09171234567");
  assert.equal(masked, "••••4567");
  assert.equal(/09\d{9}/.test(masked), false);
  assert.equal(maskPayoutAccount("Cash", ""), "Cash (in-person)");

  assert.equal(formatClockLabel("09:05"), "9:05 AM");
  assert.equal(formatClockLabel("14:30"), "2:30 PM");
  assert.match(formatDateChipLabel("2026-12-20"), /Dec 20, 2026/);
});

test("SITE_SUBSCRIPTION_REMOVED, fair usage quotas, gateway summary, and free South Cotabato insights work cleanly", () => {
  assert.equal(SITE_SUBSCRIPTION_REMOVED, true);

  const today = "2026-12-07";
  const fiveApps = Array.from({ length: 5 }, (_, i) => ({ id: i + 1, status: "Pending", created_at: `${today}T08:00:00Z` }));
  const stuWithin = checkFairUsageQuota("student_daily_apply", fiveApps, { todayKey: today });
  assert.equal(stuWithin.limit, 15);
  assert.equal(stuWithin.allowed, true);
  const fifteenApps = Array.from({ length: 15 }, (_, i) => ({ id: i + 1, status: "Pending", created_at: `${today}T08:00:00Z` }));
  assert.equal(checkFairUsageQuota("student_daily_apply", fifteenApps, { todayKey: today }).allowed, false);

  const twoGigs = Array.from({ length: 2 }, (_, i) => ({ id: i + 1, st: "open" }));
  assert.equal(checkFairUsageQuota("employer_open_gigs", twoGigs, { verified: false }).allowed, false);
  assert.equal(checkFairUsageQuota("employer_open_gigs", twoGigs, { verified: true }).allowed, true);

  const feeSum = buildGatewayPaymentSummary("fee_settlement", { gigsCount: 4, feePerGig: 20 });
  assert.equal(feeSum.amountPhp, 80);
  assert.equal(feeSum.supportsPayMongo, true);
  assert.equal(feeSum.refPrefix, "GIGFEE");
  assert.equal(buildGatewayPaymentSummary("subscription", { amountPhp: 50 }).kind, "payout");

  const gigs = [
    { id: 1, st: "open", c: "Events & Ushering", m: "Koronadal City", r: 90, hr: 4 },
    { id: 2, st: "open", c: "Tutoring", m: "Polomolok", r: 120, hr: 5 },
    { id: 3, st: "open", c: "Tutoring", m: "Koronadal City", r: 100, hr: 4 },
  ];
  const apps = [{ id: 10, gig_id: 2, status: "Completed" }];
  const insights = buildSouthCotabatoPayInsights(gigs, apps, { goalPhp: 3000 });
  assert.equal(insights.earnedPhp, 600);
  assert.equal(insights.goalPhp, 3000);
  assert.equal(insights.goalPct, 20);
  assert.equal(insights.avgMarketRate, 103);
  assert.equal(insights.topCategories[0].category, "Tutoring");
  assert.equal(insights.topCategories[0].avgRate, 110);
  assert.equal(insights.topTowns[0].town, "Koronadal City");
});

test("matchGigiGigs ignores casual greeting filler words like hellooo/did/missed", () => {
  const gigs = [
    { id: 1, t: "Booth assistant", c: "Events & Bazaars", m: "Norala", r: 100, x: "Friendly candidate needed to guide guests.", q: "18+ only" },
  ];
  assert.deepEqual(matchGigiGigs("hellooo gigi i missed u did u miss me", gigs, { 1: { verified: true } }), []);
  assert.equal(matchGigiGigs("booth assistant in Norala", gigs, { 1: { verified: true } }).length, 1);
});

test("getSeoMetaForPath & applySeoToHtml render unique titles, canonicals, OpenGraph tags, and SSR headings per route", () => {
  const plans = getSeoMetaForPath("/plans/");
  assert.equal(plans.route, "plans");
  assert.equal(plans.canonical, "https://giglet.site/plans");
  assert.match(plans.title, /Fees & Free Platform Guide/i);
  assert.equal(plans.robots, "index, follow");

  const priv = getSeoMetaForPath("/student");
  assert.equal(priv.robots, "noindex, nofollow");

  const sampleHtml = `<html><head><title>Old</title><meta name="description" content="OldDesc"><meta name="robots" content="index, follow"><link rel="canonical" href="https://giglet.site/"><meta property="og:url" content="https://giglet.site/"><meta property="og:title" content="Old"><meta property="og:description" content="OldDesc"><meta name="twitter:title" content="Old"><meta name="twitter:description" content="OldDesc"></head><body><span id="ssr-kicker">K</span><h1 id="ssr-h1">H1</h1><p id="ssr-desc">P</p></body></html>`;
  const rendered = applySeoToHtml(sampleHtml, "/gigs");
  assert.match(rendered, /<title>Find Student Gigs in South Cotabato – Giglet<\/title>/);
  assert.match(rendered, /<link rel="canonical" href="https:\/\/giglet\.site\/gigs">/);
  assert.match(rendered, /<meta property="og:url" content="https:\/\/giglet\.site\/gigs">/);
  assert.match(rendered, /<h1 id="ssr-h1">Find Verified Student Gigs<\/h1>/);
});

test("buildGigiSystemPrompt enforces South Cotabato spelling, free-forever core, and PayMongo/QR Ph rules", () => {
  const prompt = buildGigiSystemPrompt({ role: "student", town: "Koronadal City", lang: "en" });
  assert.match(prompt, /Always spell "South Cotabato"/);
  assert.match(prompt, /NO subscriptions/i);
  assert.match(prompt, /100% FREE/i);
});

test("flat ₱20 fee policy, private venue masking, class schedule guard, and Gmail typo helper work properly", () => {
  assert.equal(checkGmailTypo("juan@gmail.com"), null);
  assert.equal(checkGmailTypo("usegiglet.ph+admin@gmial.com")?.suggestion, "usegiglet.ph+admin@gmail.com");
  assert.equal(checkGmailTypo("maria@gmal.com")?.hasTypo, true);

  const unpaidApps = [
    { fee_paid: false },
    { fee_paid: false, fee_waived: true },
    { fee_paid: true },
  ];
  const fees = computeEffectiveFeeDue(unpaidApps, null, 20);
  assert.equal(fees.unpaidCount, 1);
  assert.equal(fees.duePhp, 20);
  assert.equal(fees.waivedCount, 1);

  const storedPriv = buildLocationStorageValue("Purok Masagana House 12, Koronadal", true);
  assert.equal(parseVenuePrivacy(storedPriv).isPrivate, true);
  assert.equal(parseVenuePrivacy(storedPriv).address, "Purok Masagana House 12, Koronadal");
  assert.match(formatPublicLocation({ m: "Koronadal City", mode: "physical", loc: storedPriv }, false), /Private address/);
  assert.equal(formatPublicLocation({ m: "Koronadal City", mode: "physical", loc: storedPriv }, true), "Purok Masagana House 12, Koronadal");

  const sched = { enabled: true, days: [1, 2, 3, 4, 5], start: "07:30", end: "15:30" };
  const conflictRes = checkClassScheduleConflict({ d: "2026-12-09", stt: "10:00", ett: "14:00" }, sched);
  assert.equal(conflictRes.conflict, true);
  const afterSchoolRes = checkClassScheduleConflict({ d: "2026-12-09", stt: "16:00", ett: "19:00" }, sched);
  assert.equal(afterSchoolRes.conflict, false);
  const weekendRes = checkClassScheduleConflict({ d: "2026-12-12", stt: "09:00", ett: "15:00" }, sched);
  assert.equal(weekendRes.conflict, false);
});

test("14-category governance protections and formal Giglet email templates enforce all rules", () => {
  assert.ok(PROHIBITED_JOB_CATEGORIES.length >= 6);
  assert.equal(checkProhibitedCategory("Need bartender for beer shot night").prohibited, true);
  assert.equal(checkProhibitedCategory("Hand out flyers and manage booth at KCC").prohibited, false);

  assert.equal(isGigExpired({ st: "open", d: "2026-12-01" }, "2026-12-10"), true);
  assert.equal(isGigExpired({ st: "open", d: "2026-12-20", application_deadline: "2026-12-09" }, "2026-12-10"), true);
  assert.equal(isGigExpired({ st: "open", d: "2026-12-20", application_deadline: "2026-12-19" }, "2026-12-10"), false);

  const badGig = validateGigPostingInput({
    title: "Help",
    description: "helper needed",
    requirements: "",
    mode: "physical",
    location_address: "here",
    work_date: "2026-12-20",
    start_time: "09:00",
    end_time: "13:00",
    rate: 100,
    slots: 2,
    affordability_confirmed: false,
  }, { id: "e1", email_verified: false, verified: true }, [], "2026-12-10");
  assert.equal(badGig.ok, false);
  assert.ok(badGig.errors.length >= 5);

  const goodGig = validateGigPostingInput({
    title: "Hop & Shop Booth Helper",
    description: "Greet booth visitors, hand out promo flyers, organize products, and help pack materials after shift.",
    requirements: "Punctual, friendly communication, clean casual attire",
    mode: "physical",
    location_address: "KCC Mall of Marbel Main Atrium, Koronadal City",
    work_date: "2026-12-20",
    application_deadline: "2026-12-19",
    start_time: "09:00",
    end_time: "13:00",
    rate: 100,
    slots: 2,
    affordability_confirmed: true,
  }, { id: "e1", email_verified: true, verified: true }, [], "2026-12-10");
  assert.equal(goodGig.ok, true);

  const unverifiedBizGig = validateGigPostingInput({
    title: "Hop & Shop Booth Helper",
    description: "Greet booth visitors, hand out promo flyers, organize products, and help pack materials after shift.",
    requirements: "Punctual, friendly communication, clean casual attire",
    mode: "physical",
    location_address: "KCC Mall of Marbel Main Atrium, Koronadal City",
    work_date: "2026-12-20",
    application_deadline: "2026-12-19",
    start_time: "09:00",
    end_time: "13:00",
    rate: 100,
    slots: 2,
    affordability_confirmed: true,
  }, { id: "e1", email_verified: true, verified: false }, [], "2026-12-10");
  assert.equal(unverifiedBizGig.ok, false);
  assert.match(unverifiedBizGig.errors.join(" "), /Business identity verification/i);

  assert.equal(canEditGigCommercialTerms({ id: 5 }, [{ gig_id: 5, status: "Pending" }]).locked, false);
  assert.equal(canEditGigCommercialTerms({ id: 5 }, [{ gig_id: 5, status: "Accepted" }]).locked, true);

  const slotInfo = computeSlotAvailability({ id: 5, n: 2 }, [
    { gig_id: 5, status: "Accepted" },
    { gig_id: 5, status: "Accepted" },
    { gig_id: 5, status: "Waitlisted" },
  ]);
  assert.equal(slotInfo.isFull, true);
  assert.equal(slotInfo.shouldWaitlist, true);
  assert.equal(slotInfo.remainingSlots, 0);

  const earlyCheckIn = validateCheckInWindow(
    { d: "2026-12-20", stt: "09:00", ett: "13:00" },
    { status: "Accepted", checked_in: false },
    new Date(2026, 11, 20, 7, 30, 0)
  );
  assert.equal(earlyCheckIn.ok, false);
  assert.equal(earlyCheckIn.status, "too_early");

  const validCheckIn = validateCheckInWindow(
    { d: "2026-12-20", stt: "09:00", ett: "13:00" },
    { status: "Accepted", checked_in: false },
    new Date(2026, 11, 20, 8, 50, 0)
  );
  assert.equal(validCheckIn.ok, true);

  assert.equal(canEmployerMarkCompleted({ status: "Accepted", checked_in: false }).allowed, false);
  assert.equal(canEmployerMarkCompleted({ status: "Accepted", checked_in: "2026-12-20T09:00:00Z" }).allowed, true);
  assert.equal(canEmployerMarkCompleted({ status: "Accepted", check_in_override_note: "Confirmed arrival in person" }).allowed, true);

  const inv = computeInvoiceBillingSummary(
    [
      { id: 1, gig_id: 10, student_id: "s1", status: "Completed", fee_paid: false },
      { id: 2, gig_id: 10, student_id: "s2", status: "Cancelled", no_show: true },
    ],
    [{ id: 10, eid: "e1", t: "Booth", d: "2026-12-01", r: 100, hr: 4, stt: "09:00", ett: "13:00" }],
    "e1",
    20,
    { todayIso: "2026-12-20", pendingSettlementAppIds: [1] }
  );
  assert.equal(inv.completedWorkersCount, 1);
  assert.equal(inv.studentWagesPhp, 400);
  assert.equal(inv.waivedCount, 1);
  assert.equal(inv.lineItems[0].billingStatus, "Verifying");

  const nowMs = Date.now();
  const fails = [nowMs - 1000, nowMs - 2000, nowMs - 3000, nowMs - 4000, nowMs - 5000];
  assert.equal(computeLoginThrottle(fails, nowMs).locked, true);
  assert.equal(computeLoginThrottle(fails.slice(0, 3), nowMs).locked, false);

  assert.equal(hasCrossRoleConflict({ userId: "u1", targetUserId: "u1" }).conflict, true);
  assert.equal(hasCrossRoleConflict({ userId: "u1", email: "a@gmail.com", targetUserId: "u2", existingProfiles: [{ id: "u2", email: "a@gmail.com" }] }).conflict, true);

  const stamps = validatePassportStamps([{ id: 1, gig_id: 10, status: "Completed" }], { 10: { id: 10, t: "Booth", d: "2026-12-20", r: 100, stt: "09:00", ett: "13:00" } });
  assert.equal(stamps.length, 1);
  assert.equal(stamps[0].payPhp, 400);

  assert.equal(formatTrustDisplay({ done: 0 }).isNewcomer, true);
  assert.equal(formatTrustDisplay({ done: 3, avg_rating: 5 }).score, 100);

  const mailTpls = buildAuthEmailTemplates("https://giglet.site");
  assert.match(mailTpls.confirmSignup.subject, /Giglet Official/);
  assert.match(mailTpls.confirmSignup.html, /https:\/\/giglet\.site\/assets\/gigi-logo\.png/);
  assert.match(mailTpls.confirmSignup.html, /\{\{\s*\.ConfirmationURL\s*\}\}/);
  assert.match(mailTpls.resetPassword.html, /\{\{\s*\.Email\s*\}\}/);
  assert.match(mailTpls.emailChange.html, /\{\{\s*\.NewEmail\s*\}\}/);
});

test("SITE_THEME_PRESETS, normalizeSiteTheme, and computeReadableThemeVars support Plus theme studio with readable contrast", () => {
  assert.ok(SITE_THEME_PRESETS.length >= 6);
  assert.equal(normalizeSiteTheme({ presetId: "meadow", custom: false }), null);
  assert.equal(computeReadableThemeVars(null), null);

  const sakura = computeReadableThemeVars({ presetId: "sakura", custom: false });
  assert.equal(sakura["--bg"], "#FFF5F8");
  assert.equal(sakura["--ink"], "#152415");
  assert.equal(sakura["--forest"], "#9D295B");

  const darkCustom = computeReadableThemeVars({
    presetId: "custom",
    custom: true,
    bg: "#101820",
    card: "#182430",
    pale: "#213244",
    forest: "#6EE7B7",
    sun: "#FBBF24",
  });
  assert.equal(darkCustom["--ink"], "#F4F7EF");
  assert.equal(darkCustom["--on"], "#152415");
});

test("encodeQrMatrix and renderQrSvg generate valid ISO/IEC 18004 QR matrices with finder patterns", () => {
  const matrix = encodeQrMatrix("https://giglet.site");
  const size = matrix.length;
  assert.ok(size >= 25 && size <= 33 && (size - 17) % 4 === 0);
  const version = (size - 17) / 4;
  assert.equal(matrix[0].length, size);

  // Verify 7x7 finder outer ring and center 3x3 dark block at top-left, top-right, bottom-left
  const checkFinder = (r0, c0) => {
    for (let dr = 0; dr < 7; dr++) {
      for (let dc = 0; dc < 7; dc++) {
        const expected =
          dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) ? 1 : 0;
        assert.equal(matrix[r0 + dr][c0 + dc], expected, `Finder mismatch at (${r0 + dr},${c0 + dc})`);
      }
    }
  };
  checkFinder(0, 0);
  checkFinder(0, size - 7);
  checkFinder(size - 7, 0);

  // Dark module at (4 * version + 9, 8)
  assert.equal(matrix[4 * version + 9][8], 1);

  const svg = renderQrSvg("https://giglet.site/gigs", { size: 220, quiet: 3 });
  assert.match(svg, /^<svg\s+xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg, /role="img"/);
  assert.match(svg, /<path d="/);
  assert.match(svg, /<\/svg>$/);
});

test("normalizeEmailBranding, buildAuthEmailTemplates & buildBrandedNotificationEmailHtml support full customization & safe sanitization", () => {
  const safeCustom = normalizeEmailBranding({
    senderName: "Giglet Koronadal HQ",
    senderEmail: "verify@giglet.site",
    logoUrl: "javascript:alert(1)",
    primaryColor: "not-a-color",
    accentColor: "#FFD166",
    greeting: "Mabuhay, Gigler!",
    signatureTeam: "Giglet Verification Board",
    templates: {
      confirmSignup: {
        subject: "Custom Verify Subject",
        ctaLabel: "Activate Now",
      },
    },
  });
  assert.equal(safeCustom.senderName, "Giglet Koronadal HQ");
  assert.equal(safeCustom.primaryColor, DEFAULT_EMAIL_BRANDING.primaryColor);
  assert.equal(safeCustom.accentColor, "#FFD166");
  assert.match(safeCustom.logoUrl, /^https:\/\/giglet\.site\/assets\/gigi-logo\.png$/);

  const customized = buildAuthEmailTemplates("https://giglet.site", {
    senderName: "Giglet Official Desk",
    logoUrl: "https://giglet.site/icon-512.png",
    primaryColor: "#143D23",
    greeting: "Dear Student Partner,",
    signatureTeam: "Giglet Compliance Desk",
    templates: {
      confirmSignup: {
        subject: "Activate Your Giglet Official Profile",
        ctaLabel: "Confirm Official Email",
      },
    },
  });
  assert.equal(DEFAULT_EMAIL_BRANDING.layoutStyle, "lilypad");
  assert.match(customized.confirmSignup.html, /#FDF8D8/);
  assert.match(customized.confirmSignup.html, /border-radius:999px/);
  assert.match(customized.confirmSignup.html, /🛡️/);
  assert.equal(customized.confirmSignup.subject, "Activate Your Giglet Official Profile");
  assert.match(customized.confirmSignup.html, /Giglet Official Desk/);
  assert.match(customized.confirmSignup.html, /https:\/\/giglet\.site\/icon-512\.png/);
  assert.match(customized.confirmSignup.html, /Dear Student Partner,/);
  assert.match(customized.confirmSignup.html, /Giglet Compliance Desk/);
  assert.match(customized.confirmSignup.html, /Confirm Official Email/);
  assert.ok(customized.gigPostedAlert && customized.employerAppAlert);

  const letterhead = buildAuthEmailTemplates("https://giglet.site", { layoutStyle: "letterhead" });
  assert.match(letterhead.confirmSignup.html, /Verified Domain/);

  const notifHtml = buildBrandedNotificationEmailHtml(
    "A new gig in Koronadal City is open!",
    "https://giglet.site",
    { heading: "Instant Alert", ctaUrl: "/gigs" },
    { senderName: "Giglet Official Desk" }
  );
  assert.match(notifHtml, /Giglet Official Desk/);
  assert.match(notifHtml, /A new gig in Koronadal City is open!/);
  assert.match(notifHtml, /https:\/\/giglet\.site\/gigs/);
});

test("computeVerificationProgress computes step-by-step tracker states for Students and Employers", () => {
  const minorPartial = computeVerificationProgress(
    { role: "student", birthdate: "2010-05-01", consent_status: "pending" },
    { email: "stu@gmail.com", email_confirmed_at: null }
  );
  assert.equal(minorPartial.role, "student");
  assert.equal(minorPartial.canTransact, false);
  assert.equal(minorPartial.completedCount, 1);
  assert.equal(minorPartial.totalCount, 5);
  assert.equal(minorPartial.steps.find((s) => s.id === "email").state, "action");
  assert.equal(minorPartial.steps.find((s) => s.id === "age").state, "verified");

  const adultReady = computeVerificationProgress(
    {
      role: "student",
      birthdate: "2002-01-01",
      verified: true,
      app_state: { phone_verified_at: "2026-10-01T00:00:00Z" },
    },
    { email: "adult@gmail.com", email_confirmed_at: "2026-10-01T00:00:00Z" }
  );
  assert.equal(adultReady.canTransact, true);
  assert.equal(adultReady.percent, 100);
  assert.equal(adultReady.isFullyVerified, true);

  const empPending = computeVerificationProgress(
    {
      role: "employer",
      business_name: "KCC Booth Co.",
      municipality: "Koronadal City",
      phone: "09171234567",
      verification_path: "uid/permit.pdf",
      verified: false,
    },
    { email: "hr@biz.ph", email_confirmed_at: "2026-10-01T00:00:00Z" }
  );
  assert.equal(empPending.role, "employer");
  assert.equal(empPending.canTransact, false);
  assert.equal(empPending.percent, 75);
  assert.equal(empPending.steps.find((s) => s.id === "admin_approval").state, "pending");
});

test("Instant Gig Alerts matching, Two-Way Broadcast messaging, and deep link routing", () => {
  const prefs = normalizeAlertPrefs({ towns: ["Koronadal City"], categories: ["Events & Bazaars"], minRate: 90, push: true });
  const goodGig = {
    id: 42,
    eid: "emp-1",
    t: "Mall Booth Assistant",
    c: "Events & Bazaars",
    m: "Koronadal City",
    mode: "physical",
    d: "2027-05-10",
    stt: "09:00",
    ett: "12:00",
    r: 100,
    st: "open",
    rs: "approved",
  };
  const lateMinorGig = { ...goodGig, id: 43, stt: "18:00", ett: "21:30" };
  const wrongTownGig = { ...goodGig, id: 44, m: "Tupi" };
  const minorStu = { id: "stu-1", role: "student", birthdate: "2010-01-01" };

  assert.equal(doesGigMatchAlertPrefs(goodGig, prefs, minorStu, { todayIso: "2026-12-09" }), true);
  assert.equal(doesGigMatchAlertPrefs(lateMinorGig, prefs, minorStu, { todayIso: "2026-12-09" }), false);
  assert.equal(doesGigMatchAlertPrefs(wrongTownGig, prefs, minorStu, { todayIso: "2026-12-09" }), false);

  const bcast = buildGigBroadcastMessage(goodGig, "Happy Tea Cafe", "Free lunch provided");
  assert.match(bcast.studentAlert, /Mall Booth Assistant/);
  assert.match(bcast.studentAlert, /Happy Tea Cafe/);
  assert.match(bcast.employerReceipt, /matching students have been alerted/i);

  assert.deepEqual(inferNotificationTarget({ link: "verify", body: "Verify your business doc" }), { type: "verify" });
  assert.deepEqual(inferNotificationTarget({ link: "alerts", body: "Employers informed" }), { type: "alerts" });
  assert.deepEqual(inferNotificationTarget({ link: "gig:99", body: "New gig" }, { gigs: [{ id: 99 }] }), { type: "gig", id: 99 });
});

test("isEmailRateLimitError, computeResendCooldown, and dedupeErrorMessage handle Supabase 429 & duplicate messages", () => {
  assert.equal(isEmailRateLimitError({ status: 429, message: "email rate limit exceeded" }), true);
  assert.equal(isEmailRateLimitError({ code: "over_email_send_rate_limit" }), true);
  assert.equal(isEmailRateLimitError({ message: "429: email rate limit exceeded" }), true);
  assert.equal(isEmailRateLimitError({ message: "Invalid login credentials" }), false);

  const blocked = computeResendCooldown(100000, 120000, 65000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remainingSec, 45);
  const ready = computeResendCooldown(100000, 170000, 65000);
  assert.equal(ready.allowed, true);
  assert.equal(ready.remainingSec, 0);

  assert.equal(dedupeErrorMessage("Email not confirmed, Email not confirmed"), "Email not confirmed");
  assert.equal(dedupeErrorMessage("Invalid password, try again"), "Invalid password, try again");
});



