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
  buildPublicLocationValue,
  sanitizePublicContactMessage,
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
  SCHEDULING_MODES,
  normalizeSchedulingMode,
  getGigSchedulingMode,
  getGigStaffingSettings,
  getGigBoundsMinutes,
  parseAppTimeWindow,
  computeApplicationHours,
  calculateApplicationPay,
  estimateGigCostBreakdown,
  buildShiftCoverageTimeline,
  sanitizeCoverageForPublic,
  buildCoverageTimelineFromPublicRows,
  findStudentOverlaps,
  validateStudentShiftSelection,
  evaluateApplicantCoverageFit,
  validateTotalWorkerLimitIncrease,
  canAcceptPartialCoverage,
  canMarkGigFullyStaffed,
  validateScheduleModificationRequest,
  filterAndSortGigs,
  hydrateGigStaffingForCalc,
  verifyPayMongoCheckoutSessionResult,
  isSafeSvgBase64Payload,
  PHYSICAL_TRAVEL_BUFFER_MIN,
  PERK_PRESETS,
  parsePerksValue,
  composePerksValue,
  summarizeGigStaffing,
  isApplicationExpired,
  flagUnconfirmedCompletions,
  computePinAttemptThrottle,
  computeDispatchItems,
  hasOverdueUnconfirmedShifts,
  evaluateGigRemovalAction,
  evaluateCheckOutTiming,
  checkGigFitsStudentSchedule,
  evaluateWithdrawalNotice,
  evaluateMinorBreakNeed,
  shouldSuppressSelfNotification,
  AGE_POLICIES,
  normalizeGigAgePolicy,
  getGigAgePolicy,
  isNightOrAdultShift,
  filterEmployerGigsByShiftCategory,
  calculateEscrowQuote,
  canFundEscrow,
  summarizeEmployerEscrow,
  computeEmployerFeeSamples,
  getGroupedThemePresets,
  isThemeDark,
  normalizePhMobileE164,
  parseMailFrom,
  buildStudentTransactionHistory,
  buildEmployerAnalyticsSeries,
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

test("payout channels include GCash, Maya (PayMaya), MariBank, Cash (excluding Bank transfer) & computePayoutSummary counts accurately", () => {
  assert.ok(PAYOUT_METHODS.some((m) => m.id === "MariBank"));
  assert.equal(PAYOUT_METHODS.some((m) => /bank transfer/i.test(m.id)), false);
  assert.equal(normalizePayoutMethod("Bank transfer"), "");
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

test("Smart Shift Coverage tracks partial split-shift intervals, pending vs accepted, and strips PII", () => {
  // User scenario: 10 AM - 5 PM needing 2 workers
  // Student 1: 12 PM - 3 PM; Student 2: 10 AM - 12:30 PM; Student 3 (Pending): 10 AM - 5 PM
  const gig = {
    id: 500,
    eid: "emp-1",
    t: "Event Booth Crew",
    d: "2026-12-28",
    stt: "10:00",
    ett: "17:00",
    hr: 7,
    r: 100,
    n: 2,
    scheduling_mode: "flexible",
  };
  const apps = [
    { id: 1, gig_id: 500, student_id: "stu-secret-1", status: "Accepted", avail_start: "12:00", avail_end: "15:00", assigned_start: "12:00", assigned_end: "15:00", availability: "Dec 28, 12:00 PM - 3:00 PM" },
    { id: 2, gig_id: 500, student_id: "stu-secret-2", status: "Accepted", avail_start: "10:00", avail_end: "12:30", assigned_start: "10:00", assigned_end: "12:30", availability: "Dec 28, 10:00 AM - 12:30 PM" },
    { id: 3, gig_id: 500, student_id: "stu-secret-3", status: "Pending", avail_start: "10:00", avail_end: "17:00" },
  ];

  assert.equal(SCHEDULING_MODES.flexible.id, "flexible");
  assert.equal(getGigSchedulingMode(gig), "flexible");
  assert.equal(normalizeSchedulingMode("FULL"), "full");
  assert.equal(getGigBoundsMinutes(gig).hours, 7);

  const tl = buildShiftCoverageTimeline(gig, apps);
  assert.equal(tl.totalIntervals, 14); // 7 hours * 2 thirty-min intervals
  assert.equal(tl.totalWorkerHoursRequired, 14); // 7h * 2 workers
  assert.equal(tl.isFullyStaffed, false);

  // 12:00 - 12:30 is covered by both Student 1 and Student 2 (2/2 full)
  const overlapIv = tl.intervals.find((iv) => iv.startTime === "12:00" && iv.endTime === "12:30");
  assert.equal(overlapIv.acceptedCount, 2);
  assert.equal(overlapIv.remainingPositions, 0);
  assert.equal(overlapIv.status, "full");
  assert.equal(overlapIv.pendingCount, 1);

  // 15:00 - 17:00 has 0 accepted workers (still needs 2)
  const lateIv = tl.intervals.find((iv) => iv.startTime === "15:00");
  assert.equal(lateIv.acceptedCount, 0);
  assert.equal(lateIv.remainingPositions, 2);
  assert.equal(lateIv.status, "open");
  assert.equal(lateIv.pendingCount, 1);

  // Privacy: sanitizeCoverageForPublic must contain zero student IDs or personal notes
  const pub = sanitizeCoverageForPublic(tl);
  const pubJson = JSON.stringify(pub);
  assert.equal(pubJson.includes("stu-secret"), false);
  assert.equal(pub.understaffedGaps.length >= 3, true);

  // Rebuilding from public RPC aggregate rows produces matching staffing state
  const rebuilt = buildCoverageTimelineFromPublicRows(
    gig,
    pub.intervals.map((iv) => ({
      interval_start: iv.startTime,
      interval_end: iv.endTime,
      required_staff: iv.requiredStaff,
      accepted_count: iv.acceptedCount,
      pending_count: iv.pendingCount,
    }))
  );
  assert.equal(rebuilt.isFullyStaffed, false);
  assert.equal(rebuilt.coveragePct, tl.coveragePct);
  assert.equal(rebuilt.intervals.find((iv) => iv.startTime === "12:00").remainingPositions, 0);
});

test("Student shift selection enforces Full-Shift vs Flexible bounds, blocks overbooking, and hard-blocks confirmed overlaps", () => {
  const flexGig = { id: 601, t: "Bazaar Crew", d: "2026-12-29", stt: "10:00", ett: "17:00", hr: 7, r: 90, n: 2, simultaneous_staff: 2, total_worker_limit: 5, scheduling_mode: "flexible" };
  const fullGig = { id: 602, t: "Full Day Cashier", d: "2026-12-29", stt: "09:00", ett: "13:00", hr: 4, r: 100, n: 1, scheduling_mode: "full" };

  // Full-Shift rejects partial window
  const partialFull = validateStudentShiftSelection(fullGig, { startTime: "09:00", endTime: "12:00" });
  assert.equal(partialFull.ok, false);
  assert.match(partialFull.errors[0], /Full-Shift/);

  // Flexible rejects times outside employer bounds
  const outOfBounds = validateStudentShiftSelection(flexGig, { startTime: "08:00", endTime: "12:00" });
  assert.equal(outOfBounds.ok, false);

  // Flexible rejects selection touching already-full 12:00-12:30 interval while open gaps exist
  const existingApps = [
    { id: 1, gig_id: 601, student_id: "s1", status: "Accepted", assigned_start: "12:00", assigned_end: "15:00" },
    { id: 2, gig_id: 601, student_id: "s2", status: "Accepted", assigned_start: "10:00", assigned_end: "12:30" },
  ];
  const badOverlapSelect = validateStudentShiftSelection(flexGig, { startTime: "10:00", endTime: "13:00" }, { gigApps: existingApps });
  assert.equal(badOverlapSelect.ok, false);
  assert.match(badOverlapSelect.errors[0], /already filled|already fully staffed/i);

  // Open complementary slot 15:00 - 17:00 succeeds, unless student has overlapping Accepted shift elsewhere
  const goodGap = validateStudentShiftSelection(flexGig, { startTime: "15:00", endTime: "17:00" }, { gigApps: existingApps });
  assert.equal(goodGap.ok, true);
  assert.equal(goodGap.selectedHours, 2);
  assert.equal(goodGap.estimatedPay, 180);

  const otherConfirmed = [{ id: 99, gig_id: 603, student_id: "me", status: "Accepted", assigned_start: "14:00", assigned_end: "16:00" }];
  const otherGigs = { 603: { id: 603, t: "Afternoon Tutoring", d: "2026-12-29", stt: "14:00", ett: "16:00" } };
  const clash = validateStudentShiftSelection(
    flexGig,
    { startTime: "15:00", endTime: "17:00" },
    { gigApps: existingApps, studentApps: otherConfirmed, gigLookup: otherGigs }
  );
  assert.equal(clash.ok, false);
  assert.match(clash.errors[0], /Schedule conflict/i);
  assert.ok(findStudentOverlaps("2026-12-29", "15:00", "17:00", otherConfirmed, otherGigs).confirmedOverlap);
});

test("Employer staffing validation blocks premature Filled status, validates complementary applicants, and gates modifications", () => {
  const gig = { id: 700, t: "Mall Expo", d: "2026-12-30", stt: "10:00", ett: "17:00", hr: 7, r: 80, n: 2, simultaneous_staff: 2, total_worker_limit: 5, scheduling_mode: "flexible" };
  const partialApps = [
    { id: 1, gig_id: 700, student_id: "s1", status: "Accepted", assigned_start: "12:00", assigned_end: "15:00" },
    { id: 2, gig_id: 700, student_id: "s2", status: "Accepted", assigned_start: "10:00", assigned_end: "12:30" },
  ];
  assert.equal(canMarkGigFullyStaffed(gig, partialApps).allowed, false);

  // Complementary applicants fill remaining gaps: s3 covers 10-12 & 12:30-17 -> test continuous complementary slots
  const compA = { id: 3, gig_id: 700, student_id: "s3", status: "Pending", avail_start: "12:30", avail_end: "17:00" };
  const fitComp = evaluateApplicantCoverageFit(compA, gig, partialApps);
  assert.equal(fitComp.canAccept, true);
  assert.equal(fitComp.isComplementary, true);
  assert.equal(fitComp.fillsGapHours, 4.5);

  // Applicant overlapping full 12:00-12:30 cannot be accepted
  const overComp = { id: 4, gig_id: 700, student_id: "s4", status: "Pending", avail_start: "11:00", avail_end: "14:00" };
  assert.equal(evaluateApplicantCoverageFit(overComp, gig, partialApps).canAccept, false);

  // Complete coverage with 4 complementary workers covering 2 slots across 10:00-17:00
  const fullApps = [
    ...partialApps, // s1: 12-15, s2: 10-12:30
    { id: 3, gig_id: 700, student_id: "s3", status: "Accepted", assigned_start: "10:00", assigned_end: "12:00" },
    { id: 4, gig_id: 700, student_id: "s4", status: "Accepted", assigned_start: "12:30", assigned_end: "17:00" },
    { id: 5, gig_id: 700, student_id: "s5", status: "Accepted", assigned_start: "15:00", assigned_end: "17:00" },
  ];
  assert.equal(canMarkGigFullyStaffed(gig, fullApps).allowed, true);

  // Schedule modification validation
  const modDenied = validateScheduleModificationRequest(fullApps[0], gig, "12:00", "16:00", { checkCapacity: true, gigApps: fullApps });
  assert.equal(modDenied.ok, false); // 15:00-16:00 already has 2/2 workers (s4 & s5)

  const modApproved = validateScheduleModificationRequest(partialApps[0], gig, "13:00", "16:00", { checkCapacity: true, gigApps: partialApps });
  assert.equal(modApproved.ok, true);
  assert.equal(modApproved.requiresEmployerApproval, true);
  assert.equal(modApproved.hours, 3);
});

test("Pro-rated worker payouts and ₱20 per completed worker-gig fee follow completion & cancellation policies", () => {
  const gig = { id: 800, eid: "emp-1", t: "Trade Fair", d: "2026-12-01", stt: "10:00", ett: "17:00", hr: 7, r: 100, n: 2, scheduling_mode: "flexible" };
  const apps = [
    { id: 1, gig_id: 800, student_id: "s1", status: "Completed", assigned_start: "12:00", assigned_end: "15:00", pay_status: "confirmed", fee_paid: true }, // 3h -> ₱300
    { id: 2, gig_id: 800, student_id: "s2", status: "Completed", assigned_start: "10:00", assigned_end: "12:30", actual_hours: 2.5, pay_status: "unpaid", fee_paid: false }, // 2.5h -> ₱250
    { id: 3, gig_id: 800, student_id: "s3", status: "Cancelled", no_show: true, assigned_start: "15:00", assigned_end: "17:00" }, // ₱0 fee
  ];

  assert.equal(computeApplicationHours(apps[0], gig), 3);
  assert.equal(calculateApplicationPay(apps[0], gig), 300);
  assert.equal(calculateApplicationPay(apps[1], gig), 250);

  const payout = computePayoutSummary(apps, { 800: gig });
  assert.equal(payout.confirmed, 300);
  assert.equal(payout.unpaid, 250);
  assert.equal(payout.totalCompleted, 550);

  const inv = computeInvoiceBillingSummary(apps, [gig], "emp-1", 20, { todayIso: "2026-12-20" });
  assert.equal(inv.completedWorkersCount, 2); // 2 completed worker-gigs, not 1 per posting
  assert.equal(inv.paidFeesPhp, 20);
  assert.equal(inv.dueFeesPhp, 20);
  assert.equal(inv.waivedCount, 1); // cancelled/no-show = ₱0
  assert.equal(inv.studentWagesPhp, 550);

  // Posting input includes scheduling_mode and capacitySummary
  const postCheck = validateGigPostingInput(
    {
      title: "Weekend Trade Fair",
      description: "Assist booth visitors, restock brochures, and handle queue counter.",
      requirements: "Punctual and polite",
      mode: "physical",
      location_address: "KCC Mall Atrium, Koronadal City",
      work_date: "2026-12-30",
      start_time: "10:00",
      end_time: "17:00",
      rate: 100,
      slots: 2,
      scheduling_mode: "flexible",
      affordability_confirmed: true,
    },
    { id: "emp-1", email_verified: true, verified: true },
    [],
    "2026-12-20"
  );
  assert.equal(postCheck.ok, true);
  assert.equal(postCheck.schedulingMode, "flexible");
  assert.equal(postCheck.capacitySummary.totalWorkerHours, 14);
});

test("Total Worker Limit vs Simultaneous Staffing blocks over-hiring, flags uncovered feasibility gaps, requires explicit approval to increase, and bills ₱20 per unique completed worker", () => {
  // Independent validation on posting: total_worker_limit < simultaneous_staff is rejected
  const invalidPost = validateGigPostingInput(
    {
      title: "Event Booth Helpers",
      description: "Assist booth visitors, manage pamphlets, and log customer signups.",
      requirements: "Punctual and polite",
      mode: "physical",
      location_address: "KCC Mall Atrium, Koronadal City",
      work_date: "2026-12-30",
      start_time: "10:00",
      end_time: "17:00",
      rate: 100,
      simultaneous_staff: 3,
      total_worker_limit: 2,
      scheduling_mode: "flexible",
      affordability_confirmed: true,
    },
    { id: "emp-1", email_verified: true, verified: true },
    [],
    "2026-12-20"
  );
  assert.equal(invalidPost.ok, false);
  assert.match(invalidPost.errors[0], /Total Worker Limit/i);

  // Scenario: Total Worker Limit = 2, Simultaneous Staff = 2, split-shift 10 AM - 5 PM
  const cappedGig = {
    id: 901,
    t: "Split-Shift Kiosk",
    d: "2026-12-30",
    stt: "10:00",
    ett: "17:00",
    hr: 7,
    r: 100,
    simultaneous_staff: 2,
    total_worker_limit: 2,
    scheduling_mode: "flexible",
  };
  const twoApps = [
    { id: 1, gig_id: 901, student_id: "s1", status: "Accepted", assigned_start: "12:00", assigned_end: "15:00" },
    { id: 2, gig_id: 901, student_id: "s2", status: "Accepted", assigned_start: "10:00", assigned_end: "12:30" },
  ];
  const tlCapped = buildShiftCoverageTimeline(cappedGig, twoApps);
  assert.equal(tlCapped.totalWorkerLimit, 2);
  assert.equal(tlCapped.simultaneousStaff, 2);
  assert.equal(tlCapped.uniqueAcceptedCount, 2);
  assert.equal(tlCapped.remainingWorkerSlots, 0);
  assert.equal(tlCapped.totalWorkerLimitReached, true);
  assert.equal(tlCapped.canCoverRemainingWithLimit, false);
  assert.match(tlCapped.cannotCoverReason, /Total Worker Limit reached \(2\/2/i);
  assert.equal(tlCapped.currentCommittedFeePhp, 40); // 2 workers = ₱40
  assert.equal(tlCapped.estimatedMaxFeePhp, 40);

  // 3rd unique applicant is blocked from being accepted (never auto-recruits or exceeds limit)
  const thirdApp = { id: 3, gig_id: 901, student_id: "s3", status: "Pending", avail_start: "15:00", avail_end: "17:00" };
  const fit3 = evaluateApplicantCoverageFit(thirdApp, cappedGig, twoApps);
  assert.equal(fit3.canAccept, false);
  assert.equal(fit3.exceedsWorkerLimit, true);
  assert.match(fit3.blockReason, /Total Worker Limit reached/i);

  // Explicit employer approval required to increase Total Worker Limit from 2 -> 3
  const silentInc = validateTotalWorkerLimitIncrease(cappedGig, 3, twoApps, false);
  assert.equal(silentInc.ok, false);
  assert.equal(silentInc.requiresExplicitApproval, true);

  const reduceBelowAccepted = validateTotalWorkerLimitIncrease(cappedGig, 1, twoApps, true);
  assert.equal(reduceBelowAccepted.ok, false);

  const approvedInc = validateTotalWorkerLimitIncrease(cappedGig, 3, twoApps, true);
  assert.equal(approvedInc.ok, true);
  assert.equal(approvedInc.newLimit, 3);
  assert.equal(approvedInc.newMaxFeePhp, 60); // 3 workers = ₱60

  // After increasing limit to 3, 3rd applicant can be accepted and fee scales strictly per unique worker (₱60), not hours/intervals
  const expandedGig = { ...cappedGig, total_worker_limit: 3 };
  assert.equal(evaluateApplicantCoverageFit(thirdApp, expandedGig, twoApps).canAccept, true);
  const threeApps = [...twoApps, { ...thirdApp, status: "Accepted", assigned_start: "15:00", assigned_end: "17:00" }];
  const tlThree = buildShiftCoverageTimeline(expandedGig, threeApps);
  assert.equal(tlThree.uniqueAcceptedCount, 3);
  assert.equal(tlThree.currentCommittedFeePhp, 60);

  // Fee breakdown is always ₱20 * completed workers regardless of hours (e.g. 2h vs 8h)
  const shortFee = estimateGigCostBreakdown({ rate: 100, hours: 2, simultaneousStaff: 2, totalWorkerLimit: 3, expectedWorkers: 3 });
  const longFee = estimateGigCostBreakdown({ rate: 100, hours: 8, simultaneousStaff: 2, totalWorkerLimit: 3, expectedWorkers: 3 });
  assert.equal(shortFee.estimatedServiceFeePhp, 60);
  assert.equal(longFee.estimatedServiceFeePhp, 60);
  assert.equal(longFee.maxPlatformFee, 60);

  // Partial coverage acceptance closes hiring cleanly without forcing full staffing
  const partialCheck = canAcceptPartialCoverage(cappedGig, twoApps);
  assert.equal(partialCheck.allowed, true);
  assert.equal(partialCheck.estimatedServiceFeePhp, 40);
  const closedPartialGig = { ...cappedGig, partial_coverage_accepted: true, status: "closed" };
  const stuApplyClosed = validateStudentShiftSelection(closedPartialGig, { startTime: "15:00", endTime: "17:00" }, { gigApps: twoApps });
  assert.equal(stuApplyClosed.ok, false);
  assert.match(stuApplyClosed.errors[0], /partial coverage/i);

  // Commercial terms lock includes simultaneous_staff and total_worker_limit
  const lock = canEditGigCommercialTerms(cappedGig, twoApps);
  assert.equal(lock.locked, true);
  assert.equal(lock.lockedFields.includes("total_worker_limit"), true);
  assert.equal(lock.lockedFields.includes("simultaneous_staff"), true);
  assert.equal(getGigStaffingSettings(cappedGig).totalWorkerLimit, 2);
});

test("Independent staffing settings: Total Worker Limit never auto-sets Simultaneous Staff in Full-Shift or Flexible-Shift", () => {
  // 1. Omitting simultaneous_staff when total_worker_limit = 2 defaults simultaneousStaff to 1 (never 2)
  const settingsOnlyTwl = getGigStaffingSettings({ total_worker_limit: 2, slots: 2 });
  assert.equal(settingsOnlyTwl.totalWorkerLimit, 2);
  assert.equal(settingsOnlyTwl.simultaneousStaff, 1);

  // 2. Posting with total_worker_limit = 2 and simultaneous_staff = 1 validates independently
  const postSplit = validateGigPostingInput(
    {
      title: "Split Shift Store Assistant",
      description: "Assist walk-in customers, pack orders, and tidy counter displays.",
      requirements: "Punctual and polite",
      mode: "physical",
      location_address: "KCC Mall Atrium, Koronadal City",
      work_date: "2026-12-30",
      start_time: "10:00",
      end_time: "17:00",
      rate: 90,
      simultaneous_staff: 1,
      total_worker_limit: 2,
      scheduling_mode: "flexible",
      affordability_confirmed: true,
    },
    { id: "emp-1", email_verified: true, verified: true },
    [],
    "2026-12-20"
  );
  assert.equal(postSplit.ok, true);
  assert.equal(postSplit.simultaneousStaff, 1);
  assert.equal(postSplit.totalWorkerLimit, 2);
  assert.equal(postSplit.estimatedMaxFeePhp, 40);

  // Posting with total_worker_limit = 2 without simultaneous_staff never sets simultaneousStaff = 2
  const postDefaultSim = validateGigPostingInput(
    {
      title: "Single-Desk Booth Helper",
      description: "Greet visitors, hand out flyers, and assist with booth check-ins.",
      requirements: "Punctual and polite",
      mode: "physical",
      location_address: "KCC Mall Atrium, Koronadal City",
      work_date: "2026-12-30",
      start_time: "10:00",
      end_time: "17:00",
      rate: 90,
      total_worker_limit: 2,
      scheduling_mode: "flexible",
      affordability_confirmed: true,
    },
    { id: "emp-1", email_verified: true, verified: true },
    [],
    "2026-12-20"
  );
  assert.equal(postDefaultSim.ok, true);
  assert.equal(postDefaultSim.totalWorkerLimit, 2);
  assert.equal(postDefaultSim.simultaneousStaff, 1);

  // 3. Split-shift 10am-5pm with 2 total workers and 1 simultaneous worker/interval reaches 100% with complementary shifts
  const splitGig = {
    id: 950,
    t: "Two-Shift Kiosk",
    d: "2026-12-30",
    stt: "10:00",
    ett: "17:00",
    hr: 7,
    r: 90,
    simultaneous_staff: 1,
    total_worker_limit: 2,
    scheduling_mode: "flexible",
  };
  const complementaryTwo = [
    { id: 1, gig_id: 950, student_id: "stu-a", status: "Accepted", assigned_start: "10:00", assigned_end: "13:30" },
    { id: 2, gig_id: 950, student_id: "stu-b", status: "Accepted", assigned_start: "13:30", assigned_end: "17:00" },
  ];
  const tlSplit = buildShiftCoverageTimeline(splitGig, complementaryTwo);
  assert.equal(tlSplit.simultaneousStaff, 1);
  assert.equal(tlSplit.totalWorkerLimit, 2);
  assert.equal(tlSplit.uniqueAcceptedCount, 2);
  assert.equal(tlSplit.isFullyStaffed, true);
  assert.equal(tlSplit.coveragePct, 100);
  assert.equal(tlSplit.intervals.every((iv) => iv.requiredStaff === 1 && iv.acceptedCount === 1), true);
  assert.equal(tlSplit.currentCommittedFeePhp, 40);

  // 4. Full-Shift mode with total_worker_limit = 2 and simultaneous_staff = 1 does NOT force 2 simultaneous workers
  const fullGig = {
    ...splitGig,
    id: 951,
    scheduling_mode: "full",
  };
  const tlFullEmpty = buildShiftCoverageTimeline(fullGig, []);
  assert.equal(tlFullEmpty.simultaneousStaff, 1);
  assert.equal(tlFullEmpty.totalWorkerLimit, 2);
  assert.equal(tlFullEmpty.intervals.every((iv) => iv.requiredStaff === 1 && iv.remainingPositions === 1), true);
  const tlFullOne = buildShiftCoverageTimeline(fullGig, [
    { id: 10, gig_id: 951, student_id: "stu-a", status: "Accepted", assigned_start: "10:00", assigned_end: "17:00" },
  ]);
  assert.equal(tlFullOne.isFullyStaffed, true);
  assert.equal(tlFullOne.coveragePct, 100);
  assert.equal(tlFullOne.currentCommittedFeePhp, 20);
});

test("verifyPayMongoCheckoutSessionResult rejects foreign sessions, wrong kind, and underpayments while validating legitimate sessions", () => {
  const validFeeAttrs = {
    status: "active",
    reference_number: "GIGFEE-EMP1-1234",
    payment_intent: { attributes: { status: "succeeded", amount: 4000 } },
    payments: [{ attributes: { status: "paid", amount: 4000 } }],
    metadata: { uid: "emp-1", kind: "fee_settlement", gigsCount: "2", expectedAmountPhp: "40", ref: "GIGFEE-EMP1-1234" },
  };
  const okFee = verifyPayMongoCheckoutSessionResult(validFeeAttrs, "emp-1", "fee_settlement");
  assert.equal(okFee.ok, true);
  assert.equal(okFee.paid, true);
  assert.equal(okFee.kind, "fee_settlement");
  assert.equal(okFee.gigsCount, 2);
  assert.equal(okFee.amountPhp, 40);

  // Ownership spoof / missing uid
  const foreign = verifyPayMongoCheckoutSessionResult(validFeeAttrs, "emp-attacker", "fee_settlement");
  assert.equal(foreign.ok, false);
  assert.equal(foreign.status, 403);

  const missingUid = verifyPayMongoCheckoutSessionResult({ ...validFeeAttrs, metadata: { kind: "fee_settlement" } }, "emp-1", "fee_settlement");
  assert.equal(missingUid.ok, false);
  assert.equal(missingUid.status, 403);

  // Cross-kind session replay (using a ₱20 fee_settlement session to spoof a ₱500 payout return)
  const wrongKind = verifyPayMongoCheckoutSessionResult(validFeeAttrs, "emp-1", "payout");
  assert.equal(wrongKind.ok, false);
  assert.equal(wrongKind.status, 400);

  // Underpayment rejected when paid amount centavos < expectedAmountPhp * 100
  const underpaid = verifyPayMongoCheckoutSessionResult(
    {
      ...validFeeAttrs,
      payment_intent: { attributes: { status: "succeeded", amount: 2000 } },
      payments: [{ attributes: { status: "paid", amount: 2000 } }],
    },
    "emp-1",
    "fee_settlement"
  );
  assert.equal(underpaid.ok, false);
  assert.match(underpaid.error, /lower than expected/i);

  // Valid payout session verification returns authoritative appId & amountPhp
  const payoutAttrs = {
    reference_number: "GIGPAY-99-ABCD",
    payment_intent: { attributes: { status: "succeeded", amount: 35000 } },
    metadata: { uid: "emp-1", kind: "payout", appId: "99", expectedAmountPhp: "350" },
  };
  const okPayout = verifyPayMongoCheckoutSessionResult(payoutAttrs, "emp-1", "payout");
  assert.equal(okPayout.ok, true);
  assert.equal(okPayout.paid, true);
  assert.equal(okPayout.appId, 99);
  assert.equal(okPayout.amountPhp, 350);
});

test("isSafeSvgBase64Payload allows safe SVG frog avatars and rejects active script or HTML payloads", () => {
  const safeSvg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" fill="#2A7A2A"/></svg>', "utf8").toString("base64");
  assert.equal(isSafeSvgBase64Payload(`data:image/svg+xml;base64,${safeSvg}`), true);

  const scriptSvg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', "utf8").toString("base64");
  assert.equal(isSafeSvgBase64Payload(`data:image/svg+xml;base64,${scriptSvg}`), false);

  const onloadSvg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="fetch(1)"><circle cx="10" cy="10" r="5"/></svg>', "utf8").toString("base64");
  assert.equal(isSafeSvgBase64Payload(`data:image/svg+xml;base64,${onloadSvg}`), false);

  const foreignObjSvg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><foreignObject><body><iframe src="https://evil.test"></iframe></body></foreignObject></svg>', "utf8").toString("base64");
  assert.equal(isSafeSvgBase64Payload(`data:image/svg+xml;base64,${foreignObjSvg}`), false);

  const rawHtml = Buffer.from('<html><script>alert(1)</script></html>', "utf8").toString("base64");
  assert.equal(isSafeSvgBase64Payload(`data:image/svg+xml;base64,${rawHtml}`), false);
});

test("hydrateGigStaffingForCalc & filterAndSortGigs preserve independent staffing limits and support compType, scheduleWindow, skill, newest, and nearest", () => {
  const hydrated = hydrateGigStaffingForCalc({
    id: 404,
    work_date: "2027-01-15",
    start_time: "10:00",
    end_time: "17:00",
    hours: 7,
    rate: 100,
    slots: 2,
    requirements: "[TWL:2|SIM:1] [SPLIT_SHIFT] Friendly booth helper",
  });
  assert.equal(hydrated.total_worker_limit, 2);
  assert.equal(hydrated.simultaneous_staff, 1);
  assert.equal(hydrated.scheduling_mode, "flexible");

  const gigs = [
    {
      id: 1,
      eid: "e1",
      t: "Canva Poster Designer",
      c: "Creative & Media",
      m: "Polomolok",
      mode: "online",
      ct: "fixed",
      d: "2027-02-01",
      stt: "16:30",
      ett: "19:30",
      hr: 3,
      r: 350,
      sk: ["Canva", "Poster Design"],
      st: "open",
      rs: "approved",
      ca: "2026-12-09T09:00:00Z",
    },
    {
      id: 2,
      eid: "e2",
      t: "Koronadal Morning Booth",
      c: "Events & Bazaars",
      m: "Koronadal City",
      mode: "physical",
      ct: "hourly",
      d: "2027-02-02",
      stt: "08:00",
      ett: "12:00",
      hr: 4,
      r: 100,
      sk: ["Customer Service"],
      st: "open",
      rs: "approved",
      ca: "2026-12-10T09:00:00Z",
    },
    {
      id: 3,
      eid: "e1",
      t: "Tupi Weekend Helper",
      c: "Store Helper",
      m: "Tupi",
      mode: "physical",
      ct: "hourly",
      d: "2027-02-07",
      stt: "09:00",
      ett: "13:00",
      hr: 4,
      r: 95,
      sk: ["Packing"],
      st: "open",
      rs: "approved",
      ca: "2026-12-08T09:00:00Z",
    },
  ];
  const opts = { empMap: { e1: { verified: true }, e2: { verified: true } }, todayIso: "2026-12-10", origin: "Koronadal City" };

  assert.deepEqual(filterAndSortGigs(gigs, { compType: "fixed" }, opts).map((g) => g.id), [1]);
  assert.deepEqual(filterAndSortGigs(gigs, { scheduleWindow: "after_class" }, opts).map((g) => g.id), [1]);
  assert.deepEqual(filterAndSortGigs(gigs, { skill: "canva" }, opts).map((g) => g.id), [1]);
  assert.deepEqual(filterAndSortGigs(gigs, { sort: "newest" }, opts).map((g) => g.id), [2, 1, 3]);
  assert.deepEqual(filterAndSortGigs(gigs, { sort: "nearest" }, opts).map((g) => g.id), [2, 3, 1]);
});

test("PERK_PRESETS, parsePerksValue & composePerksValue support preset checkboxes, dedupe Lunch+Snacks, and keep custom perks", () => {
  assert.ok(Array.isArray(PERK_PRESETS) && PERK_PRESETS.length >= 6);
  const composed = composePerksValue(
    ["Free Lunch", "Free Lunch + Snacks", "Free Snacks / Merienda", "Transport Allowance"],
    "  Free WiFi & Aircon  "
  );
  assert.equal(composed, "Free Lunch + Snacks, Transport Allowance, Free WiFi & Aircon");

  const parsed = parsePerksValue(composed);
  assert.deepEqual(parsed.selected, ["Free Lunch + Snacks", "Transport Allowance"]);
  assert.equal(parsed.custom, "Free WiFi & Aircon");

  assert.deepEqual(parsePerksValue("—"), { selected: [], custom: "" });
});

test("summarizeGigStaffing keeps Requested/Pending/Accepted/Remaining accurate and handles Full-Shift vs Flexible modes", () => {
  const fullGig = {
    id: 701,
    d: "2027-03-10",
    stt: "09:00",
    ett: "13:00",
    hr: 4,
    n: 2,
    twl: 2,
    sim: 2,
    sm: "full",
    st: "open",
  };
  const apps = [
    { id: 1, gig_id: 701, student_id: "s1", status: "Accepted" },
    { id: 2, gig_id: 701, student_id: "s2", status: "Pending" },
    { id: 3, gig_id: 701, student_id: "s3", status: "Pending" },
  ];
  const s1 = summarizeGigStaffing(fullGig, apps);
  assert.equal(s1.positionsRequested, 2);
  assert.equal(s1.acceptedCount, 1);
  assert.equal(s1.pendingCount, 2);
  assert.equal(s1.remainingPositions, 1);
  assert.equal(s1.isClosed, false);
  assert.equal(s1.committedFeePhp, 20);
  assert.equal(s1.maxFeePhp, 40);

  const sFull = summarizeGigStaffing(fullGig, [
    ...apps.slice(0, 1),
    { id: 2, gig_id: 701, student_id: "s2", status: "Accepted" },
    { id: 3, gig_id: 701, student_id: "s3", status: "Pending" },
  ]);
  assert.equal(sFull.acceptedCount, 2);
  assert.equal(sFull.remainingPositions, 0);
  assert.equal(sFull.isClosed, true);

  const flexGig = {
    id: 702,
    d: "2027-03-10",
    stt: "10:00",
    ett: "16:00",
    hr: 6,
    n: 1,
    twl: 2,
    sim: 1,
    sm: "flexible",
    st: "open",
  };
  const flexSum = summarizeGigStaffing(flexGig, [
    { id: 11, gig_id: 702, student_id: "s1", status: "Accepted", avail_start: "10:00", avail_end: "13:00" },
  ]);
  assert.equal(flexSum.acceptedCount, 1);
  assert.equal(flexSum.remainingPositions, 1);
  assert.equal(flexSum.assignedShifts.length, 1);
  assert.equal(flexSum.openWindows.length, 1);
  assert.equal(flexSum.openWindows[0].startTime, "13:00");
  assert.equal(flexSum.openWindows[0].endTime, "16:00");
});

test("30-min physical travel buffer blocks back-to-back physical shifts while allowing online gigs back-to-back", () => {
  assert.equal(PHYSICAL_TRAVEL_BUFFER_MIN, 30);
  const existingGig = { id: 801, t: "Morning Cafe", d: "2027-03-15", stt: "08:00", ett: "12:00", mode: "physical" };
  const studentApps = [{ id: 51, gig_id: 801, student_id: "s1", status: "Accepted", avail_start: "08:00", avail_end: "12:00" }];
  const gigLookup = { 801: existingGig };

  const tooClosePhysical = { id: 802, t: "Afternoon Store", d: "2027-03-15", stt: "12:00", ett: "16:00", mode: "physical", sm: "full", n: 1, twl: 1, sim: 1 };
  const resBlocked = validateStudentShiftSelection(tooClosePhysical, { startTime: "12:00", endTime: "16:00" }, { studentApps, gigLookup, gigApps: [] });
  assert.equal(resBlocked.ok, false);
  assert.match(resBlocked.errors[0], /Travel buffer conflict|30 minutes travel/i);

  const paddedPhysical = { id: 803, t: "Afternoon Store", d: "2027-03-15", stt: "12:30", ett: "16:30", mode: "physical", sm: "full", n: 1, twl: 1, sim: 1 };
  const resAllowed = validateStudentShiftSelection(paddedPhysical, { startTime: "12:30", endTime: "16:30" }, { studentApps, gigLookup, gigApps: [] });
  assert.equal(resAllowed.ok, true);

  const onlineBackToBack = { id: 804, t: "Online Design", d: "2027-03-15", stt: "12:00", ett: "15:00", mode: "online", sm: "full", n: 1, twl: 1, sim: 1 };
  const resOnline = validateStudentShiftSelection(onlineBackToBack, { startTime: "12:00", endTime: "15:00" }, { studentApps, gigLookup, gigApps: [] });
  assert.equal(resOnline.ok, true);
});

test("generateCheckInCode supports unique per-assignment PINs and preserves 2-arg compatibility", () => {
  const legacy = generateCheckInCode(42, "stu-1");
  const sameLegacy = generateCheckInCode(42, "stu-1");
  assert.match(legacy, /^\d{4}$/);
  assert.equal(legacy, sameLegacy);

  const pinA = generateCheckInCode(42, "stu-1", 101);
  const pinB = generateCheckInCode(42, "stu-1", 102);
  assert.match(pinA, /^\d{4}$/);
  assert.match(pinB, /^\d{4}$/);
  assert.notEqual(pinA, pinB);
});

test("canEmployerMarkCompleted blocks early completion >15 min before shift end unless exception note is recorded", () => {
  const gig = { id: 901, d: "2027-03-20", stt: "09:00", ett: "17:00" };
  const app = { id: 1, gig_id: 901, status: "Accepted", checked_in: "2027-03-20T09:00:00", no_show: false };
  const earlyNow = new Date(2027, 2, 20, 14, 0, 0);
  const blocked = canEmployerMarkCompleted(app, gig, earlyNow);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.earlyCompletion, true);

  const nearEndNow = new Date(2027, 2, 20, 16, 50, 0);
  assert.equal(canEmployerMarkCompleted(app, gig, nearEndNow).allowed, true);

  const withNote = { ...app, check_in_override_note: "Employer ended booth early after inventory" };
  assert.equal(canEmployerMarkCompleted(withNote, gig, earlyNow).allowed, true);
});

test("computeInvoiceBillingSummary deduplicates duplicate worker-gig completions and assigns FEE transaction IDs", () => {
  const gigs = [{ id: 100, eid: "emp1", t: "Booth Crew", d: "2027-03-10", stt: "09:00", ett: "13:00", hr: 4, r: 100 }];
  const apps = [
    { id: 10, gig_id: 100, student_id: "stu1", status: "Completed", fee_paid: false },
    { id: 11, gig_id: 100, student_id: "stu1", status: "Completed", fee_paid: false },
    { id: 12, gig_id: 100, student_id: "stu2", status: "Completed", fee_paid: true },
  ];
  const summary = computeInvoiceBillingSummary(apps, gigs, "emp1", 20, { todayIso: "2027-03-12" });
  assert.equal(summary.completedWorkersCount, 2);
  assert.equal(summary.totalFeesPhp, 40);
  assert.equal(summary.dueFeesPhp, 20);
  assert.equal(summary.paidFeesPhp, 20);
  assert.equal(summary.lineItems[0].txnId, "FEE-100-10");
  assert.equal(summary.lineItems[1].txnId, "FEE-100-12");
});

test("isApplicationExpired & flagUnconfirmedCompletions detect stale pending requests and overdue shifts", () => {
  const pastGig = { id: 950, t: "Past Event", d: "2027-03-01", stt: "08:00", ett: "12:00", st: "open" };
  assert.equal(isApplicationExpired({ status: "Pending", gig_id: 950 }, pastGig, "2027-03-05"), true);
  assert.equal(isApplicationExpired({ status: "Accepted", gig_id: 950 }, pastGig, "2027-03-05"), false);

  const overdue = flagUnconfirmedCompletions(
    [{ id: 77, gig_id: 950, status: "Accepted", checked_in: "2027-03-01T08:00:00", checked_out: "2027-03-01T12:00:00" }],
    { 950: pastGig },
    new Date(2027, 2, 2, 15, 0, 0)
  );
  assert.equal(overdue.length, 1);
  assert.equal(overdue[0].appId, 77);
  assert.ok(overdue[0].hoursPastEnd >= 24);
});

test("date-bound check-in PINs, PIN brute-force throttle, and Dispatch PIN hiding work properly", () => {
  const d1 = generateCheckInCode(42, "stu-1", 101, "2027-03-20");
  const d2 = generateCheckInCode(42, "stu-1", 101, "2027-03-21");
  assert.match(d1, /^\d{4}$/);
  assert.notEqual(d1, d2);

  const now = Date.now();
  const fiveFails = [now - 1000, now - 2000, now - 3000, now - 4000, now - 5000];
  assert.equal(computePinAttemptThrottle(fiveFails, now).locked, true);
  assert.equal(computePinAttemptThrottle(fiveFails.slice(0, 4), now).locked, false);

  const gig = { id: 42, eid: "emp-1", t: "Booth", d: "2027-03-20", stt: "09:00", ett: "13:00", r: 100 };
  const app = { id: 101, gig_id: 42, student_id: "stu-1", status: "Accepted" };
  const stuDispatch = computeDispatchItems([app], [gig], "student", { userId: "stu-1" });
  const empDispatchNoPin = computeDispatchItems([app], [gig], "employer", { userId: "emp-1" });
  const empDispatchWithPin = computeDispatchItems([app], [gig], "employer", { userId: "emp-1", pinMap: { 101: "4829" } });
  assert.equal(stuDispatch[0].pin, "");
  assert.equal(empDispatchNoPin[0].pin, "");
  assert.equal(empDispatchWithPin[0].pin, "4829");
});

test("hasOverdueUnconfirmedShifts & evaluateGigRemovalAction protect records while enabling cleanup", () => {
  const gig = { id: 500, eid: "emp-1", t: "Past Booth", d: "2027-03-01", stt: "08:00", ett: "12:00", st: "open" };
  const lock = hasOverdueUnconfirmedShifts(
    [{ id: 1, gig_id: 500, student_id: "s1", status: "Accepted", checked_in: "2027-03-01T08:00:00Z" }],
    [gig],
    "emp-1",
    new Date(2027, 2, 2, 15, 0, 0)
  );
  assert.equal(lock.locked, true);
  assert.equal(lock.count, 1);

  assert.equal(evaluateGigRemovalAction(gig, [{ status: "Pending" }], "employer").canDelete, true);
  assert.equal(evaluateGigRemovalAction(gig, [{ status: "Accepted", checked_in: "2027-03-01T08:00:00Z" }], "employer").canDelete, false);
  const completedRes = evaluateGigRemovalAction(gig, [{ status: "Completed", pay_status: "confirmed", fee_paid: true }], "employer");
  assert.equal(completedRes.canDelete, true);
  assert.equal(completedRes.shouldArchive, false);
  assert.equal(completedRes.hasCompletedRecords, true);
  assert.equal(completedRes.hasUnsettledObligations, false);
  assert.ok(completedRes.confirmWarning.length > 0);
  const escrowRes = evaluateGigRemovalAction(gig, [{ status: "Accepted", escrow_status: "held" }], "employer");
  assert.equal(escrowRes.canDelete, true);
  assert.equal(escrowRes.hasHeldEscrow, true);
  assert.match(escrowRes.confirmWarning, /refund/i);
  assert.equal(evaluateGigRemovalAction(gig, [{ status: "Completed" }], "admin").canDelete, true);
});

test("evaluateCheckOutTiming prorates 3-8 PM shift checked out at 6 PM and flags remaining gap", () => {
  const gig = { id: 901, d: "2027-04-10", stt: "15:00", ett: "20:00", hr: 5, r: 80, ct: "hourly" };
  const app = { id: 401, gig_id: 901, status: "Accepted", checked_in: "2027-04-10T15:00:00+08:00" };
  const early = evaluateCheckOutTiming(app, gig, new Date("2027-04-10T18:00:00+08:00"));
  assert.equal(early.isEarlyExit, true);
  assert.equal(early.earlyMinutes, 120);
  assert.equal(early.scheduledHours, 5);
  assert.equal(early.actualWorkedHours, 3);
  assert.equal(early.proratedPayPhp, 240);
  assert.equal(early.fullScheduledPayPhp, 400);
  assert.equal(early.actualEndTime, "18:00");
  assert.equal(early.remainingHours, 2);

  const onTime = evaluateCheckOutTiming(app, gig, new Date("2027-04-10T19:55:00+08:00"));
  assert.equal(onTime.isEarlyExit, false);
  assert.equal(onTime.actualWorkedHours, 5);
  assert.equal(onTime.proratedPayPhp, 400);
});

test("checkGigFitsStudentSchedule, evaluateWithdrawalNotice & evaluateMinorBreakNeed enforce schedule & minor safeguards", () => {
  const weekdayMorning = { id: 902, t: "Morning Booth", d: "2027-04-12", stt: "09:00", ett: "12:00", r: 75 }; // Monday
  const fitClass = checkGigFitsStudentSchedule(
    weekdayMorning,
    { window: "after_class" },
    { enabled: true, days: [1], startTime: "08:00", endTime: "12:00" }
  );
  assert.equal(fitClass.fits, false);
  assert.match(fitClass.primaryReason, /Doesn't fit your schedule/);

  const weekendAfternoon = { id: 903, t: "Saturday Booth", d: "2027-04-10", stt: "10:00", ett: "14:00", r: 75 }; // Saturday
  assert.equal(checkGigFitsStudentSchedule(weekendAfternoon, { window: "weekend" }, { enabled: true, days: [1], startTime: "08:00", endTime: "12:00" }).fits, true);

  const lateDrop = evaluateWithdrawalNotice(weekendAfternoon, new Date("2027-04-09T20:00:00+08:00"), false);
  assert.equal(lateDrop.isLateDrop, true);
  assert.equal(evaluateWithdrawalNotice(weekendAfternoon, new Date("2027-04-08T08:00:00+08:00"), false).isLateDrop, false);

  assert.equal(evaluateMinorBreakNeed(8, "", "Punctual").compliantForEightHours, false);
  assert.equal(evaluateMinorBreakNeed(8, "Unpaid 30-min meal break", "Punctual").compliantForEightHours, true);
});

test("shouldSuppressSelfNotification blocks employer self-post gig alerts while keeping real applicant/payment alerts", () => {
  assert.equal(
    shouldSuppressSelfNotification(
      { body: '✔ Students Informed (12): Matching Giglers were notified about "Booth Helper".', kind: "gig", link: "gig:55" },
      "emp-1",
      "employer",
      [55]
    ),
    true
  );
  assert.equal(
    shouldSuppressSelfNotification(
      { body: '📢 New Gig Posted: "Booth Helper" by Cafe · ₱80/hr', kind: "gig", link: "gig:55" },
      "emp-1",
      "employer",
      [55]
    ),
    true
  );
  assert.equal(
    shouldSuppressSelfNotification(
      { body: '📢 New Gig Posted: "Booth Helper" by Cafe · ₱80/hr', kind: "gig", link: "gig:55" },
      "stu-1",
      "student",
      []
    ),
    false
  );
  assert.equal(
    shouldSuppressSelfNotification(
      { body: "Maria Santos applied to Booth Helper.", kind: "app", link: "gig:55" },
      "emp-1",
      "employer",
      [55]
    ),
    false
  );
  assert.equal(
    shouldSuppressSelfNotification(
      { body: "Maria Santos confirmed receiving payment for Booth Helper.", kind: "pay", link: "app:9" },
      "emp-1",
      "employer",
      [55]
    ),
    false
  );
});

test("age_policy, cross-midnight 18+ shifts, split 8PM curfew, and employer shift filter toggle work consistently", () => {
  assert.equal(Object.keys(AGE_POLICIES).length, 3);
  assert.equal(normalizeGigAgePolicy("18+"), "adults_18_plus");
  assert.equal(normalizeGigAgePolicy("split_curfew"), "split_8pm_adults");

  const minor16 = {
    role: "student",
    birthdate: "2011-01-15",
    consent_status: "approved",
    consent_parent_id_url: "id.png",
    consent_parent_selfie_url: "selfie.png",
    consent_signature_url: "sig.png",
  };
  const adult22 = {
    role: "student",
    birthdate: "2004-06-01",
    consent_status: "none",
  };

  // 18+ cross-midnight shift 22:00 -> 04:00 (6 hrs)
  const nightGig = {
    id: 801,
    t: "Late Event Pack-Up",
    r: 100,
    d: "2027-04-20",
    stt: "22:00",
    ett: "04:00",
    age_policy: "adults_18_plus",
    l: "Koronadal",
  };
  const postNight = validateGigPostingInput({
    title: nightGig.t,
    description: "Late evening inventory count, packing boxes, and booth pack-up.",
    requirements: "18+ verified adults, neat attire",
    mode: "physical",
    location_address: "Koronadal Public Market Entrance",
    slots: 2,
    rate: 100,
    work_date: nightGig.d,
    start_time: "22:00",
    end_time: "04:00",
    age_policy: "adults_18_plus",
    affordability_confirmed: true,
  });
  assert.equal(postNight.ok, true, (postNight.errors || []).join("; "));
  const postNightMinorPolicy = validateGigPostingInput({
    title: nightGig.t,
    description: "Late evening inventory count, packing boxes, and booth pack-up.",
    requirements: "Neat attire",
    mode: "physical",
    location_address: "Koronadal Public Market Entrance",
    slots: 2,
    rate: 100,
    work_date: nightGig.d,
    start_time: "22:00",
    end_time: "04:00",
    age_policy: "daytime_15_plus",
    affordability_confirmed: true,
  });
  assert.equal(postNightMinorPolicy.ok, false);
  assert.equal(computeEffectiveHours(nightGig), 6);
  assert.equal(isNightOrAdultShift(nightGig), true);
  assert.equal(checkMinorGigSafety(nightGig, minor16).allowed, false);
  assert.equal(checkMinorGigSafety(nightGig, adult22).allowed, true);

  // Split 8 PM curfew shift: 14:00 -> 23:00
  const splitGig = {
    id: 802,
    t: "Evening Bazaar Helper",
    r: 80,
    d: "2027-04-21",
    stt: "14:00",
    ett: "23:00",
    scheduling_mode: "flexible",
    age_policy: "split_8pm_adults",
  };
  assert.equal(getGigAgePolicy(splitGig), "split_8pm_adults");
  const minorBefore8 = validateStudentShiftSelection(splitGig, { startTime: "14:00", endTime: "19:30" }, { studentProfile: minor16 });
  assert.equal(minorBefore8.ok, true);
  const minorPast8 = validateStudentShiftSelection(splitGig, { startTime: "17:00", endTime: "21:30" }, { studentProfile: minor16 });
  assert.equal(minorPast8.ok, false);
  const adultPast8 = validateStudentShiftSelection(splitGig, { startTime: "18:00", endTime: "22:00" }, { studentProfile: adult22 });
  assert.equal(adultPast8.ok, true);

  const daytimeGig = { id: 803, t: "Morning Flyer Booth", r: 75, d: "2027-04-22", stt: "08:00", ett: "12:00", age_policy: "daytime_15_plus" };
  const allGigs = [nightGig, splitGig, daytimeGig];
  assert.deepEqual(filterEmployerGigsByShiftCategory(allGigs, "all").map((g) => g.id), [801, 802, 803]);
  assert.deepEqual(filterEmployerGigsByShiftCategory(allGigs, "adults_night").map((g) => g.id), [801, 802]);
  assert.deepEqual(filterEmployerGigsByShiftCategory(allGigs, "minor_daytime").map((g) => g.id), [802, 803]);
});

test("Digital Escrow quote/eligibility, PayMongo session verification, PIN throttle & fee sample contract fields work accurately", () => {
  const quote = calculateEscrowQuote(320, true, 20);
  assert.equal(quote.wagePhp, 320);
  assert.equal(quote.feePhp, 20);
  assert.equal(quote.totalPhp, 340);

  const gig = { id: 910, eid: "emp-9", r: 80, stt: "08:00", ett: "12:00", hr: 4, ct: "hourly" };
  const appAccepted = { id: 70, gig_id: 910, status: "Accepted", escrow_status: "none", fee_paid: false };
  const elig = canFundEscrow(appAccepted, gig);
  assert.equal(elig.allowed, true);
  assert.equal(elig.quote.totalPhp, 340);

  const appHeld = { id: 71, gig_id: 910, status: "Accepted", escrow_status: "held", escrow_amount_php: 320, escrow_fee_php: 20 };
  assert.equal(canFundEscrow(appHeld, gig).allowed, false);

  const escSum = summarizeEmployerEscrow([appHeld, { id: 72, gig_id: 910, status: "Completed", escrow_status: "released", escrow_amount_php: 320, escrow_fee_php: 20 }], [gig], "emp-9");
  assert.equal(escSum.heldCount, 1);
  assert.equal(escSum.heldTotalPhp, 340);
  assert.equal(escSum.releasedCount, 1);

  const pmVerdict = verifyPayMongoCheckoutSessionResult(
    {
      payment_intent: { attributes: { status: "succeeded" } },
      metadata: { uid: "emp-9", kind: "escrow_fund", appId: "70", includeFee: "true", expectedAmountPhp: "340" },
      line_items: [{ amount: 34000 }],
      reference_number: "ESC-70-1234",
    },
    "emp-9",
    "escrow_fund"
  );
  assert.equal(pmVerdict.ok, true);
  assert.equal(pmVerdict.paid, true);
  assert.equal(pmVerdict.appId, 70);
  assert.equal(pmVerdict.includeFee, true);

  const now = Date.now();
  const throttleOk = computePinAttemptThrottle([now - 1000, now - 2000], now);
  assert.equal(throttleOk.locked, false);
  assert.equal(throttleOk.attemptsRemaining, 3);
  const throttleLocked = computePinAttemptThrottle([now - 1000, now - 2000, now - 3000, now - 4000, now - 5000], now);
  assert.equal(throttleLocked.locked, true);
  assert.equal(throttleLocked.attemptsRemaining, 0);
  assert.ok(throttleLocked.remainingMinutes >= 14);

  const samples = computeEmployerFeeSamples([1, 2], 20);
  assert.equal(samples[0].totalFeePhp, 20);
  assert.equal(samples[1].totalFeePhp, 40);
});

test("Grouped theme presets separate Default Light & Dark from customized themes and detect dark palettes", () => {
  const grouped = getGroupedThemePresets();
  assert.deepEqual(grouped.defaultThemes.map((t) => t.id), ["meadow", "midnight"]);
  assert.equal(grouped.customThemes.length >= 4, true);
  assert.equal(grouped.customThemes.some((t) => t.id === "meadow" || t.id === "midnight"), false);

  assert.equal(isThemeDark({ presetId: "midnight", custom: false }), true);
  assert.equal(isThemeDark({ presetId: "meadow", custom: false }), false);
  assert.equal(isThemeDark({ presetId: "custom", custom: true, bg: "#0E1712" }), true);
  assert.equal(isThemeDark({ presetId: "custom", custom: true, bg: "#FFF5F8" }), false);
});

test("normalizePhMobileE164 and parseMailFrom handle PH mobile formats and display-name email headers", () => {
  const n1 = normalizePhMobileE164("0917-123-4567");
  assert.equal(n1.ok, true);
  assert.equal(n1.local, "09171234567");
  assert.equal(n1.e164, "+639171234567");

  const n2 = normalizePhMobileE164("+639189998877");
  assert.equal(n2.ok, true);
  assert.equal(n2.local, "09189998877");
  assert.equal(n2.e164, "+639189998877");

  assert.equal(normalizePhMobileE164("08171234567").ok, false);

  assert.deepEqual(parseMailFrom("Giglet Official <noreply@giglet.site>"), {
    name: "Giglet Official",
    email: "noreply@giglet.site",
  });
  assert.deepEqual(parseMailFrom("verify@giglet.site", "Giglet Desk"), {
    name: "Giglet Desk",
    email: "verify@giglet.site",
  });
  assert.deepEqual(parseMailFrom(""), { name: "Giglet Official", email: "" });
});

test("buildStudentTransactionHistory tracks Digital Escrow statuses and deduplicated completed GCash payouts", () => {
  const gigs = {
    1: { id: 1, eid: "e1", t: "Booth Crew", d: "2026-12-05", r: 100, stt: "09:00", ett: "13:00", hr: 4 },
    2: { id: 2, eid: "e1", t: "Coffee Barista", d: "2026-12-06", r: 90, stt: "10:00", ett: "14:00", hr: 4 },
    3: { id: 3, eid: "e2", t: "Trade Fair", d: "2026-12-07", r: 100, stt: "08:00", ett: "12:00", hr: 4 },
  };
  const apps = [
    { id: 11, gig_id: 1, status: "Accepted", escrow_status: "held", escrow_amount_php: 400, escrow_channel: "GCash" },
    { id: 12, gig_id: 2, status: "Completed", escrow_status: "released", pay_status: "confirmed", pay_method: "GCash", pay_ref: "GC-111", paid_at: "2026-12-06T18:00:00Z" },
    { id: 13, gig_id: 3, status: "Completed", escrow_status: "none", pay_status: "confirmed", pay_method: "Maya", pay_ref: "MY-222", paid_at: "2026-12-07T18:00:00Z" },
  ];
  const escrowTxns = [
    { id: 501, kind: "escrow_fund", application_id: 11, gig_id: 1, employer_id: "e1", wages_php: 400, status: "held", channel: "GCash", reference: "ESC-11", created_at: "2026-12-05T07:00:00Z" },
    { id: 502, kind: "escrow_release", application_id: 12, gig_id: 2, employer_id: "e1", wages_php: 360, status: "released", channel: "GCash", reference: "GC-111", created_at: "2026-12-06T18:00:00Z" },
    { id: 503, kind: "fee_settlement", application_id: 12, gig_id: 2, employer_id: "e1", wages_php: 0, total_php: 20, status: "settled", channel: "GCash", reference: "FEE-2", created_at: "2026-12-06T18:05:00Z" },
  ];
  const hist = buildStudentTransactionHistory(apps, escrowTxns, [], gigs, { e1: { business_name: "KCC Cafe" }, e2: { business_name: "Aqua Booth" } });
  assert.equal(hist.rows.some((r) => r.kind === "fee_settlement"), false);
  assert.equal(hist.rows.length, 3);
  assert.equal(hist.summary.escrowHeldPhp, 400);
  assert.equal(hist.summary.escrowHeldCount, 1);
  assert.equal(hist.summary.escrowReleasedPhp, 360);
  assert.equal(hist.summary.completedGcashPhp, 360);
  assert.equal(hist.summary.completedGcashCount, 1);
  assert.equal(hist.summary.completedAllPhp, 760);
});

test("buildEmployerAnalyticsSeries buckets completed gigs and wage expenditure by day, week, and month", () => {
  const gigs = [
    { id: 10, eid: "emp-1", t: "Morning Booth", c: "Events & Bazaars", d: "2026-12-01", r: 100, stt: "08:00", ett: "12:00", hr: 4 },
    { id: 11, eid: "emp-1", t: "Evening Promo", c: "Retail", d: "2026-12-01", r: 100, stt: "14:00", ett: "17:00", hr: 3 },
    { id: 12, eid: "emp-1", t: "Next Month Crew", c: "Events & Bazaars", d: "2027-01-05", r: 120, stt: "09:00", ett: "13:00", hr: 4 },
    { id: 99, eid: "other-emp", t: "Foreign Gig", c: "Retail", d: "2026-12-01", r: 100, stt: "08:00", ett: "12:00", hr: 4 },
  ];
  const apps = [
    { id: 1, gig_id: 10, status: "Completed", escrow_status: "released" },
    { id: 2, gig_id: 11, status: "Completed", fee_waived: true },
    { id: 3, gig_id: 12, status: "Completed" },
    { id: 4, gig_id: 12, status: "Accepted" },
    { id: 5, gig_id: 99, status: "Completed" },
  ];

  const daySeries = buildEmployerAnalyticsSeries(apps, gigs, { employerId: "emp-1", granularity: "day", feePerGig: 20 });
  assert.equal(daySeries.buckets.length, 2);
  assert.equal(daySeries.buckets[0].completedGigs, 2);
  assert.equal(daySeries.buckets[0].wageExpenditure, 700);
  assert.equal(daySeries.buckets[0].platformFees, 20);

  const monthSeries = buildEmployerAnalyticsSeries(apps, gigs, { employerId: "emp-1", granularity: "month", feePerGig: 20 });
  assert.equal(monthSeries.buckets.length, 2);
  assert.equal(monthSeries.totals.completedShifts, 3);
  assert.equal(monthSeries.totals.totalWagePhp, 1180);
  assert.equal(monthSeries.totals.escrowReleasedPhp, 400);
  assert.equal(monthSeries.totals.topCategory, "Events & Bazaars");
});

test("split_8pm_adults enforces 8h minor daily cap, hydrateGigStaffingForCalc repairs stale slots, and public masking strips leaks", () => {
  const minor = { role: "student", birthdate: "2009-05-10" };
  const splitCurfewGig = {
    id: 901,
    t: "Mall Pop-Up Helper",
    r: 85,
    d: "2027-05-10",
    stt: "14:00",
    ett: "23:00",
    scheduling_mode: "flexible",
    age_policy: "split_8pm_adults",
  };
  assert.equal(checkMinorGigSafety(splitCurfewGig, minor, 0).allowed, true);
  assert.equal(checkMinorGigSafety(splitCurfewGig, minor, 6).allowed, false);

  const repaired = hydrateGigStaffingForCalc({ id: 3, slots: 2, simultaneous_staff: 1, total_worker_limit: 1, requirements: "" });
  assert.equal(repaired.simultaneous_staff, 2);
  assert.equal(repaired.total_worker_limit, 2);

  const maskedPublic = buildPublicLocationValue("Purok 2 Lot 8, Brgy. Morales", true);
  assert.equal(maskedPublic, "[PRIVATE_VENUE]");
  assert.equal(buildPublicLocationValue("SM City General Santos", false), "SM City General Santos");

  assert.equal(sanitizePublicContactMessage("[FEE_SETTLEMENT] Paid already"), "Paid already");
  assert.equal(sanitizePublicContactMessage("[WAGE_DISPUTE] Issue [ADMIN] check"), "Issue  check");
});

test("Security endpoints sanitize config probes, enforce Turnstile action, and require bearer tokens for PIN validation", async () => {
  const { onRequestGet: smsGet } = await import("../functions/api/sms-verify.js");
  const { onRequestGet: authGet, handleAuthEmailRequest } = await import("../functions/api/auth-email.js");
  const { handleShiftValidateRequest } = await import("../functions/api/shift-validate.js");
  const { handleGuardianConsentRequest } = await import("../functions/api/guardian-consent.js");

  const smsRes = await smsGet({
    request: new Request("https://giglet.site/api/sms-verify"),
    env: { SMS_OTP_SECRET: "secret", SEMAPHORE_API_KEY: "abc", SUPABASE_SERVICE_ROLE_KEY: "srv" },
  });
  const smsBody = await smsRes.json();
  assert.equal(smsBody.configured, true);
  assert.equal("hasSecret" in smsBody, false);
  assert.equal("hasServiceRole" in smsBody, false);
  assert.equal("providers" in smsBody, false);

  const authRes = await authGet({
    request: new Request("https://giglet.site/api/auth-email"),
    env: { TURNSTILE_SITE_KEY: "0x4AAAAA_TEST" },
  });
  const authCfg = await authRes.json();
  assert.equal(authCfg.turnstileSiteKey, "0x4AAAAA_TEST");

  const tsReq = new Request("https://giglet.site/api/auth-email", { method: "POST" });
  const tsRes = await handleAuthEmailRequest(tsReq, { TURNSTILE_SECRET_KEY: "secret-key" }, { action: "verify_turnstile", turnstileToken: "" });
  assert.equal(tsRes.status, 403);
  assert.equal(tsRes.body.ok, false);

  const pinUnauth = await handleShiftValidateRequest(
    new Request("https://giglet.site/api/shift-validate", { method: "POST" }),
    {},
    { action: "verify_pin", gigId: 1, applicationId: 2, pin: "1234" }
  );
  assert.equal(pinUnauth.status, 401);

  const badPortal = await handleGuardianConsentRequest(
    new Request("https://giglet.site/api/guardian-consent?token=bad"),
    {}
  );
  assert.equal(badPortal.status, 400);
});


