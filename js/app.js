import {
  FEE,
  MIN_RATE,
  MUNICIPALITIES as MU,
  computeEffectiveHours,
  calculatePay,
  ageOf,
  assembleBirthdate,
  isValidPHPhone as isPH,
  trustScore as trust,
  explainTrustScore,
  distanceBetweenTowns,
  distanceToGig,
  hasScheduleConflict,
  scoreSmartMatch,
  formatRating,
  matchGigiGigs,
  inferNotificationTarget,
  PAYOUT_METHODS,
  normalizePayoutMethod,
  getPayoutMethodMeta,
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
  PRIVATE_VENUE_TAG,
  parseVenuePrivacy,
  buildPublicLocationValue,
  sanitizePublicContactMessage,
  formatPublicLocation,
  DEFAULT_CLASS_SCHEDULE,
  checkClassScheduleConflict,
  checkGmailTypo,
  computeEffectiveFeeDue,
  SITE_THEME_PRESETS,
  normalizeSiteTheme,
  computeReadableThemeVars,
  isEmailRateLimitError,
  computeResendCooldown,
  dedupeErrorMessage,
  DEFAULT_NOTIFICATION_SETTINGS,
  normalizeNotificationSettings,
  getScheduleWindowMatch,
  detectUpfrontCostRisk,
  formatCompensationSummary,
  filterAndSortGigs,
  computeDispatchItems,
  computeDispatchStats,
  computeEmployerFeeSamples,
  estimateGigCostBreakdown,
  evaluateQuizWithExplanations,
  generateSupportTicketRef,
  canSubmitGigReview,
  SCHEDULING_MODES,
  normalizeSchedulingMode,
  getGigSchedulingMode,
  getGigStaffingSettings,
  getGigBoundsMinutes,
  parseAppTimeWindow,
  computeApplicationHours,
  calculateApplicationPay,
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
  isSafeSvgBase64Payload,
  PERK_PRESETS,
  parsePerksValue,
  composePerksValue,
  summarizeGigStaffing,
  isApplicationExpired,
  flagUnconfirmedCompletions,
  computePinAttemptThrottle,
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
  getGroupedThemePresets,
  isThemeDark,
  normalizePhMobileE164,
  buildStudentTransactionHistory,
  buildEmployerAnalyticsSeries,
} from "./logic.js?v=37";
import { LANGUAGES, getTX } from "./i18n.js?v=37";
import { COURSES, DEFAULT_TIPS, readStore, writeStore } from "./learn.js?v=37";
import { SPRITE_SVG, ic, gigi, heroScene } from "./mascot.js?v=37";
import { initAnimations, runViewAnimations, triggerFrogHop, confetti, scrollTopSmooth } from "./animations.js?v=37";
import { mountPondGame, destroyPondGame } from "./game.js?v=37";
import { encodeQrMatrix, renderQrSvg, drawQrToCanvas } from "./qr.js?v=37";
import { mountEmployerAnalyticsChart, unmountEmployerAnalyticsChart } from "./employer-analytics.js?v=37";

const SB_URL = "https://hqyasaqcvmziooegipap.supabase.co";
const SB_KEY = "sb_publishable_Pl1BXfn2IXsx3pQD3Ognqg_Ezx8ZApQ";
const DEFAULT_CF_API_ORIGIN = "https://giglet-2.pages.dev";

const CI = {
  "Events & Bazaars": "🎪",
  "Store Helper": "🏪",
  "Packing & Inventory": "📦",
  "Encoding": "⌨️",
  "Flyers & Promo": "📣",
  "Tutoring": "📚",
  "Creative": "📸",
  "Food Stall": "🍢",
};
const CATS = Object.keys(CI);
const SK = [
  "Proactive", "Good communicator", "Punctual", "Honest", "Hardworking",
  "Team player", "Tech-savvy", "Customer service", "Cash handling", "Creative",
];
const PAYM = PAYOUT_METHODS.map((m) => m.id);
const ICOL = ["", "g", "p", "t"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const ls = (k, d) => {
  try { return localStorage.getItem("g_" + k) ?? d; } catch { return d; }
};
const ss = (k, v) => {
  try { localStorage.setItem("g_" + k, v); } catch {}
};
const isStaticFirebaseHost = () => /(^|\.)(web\.app|firebaseapp\.com)$/i.test(location.hostname);
const isLocalDevHost = () => /^(localhost|127\.0\.0\.1)$/i.test(location.hostname);
const isAllowedApiOrigin = (raw) => {
  const clean = String(raw || "").trim().replace(/\/+$/, "");
  if (!clean) return false;
  return isLocalDevHost() && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(clean);
};
const apiOrigin = () => {
  if (isLocalDevHost()) {
    const custom = String(ls("api_base", "") || "").trim().replace(/\/+$/, "");
    if (custom && isAllowedApiOrigin(custom)) return custom;
  }
  return isStaticFirebaseHost() ? DEFAULT_CF_API_ORIGIN : "";
};
const apiUrl = (path) => `${apiOrigin()}${path}`;

const S = {
  ready: false,
  user: null,
  p: null,
  gigs: [],
  gigCounts: {},
  gigCoverage: {},
  emp: {},
  apps: [],
  escrowTxns: [],
  stu: {},
  msgs: [],
  notes: [],
  reps: [],
  profs: [],
  cr: null,
  crs_me: [],
  crs: [],
  fbs: [],
  anns: [],
  ann: null,
  maintBanner: null,
  safetyAlerts: [],
  adminDbSyncNeeded: false,
  lang: ls("lang", "en"),
  saved: JSON.parse(ls("saved", "[]") || "[]"),
  recent: JSON.parse(ls("recent", "[]") || "[]"),
  band: ls("band", ""),
  verifyDismissed: false,
  emailBranding: normalizeEmailBranding(readStore("email_branding", DEFAULT_EMAIL_BRANDING)),
};

let F = {};
let MS = "";
let MAP_MODE_F = "";
let MAP_VIEW_MODE = "split";
let USER_GEO = null;
let SHOW_EMPTY_PINS = false;
let SHOW_PAST_PREVIEW = false;
let TB = { s: "o", e: "o", a: "q" };
let TX_FILTER = "all";
let EMP_ANALYTICS_RANGE = "week";
let DISPATCH_F = "all";
let ADM_F = { eStatus: "all", eQuery: "", cStatus: "all", cQuery: "", gStatus: "all", gQuery: "", sStatus: "all", sQuery: "" };
let EMP_APP_F = "all";
let EMP_AGE_F = "all";
let PAYOUT_GW_CFG = undefined;
let EMP_SHOW_ARCHIVED = false;
let STU_SHOW_HIDDEN_APPS = false;
const LOGIN_ATTEMPT_KEY = "g_login_fails";
const PIN_ATTEMPT_KEY = "g_pin_fails";
let GIGI_REQ_TIMESTAMPS = [];
let IDLE_TIMER = null;
let LAST_AI_ANSWER = "";
let LAST_AI_PROMPT = "";
let PREFILL_EMAIL = "";
let MODE = "s";
let LM = null;
let MAP_TILE_GRP = null;
let MAP_PIN_GRP = null;
let tl = 0;
let tf = 0;
let HIST = [];
let DUP = null;
let BUSY = false;
let AIST = null;
let AIST_AT = 0;
let SIGN = false;
let HT = "s";
let NF = "all";
let SEL = "";
let QS = "";
let THF = "";
let AUTOV = true;
let LASTF = null;
let CONFIRM_CB = null;
let HERO_TICKER = null;
let HERO_IDX = 0;
let CAL = { y: new Date().getFullYear(), m: new Date().getMonth(), sel: null };
let LEARN_TAB = "courses";
let CLOUD_SYNCED_AT = null;
let POST_MAP = null;
let POST_MARKER = null;
let FOCUS_GIG_ID = null;
let PIN_SPOT_MODE = false;
let RT_CHANNEL = null;
let RT_UID = null;
let ACTIVE_ALERT_BANNERS = [];
let EMAIL_STUDIO_TAB = "confirmSignup";
let EMAIL_BRANDING_DRAFT = null;
let GUARDIAN_PORTAL_DATA = null;
let GUARDIAN_PORTAL_BUSY = false;
let GUARDIAN_CONSENT_META = null;
let GUARDIAN_SMS_CHALLENGE = null;
let EMP_PINS = {};
let CAPTCHA_CFG = null;
let TURNSTILE_WIDGET_ID = null;
let TURNSTILE_SCRIPT_PROMISE = null;
let QUIZ_RESULT_BY_ID = {};
let TICKET_LOOKUP_RES = null;
let sb = null;

const ukey = (k) => `${k}_${S.user?.id || "guest"}`;
const getPrefs = () => readStore(ukey("prefs"), { town: S.p?.municipality || "", category: "", window: "", minRate: "" });
const savePrefs = (v) => { writeStore(ukey("prefs"), v); syncCloudBackup(); };
const getAvail = () => readStore(ukey("avail"), {});
const saveAvail = (v) => { writeStore(ukey("avail"), v); syncCloudBackup(); };
const getCerts = () => readStore(ukey("certs"), []);
const addCert = (id) => {
  const c = getCerts();
  if (!c.includes(id)) {
    writeStore(ukey("certs"), [...c, id]);
    syncCloudBackup();
  }
};
const getPortfolio = () => readStore(ukey("port"), { bio: "", links: ["", "", ""], avatar: "", avatarCustom: null });
const savePortfolio = (v) => { writeStore(ukey("port"), v); syncCloudBackup(); };
const getPrivacy = () => readStore(ukey("priv"), { hideSchool: false, hideTown: false, hidePhoto: false });
const savePrivacy = (v) => { writeStore(ukey("priv"), v); syncCloudBackup(); };
const getShortlist = () => readStore(ukey("short"), []);
const togShortlist = (sid) => {
  const cur = getShortlist();
  const next = cur.includes(sid) ? cur.filter((x) => x !== sid) : [...cur, sid];
  writeStore(ukey("short"), next);
  syncCloudBackup();
  render();
};
const getGameStats = () => readStore(ukey("game"), { best: 0, plays: 0, xp: 0, coins: 0, lastScore: 0, hat: "" });
const saveGameStats = (v) => { writeStore(ukey("game"), v); syncCloudBackup(); };
function equipGigiHat(hat) {
  const cur = getGameStats();
  saveGameStats({ ...cur, hat: hat || "" });
  toast("Updated your Gigi companion look! 🐸");
  render();
}
const getTips = () => readStore("community_tips", DEFAULT_TIPS);
const addTip = (tip) => writeStore("community_tips", [tip, ...getTips()].slice(0, 24));
const getCashOuts = () => readStore(ukey("cashouts"), []);
const saveCashOuts = (v) => {
  writeStore(ukey("cashouts"), Array.isArray(v) ? v.slice(0, 30) : []);
  syncCloudBackup();
};
const getFeeSettlements = () => readStore(ukey("feeset"), []);
const saveFeeSettlements = (v) => {
  writeStore(ukey("feeset"), Array.isArray(v) ? v.slice(0, 20) : []);
  syncCloudBackup();
};
const getArchivedGigs = () => {
  const fromCloud = Array.isArray(S.p?.app_state?.archivedGigs) ? S.p.app_state.archivedGigs : [];
  const fromLocal = readStore(ukey("archived_gigs"), []);
  return [...new Set([...fromLocal, ...fromCloud].map(Number).filter((x) => Number.isInteger(x) && x > 0))];
};
function archiveGigLocal(gigId, archived = true) {
  const id = Number(gigId);
  if (!id) return;
  const cur = getArchivedGigs();
  const next = archived ? [...new Set([...cur, id])] : cur.filter((x) => x !== id);
  writeStore(ukey("archived_gigs"), next);
  if (S.p) S.p.app_state = { ...(S.p.app_state || {}), archivedGigs: next };
  syncCloudBackup(true);
}
const getHiddenApps = () => {
  const fromCloud = Array.isArray(S.p?.app_state?.hiddenApps) ? S.p.app_state.hiddenApps : [];
  const fromLocal = readStore(ukey("hidden_apps"), []);
  return [...new Set([...fromLocal, ...fromCloud].map(Number).filter((x) => Number.isInteger(x) && x > 0))];
};
function hideAppLocal(appId, hidden = true) {
  const id = Number(appId);
  if (!id) return;
  const cur = getHiddenApps();
  const next = hidden ? [...new Set([...cur, id])] : cur.filter((x) => x !== id);
  writeStore(ukey("hidden_apps"), next);
  if (S.p) S.p.app_state = { ...(S.p.app_state || {}), hiddenApps: next };
  syncCloudBackup(true);
}
const getDeletedNotes = () => {
  const fromCloud = Array.isArray(S.p?.app_state?.deletedNotes) ? S.p.app_state.deletedNotes : [];
  const fromLocal = readStore(ukey("deleted_notes"), []);
  return [...new Set([...fromLocal, ...fromCloud].map(Number).filter((x) => Number.isInteger(x) && x > 0))];
};
function markNoteDeletedLocal(noteIds) {
  const ids = (Array.isArray(noteIds) ? noteIds : [noteIds]).map(Number).filter((x) => Number.isInteger(x) && x > 0);
  if (!ids.length) return;
  const next = [...new Set([...getDeletedNotes(), ...ids])].slice(-250);
  writeStore(ukey("deleted_notes"), next);
  if (S.p) S.p.app_state = { ...(S.p.app_state || {}), deletedNotes: next };
  syncCloudBackup(true);
}
function filterVisibleNotifications(list) {
  const delSet = new Set(getDeletedNotes());
  const ownedGigIds = S.gigs.filter((g) => g.eid === S.user?.id).map((g) => g.id);
  const curRole = role();
  return (Array.isArray(list) ? list : []).filter(
    (n) => !delSet.has(Number(n.id)) && !shouldSuppressSelfNotification(n, S.user?.id, curRole, ownedGigIds)
  );
}
const THEME_VAR_KEYS = [
  "--bg", "--card", "--pale", "--forest", "--forest-deep", "--sage", "--sun", "--sun-deep",
  "--ink", "--mute", "--on", "--bd", "--bd-lip", "--input-bg", "--input-bd", "--alt-bg",
  "--alt-ink", "--bub-bg", "--band-bg", "--band-bd",
];
let THEME_PREVIEW = null;
const getSiteTheme = () => normalizeSiteTheme(S.p?.app_state?.themeCustom || readStore(ukey("site_theme"), null));
const saveSiteTheme = (v) => {
  const clean = normalizeSiteTheme(v);
  writeStore(ukey("site_theme"), clean);
  if (S.p) {
    S.p.app_state = { ...(S.p.app_state || {}), themeCustom: clean };
  }
  syncCloudBackup(true);
};
function applySiteTheme(override = undefined) {
  const root = document.documentElement;
  const src = override !== undefined ? override : (S.user ? getSiteTheme() : normalizeSiteTheme(readStore(ukey("site_theme"), null)));
  const modeDark = ls("theme", "light") === "dark";
  let effective = src;
  // If user toggled Dark/Light manually without picking a matching custom preset, prevent stale inline light variables from overriding Dark mode (and vice-versa)
  if (override === undefined && effective) {
    const customIsDark = isThemeDark(effective);
    if (modeDark && !customIsDark) {
      effective = null;
    } else if (!modeDark && effective.presetId === "midnight" && !effective.custom) {
      effective = null;
    }
  }
  const vars = effective ? computeReadableThemeVars(effective) : null;
  if (override !== undefined) {
    if (effective && isThemeDark(effective)) {
      root.dataset.theme = "dark";
      ss("theme", "dark");
    } else if (override === null || (effective && !isThemeDark(effective))) {
      root.dataset.theme = "light";
      ss("theme", "light");
    }
  } else if (effective && isThemeDark(effective)) {
    root.dataset.theme = "dark";
  }
  THEME_VAR_KEYS.forEach((k) => {
    if (vars && vars[k]) root.style.setProperty(k, vars[k]);
    else root.style.removeProperty(k);
  });
}
const getEarningsGoal = () => Number(S.p?.app_state?.goalPhp || readStore(ukey("goal"), 2500)) || 2500;
function saveEarningsGoal(val) {
  const goal = Math.max(500, Math.min(50000, Math.round(Number(val) || 2500)));
  writeStore(ukey("goal"), goal);
  if (S.p) S.p.app_state = { ...(S.p.app_state || {}), goalPhp: goal };
  syncCloudBackup(true);
  toast(`Monthly earnings goal updated to ₱${goal.toLocaleString()}! 🎯`);
  render();
}

const getClassSchedule = () => {
  const saved = S.p?.app_state?.classSchedule || readStore(ukey("class_sched"), null);
  if (saved && typeof saved === "object") {
    return { ...DEFAULT_CLASS_SCHEDULE, ...saved, days: Array.isArray(saved.days) ? saved.days.map(Number) : DEFAULT_CLASS_SCHEDULE.days };
  }
  return { ...DEFAULT_CLASS_SCHEDULE };
};

function saveClassSchedule(e) {
  e.preventDefault();
  const f = e.target;
  const days = [...f.querySelectorAll('input[name="cday"]:checked')].map((x) => Number(x.value));
  const next = {
    enabled: !!f.elements.enabled?.checked,
    schoolName: String(f.elements.schoolName?.value || "").trim().slice(0, 120),
    gradeLevel: String(f.elements.gradeLevel?.value || DEFAULT_CLASS_SCHEDULE.gradeLevel).trim().slice(0, 60),
    days: days.length ? days : [],
    start: String(f.elements.start?.value || "07:30"),
    end: String(f.elements.end?.value || "15:30"),
  };
  if (next.enabled && next.start >= next.end) {
    return toast("Class dismissal time must be later than class start time.");
  }
  writeStore(ukey("class_sched"), next);
  if (S.p) S.p.app_state = { ...(S.p.app_state || {}), classSchedule: next };
  syncCloudBackup(true);
  toast(next.enabled ? "📚 Class schedule protection saved! We will warn you before any school-hour overlap." : "Class hours guard saved (off).");
  render();
}

/* ---------- Email Branding, Instant Gig Alerts, Verification Tracker & Two-Way Broadcast ---------- */
const getEmailBranding = () => normalizeEmailBranding(S.emailBranding || readStore("email_branding", DEFAULT_EMAIL_BRANDING));

function saveEmailBrandingLocal(val) {
  const clean = normalizeEmailBranding(val);
  S.emailBranding = clean;
  writeStore("email_branding", clean);
  return clean;
}

const getAlertPrefs = () => {
  const saved = S.p?.app_state?.alertPrefs || readStore(ukey("alert_prefs"), null) || {};
  return normalizeNotificationSettings(saved, S.p);
};

async function saveAlertPrefs(partial = {}, opts = {}) {
  const current = getAlertPrefs();
  const mergedEmail = typeof partial.email === "boolean" ? partial.email : S.p?.gig_alerts;
  const next = normalizeNotificationSettings({ ...current, ...partial }, { ...S.p, gig_alerts: mergedEmail });
  writeStore(ukey("alert_prefs"), next);
  if (S.p) {
    S.p.app_state = { ...(S.p.app_state || {}), alertPrefs: next };
  }
  if (sb && S.user && typeof partial.email === "boolean" && S.p && partial.email !== S.p.gig_alerts) {
    const res = await sb.from("profiles").update({ gig_alerts: partial.email }).eq("id", S.user.id);
    if (!res.error) S.p.gig_alerts = partial.email;
  }
  syncCloudBackup(true);
  if (!opts.silent) toast("⚡ Notification & Instant Alert preferences saved!");
  return next;
}

function playAlertChime() {
  try {
    if (!getAlertPrefs().sound) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const now = ctx.currentTime;
    [587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.26);
    });
    setTimeout(() => ctx.close().catch(() => {}), 700);
  } catch {}
}

function triggerBrowserPush(title, body, targetUrl = "/notifications") {
  try {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    if (!getAlertPrefs().push) return;
    const n = new Notification(title, {
      body: String(body || "").slice(0, 180),
      icon: "/icon-192.png",
      badge: "/icon-192.png",
    });
    n.onclick = () => {
      try {
        window.focus();
        if (targetUrl && targetUrl.startsWith("/")) go(targetUrl.slice(1) || "notifications");
      } catch {}
      n.close();
    };
  } catch {}
}

async function requestBrowserPushPermission() {
  if (!("Notification" in window)) {
    return toast("Browser push notifications are not supported on this device — in-app Instant Alerts remain active!");
  }
  try {
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      await saveAlertPrefs({ push: true }, { silent: true });
      toast("🔔 Browser Push Alerts enabled! You'll get instant pings even on background tabs.");
      showInstantAlertBanner({
        id: "push-ready-" + Date.now(),
        title: "🔔 Instant Push Alerts Active!",
        body: "You'll be alerted immediately when matching South Cotabato gigs or employer updates arrive.",
        actionLabel: "View Alerts",
        onAction: () => notes(),
      });
    } else if (perm === "denied") {
      await saveAlertPrefs({ push: false }, { silent: true });
      toast("Browser permission was blocked. Enable Notifications in site settings to turn Push back on.");
    } else {
      toast("Notification permission dismissed.");
    }
    render();
  } catch {
    toast("Could not request browser permission.");
  }
}

function renderInstantBannerHost() {
  let host = $("#instant-alert-host");
  if (!host) {
    host = document.createElement("div");
    host.id = "instant-alert-host";
    host.className = "instant-alert-stack";
    host.setAttribute("aria-live", "polite");
    document.body.appendChild(host);
  }
  if (!ACTIVE_ALERT_BANNERS.length) {
    host.innerHTML = "";
    return;
  }
  host.innerHTML = ACTIVE_ALERT_BANNERS.map(
    (b) => `<div class="instant-alert-toast" role="status">
      <div class="instant-alert-icon">${esc(b.icon || "⚡")}</div>
      <div class="instant-alert-body">
        <div class="instant-alert-title">${esc(b.title || "Instant Gig Alert")}</div>
        <div class="instant-alert-msg">${esc(b.body || "")}</div>
        <div class="instant-alert-actions">
          ${b.gigId ? `<button type="button" class="btn sm sun" onclick="openInstantBannerTarget('${escJsAttr(b.id)}',${Number(b.gigId)})">${esc(b.actionLabel || "View Gig →")}</button>` : b.noteId ? `<button type="button" class="btn sm sun" onclick="openInstantBannerTarget('${escJsAttr(b.id)}',0,${Number(b.noteId)})">${esc(b.actionLabel || "Open →")}</button>` : ""}
          <button type="button" class="btn sm alt" onclick="dismissInstantBanner('${escJsAttr(b.id)}')">Dismiss</button>
        </div>
      </div>
    </div>`
  ).join("");
}

function dismissInstantBanner(id) {
  ACTIVE_ALERT_BANNERS = ACTIVE_ALERT_BANNERS.filter((x) => x.id !== id);
  renderInstantBannerHost();
}

function openInstantBannerTarget(bannerId, gigId = 0, noteId = 0) {
  dismissInstantBanner(bannerId);
  if (gigId && gg(gigId)) return detail(gigId);
  if (noteId) return openN(noteId);
  notes();
}

function showInstantAlertBanner(item) {
  const id = String(item?.id || "al-" + Date.now());
  if (ACTIVE_ALERT_BANNERS.some((x) => x.id === id)) return;
  ACTIVE_ALERT_BANNERS = [{ ...item, id }, ...ACTIVE_ALERT_BANNERS].slice(0, 3);
  renderInstantBannerHost();
  setTimeout(() => dismissInstantBanner(id), 9500);
}

function handleRealtimeNotification(row) {
  if (!row || !row.id) return;
  const ownedGigIds = S.gigs.filter((g) => g.eid === S.user?.id).map((g) => g.id);
  if (shouldSuppressSelfNotification(row, S.user?.id, role(), ownedGigIds)) {
    markNoteDeletedLocal([row.id]);
    sb?.from("notifications").update({ read: true }).eq("id", row.id).then(() => {}).catch(() => {});
    return;
  }
  if (getDeletedNotes().includes(Number(row.id))) return;
  if (S.notes.some((x) => x.id === row.id)) return;
  S.notes = [row, ...S.notes].slice(0, 50);
  chrome();
  if ((route() === "notifications" || route() === "dispatch") && !$("#mod")) render();
  const prefs = getAlertPrefs();
  const tgt = inferNotificationTarget(row, { gigs: S.gigs, apps: S.apps, msgs: S.msgs, role: role() });
  if (role() === "employer") {
    if (tgt.type === "app" && /applied|withdrew/i.test(row.body || "") && prefs.empNewApp === false) return;
    if (tgt.type === "app" && /checked in|checked out|check-in/i.test(row.body || "") && prefs.empCheckInOut === false) return;
    if (tgt.type === "alerts" && /available/i.test(row.body || "") && prefs.empNearbyGiglers === false) return;
    if ((tgt.type === "verify" || tgt.type === "pay") && prefs.empBilling === false) return;
  }
  const icon = tgt.type === "gig" || tgt.type === "gigs" ? "📢" : tgt.type === "chat" ? "💬" : tgt.type === "pay" ? "💸" : tgt.type === "verify" ? "✅" : "🔔";
  const title = tgt.type === "gig" ? "Giglet Instant Alert" : tgt.type === "app" ? "Giglet Dispatch Update" : tgt.type === "alerts" ? "Nearby Gigler Alert" : "Giglet Live Update";
  if (prefs.inApp) {
    showInstantAlertBanner({
      id: `note-${row.id}`,
      icon,
      title,
      body: row.body,
      noteId: row.id,
      gigId: tgt.type === "gig" ? tgt.id : 0,
      actionLabel: tgt.type === "gig" ? "View Gig →" : tgt.type === "app" ? "Open Dispatch →" : "Open →",
    });
  }
  playAlertChime();
  triggerBrowserPush(title, row.body, tgt.type === "app" ? "/dispatch" : "/notifications");
}

function mapGigRow(row) {
  const rawReq = String(row.requirements || "");
  const twlSimMatch = rawReq.match(/\[TWL:(\d+)\|SIM:(\d+)(\|PCA)?\]/i);
  const tagTwl = twlSimMatch ? Number(twlSimMatch[1]) : null;
  const tagSim = twlSimMatch ? Number(twlSimMatch[2]) : null;
  const tagPca = Boolean(twlSimMatch && twlSimMatch[3]);
  const ap = getGigAgePolicy(row);
  const cleanReq =
    rawReq
      .replace(/\s*\[SPLIT_SHIFT\]\s*/gi, " ")
      .replace(/\s*\[TWL:\d+\|SIM:\d+(?:\|PCA)?\]\s*/gi, " ")
      .replace(/\s*\[AGE:(?:18\+|SPLIT_8PM)\]\s*/gi, " ")
      .trim() || "—";
  const sm = normalizeSchedulingMode(row.scheduling_mode || (/\[SPLIT_SHIFT\]/i.test(rawReq) ? "flexible" : "full"));
  const hasExplicitTwl = row.total_worker_limit != null || tagTwl != null;
  const sim = Math.max(1, Math.round(Number(row.simultaneous_staff ?? tagSim ?? (hasExplicitTwl ? 1 : row.slots) ?? 1) || 1));
  const twl = Math.max(1, Math.round(Number(row.total_worker_limit ?? tagTwl ?? row.slots ?? sim) || sim));
  const pca = Boolean(row.partial_coverage_accepted ?? tagPca);
  return {
    id: row.id,
    eid: row.employer_id,
    t: row.title,
    c: row.category,
    m: row.municipality,
    loc: row.location_address || "",
    lat: row.lat != null ? Number(row.lat) : null,
    lng: row.lng != null ? Number(row.lng) : null,
    d: row.work_date,
    h: row.hours_text,
    hr: +row.hours,
    r: +row.rate,
    n: sim,
    sim,
    simultaneous_staff: sim,
    twl,
    total_worker_limit: twl,
    pca,
    partial_coverage_accepted: pca,
    p: row.perks || "—",
    q: cleanReq,
    x: row.description || "",
    st: row.status,
    f: !!row.featured,
    mode: row.mode || "physical",
    sm,
    scheduling_mode: sm,
    ap,
    age_policy: ap,
    rs: row.review_status || "approved",
    rn: row.review_note || "",
    stt: row.start_time,
    ett: row.end_time,
    dl: row.application_deadline || "",
    ac: !!row.affordability_confirmed,
    ca: row.created_at || new Date().toISOString(),
    ct: row.comp_type || "hourly",
    sk: Array.isArray(row.required_skills) ? row.required_skills : [],
  };
}

function handleRealtimeGig(row) {
  if (!row || !row.id) return;
  const mapped = mapGigRow(row);
  const idx = S.gigs.findIndex((g) => g.id === mapped.id);
  if (idx >= 0) S.gigs[idx] = mapped;
  else S.gigs = [mapped, ...S.gigs];

  if ((route() === "gigs" || route() === "map" || route() === "dispatch") && !$("#mod")) render();

  if (idx < 0 && role() === "student") {
    const prefs = getAlertPrefs();
    if (prefs.studentEnabled !== false && doesGigMatchAlertPrefs(mapped, prefs, S.p, { todayIso: tdy() })) {
      const empName = en(mapped);
      const compInfo = formatCompensationSummary(mapped);
      const msg = `${mapped.t} · ${mapped.mode === "online" ? "Remote Online" : mapped.m} · ${compInfo.rateLabel} (${empName})`;
      if (prefs.inApp) {
        showInstantAlertBanner({
          id: `gig-${mapped.id}`,
          icon: "⚡",
          title: "Giglet Instant Alert — New Verified Gig Posted Near You",
          body: msg,
          gigId: mapped.id,
          actionLabel: "Apply Now →",
        });
      }
      playAlertChime();
      triggerBrowserPush("Giglet Instant Alert — New Verified Gig Near You", msg, "/gigs");
    }
  }
}

function stopRealtimeAlerts() {
  if (RT_CHANNEL && sb) {
    try { sb.removeChannel(RT_CHANNEL); } catch {}
  }
  RT_CHANNEL = null;
  RT_UID = null;
}

function initRealtimeAlerts() {
  if (!sb || !S.user?.id) {
    stopRealtimeAlerts();
    return;
  }
  if (RT_UID === S.user.id && RT_CHANNEL) return;
  stopRealtimeAlerts();
  RT_UID = S.user.id;
  try {
    RT_CHANNEL = sb
      .channel(`giglet-live-${S.user.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${S.user.id}` },
        (payload) => handleRealtimeNotification(payload?.new)
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "gigs" },
        (payload) => handleRealtimeGig(payload?.new)
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "applications" },
        async () => {
          const watchApps = route() === "student" || route() === "employer" || route() === "dispatch";
          const changed = await refreshLive(true);
          chrome();
          if (changed && watchApps && !$("#mod") && !dirty()) render();
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        async () => {
          await refreshLive(false);
          chrome();
          if (route() === "inbox" && !$("#mod")) pollInbox();
        }
      )
      .subscribe();
  } catch {}
}

async function toggleAlertPref(key, checked) {
  if (key === "push" && checked) {
    if ("Notification" in window && Notification.permission !== "granted") {
      return requestBrowserPushPermission();
    }
  }
  await saveAlertPrefs({ [key]: !!checked }, { silent: true });
  toast(checked ? `✔ Alert setting enabled` : `Alert setting turned off`);
  render();
}

async function saveAlertFilters(e) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const towns = f.town ? [String(f.town).trim()] : [];
  const categories = f.category ? [String(f.category).trim()] : [];
  const minRate = Math.max(MIN_RATE, Number(f.minRate || MIN_RATE));
  await saveAlertPrefs({
    towns,
    categories,
    minRate,
    compType: f.compType || "",
    scheduleWindow: f.scheduleWindow || "",
    mode: f.mode || "",
    inApp: e.target.elements.inApp ? !!e.target.elements.inApp.checked : true,
    sound: e.target.elements.sound ? !!e.target.elements.sound.checked : true,
    email: e.target.elements.email ? !!e.target.elements.email.checked : false,
  });
  savePrefs({ ...getPrefs(), town: f.town || "", category: f.category || "", minRate: f.minRate || "", window: f.scheduleWindow || "" });
  render();
}

function setDispatchFilter(bucket) {
  DISPATCH_F = bucket || "all";
  render();
}

async function saveNotificationSettingsPanel(e) {
  e.preventDefault();
  const el = e.target.elements;
  const patch = {
    inApp: el.inApp ? !!el.inApp.checked : true,
    sound: el.sound ? !!el.sound.checked : true,
    email: el.email ? !!el.email.checked : false,
  };
  if (el.push) patch.push = !!el.push.checked;
  if (role() === "employer") {
    patch.empNewApp = el.empNewApp ? !!el.empNewApp.checked : true;
    patch.empCheckInOut = el.empCheckInOut ? !!el.empCheckInOut.checked : true;
    patch.empNearbyGiglers = el.empNearbyGiglers ? !!el.empNearbyGiglers.checked : true;
    patch.empBilling = el.empBilling ? !!el.empBilling.checked : true;
  } else {
    const town = el.town ? String(el.town.value || "").trim() : "";
    const category = el.category ? String(el.category.value || "").trim() : "";
    const minRate = Math.max(MIN_RATE, Number(el.minRate?.value || MIN_RATE));
    patch.studentEnabled = el.studentEnabled ? !!el.studentEnabled.checked : true;
    patch.towns = town ? [town] : [];
    patch.categories = category ? [category] : [];
    patch.minRate = minRate;
    patch.compType = el.compType ? String(el.compType.value || "") : "";
    patch.scheduleWindow = el.scheduleWindow ? String(el.scheduleWindow.value || "") : "";
    patch.mode = el.mode ? String(el.mode.value || "") : "";
    savePrefs({ ...getPrefs(), town, category, minRate: String(minRate), window: patch.scheduleWindow });
  }
  await saveAlertPrefs(patch);
  render();
}

function testInstantAlert() {
  const isEmp = role() === "employer";
  showInstantAlertBanner({
    id: `test-${Date.now()}`,
    icon: isEmp ? "📋" : "⚡",
    title: isEmp ? "Giglet Dispatch — Student Application & Shift Update" : "Giglet Instant Alert — New Verified Gig Posted Near You",
    body: isEmp
      ? "Sample update: Maria Santos checked in at Booth Assistant (PIN verified) · Koronadal City."
      : "Sample alert: KCC Booth Assistant · Koronadal City · ₱100/hr (≈ ₱400 est.) — Live alerts fire the moment matching verified gigs open!",
    actionLabel: isEmp ? "Open Dispatch →" : "Browse Gigs →",
    gigId: isEmp ? 0 : (live()[0]?.id || 0),
  });
  playAlertChime();
  triggerBrowserPush(
    isEmp ? "Giglet Dispatch Test" : "Giglet Instant Alert — New Verified Gig Near You",
    "Live desktop/mobile alerts are active!",
    isEmp ? "/dispatch" : "/gigs"
  );
}

async function refreshEmailVerificationStatus() {
  if (!sb) return;
  try {
    await sb.auth.refreshSession();
    const { data, error } = await sb.auth.getUser();
    if (error) return toast(error.message);
    if (data?.user) S.user = data.user;
    if (S.user?.email_confirmed_at) {
      closeM();
      confetti(35);
      toast("✔ Official email verified! Full Giglet features unlocked.");
      chrome();
      render();
    } else {
      toast("Still awaiting confirmation — open the Giglet Official link in your email inbox (or check Spam), then tap again.");
    }
  } catch {
    toast("Could not check email status right now.");
  }
}

async function handleVerifyAction(actionKey) {
  if (!actionKey) return;
  if (actionKey === "verify_email") {
    return verifyModal(S.user?.email || "", !S.user?.email_confirmed_at);
  }
  if (actionKey === "setup_dob") return setupModal();
  if (actionKey === "open_profile") return profile();
  if (actionKey === "verify_phone") return verifyPhoneModal();
  if (actionKey === "open_consent") return openConsentNow();
  if (actionKey === "view_doc" && S.p?.verification_path) return viewC(S.p.verification_path);
  if (actionKey === "upload_biz_doc") {
    TB.e = "verify";
    render();
    setTimeout(() => document.querySelector(".vfile")?.focus(), 80);
    return;
  }
  if (actionKey === "upload_stu_id") {
    TB.s = "verify";
    render();
    setTimeout(() => document.querySelector(".stu-id-file")?.focus(), 80);
    return;
  }
}

function renderVerificationTracker(compact = false) {
  if (!S.user || !S.p) return "";
  const vp = computeVerificationProgress(S.p, S.user, S.cr, { role: role() });
  const rName = vp.role === "employer" ? "Employer" : "Student";
  const badgeCls = vp.isFullyVerified ? "v" : vp.canTransact ? "sun" : "warn";
  const emailConfirmed = !!S.user?.email_confirmed_at;

  if (compact) {
    return `<div class="card verify-tracker compact" style="margin-top:14px">
      <div class="verify-tracker-head">
        <div>
          <span class="chip ${badgeCls}" style="margin:0 0 4px">✅ ${vp.percent}% Verified (${vp.completedCount}/${vp.totalCount})</span>
          <h3 style="margin:0">${esc(rName)} Verification Tracker</h3>
          <p class="note" style="margin:2px 0 0">${esc(vp.statusLabel)}</p>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          ${!emailConfirmed ? `<button type="button" class="btn sm alt" onclick="refreshEmailVerificationStatus()">🔄 Check Email</button>` : ""}
          <button type="button" class="btn sm sun" onclick="TB.${vp.role === "employer" ? "e" : "s"}='verify';render()">Open Full Tracker →</button>
        </div>
      </div>
      <div class="bar" style="margin:10px 0 8px"><i style="width:${vp.percent}%"></i></div>
      <div class="verify-compact-pills">
        ${vp.steps
          .map((st) => `<button type="button" class="verify-step-badge is-${st.state}" ${st.actionKey ? `onclick="handleVerifyAction('${escJsAttr(st.actionKey)}')"` : ""}>${st.state === "verified" ? "✔" : st.state === "pending" ? "⏳" : st.state === "optional" ? "○" : "!"} ${esc(st.title)}</button>`)
          .join("")}
      </div>
    </div>`;
  }

  return `<div class="card verify-tracker">
    <div class="verify-tracker-head">
      <div>
        <span class="chip ${badgeCls}" style="margin:0 0 6px">${vp.isFullyVerified ? "✔ 100% Fully Verified" : vp.canTransact ? "✔ Ready to Transact" : "⏳ Verification Steps Needed"}</span>
        <h2 style="margin:0">✅ ${esc(rName)} Verification Tracker</h2>
        <p class="note" style="margin:4px 0 0">${esc(vp.statusLabel)}</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <div class="verify-pct-ring"><b>${vp.percent}%</b><span>${vp.completedCount}/${vp.totalCount} steps</span></div>
        ${!emailConfirmed ? `<button type="button" class="btn sm alt" onclick="refreshEmailVerificationStatus()">🔄 I Verified Email — Refresh</button>` : ""}
      </div>
    </div>
    <div class="bar" style="margin:12px 0 16px"><i style="width:${vp.percent}%"></i></div>
    <div class="verify-step-list">
      ${vp.steps
        .map(
          (st, idx) => `<div class="verify-step is-${st.state}">
            <div class="verify-step-num">${st.state === "verified" ? "✔" : st.state === "pending" ? "⏳" : idx + 1}</div>
            <div class="verify-step-info">
              <div class="verify-step-title"><b>${esc(st.title)}</b> <span class="verify-step-badge is-${st.state}">${esc(st.statusText)}</span></div>
              <div class="note">${esc(st.detail)}</div>
            </div>
            ${st.actionLabel && st.actionKey ? `<button type="button" class="btn sm ${st.state === "action" ? "sun" : "alt"}" onclick="handleVerifyAction('${escJsAttr(st.actionKey)}')">${esc(st.actionLabel)}</button>` : ""}
          </div>`
        )
        .join("")}
    </div>
  </div>`;
}

function renderInstantAlertsCard() {
  if (!S.user || role() !== "student") return "";
  const ap = getAlertPrefs();
  const pushSupported = typeof window !== "undefined" && "Notification" in window;
  const pushPerm = pushSupported ? Notification.permission : "unsupported";
  return `<div class="card alert-prefs-card" style="margin-bottom:16px">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
      <div>
        <span class="chip v" style="margin:0 0 6px">⚡ Real-Time Instant Gig Alerts</span>
        <h3 style="margin:0 0 4px">Get Notified the Second a Matching Gig Opens</h3>
        <p class="note" style="margin:0">Configure live alerts AND broadcast your availability to nearby verified employers.</p>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="btn sm sun" onclick="openAvailabilityPingModal()">📣 I'm Available — Inform Employers</button>
        <button type="button" class="btn sm alt" onclick="testInstantAlert()">🔔 Test Alert</button>
      </div>
    </div>
    <form class="filter-grid" style="margin:12px 0 8px" onsubmit="saveAlertFilters(event)">
      <select name="town" aria-label="Alert town"><option value="">All South Cotabato Towns</option>${Object.keys(MU).map((m) => `<option ${ap.towns[0] === m ? "selected" : ""}>${m}</option>`).join("")}</select>
      <select name="category" aria-label="Alert category"><option value="">All Categories</option>${CATS.map((c) => `<option ${ap.categories[0] === c ? "selected" : ""}>${c}</option>`).join("")}</select>
      <select name="minRate" aria-label="Minimum rate">${[65, 80, 100, 120].map((r) => `<option value="${r}" ${Number(ap.minRate) === r ? "selected" : ""}>₱${r}+/hr</option>`).join("")}</select>
      <button type="submit" class="btn sm sun">Save Alert Filters</button>
    </form>
    <div class="alert-toggles-row">
      <label class="alert-tgl"><input type="checkbox" ${ap.inApp ? "checked" : ""} onchange="toggleAlertPref('inApp',this.checked)"> ⚡ Live In-App Popups</label>
      <label class="alert-tgl"><input type="checkbox" ${ap.sound ? "checked" : ""} onchange="toggleAlertPref('sound',this.checked)"> 🔊 Alert Chime</label>
      <label class="alert-tgl"><input type="checkbox" ${ap.email ? "checked" : ""} onchange="toggleAlertPref('email',this.checked)"> 📧 Email Gig Alerts</label>
      ${
        pushSupported
          ? pushPerm === "granted"
            ? `<label class="alert-tgl"><input type="checkbox" ${ap.push ? "checked" : ""} onchange="toggleAlertPref('push',this.checked)"> 📲 Browser Push Alerts</label>`
            : `<button type="button" class="btn sm alt" onclick="requestBrowserPushPermission()">📲 Enable Browser Push (${esc(pushPerm)})</button>`
          : ""
      }
    </div>
  </div>`;
}

function openAvailabilityPingModal() {
  if (needStu()) return;
  if (!can()) return toast("Complete your age verification and guardian consent first before alerting employers.");
  const town = S.p?.municipality || "Koronadal City";
  modal(`<h2>📣 Inform Local Employers You're Available</h2>
    <p class="note">Verified employers in your selected town will immediately receive an in-app notification that you are ready for gigs — and you'll receive a confirmation notice right back!</p>
    <form onsubmit="sendAvailabilityPing(event)">
      <label>Target City / Municipality</label>
      <select name="town">${muOpts(town)}</select>
      <label>Short note to employers (optional, e.g. available skills / free hours)</label>
      <input name="note" maxlength="140" placeholder="e.g. Free Sat–Sun 9AM–5PM · Experienced in Booth Assisting & Encoding">
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
        <button type="submit" class="btn sun">📣 Notify Local Employers Now</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
}

async function sendAvailabilityPing(e) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const b = e.target.querySelector("button.sun");
  if (b) b.disabled = true;
  try {
    const r = await sb.rpc("notify_employers_availability", {
      p_town: String(f.town || S.p?.municipality || "Koronadal City").trim(),
      p_note: String(f.note || "").trim() || null,
    });
    if (r.error) {
      return toast(
        /notify_employers_availability|does not exist/i.test(r.error.message)
          ? "Run the updated giglet-supabase-complete.sql in Supabase SQL Editor to enable live employer pings."
          : r.error.message
      );
    }
    closeM();
    await load();
    confetti(30);
    toast(`📣 ${Number(r.data || 0)} verified employer(s) in ${f.town} informed! Confirmation saved in Notifications.`);
    render();
  } finally {
    if (b) b.disabled = false;
  }
}

function openAnnounceGigModal(gigId) {
  const g = gg(gigId);
  if (!g) return;
  if (!S.p?.verified) return toast("Admin verification is required before alerting students.");
  if (g.st !== "open" || g.rs !== "approved") return toast("Only open, approved gigs can be announced to students.");
  const preview = buildGigBroadcastMessage(g, myName(), "");
  modal(`<h2>📢 Inform Students About This Gig</h2>
    <p class="note">Send an instant notification to matching Giglers in <b>${esc(g.mode === "online" ? "Online / All Towns" : g.m)}</b> (plus students with Instant Alerts enabled) and receive a confirmation receipt back.</p>
    <div class="card" style="box-shadow:none;background:var(--pale);margin-bottom:12px"><b>Preview Alert:</b><br><span class="note">${esc(preview.studentAlert)}</span></div>
    <form onsubmit="sendGigStudentAlert(event,${g.id})">
      <label>Add a custom message to students (optional)</label>
      <input name="note" maxlength="140" placeholder="e.g. Free merienda included · Urgently hiring for Saturday!">
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
        <button type="submit" class="btn sun">📢 Inform Matching Students Now</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
}

async function sendGigStudentAlert(e, gigId) {
  e.preventDefault();
  const note = String(new FormData(e.target).get("note") || "").trim();
  const b = e.target.querySelector("button.sun");
  if (b) b.disabled = true;
  try {
    const r = await sb.rpc("notify_students_for_gig", {
      p_gig_id: gigId,
      p_note: note || null,
    });
    if (r.error) {
      return toast(
        /notify_students_for_gig|does not exist/i.test(r.error.message)
          ? "Run the updated giglet-supabase-complete.sql in Supabase SQL Editor first."
          : r.error.message
      );
    }
    closeM();
    await load();
    confetti(35);
    toast(`📢 ${Number(r.data || 0)} matching student(s) notified!`);
    render();
  } finally {
    if (b) b.disabled = false;
  }
}

/* ---------- Cloudflare Turnstile / Human Check & Shared Security Helpers ---------- */
let CAPTCHA_ST = { status: "idle", ok: false, token: "" };

async function loadAuthCaptchaConfig() {
  if (CAPTCHA_CFG !== null) return CAPTCHA_CFG;
  try {
    const r = await fetch(apiUrl("/api/auth-email"));
    const j = r.ok ? await r.json().catch(() => ({})) : {};
    CAPTCHA_CFG = { turnstileSiteKey: String(j.turnstileSiteKey || "").trim() };
  } catch {
    CAPTCHA_CFG = { turnstileSiteKey: "" };
  }
  return CAPTCHA_CFG;
}

function loadTurnstileScript() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (TURNSTILE_SCRIPT_PROMISE) return TURNSTILE_SCRIPT_PROMISE;
  TURNSTILE_SCRIPT_PROMISE = new Promise((res) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.defer = true;
    s.onload = () => res(window.turnstile || null);
    s.onerror = () => res(null);
    document.head.appendChild(s);
  });
  return TURNSTILE_SCRIPT_PROMISE;
}

async function mountTurnstileIfNeeded() {
  const cfg = await loadAuthCaptchaConfig();
  const host = $("#turnstile-widget");
  if (!cfg.turnstileSiteKey || !host) return;
  const ts = await loadTurnstileScript();
  const el = $("#turnstile-widget");
  if (!ts || !el || !el.isConnected) return;
  try {
    if (TURNSTILE_WIDGET_ID !== null && ts.remove) {
      try { ts.remove(TURNSTILE_WIDGET_ID); } catch {}
    }
    TURNSTILE_WIDGET_ID = ts.render(el, {
      sitekey: cfg.turnstileSiteKey,
      theme: isThemeDark(getSiteTheme()) ? "dark" : "light",
      callback: (token) => {
        CAPTCHA_ST = { status: "done", ok: true, token: String(token || "") };
        const box = $("#pond-captcha-box");
        if (box) box.classList.add("verified");
      },
      "expired-callback": () => {
        CAPTCHA_ST = { status: "idle", ok: false, token: "" };
        const box = $("#pond-captcha-box");
        if (box) box.classList.remove("verified");
      },
      "error-callback": () => {
        CAPTCHA_ST = { status: "idle", ok: false, token: "" };
      },
    });
  } catch {}
}

function resetCaptcha(updateDom = true) {
  CAPTCHA_ST = { status: "idle", ok: false, token: "" };
  if (TURNSTILE_WIDGET_ID !== null && window.turnstile?.reset) {
    try { window.turnstile.reset(TURNSTILE_WIDGET_ID); } catch {}
  }
  if (updateDom && !CAPTCHA_CFG?.turnstileSiteKey) {
    const box = $("#pond-captcha-box");
    if (box) box.outerHTML = renderCaptchaBox();
  }
}

function toggleCaptcha() {
  if (CAPTCHA_CFG?.turnstileSiteKey) return;
  if (CAPTCHA_ST.ok) return;
  CAPTCHA_ST = { status: "done", ok: true, token: "local-human-check" };
  const box = $("#pond-captcha-box");
  if (box) box.outerHTML = renderCaptchaBox();
  const errBox = $("#auth-err-box");
  if (errBox && /human verification|not a robot/i.test(errBox.textContent || "")) {
    errBox.innerHTML = "";
  }
}

const refreshCaptcha = (updateDom = true) => resetCaptcha(updateDom);
const pickCaptcha = () => toggleCaptcha();

function renderCaptchaBox() {
  const siteKey = String(CAPTCHA_CFG?.turnstileSiteKey || "").trim();
  const busy = CAPTCHA_ST.status === "busy";
  const ok = CAPTCHA_ST.ok;
  if (siteKey) {
    return `<div class="rc-box turnstile-slot ${ok ? "verified" : ""}" id="pond-captcha-box">
      <div id="turnstile-widget" aria-label="Cloudflare Turnstile human verification"></div>
    </div>`;
  }
  return `<div class="rc-box ${ok ? "verified" : ""}" id="pond-captcha-box">
    <div class="rc-left">
      <button type="button" class="rc-check ${busy ? "busy" : ""} ${ok ? "ok" : ""}" onclick="toggleCaptcha()" aria-label="I am not a robot" aria-checked="${ok ? "true" : "false"}" role="checkbox">
        ${busy ? '<span class="rc-spinner" aria-hidden="true"></span>' : ok ? '<svg class="rc-tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4.5 4.5L19 7" fill="none" stroke="#18A957" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ""}
      </button>
      <button type="button" class="rc-label" onclick="toggleCaptcha()">I'm not a robot</button>
    </div>
    <div class="rc-right">
      <svg class="rc-emblem" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="18" fill="none" stroke="#1B462B" stroke-width="4"/>
        <path d="M16 24l5.5 5.5L33 18" fill="none" stroke="#18A957" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <span class="rc-brand">Giglet Shield</span>
      <span class="rc-links"><a href="/privacy" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();priv();}">Privacy</a> - <a href="/terms" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();terms();}">Terms</a></span>
    </div>
  </div>`;
}

let AUTO_LABEL_SEQ = 0;
function associateFormLabels(root = document) {
  if (!root?.querySelectorAll) return;
  root.querySelectorAll("label:not([for])").forEach((lbl) => {
    if (lbl.querySelector("input, select, textarea")) return;
    let sib = lbl.nextElementSibling;
    while (sib && !/^(INPUT|SELECT|TEXTAREA)$/.test(sib.tagName)) {
      if (sib.matches?.(".auth-pw-wrap, .pin-addr-row, .input-wrap, div") && sib.querySelector("input, select, textarea")) {
        sib = sib.querySelector("input, select, textarea");
        break;
      }
      if (sib.tagName === "LABEL") {
        sib = null;
        break;
      }
      sib = sib.nextElementSibling;
    }
    if (sib && /^(INPUT|SELECT|TEXTAREA)$/.test(sib.tagName) && sib.type !== "hidden") {
      if (!sib.id) sib.id = `gf-${++AUTO_LABEL_SEQ}`;
      lbl.htmlFor = sib.id;
    }
  });
}

async function loadEmployerPins(gigId = null) {
  if (!sb || !S.user || !["employer", "admin"].includes(role())) return {};
  try {
    const { data } = await sb.auth.getSession();
    const token = data?.session?.access_token;
    if (token) {
      const r = await fetch(apiUrl("/api/shift-validate"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: "get_pin", ...(gigId ? { gigId } : {}) }),
      });
      if (r.ok) {
        const j = await r.json().catch(() => ({}));
        if (j?.ok && j.pins && typeof j.pins === "object") {
          EMP_PINS = gigId ? { ...EMP_PINS, ...j.pins } : j.pins;
          return EMP_PINS;
        }
      }
    }
  } catch {}
  try {
    const rpcRes = await sb.rpc("get_employer_application_pins", { p_gig_id: gigId || null });
    if (!rpcRes.error && Array.isArray(rpcRes.data)) {
      const next = gigId ? { ...EMP_PINS } : {};
      rpcRes.data.forEach((row) => {
        if (row?.application_id && row?.pin_code) next[String(row.application_id)] = String(row.pin_code);
      });
      EMP_PINS = next;
    }
  } catch {}
  return EMP_PINS;
}

async function submitStructuredTicketRpc(kind, topic, message, appId = null) {
  if (!sb || !S.user) {
    return { data: null, error: { message: "Sign in required." } };
  }
  const cleanMsg = sanitizePublicContactMessage(message);
  return sb.rpc("submit_structured_ticket", {
    p_kind: kind,
    p_topic: topic,
    p_message: cleanMsg || topic,
    p_app_id: appId || null,
  });
}

function collectBackupState() {
  return {
    saved: S.saved,
    recent: S.recent,
    certs: getCerts(),
    prefs: getPrefs(),
    avail: getAvail(),
    port: getPortfolio(),
    priv: getPrivacy(),
    short: getShortlist(),
    game: getGameStats(),
    cashOuts: getCashOuts(),
    feeSettlements: getFeeSettlements(),
    archivedGigs: getArchivedGigs(),
    hiddenApps: getHiddenApps(),
    themeCustom: getSiteTheme(),
    goalPhp: getEarningsGoal(),
    classSchedule: getClassSchedule(),
    alertPrefs: getAlertPrefs(),
    lang: S.lang,
    updatedAt: new Date().toISOString(),
  };
}

let SYNC_TIMER = null;
function syncCloudBackup(immediate = false) {
  if (!sb || !S.user || !S.p) return;
  const run = async () => {
    try {
      const state = collectBackupState();
      S.p.app_state = state;
      const res = await sb.from("profiles").update({ app_state: state }).eq("id", S.user.id);
      if (!res.error) CLOUD_SYNCED_AT = new Date().toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" });
    } catch {}
  };
  if (immediate) return run();
  clearTimeout(SYNC_TIMER);
  SYNC_TIMER = setTimeout(run, 450);
}

function hydrateCloudBackup() {
  if (!S.user) return;
  const cloud = (S.p && typeof S.p.app_state === "object" && S.p.app_state) ? S.p.app_state : {};
  const gCerts = readStore("certs_guest", []);
  const gGame = readStore("game_guest", { best: 0, plays: 0, xp: 0, coins: 0, lastScore: 0, hat: "" });
  const gPrefs = readStore("prefs_guest", null);
  const gAvail = readStore("avail_guest", {});
  const gPort = readStore("port_guest", null);

  const mergedSaved = [...new Set([...(S.saved || []), ...(cloud.saved || [])])];
  if (mergedSaved.length !== (S.saved || []).length) {
    S.saved = mergedSaved;
    ss("saved", JSON.stringify(S.saved));
  }
  const mergedRecent = [...new Set([...(S.recent || []), ...(cloud.recent || [])])].slice(0, 12);
  if (mergedRecent.length !== (S.recent || []).length) {
    S.recent = mergedRecent;
    ss("recent", JSON.stringify(S.recent));
  }

  const mergedCerts = [...new Set([...getCerts(), ...gCerts, ...(cloud.certs || [])])];
  writeStore(ukey("certs"), mergedCerts);

  const localGame = getGameStats();
  const cloudGame = cloud.game || {};
  const mergedGame = {
    best: Math.max(localGame.best || 0, gGame.best || 0, cloudGame.best || 0),
    plays: Math.max(localGame.plays || 0, gGame.plays || 0, cloudGame.plays || 0),
    xp: Math.max(localGame.xp || 0, gGame.xp || 0, cloudGame.xp || 0),
    coins: Math.max(localGame.coins || 0, gGame.coins || 0, cloudGame.coins || 0),
    lastScore: localGame.lastScore || cloudGame.lastScore || gGame.lastScore || 0,
    hat: localGame.hat || cloudGame.hat || gGame.hat || "",
  };
  writeStore(ukey("game"), mergedGame);

  const curPrefs = getPrefs();
  if (!curPrefs.town && !curPrefs.category && (cloud.prefs || gPrefs)) {
    writeStore(ukey("prefs"), { ...curPrefs, ...(gPrefs || {}), ...(cloud.prefs || {}) });
  }
  const curAvail = getAvail();
  const mergedAvail = { ...(cloud.avail || {}), ...gAvail, ...curAvail };
  if (Object.keys(mergedAvail).length) writeStore(ukey("avail"), mergedAvail);

  const curPort = getPortfolio();
  if ((!curPort.bio && (cloud.port?.bio || gPort?.bio)) || (!curPort.avatar && (cloud.port?.avatar || gPort?.avatar))) {
    writeStore(ukey("port"), {
      bio: curPort.bio || cloud.port?.bio || gPort?.bio || "",
      links: curPort.links?.some(Boolean) ? curPort.links : (cloud.port?.links || gPort?.links || ["", "", ""]),
      avatar: curPort.avatar || cloud.port?.avatar || gPort?.avatar || "",
      avatarCustom: curPort.avatarCustom || cloud.port?.avatarCustom || gPort?.avatarCustom || null,
    });
  }
  if (cloud.priv) writeStore(ukey("priv"), { ...cloud.priv, ...getPrivacy() });
  if (cloud.alertPrefs) writeStore(ukey("alert_prefs"), normalizeAlertPrefs(cloud.alertPrefs, S.p));
  if (Array.isArray(cloud.short)) {
    writeStore(ukey("short"), [...new Set([...getShortlist(), ...cloud.short])]);
  }
  if (Array.isArray(cloud.cashOuts) && cloud.cashOuts.length) {
    const curCo = getCashOuts();
    const seen = new Set(curCo.map((x) => x.ref));
    const mergedCo = [...curCo, ...cloud.cashOuts.filter((x) => x && x.ref && !seen.has(x.ref))].slice(0, 30);
    writeStore(ukey("cashouts"), mergedCo);
  }
  if (Array.isArray(cloud.feeSettlements) && cloud.feeSettlements.length) {
    const curFs = getFeeSettlements();
    const seenFs = new Set(curFs.map((x) => x.ref));
    const mergedFs = [...curFs, ...cloud.feeSettlements.filter((x) => x && x.ref && !seenFs.has(x.ref))].slice(0, 20);
    writeStore(ukey("feeset"), mergedFs);
  }
  if (Array.isArray(cloud.archivedGigs) && cloud.archivedGigs.length) {
    writeStore(ukey("archived_gigs"), [...new Set([...readStore(ukey("archived_gigs"), []), ...cloud.archivedGigs].map(Number).filter((x) => x > 0))]);
  }
  if (Array.isArray(cloud.hiddenApps) && cloud.hiddenApps.length) {
    writeStore(ukey("hidden_apps"), [...new Set([...readStore(ukey("hidden_apps"), []), ...cloud.hiddenApps].map(Number).filter((x) => x > 0))]);
  }
  if (cloud.themeCustom && typeof cloud.themeCustom === "object") {
    writeStore(ukey("site_theme"), normalizeSiteTheme(cloud.themeCustom));
  }
  if (cloud.goalPhp) {
    writeStore(ukey("goal"), Number(cloud.goalPhp) || 2500);
  }
  applySiteTheme();
  if (cloud.updatedAt) CLOUD_SYNCED_AT = dstr(cloud.updatedAt) || "Synced";

  // Push any newly migrated guest/local progress up to Supabase
  if (gCerts.length || (gGame.best || 0) > (cloudGame.best || 0) || mergedSaved.length > (cloud.saved || []).length || !cloud.updatedAt) {
    syncCloudBackup(true);
  }
}

async function syncNow() {
  if (!S.user) return toast("Log in first to sync your account backup.");
  await syncCloudBackup(true);
  toast("Account data backed up to Giglet cloud! ☁️");
  render();
}

function downloadBackup() {
  const payload = {
    app: "Giglet",
    exportedAt: new Date().toISOString(),
    account: S.user ? { id: S.user.id, email: S.user.email, role: role(), name: myName() } : { mode: "guest" },
    profile: S.p || null,
    state: collectBackupState(),
  };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
  a.download = `giglet-backup-${tdy()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast("Backup file downloaded!");
}

const $ = (s) => document.querySelector(s);
const T = () => getTX(S.lang);
const gg = (id) => S.gigs.find((g) => g.id == id);
const P = (g) => calculatePay(g);
const effHrs = (g) => computeEffectiveHours(g);
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const escJsAttr = (s) =>
  esc(String(s ?? "").replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\r?\n/g, "\\n"));

const tdy = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const CLEAN_PATH_ROUTES = new Set([
  "gigs", "map", "about", "fees", "plans", "login", "signup", "reset",
  "inbox", "notifications", "dispatch", "settings", "student", "employer", "admin",
  "faq", "safety", "parents", "hire", "contact", "play", "learn", "terms", "privacy",
]);

const ROUTE_SEO = {
  home: ["Giglet – Small Gigs. Big Opportunities.", "Safety-focused, verified one-day physical & online gigs built for students (15+) and open to adult Giglers across South Cotabato. Keep 100% of ₱65+/hr pay."],
  gigs: ["Find Gigs in South Cotabato – Giglet", "Browse verified one-day physical and online gigs across Koronadal, Polomolok, Tupi, Surallah, and nearby towns. Keep 100% of your pay."],
  map: ["South Cotabato Pond Map – Active Physical Gigs | Giglet", "Explore verified physical shifts across South Cotabato towns with clear distance sorting and privacy protection for private residences."],
  hire: ["Hire a Gigler – Verified Local Short-Term Help | Giglet", "Post verified one-day gigs in South Cotabato, preview fee breakdowns upfront, verify 4-digit check-ins, and manage shifts in Giglet Dispatch."],
  dispatch: ["Giglet Dispatch – Student Application & Shift Update", "Track real-time gig applications, 4-digit check-ins, shift status, cancellations, replacements, and wage settlements."],
  settings: ["Notification Preferences & Instant Alerts – Giglet", "Configure Giglet Instant Alerts for new verified gigs near you and Employer Dispatch notifications across In-App, Chime, Push, and Email."],
  learn: ["Learning Corner & Pond Hop – Giglet", "Complete 3-minute job-readiness quizzes, earn Readiness Micro-Certificates, and play optional Pond Hop."],
  play: ["Pond Hop Arcade (Optional) – Giglet", "Play optional Pond Hop inside Giglet to unlock frog companion accessories and bonus XP."],
  fees: ["Fees & Pricing – Giglet", "₱0 worker fees and zero subscriptions. Employers pay ₱20 only per completed worker-gig; cancelled or absent shifts cost ₱0."],
  plans: ["Fees & Pricing – Giglet", "₱0 worker fees and zero subscriptions. Employers pay ₱20 only per completed worker-gig; cancelled or absent shifts cost ₱0."],
  safety: ["Safety Center & Safeguards – Giglet", "How Giglet enforces age 15+ eligibility, 3-doc guardian consent for 15–17 minors, class-hours guard, and AI chat screening."],
  parents: ["Parent & Guardian Portal – Giglet", "Review active guardian consents, check what guardians can see under RA 10173, or revoke approval anytime."],
  about: ["About Giglet – Mission & Transparency", "Discover how Giglet connects South Cotabato students (15+) and adult Giglers with verified local businesses with ₱0 student deductions."],
  faq: ["Frequently Asked Questions – Giglet", "Answers on eligibility, guardian consent, ₱20 completed-worker fees, Trust Score formula, and Giglet Dispatch."],
  contact: ["Support & Help Center – Giglet", "Contact Giglet Support at support@giglet.site, report concerns with SLA tracking, or check existing support tickets."],
  terms: ["Terms of Use – Giglet", "Rules, eligibility, wage floors, anti-fee protections, and safe meetup standards on Giglet."],
  privacy: ["Privacy Policy & Data Protection (RA 10173) – Giglet", "How Giglet collects, secures, retains, and deletes personal data and guardian documents under RA 10173, including DPO contact details."],
  signup: ["Create Account – Giglet", "Join Giglet as a South Cotabato student (15+), adult Gigler, or local employer."],
  login: ["Log In – Giglet", "Log in to your Giglet Gigler, employer, or admin account to manage shifts, Dispatch, and payouts."],
  reset: ["Reset Password – Giglet", "Reset your Giglet account password securely via email."],
  notFound: ["Page Not Found (404) – Giglet", "The page you requested could not be found on Giglet."],
};

const route = () => {
  const h = location.hash.slice(1);
  if (h && !h.startsWith("access_token=") && !h.startsWith("error=") && !h.startsWith("type=")) {
    const hKey = h.split("?")[0];
    if (hKey === "home" || CLEAN_PATH_ROUTES.has(hKey) || hKey.startsWith("passport-") || hKey.startsWith("consent-")) return hKey;
    return "notFound";
  }
  const seg = location.pathname.replace(/^\/+|\/+$/g, "").split("/")[0].toLowerCase();
  if (!seg) return "home";
  if (CLEAN_PATH_ROUTES.has(seg)) return seg;
  return "notFound";
};
const go = (r) => {
  const raw = String(r || "home").replace(/^#/, "");
  const [rawPath, rawQuery] = raw.split("?");
  const clean = rawPath || "home";
  if (clean === "home" || CLEAN_PATH_ROUTES.has(clean)) {
    const base = clean === "home" ? "/" : `/${clean}`;
    const target = rawQuery ? `${base}?${rawQuery}` : base;
    try {
      if (location.pathname + location.search !== target || location.hash) {
        history.pushState(null, "", target);
      }
      render();
      scrollTopSmooth();
      if (clean === "parents") {
        const pt = new URLSearchParams(rawQuery ? `?${rawQuery}` : location.search).get("token");
        if (pt && GUARDIAN_PORTAL_DATA?.token !== pt) lookupGuardianPortal(null, pt);
      }
      return;
    } catch {}
  }
  if (location.hash.slice(1) === clean) {
    render();
    scrollTopSmooth();
  } else {
    location.hash = clean;
  }
};

const toast = (m) => {
  document.querySelectorAll(".toast").forEach((el) => el.remove());
  const t = document.createElement("div");
  t.className = "toast";
  t.setAttribute("role", "status");
  t.textContent = m;
  document.body.append(t);
  setTimeout(() => t.remove(), 3400);
};

const fmt = (d) => (d ? new Date(d + "T00:00").toLocaleDateString("en-PH", { month: "short", day: "numeric" }) : "");
const hm = (t) => (t ? new Date(t).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" }) : "");
const tm = hm;
const dstr = (t) => (t ? new Date(t).toLocaleDateString("en-PH", { month: "short", day: "numeric" }) : "");
const pad2 = (n) => String(n).padStart(2, "0");
const t12 = (t) => {
  const [h0, m] = String(t || "00:00").split(":").map(Number);
  const ap = h0 >= 12 ? "PM" : "AM";
  const h = h0 % 12 || 12;
  return `${h}:${pad2(m)} ${ap}`;
};
const tmin = (t) => {
  const [h, m] = String(t || "00:00").split(":").map(Number);
  return h * 60 + m;
};

const en = (g) => S.emp[g?.eid]?.name || "Employer";
const ver = (g) => {
  const e = S.emp[g?.eid];
  return !!(e && e.verified && !e.suspended);
};
const live = () =>
  S.gigs
    .filter((g) => g.st === "open" && !S.emp[g.eid]?.suspended && !isGigExpired(g, tdy()))
    .sort((a, b) => (b.f ? 1 : 0) - (a.f ? 1 : 0));

const role = () => {
  if (S.p?.role === "admin") return "admin";
  return S.p?.role || S.user?.user_metadata?.role || null;
};
const dash = () => role() || "login";
const myName = () => {
  if (role() === "admin") {
    const nm = String(S.p?.full_name || "").trim();
    if (!nm || /^(usegiglet\.ph\+admin|admin|gigler)$/i.test(nm)) return "Giglet Admin";
    return nm;
  }
  return S.p?.business_name || S.p?.full_name || S.user?.user_metadata?.business_name || S.user?.user_metadata?.full_name || "Gigler";
};
const mine = () => S.apps.filter((a) => a.student_id === S.user?.id);
const dn = () => mine().filter((a) => a.status === "Completed");
const pst = (a) => a.pay_status || "unpaid";
const appPay = (a, g = gg(a?.gig_id)) => (g ? calculateApplicationPay(a, g) : 0);
const amt = (a) => appPay(a, gg(a?.gig_id));
const filled = (g) => computeSlotAvailability(g, S.apps, S.gigCoverage?.[g?.id]).acceptedCount;

function gigTimeline(g) {
  if (!g) return null;
  const isOwnerOrAdmin = (S.user?.id && g.eid === S.user.id) || role() === "admin";
  if (isOwnerOrAdmin) return buildShiftCoverageTimeline(g, S.apps);
  if (S.gigCoverage?.[g.id]?.intervals?.length) return S.gigCoverage[g.id];
  return buildShiftCoverageTimeline(g, S.apps);
}

function renderShiftCoverageTimeline(tl, opts = {}) {
  const g = opts.gig || (tl?.gigId ? gg(tl.gigId) : null);
  const forGig = g ? S.apps.filter((a) => a.gig_id === g.id) : [];
  const sum = g
    ? summarizeGigStaffing(g, forGig, tl)
    : tl
      ? {
          gigId: tl.gigId,
          schedulingMode: tl.schedulingMode || "full",
          totalHours: tl.totalHours || 0,
          positionsRequested: tl.totalWorkerLimit ?? tl.simultaneousStaff ?? 1,
          acceptedCount: tl.uniqueAcceptedCount ?? 0,
          pendingCount: tl.pendingAppsCount ?? 0,
          waitlistedCount: tl.waitlistedAppsCount ?? 0,
          remainingPositions: Math.max(0, (tl.totalWorkerLimit ?? 1) - (tl.uniqueAcceptedCount ?? 0)),
          isFull: !!tl.isFullyStaffed || !!tl.totalWorkerLimitReached,
          isClosed: !!tl.partialCoverageAccepted,
          partialCoverageAccepted: !!tl.partialCoverageAccepted,
          openWindows: tl.schedulingMode === "flexible" ? (tl.understaffedGaps || []) : [],
          assignedShifts: [],
          committedFeePhp: tl.currentCommittedFeePhp ?? 0,
          maxFeePhp: tl.estimatedMaxFeePhp ?? FEE,
        }
      : null;
  if (!sum) return "";

  const isFlex = sum.schedulingMode === "flexible";
  const allowPick = !!opts.allowPick && isFlex && !sum.partialCoverageAccepted && sum.remainingPositions > 0;
  const showEmployerActions = !!opts.showEmployerActions;
  const employerGigId = opts.employerGigId || (showEmployerActions ? sum.gigId : null);
  const pct = sum.positionsRequested > 0 ? Math.min(100, Math.round((sum.acceptedCount / sum.positionsRequested) * 100)) : 0;
  const isEmployerOrAdmin = (g && g.eid === S.user?.id) || role() === "admin";

  const flexWindowsHtml = isFlex
    ? `${
        isEmployerOrAdmin && sum.assignedShifts.length
          ? `<div style="margin-top:8px">
               <span class="note" style="font-weight:700">👥 Assigned worker shifts (${sum.assignedShifts.length}):</span>
               <div class="shift-gap-list">
                 ${sum.assignedShifts
                   .map((as) => {
                     const nm = S.stu[as.studentId]?.full_name || "Confirmed Gigler";
                     return `<span class="chip v" style="margin:0">${esc(nm)}: ${esc(formatClockLabel(as.startTime))} – ${esc(formatClockLabel(as.endTime))}</span>`;
                   })
                   .join("")}
               </div>
             </div>`
          : ""
      }${
        sum.openWindows.length
          ? `<div style="margin-top:8px">
               <span class="note" style="font-weight:700">${allowPick ? "⚡ Tap an available shift window to prefill your hours:" : "🕒 Open shift windows:"}</span>
               <div class="shift-gap-list">
                 ${sum.openWindows
                   .map((gp) => {
                     const txt = `${gp.label}${gp.remainingPositions > 1 ? ` (${gp.remainingPositions} needed)` : ""}`;
                     return allowPick
                       ? `<button type="button" class="shift-gap-btn" onclick="pickGapSlot('${escJsAttr(gp.startTime)}','${escJsAttr(gp.endTime)}')">+ ${esc(txt)}</button>`
                       : `<span class="chip warn" style="margin:0">${esc(txt)}</span>`;
                   })
                   .join("")}
               </div>
             </div>`
          : `<div class="note txt-ok" style="margin-top:6px;font-weight:700">✅ All shift hours are covered (${sum.acceptedCount}/${sum.positionsRequested} workers confirmed).</div>`
      }`
    : `<div class="staff-prog-bar" aria-label="${sum.acceptedCount} of ${sum.positionsRequested} positions filled"><i style="width:${pct}%"></i></div>
       <p class="note" style="margin:2px 0 0">${
         sum.remainingPositions <= 0
           ? `✅ All <b>${sum.acceptedCount}/${sum.positionsRequested}</b> full-shift positions are filled — applications auto-closed.`
           : `<b>${sum.acceptedCount}/${sum.positionsRequested}</b> position${sum.positionsRequested === 1 ? "" : "s"} filled · Every accepted Gigler covers the full shift. Pending apps are not counted as hired.`
       }</p>`;

  const feasibilityHtml = sum.partialCoverageAccepted
    ? `<div class="shift-warn-box ok">
         <b>✔ Partial Coverage Accepted (${sum.acceptedCount}/${sum.positionsRequested} unique workers)</b>
         <p class="note" style="margin:4px 0 0">Employer finalized this shift with partial coverage and closed applications. Giglet bills ₱${FEE} × ${sum.acceptedCount} completed worker(s) = <b>₱${sum.committedFeePhp}</b> max.</p>
       </div>`
    : tl?.cannotCoverReason
      ? `<div class="shift-warn-box">
           <b>⚠️ Selected applicants leave uncovered shift hours</b>
           <p class="note" style="margin:4px 0 0">${esc(tl.cannotCoverReason)}</p>
           ${
             employerGigId
               ? `<div class="shift-warn-actions">
                    <button type="button" class="btn sm sun" onclick="openIncreaseLimitModal(${employerGigId})">➕ Increase Worker Limit</button>
                    ${sum.acceptedCount >= 1 ? `<button type="button" class="btn sm alt" onclick="openAcceptPartialModal(${employerGigId})">✔ Accept Partial Coverage</button>` : ""}
                    <span class="note">or tap <b>🕒 Adjust Hours</b> on an accepted worker below.</span>
                  </div>`
               : ""
           }
         </div>`
      : "";

  return `<div class="shift-tl-box">
    <div class="shift-tl-head">
      <div>
        <span class="chip ${isFlex ? "sun" : "v"}" style="margin:0">${isFlex ? "🔀 Flexible / Split-Shift" : "🕒 Full-Shift"}</span>
        <b style="margin-left:6px">Staffing &amp; Applications (${sum.totalHours}h)</b>
      </div>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
        <span class="chip ${sum.remainingPositions <= 0 ? "v" : "sun"}" style="margin:0">${sum.acceptedCount}/${sum.positionsRequested} Hired${sum.remainingPositions > 0 ? ` · ${sum.remainingPositions} left` : " · Full"}</span>
        ${showEmployerActions && isFlex ? `<button type="button" class="btn sm ${tl?.isFullyStaffed ? "sun" : "alt"}" onclick="markGigFilled(${sum.gigId})">✔ Mark Fully Staffed</button>` : ""}
      </div>
    </div>
    <div class="staff-counters">
      <div class="staff-counter-card"><span>Requested</span><b>${sum.positionsRequested}</b></div>
      <div class="staff-counter-card warn"><span>Pending</span><b>${sum.pendingCount}</b></div>
      <div class="staff-counter-card accent"><span>Accepted</span><b>${sum.acceptedCount}</b></div>
      <div class="staff-counter-card"><span>Remaining</span><b>${sum.remainingPositions}</b></div>
    </div>
    <p class="note" style="margin:4px 0 0">💳 Flat Giglet fee: ₱${FEE}/completed unique worker (currently ₱${sum.committedFeePhp} · max ₱${sum.maxFeePhp}).</p>
    ${flexWindowsHtml}
    ${feasibilityHtml}
  </div>`;
}

function pickGapSlot(startTime, endTime) {
  const sEl = $("#avs");
  const eEl = $("#ave");
  if (sEl) sEl.value = startTime;
  if (eEl) eEl.value = endTime;
  if ($("#avs-lbl")) $("#avs-lbl").textContent = formatClockLabel(startTime);
  if ($("#ave-lbl")) $("#ave-lbl").textContent = formatClockLabel(endTime);
  syncApplyAvailability();
}
const getBestConsentReq = (reqs = []) => {
  const list = Array.isArray(reqs) ? reqs : [];
  return (
    list.find((c) => c.status === "approved" && hasAllConsentDocs(c)) ||
    list.find((c) => c.status === "submitted" && hasAllConsentDocs(c)) ||
    list[0] ||
    null
  );
};
const approvedConsentReq = () =>
  (S.crs_me || []).find((c) => c.status === "approved" && hasAllConsentDocs(c)) ||
  (S.cr?.status === "approved" && hasAllConsentDocs(S.cr) ? S.cr : null);
const can = () => isStudentEligibleToApply(S.p, approvedConsentReq());
const safeUrl = (u) => {
  const s = String(u || "").trim();
  return /^https?:\/\//i.test(s) ? s : "";
};
const needsSetup = () => {
  if (!S.user || !S.p) return false;
  const r = role();
  if (r === "admin") return false;
  if (!S.p.municipality) return true;
  if (r === "student" && !S.p.birthdate) return true;
  return false;
};
const setupBanner = () =>
  needsSetup()
    ? `<div class="setup-banner"><div><h3>Finish your Giglet profile</h3><p class="note">Add your account role, town${role() === "student" ? ", and birthdate (15+)" : ""} to unlock everything.</p></div><button class="btn sun" onclick="setupModal()">Complete setup</button></div>`
    : "";
const trChip = (id) => {
  const td = formatTrustDisplay(S.stu[id]);
  if (td.isNewcomer) return `<span class="chip" title="${esc(td.disclaimer)}">${esc(td.label)}</span>`;
  return `<span class="chip v" title="${esc(td.disclaimer)}">Trust ${td.score}/100</span>`;
};
const greet = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};
const dirty = () =>
  [...document.querySelectorAll("#app input,#app textarea")].some(
    (i) => i.value && !["checkbox", "file", "date", "number", "hidden", "radio"].includes(i.type) && !(i.id || "").startsWith("f")
  );

/* ---------- Phone input helper ---------- */
function normalizePhInput(el) {
  if (!el) return;
  let d = String(el.value || "").replace(/\D/g, "");
  if (d.startsWith("639") && d.length >= 12) d = "0" + d.slice(2);
  else if (d.startsWith("9") && d.length === 10) d = "0" + d;
  if (d.length > 11) d = d.slice(0, 11);
  if (el.value !== d) el.value = d;
}
const PHA =
  'type="tel" inputmode="numeric" maxlength="11" minlength="11" pattern="09[0-9]{9}" placeholder="09XXXXXXXXX" title="11-digit mobile number starting with 09" oninput="normalizePhInput(this)"';
const muOpts = (sel) =>
  `<option value="">${esc(T().auth.city)}</option>${Object.keys(MU)
    .map((m) => `<option ${sel === m ? "selected" : ""}>${m}</option>`)
    .join("")}`;

/* ---------- Modals ---------- */
function modal(h) {
  const prev = document.activeElement;
  closeM();
  LASTF = prev;
  const m = document.createElement("div");
  m.className = "modal";
  m.id = "mod";
  m.onclick = (e) => {
    if (e.target === m) closeM();
  };
  m.innerHTML = `<div class="card" role="dialog" aria-modal="true" tabindex="-1">${h}</div>`;
  const dlg = m.firstChild;
  const heading = dlg?.querySelector("h1, h2, h3");
  if (heading) {
    if (!heading.id) heading.id = "mod-title";
    dlg.setAttribute("aria-labelledby", heading.id);
  }
  associateFormLabels(dlg);
  dlg?.addEventListener("keydown", (ev) => {
    if (ev.key !== "Tab") return;
    const focusables = [...dlg.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter((el) => el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (ev.shiftKey && document.activeElement === first) {
      ev.preventDefault();
      last.focus();
    } else if (!ev.shiftKey && document.activeElement === last) {
      ev.preventDefault();
      first.focus();
    }
  });
  document.body.append(m);
  document.body.style.overflow = "hidden";
  setTimeout(() => dlg?.focus?.({ preventScroll: true }), 30);
}

function closeM() {
  const hadThemeStudio = !!$("#mod .theme-studio-grid");
  if (typeof stopOAuthBridgePoll === "function") stopOAuthBridgePoll();
  closeDtp();
  closeMsgMenu();
  if (POST_MAP && !$("#post-pin-map")) destroyPinPicker();
  $("#mod")?.remove();
  document.body.classList.remove("printing-resume");
  document.body.classList.remove("printing-packet");
  CONFIRM_CB = null;
  document.body.style.overflow = "";
  if (hadThemeStudio) {
    THEME_PREVIEW = null;
    applySiteTheme();
  }
  if (LASTF && LASTF.focus) {
    try { LASTF.focus(); } catch {}
  }
}

function confirmBox(title, msg, yesLabel, onYes, danger = false) {
  CONFIRM_CB = onYes;
  modal(`<h2>${esc(title)}</h2>
    <p>${esc(msg)}</p>
    <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
      <button class="btn ${danger ? "bad" : "sun"}" onclick="confirmYes()">${esc(yesLabel || "Confirm")}</button>
      <button class="btn alt" onclick="closeM()">Cancel</button>
    </p>`);
}

function confirmYes() {
  const fn = CONFIRM_CB;
  CONFIRM_CB = null;
  closeM();
  if (typeof fn === "function") fn();
}

/* ---------- Visual Clock Dial Time Picker & Calendar Date Picker ---------- */
let DTP = null;

function closeDtp() {
  DTP = null;
  $("#dtp-ov")?.remove();
}

function resolveDtpTarget(cfg) {
  if (cfg.targetId) return document.getElementById(cfg.targetId);
  if (cfg.formSelector && cfg.fieldName) {
    return document.querySelector(cfg.formSelector)?.elements?.[cfg.fieldName] || null;
  }
  return null;
}

function commitDtpValue(val) {
  if (!DTP) return;
  const cfg = DTP.cfg;
  const inp = resolveDtpTarget(cfg);
  if (inp) {
    inp.value = val;
    inp.dispatchEvent(new Event("input", { bubbles: true }));
    inp.dispatchEvent(new Event("change", { bubbles: true }));
  }
  if (cfg.labelId) {
    const lbl = document.getElementById(cfg.labelId);
    if (lbl) {
      lbl.textContent =
        cfg.type === "time"
          ? formatClockLabel(val)
          : val
            ? formatDateChipLabel(val)
            : cfg.emptyLabel || "Any date";
    }
  }
  if (typeof cfg.syncFn === "function") cfg.syncFn(val);
  closeDtp();
}

function openClockPicker(opts = {}) {
  closeDtp();
  const raw = String(opts.value || resolveDtpTarget(opts)?.value || "09:00").trim();
  const m = raw.match(/^(\d{1,2}):(\d{2})$/);
  const h0 = m ? Math.min(23, Math.max(0, Number(m[1]))) : 9;
  const min0 = m ? Math.min(59, Math.max(0, Number(m[2]))) : 0;
  DTP = {
    cfg: { ...opts, type: "time" },
    h12: h0 % 12 || 12,
    min: min0,
    ampm: h0 >= 12 ? "PM" : "AM",
    step: "h",
    kb: false,
  };
  const ov = document.createElement("div");
  ov.id = "dtp-ov";
  ov.onclick = (ev) => {
    if (ev.target === ov) closeDtp();
  };
  document.body.append(ov);
  renderClockPicker();
}

function renderClockPicker() {
  const ov = $("#dtp-ov");
  if (!ov || !DTP || DTP.cfg.type !== "time") return;
  const isHour = DTP.step === "h";
  const angleDeg = isHour ? (DTP.h12 % 12) * 30 : DTP.min * 6;
  const items = isHour
    ? [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
    : [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

  const numsHtml = items
    .map((val, idx) => {
      const ang = (idx * 30 - 90) * (Math.PI / 180);
      const r = 82;
      const x = 114 + Math.cos(ang) * r;
      const y = 114 + Math.sin(ang) * r;
      const active = isHour ? val === DTP.h12 : val === DTP.min;
      const txt = isHour ? String(val) : pad2(val);
      return `<span class="clk-num ${active ? "on" : ""}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px">${txt}</span>`;
    })
    .join("");

  ov.innerHTML = `<div class="dtp-card" role="dialog" aria-modal="true" aria-label="${esc(DTP.cfg.title || "Select time")}">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
      <b style="font:800 1.04rem 'Baloo 2',sans-serif">${esc(DTP.cfg.title || "🕒 Select Time")}</b>
      <span class="note">${DTP.step === "h" ? "Step 1: Pick hour" : "Step 2: Pick minutes"}</span>
    </div>
    <div class="clk-layout">
      <div class="clk-panel">
        <span class="clk-eyebrow">Select time</span>
        <div class="clk-readout">
          <button type="button" class="clk-dig ${isHour && !DTP.kb ? "on" : ""}" id="clk-step-h">${pad2(DTP.h12)}</button>
          <span class="clk-colon">:</span>
          <button type="button" class="clk-dig ${!isHour && !DTP.kb ? "on" : ""}" id="clk-step-m">${pad2(DTP.min)}</button>
        </div>
        <div class="clk-ampm">
          <button type="button" class="clk-ap-btn ${DTP.ampm === "AM" ? "on" : ""}" id="clk-am">AM</button>
          <button type="button" class="clk-ap-btn ${DTP.ampm === "PM" ? "on" : ""}" id="clk-pm">PM</button>
        </div>
      </div>
      <div class="clk-dial-wrap">
        ${
          DTP.kb
            ? `<div class="clk-kb-box">
                <span class="note" style="text-align:center">Type hour (1–12) &amp; minute (00–59)</span>
                <div class="clk-kb-row">
                  <input type="number" id="clk-kb-h" min="1" max="12" value="${DTP.h12}" aria-label="Hour">
                  <b>:</b>
                  <input type="number" id="clk-kb-m" min="0" max="59" value="${pad2(DTP.min)}" aria-label="Minute">
                </div>
              </div>`
            : `<div class="clk-face" id="clk-face" role="slider" aria-label="${isHour ? "Hour dial" : "Minute dial"}" aria-valuenow="${isHour ? DTP.h12 : DTP.min}">
                <div class="clk-center-dot"></div>
                <div class="clk-hand" style="transform:translate(-50%,-100%) rotate(${angleDeg}deg)"></div>
                ${numsHtml}
              </div>`
        }
      </div>
    </div>
    <div class="dtp-foot">
      <button type="button" class="clk-kb-tog" id="clk-kb-btn" title="${DTP.kb ? "Switch to analog clock dial" : "Switch to keyboard entry"}" aria-label="Toggle keyboard input">${DTP.kb ? "🕒" : "⌨"}</button>
      <div class="dtp-foot-right">
        <button type="button" class="btn sm alt" id="clk-cancel">Cancel</button>
        <button type="button" class="btn sm sun" id="clk-set">Set</button>
      </div>
    </div>
  </div>`;

  $("#clk-step-h").onclick = () => { DTP.step = "h"; DTP.kb = false; renderClockPicker(); };
  $("#clk-step-m").onclick = () => { DTP.step = "m"; DTP.kb = false; renderClockPicker(); };
  $("#clk-am").onclick = () => { DTP.ampm = "AM"; renderClockPicker(); };
  $("#clk-pm").onclick = () => { DTP.ampm = "PM"; renderClockPicker(); };
  $("#clk-kb-btn").onclick = () => { DTP.kb = !DTP.kb; renderClockPicker(); };
  $("#clk-cancel").onclick = closeDtp;
  $("#clk-set").onclick = () => {
    if (DTP.kb) {
      const hv = Math.min(12, Math.max(1, Number($("#clk-kb-h")?.value) || DTP.h12));
      const mv = Math.min(59, Math.max(0, Number($("#clk-kb-m")?.value) || 0));
      DTP.h12 = hv;
      DTP.min = mv;
    }
    let h24 = DTP.h12 % 12;
    if (DTP.ampm === "PM") h24 += 12;
    commitDtpValue(`${pad2(h24)}:${pad2(DTP.min)}`);
  };

  if (DTP.kb) {
    $("#clk-kb-h")?.addEventListener("input", (ev) => {
      const n = Number(ev.target.value);
      if (n >= 1 && n <= 12) DTP.h12 = n;
    });
    $("#clk-kb-m")?.addEventListener("input", (ev) => {
      const n = Number(ev.target.value);
      if (n >= 0 && n <= 59) DTP.min = n;
    });
  } else {
    const face = $("#clk-face");
    if (face) {
      let dragging = false;
      const updateFromPointer = (clientX, clientY, snap5) => {
        const rect = face.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        let deg = (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI + 90;
        if (deg < 0) deg += 360;
        if (DTP.step === "h") {
          const hr = Math.round(deg / 30) % 12 || 12;
          DTP.h12 = hr;
        } else {
          const mn = snap5 ? (Math.round(deg / 30) * 5) % 60 : Math.round(deg / 6) % 60;
          DTP.min = mn;
        }
        renderClockPicker();
      };
      face.onpointerdown = (ev) => {
        dragging = true;
        try { face.setPointerCapture(ev.pointerId); } catch {}
        updateFromPointer(ev.clientX, ev.clientY, false);
      };
      face.onpointermove = (ev) => {
        if (!dragging) return;
        updateFromPointer(ev.clientX, ev.clientY, false);
      };
      face.onpointerup = (ev) => {
        if (!dragging) return;
        dragging = false;
        const wasHour = DTP.step === "h";
        updateFromPointer(ev.clientX, ev.clientY, !wasHour && Math.abs((DTP.min % 5) - 0) <= 1);
        if (wasHour && DTP) {
          DTP.step = "m";
          renderClockPicker();
        }
      };
    }
  }
}

function openCalPicker(opts = {}) {
  closeDtp();
  const minD = opts.min || "";
  const maxD = opts.max || "";
  const curVal = String(opts.value || resolveDtpTarget(opts)?.value || "").trim();
  const baseDate = /^\d{4}-\d{2}-\d{2}$/.test(curVal)
    ? curVal
    : minD && minD > tdy()
      ? minD
      : tdy();
  const [yy, mm] = baseDate.split("-").map(Number);
  DTP = {
    cfg: { ...opts, type: "date", min: minD, max: maxD },
    year: yy || new Date().getFullYear(),
    month: (mm || 1) - 1,
    selected: /^\d{4}-\d{2}-\d{2}$/.test(curVal) ? curVal : baseDate,
  };
  const ov = document.createElement("div");
  ov.id = "dtp-ov";
  ov.onclick = (ev) => {
    if (ev.target === ov) closeDtp();
  };
  document.body.append(ov);
  renderCalPicker();
}

function renderCalPicker() {
  const ov = $("#dtp-ov");
  if (!ov || !DTP || DTP.cfg.type !== "date") return;
  const first = new Date(DTP.year, DTP.month, 1);
  const daysInMonth = new Date(DTP.year, DTP.month + 1, 0).getDate();
  const lead = first.getDay();
  const td = tdy();
  const tmrDt = new Date();
  tmrDt.setDate(tmrDt.getDate() + 1);
  const tmr = `${tmrDt.getFullYear()}-${pad2(tmrDt.getMonth() + 1)}-${pad2(tmrDt.getDate())}`;
  const monthLabel = first.toLocaleDateString("en-PH", { month: "long", year: "numeric" });
  const minD = DTP.cfg.min || "";
  const maxD = DTP.cfg.max || "";

  let cells = "";
  for (let i = 0; i < lead; i++) cells += "<span></span>";
  for (let day = 1; day <= daysInMonth; day++) {
    const ds = `${DTP.year}-${pad2(DTP.month + 1)}-${pad2(day)}`;
    const disabled = (minD && ds < minD) || (maxD && ds > maxD);
    cells += `<button type="button" class="calp-day ${ds === td ? "today" : ""} ${ds === DTP.selected ? "sel" : ""}" ${disabled ? "disabled" : ""} data-d="${ds}">${day}</button>`;
  }

  ov.innerHTML = `<div class="dtp-card" role="dialog" aria-modal="true" aria-label="${esc(DTP.cfg.title || "Pick date")}">
    <div class="calp-head">
      <b style="font:800 1.05rem 'Baloo 2',sans-serif">${esc(DTP.cfg.title || "📅 Select Date")}</b>
      <div style="display:flex;gap:6px">
        <button type="button" class="btn sm alt" id="calp-today" ${minD && td < minD ? "disabled" : ""}>Today</button>
        <button type="button" class="btn sm alt" id="calp-tmr" ${minD && tmr < minD ? "disabled" : ""}>Tomorrow</button>
      </div>
    </div>
    <div class="calp-selected-banner">
      <div><span class="note" style="display:block">Selected date</span><b>${esc(formatDateChipLabel(DTP.selected))}</b></div>
    </div>
    <div class="calp-nav">
      <button type="button" class="btn sm alt" id="calp-prev" aria-label="Previous month">‹ Prev</button>
      <b>${esc(monthLabel)}</b>
      <button type="button" class="btn sm alt" id="calp-next" aria-label="Next month">Next ›</button>
    </div>
    <div class="calp-dow"><span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span></div>
    <div class="calp-grid">${cells}</div>
    <div class="dtp-foot">
      ${DTP.cfg.allowClear ? '<button type="button" class="btn sm alt" id="calp-clear">Clear date</button>' : "<span></span>"}
      <div class="dtp-foot-right">
        <button type="button" class="btn sm alt" id="calp-cancel">Cancel</button>
        <button type="button" class="btn sm sun" id="calp-set">Set</button>
      </div>
    </div>
  </div>`;

  $("#calp-prev").onclick = () => {
    DTP.month -= 1;
    if (DTP.month < 0) { DTP.month = 11; DTP.year -= 1; }
    renderCalPicker();
  };
  $("#calp-next").onclick = () => {
    DTP.month += 1;
    if (DTP.month > 11) { DTP.month = 0; DTP.year += 1; }
    renderCalPicker();
  };
  $("#calp-today").onclick = () => {
    DTP.selected = td;
    DTP.year = Number(td.slice(0, 4));
    DTP.month = Number(td.slice(5, 7)) - 1;
    renderCalPicker();
  };
  $("#calp-tmr").onclick = () => {
    DTP.selected = tmr;
    DTP.year = Number(tmr.slice(0, 4));
    DTP.month = Number(tmr.slice(5, 7)) - 1;
    renderCalPicker();
  };
  ov.querySelectorAll(".calp-day[data-d]").forEach((btn) => {
    btn.onclick = () => {
      DTP.selected = btn.dataset.d;
      renderCalPicker();
    };
  });
  if ($("#calp-clear")) {
    $("#calp-clear").onclick = () => commitDtpValue("");
  }
  $("#calp-cancel").onclick = closeDtp;
  $("#calp-set").onclick = () => commitDtpValue(DTP.selected);
}

/* ---------- Data Loading ---------- */
async function loadAnn() {
  try {
    const [r, m, eb] = await Promise.all([
      sb.from("announcements").select("*").eq("active", true).order("id", { ascending: false }).limit(1),
      sb.rpc("admin_get_config", { k: "maintenance_banner" }).catch(() => ({ data: null })),
      sb.rpc("get_email_branding").catch(() => ({ data: null })),
    ]);
    S.ann = r.data?.[0] || null;
    S.maintBanner = m?.data && String(m.data).trim() && String(m.data).trim().toLowerCase() !== "off" ? String(m.data).trim() : null;
    if (eb?.data) {
      try {
        const parsed = typeof eb.data === "string" ? JSON.parse(eb.data) : eb.data;
        if (parsed && typeof parsed === "object") saveEmailBrandingLocal(parsed);
      } catch {}
    }
  } catch {
    S.ann = null;
    S.maintBanner = null;
  }
}

async function loadExtra() {
  S.cr = null;
  S.crs_me = [];
  S.crs = [];
  S.fbs = [];
  S.anns = [];
  S.safetyAlerts = [];
  try {
    if (role() === "student" && S.user) {
      const r = await sb.from("consent_requests").select("*").eq("student_id", S.user.id).order("id", { ascending: false }).limit(10);
      S.crs_me = r.data || [];
      S.cr = getBestConsentReq(S.crs_me);
      try {
        const sa = await sb.from("safety_alerts").select("*").eq("student_id", S.user.id).order("id", { ascending: false }).limit(20);
        if (sa.data) S.safetyAlerts = sa.data;
      } catch {}
    }
    if (role() === "admin" && S.user && !S.adminDbSyncNeeded) {
      const [a, b, c, d] = await Promise.all([
        sb.from("consent_requests").select("*").order("id", { ascending: false }),
        sb.from("feedback").select("*").order("id", { ascending: false }).limit(60),
        sb.from("announcements").select("*").order("id", { ascending: false }).limit(10),
        sb.rpc("admin_get_config", { k: "auto_verify" }),
      ]);
      S.crs = a.data || [];
      S.fbs = b.data || [];
      S.anns = c.data || [];
      AUTOV = d.data !== "off";
      try {
        const sa = await sb.from("safety_alerts").select("*").order("id", { ascending: false }).limit(60);
        if (sa.data) S.safetyAlerts = sa.data;
      } catch {}
    }
  } catch (e) {
    console.warn("loadExtra skipped optional tables:", e?.message || e);
  }
}

async function load() {
  try {
    await loadAnn();
    const gr = await Promise.all([
      sb.from("gigs").select("*").order("created_at", { ascending: false }),
      sb.from("employer_public").select("*"),
    ]);
    if (gr[0].error) throw gr[0].error;
    S.gigs = (gr[0].data || []).map(mapGigRow);
    S.emp = {};
    (gr[1].data || []).forEach((e) => { S.emp[e.id] = e; });
    try {
      const [gcRes, covRes] = await Promise.all([
        sb.from("gig_counts").select("*"),
        sb.rpc("get_gig_coverage").catch(() => ({ data: null, error: true })),
      ]);
      const mapGc = {};
      if (!gcRes.error && Array.isArray(gcRes.data)) {
        gcRes.data.forEach((row) => { mapGc[row.gig_id] = row; });
      }
      S.gigCounts = mapGc;
      const mapCov = {};
      if (covRes && !covRes.error && Array.isArray(covRes.data) && covRes.data.length) {
        const byGig = {};
        covRes.data.forEach((row) => { (byGig[row.gig_id] = byGig[row.gig_id] || []).push(row); });
        Object.keys(byGig).forEach((gid) => {
          const gObj = S.gigs.find((x) => Number(x.id) === Number(gid));
          if (gObj) mapCov[gid] = buildCoverageTimelineFromPublicRows(gObj, byGig[gid]);
        });
      }
      S.gigCoverage = mapCov;
    } catch { S.gigCounts = {}; S.gigCoverage = {}; }
    if (!S.user) {
      S.p = null;
      S.adminDbSyncNeeded = false;
      S.apps = [];
      S.escrowTxns = [];
      S.msgs = [];
      S.notes = [];
      S.stu = {};
      S.profs = [];
      S.reps = [];
      return;
    }

    const [pr, ap, ms, nt, st, et] = await Promise.all([
      sb.from("profiles").select("*").eq("id", S.user.id).maybeSingle(),
      sb.from("applications").select("*").order("created_at", { ascending: false }),
      sb.from("messages").select("*").order("created_at"),
      sb.from("notifications").select("*").order("created_at", { ascending: false }).limit(40),
      sb.from("student_public").select("*"),
      sb.from("escrow_transactions").select("*").order("created_at", { ascending: false }).limit(120).then((r) => (r.error ? { data: [] } : r)).catch(() => ({ data: [] })),
    ]);
    S.p = pr.data;
    if (!S.p) {
      try {
        await sb.rpc("ensure_profile");
        const pr2 = await sb.from("profiles").select("*").eq("id", S.user.id).maybeSingle();
        if (pr2.data) S.p = pr2.data;
      } catch {}
    }
    if (!S.p) {
      const md = S.user.user_metadata || {};
      const mdRole = md.role === "employer" ? "employer" : "student";
      S.p = {
        id: S.user.id,
        role: mdRole,
        full_name: md.full_name || md.name || (S.user.email || "Gigler").split("@")[0],
        business_name: md.business_name || null,
        birthdate: md.birthdate || null,
        municipality: md.municipality || null,
        consent_status: "none",
        verified: false,
        skills: [],
      };
    }
    S.adminDbSyncNeeded = false;
    S.apps = ap.data || [];
    S.escrowTxns = Array.isArray(et?.data) ? et.data : [];
    S.msgs = ms.data || [];
    S.notes = filterVisibleNotifications(nt.data || []);
    S.stu = {};
    (st.data || []).forEach((s) => { S.stu[s.id] = s; });

    hydrateCloudBackup();
    S.notes = filterVisibleNotifications(S.notes);
    loadGatewayConfig();

    if (role() === "admin") {
      const [a, b] = await Promise.all([
        sb.from("profiles").select("*"),
        sb.from("reports").select("*").order("id", { ascending: false }),
      ]);
      S.profs = a.data || [];
      S.reps = b.data || [];
    }
    if (role() === "employer" || role() === "admin") {
      await Promise.all([loadExtra(), loadEmployerPins()]);
    } else {
      EMP_PINS = {};
      await loadExtra();
    }
  } catch (e) {
    console.error("Load error:", e);
    toast("Could not load data. Check your connection and refresh.");
  } finally {
    S.ready = true;
  }
}

async function act(p, ok) {
  if (BUSY) return false;
  BUSY = true;
  try {
    const r = await p;
    if (r.error) {
      toast(r.error.message);
      return false;
    }
    await load();
    if (ok) toast(ok);
    render();
    return true;
  } catch (e) {
    console.error(e);
    toast("Network problem. Please try again.");
    return false;
  } finally {
    BUSY = false;
  }
}

async function refreshLive(includeApps = false) {
  if (!S.user) return false;
  let changed = false;
  try {
    const reqs = [
      sb.from("messages").select("*").order("created_at"),
      sb.from("notifications").select("*").order("created_at", { ascending: false }).limit(40),
    ];
    if (includeApps) {
      reqs.push(sb.from("applications").select("*").order("created_at", { ascending: false }));
      reqs.push(
        sb.from("escrow_transactions")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(120)
          .then((r) => (r.error ? { data: null } : r))
          .catch(() => ({ data: null }))
      );
    }
    const [ms, nt, ap, et] = await Promise.all(reqs);
    if (ms?.data) S.msgs = ms.data;
    if (nt?.data) {
      S.notes = filterVisibleNotifications(nt.data);
    }
    if (includeApps && et?.data) {
      const prevTx = (S.escrowTxns || []).map((x) => `${x.id}:${x.status}:${x.kind}`).join("|");
      const nextTx = et.data.map((x) => `${x.id}:${x.status}:${x.kind}`).join("|");
      if (prevTx !== nextTx) {
        S.escrowTxns = et.data;
        changed = true;
      }
    }
    if (includeApps && ap?.data) {
      const prevSig = S.apps.map((a) => `${a.id}:${a.status}:${a.pay_status}:${a.assigned_start || ""}:${a.assigned_end || ""}:${a.schedule_change_status || ""}`).join("|");
      const nextSig = ap.data.map((a) => `${a.id}:${a.status}:${a.pay_status}:${a.assigned_start || ""}:${a.assigned_end || ""}:${a.schedule_change_status || ""}`).join("|");
      if (prevSig !== nextSig) {
        S.apps = ap.data;
        changed = true;
      }
      try {
        const covRes = await sb.rpc("get_gig_coverage");
        if (!covRes.error && Array.isArray(covRes.data)) {
          const mapCov = {};
          const byGig = {};
          covRes.data.forEach((row) => { (byGig[row.gig_id] = byGig[row.gig_id] || []).push(row); });
          Object.keys(byGig).forEach((gid) => {
            const gObj = S.gigs.find((x) => Number(x.id) === Number(gid));
            if (gObj) mapCov[gid] = buildCoverageTimelineFromPublicRows(gObj, byGig[gid]);
          });
          S.gigCoverage = mapCov;
        }
      } catch {}
      if (role() === "employer" || role() === "admin") {
        await loadEmployerPins().catch(() => {});
      }
    }
  } catch {}
  return changed;
}

/* ---------- Chrome: Role-Specific Navigation & Footer ---------- */
const thr = () => {
  const m = {};
  S.msgs.forEach((x) => {
    const k = x.gig_id + "|" + x.student_id;
    (m[k] = m[k] || []).push(x);
  });
  return m;
};
const rdm = () => {
  try { return JSON.parse(ls("rd_" + S.user?.id, "{}")); } catch { return {}; }
};
const msgHiddenForMe = (x) => {
  if (!x) return true;
  const uid = S.user?.id;
  if (uid && Array.isArray(x.hidden_by) && x.hidden_by.includes(uid)) return true;
  if (uid) {
    const loc = readStore("msg_hide_" + uid, []);
    if (Array.isArray(loc) && loc.includes(Number(x.id))) return true;
  }
  return false;
};
const nw = (k, a) => {
  const r = rdm()[k] || 0;
  return a.filter((x, i) => !msgHiddenForMe(x) && x.sender_id !== S.user?.id && i >= r).length;
};
const unr = () => {
  if (!S.user || role() === "admin") return 0;
  const t = thr();
  return Object.keys(t).reduce((n, k) => n + nw(k, t[k]), 0);
};
const unn = () => (S.user ? S.notes.filter((n) => !n.read).length : 0);

function chrome() {
  const u = S.p || (S.user ? { role: role(), full_name: myName() } : null);
  const userRole = role();
  const r = route();
  const un = unr();
  const nn = unn();
  const tx = T();
  const nv = (k, label, extraCls = "") =>
    `<a class="lk dk ${r === k ? "on" : ""} ${extraCls}" href="${k === "home" ? "/" : "/" + k}" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();go('${k}');}">${label}</a>`;

  // Maintenance, announcement, suspension appeal, & email verification reminder banners
  let banners = "";
  if (S.maintBanner) {
    banners += `<div class="verify-banner" style="background:#FFF3CD;color:#5C3D00;border-bottom:2px solid #F59E0B"><span>🛠️ <b>Scheduled Notice:</b> ${esc(S.maintBanner)}</span></div>`;
  }
  if (S.ann) {
    banners += `<div class="annbar">📢 ${esc(S.ann.body)}</div>`;
  }
  if (S.user && S.p?.suspended) {
    banners += `<div class="verify-banner" style="background:#FEE2E2;color:#7F1D1D;border-bottom:2px solid #DC2626">
      <span>⛔ <b>Account Suspended:</b> Gig applications and posting are paused while under review.</span>
      <button class="btn sm sun" onclick="openAppealModal()">📝 Submit Suspension Appeal</button>
    </div>`;
  }
  if (S.user && !S.user.email_confirmed_at && !S.verifyDismissed) {
    banners += `<div class="verify-banner">
      <span>📧 Please verify <b>${esc(S.user.email)}</b> using the confirmation link in your inbox before applying or posting gigs.</span>
      <button class="btn sm sun" onclick="resend('${escJsAttr(S.user.email)}')">Resend email</button>
      <button class="btn sm alt" onclick="S.verifyDismissed=true;chrome()" aria-label="Dismiss reminder">×</button>
    </div>`;
  }
  $("#ann").innerHTML = banners;

  // Role-specific desktop nav links (kept streamlined for mobile/desktop clarity)
  let navLinks = "";
  if (!userRole) {
    navLinks =
      nv("gigs", tx.nav.find || "Find Gigs") +
      nv("map", tx.nav.map) +
      nv("hire", tx.nav.hire || "Hire a Gigler") +
      nv("safety", tx.nav.safety) +
      nv("fees", "Fees") +
      nv("contact", tx.nav.contact || "Support");
  } else if (userRole === "student") {
    navLinks =
      nv("student", tx.nav.dashboard) +
      nv("dispatch", tx.nav.dispatch || "Dispatch") +
      nv("gigs", tx.nav.find || "Find Gigs") +
      nv("map", tx.nav.map) +
      nv("safety", tx.nav.safety) +
      nv("contact", tx.nav.contact || "Support");
  } else if (userRole === "employer") {
    navLinks =
      `<button class="lk dk ${r === "employer" && TB.e !== "p" && TB.e !== "a" ? "on" : ""}" onclick="TB.e='o';go('employer');render()">${tx.nav.dashboard}</button>` +
      nv("dispatch", tx.nav.dispatch || "Dispatch") +
      `<button class="lk dk ${r === "employer" && TB.e === "p" ? "on" : ""}" onclick="TB.e='p';go('employer');render()">${tx.nav.postGig}</button>` +
      `<button class="lk dk ${r === "employer" && TB.e === "a" ? "on" : ""}" onclick="TB.e='a';go('employer');render()">${tx.nav.applicants}</button>` +
      nv("map", tx.nav.map) +
      nv("fees", "Fees") +
      nv("contact", tx.nav.contact || "Support");
  } else if (userRole === "admin") {
    navLinks =
      `<button class="lk dk ${r === "admin" && TB.a === "q" ? "on" : ""}" onclick="TB.a='q';go('admin');render()">${tx.nav.adminQueue}</button>` +
      `<button class="lk dk ${r === "admin" && TB.a === "mprot" ? "on" : ""}" onclick="TB.a='mprot';go('admin');render()">🛡️ Minors</button>` +
      `<button class="lk dk ${r === "admin" && TB.a === "o" ? "on" : ""}" onclick="TB.a='o';go('admin');render()">Overview</button>` +
      `<button class="lk dk ${r === "admin" && TB.a === "e" ? "on" : ""}" onclick="TB.a='e';go('admin');render()">Employers</button>` +
      `<button class="lk dk ${r === "admin" && TB.a === "c" ? "on" : ""}" onclick="TB.a='c';go('admin');render()">Consents</button>`;
  }

  const showChatAndNotif = u && userRole !== "admin";
  const ageChipHtml = (() => {
    if (!u || userRole !== "student") return "";
    const ai = classifyAccountAge(S.p);
    if (ai.kind === "minor") {
      return `<button type="button" class="age-status-chip minor dk" onclick="TB.s='safety';go('student');render()" title="Minor Protection Active (Under 18)">🛡️ Minor · ${ai.age}y</button>`;
    }
    if (ai.kind === "adult") {
      return `<button type="button" class="age-status-chip adult dk" onclick="profile()" title="Adult 18+ Verified — Not a Minor">✔ Adult · 18+</button>`;
    }
    if (ai.kind === "underage") {
      return `<button type="button" class="age-status-chip warn dk" onclick="ageMsg()">⛔ Under 15</button>`;
    }
    return `<button type="button" class="age-status-chip warn dk" onclick="setupModal()" title="Verify your birthdate">⚠ Verify Age</button>`;
  })();
  const myAva = u && userRole === "student" ? safeAvatarUrl(getPortfolio().avatar) : "";
  document.body.classList.remove("vip-mode");
  $("#nav").innerHTML = `
    <div class="logo-wrap" style="display:flex;align-items:center;gap:6px;margin-right:auto">
      <a class="logo" style="margin-right:0" href="/" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();go('home');}">
        <img class="logo-img" src="/assets/gigi-logo.png?v=37" alt="Giglet frog logo" width="38" height="38">
        <span>Giglet</span>
      </a>
      <button type="button" class="age" onclick="ageInfo()" aria-label="Age requirements 15+">15+</button>
    </div>
    ${navLinks}
    ${ageChipHtml}
    ${showChatAndNotif ? `<button class="lk dk ${r === "inbox" ? "on" : ""}" aria-label="${tx.nav.chats}" onclick="go('inbox')">${ic("chat")}${un ? ` <span class="cnt">${un}</span>` : ""}</button>` : ""}
    ${showChatAndNotif ? `<button class="lk ${r === "notifications" ? "on" : ""}" aria-label="${tx.nav.alerts}" onclick="notes()">${ic("bell")}${nn ? ` <span class="cnt">${nn}</span>` : ""}</button>` : ""}
    <button class="acct" onclick="menu()" aria-haspopup="dialog" aria-label="Open account menu">
      <span class="av sm">${myAva ? `<img src="${esc(myAva)}" alt="${esc(myName())}">` : u ? esc((myName() || "?")[0].toUpperCase()) : ic("menu")}</span>
      <span class="nm dk">${u ? esc(myName().split(" ")[0]) : tx.nav.menu}</span>
    </button>
    ${u ? "" : `<button class="btn sm sun dk" onclick="go('signup')">${tx.nav.signup}</button>`}
  `;

  // Role-specific Mobile Bottom Bar
  let tbItems = [];
  if (userRole === "admin") {
    tbItems = [
      ["admin", "shield", "Queue"],
      ["home", "home", "Home"],
      ["gigs", "search", "Gigs"],
    ];
  } else if (userRole === "employer") {
    tbItems = [
      ["employer", "dash", "Dash"],
      ["dispatch", "clock", "Dispatch"],
      ["map", "map", "Map"],
      ["inbox", "chat", "Chats"],
    ];
  } else if (userRole === "student") {
    tbItems = [
      ["student", "dash", "Dash"],
      ["dispatch", "clock", "Dispatch"],
      ["gigs", "search", "Gigs"],
      ["inbox", "chat", "Chats"],
    ];
  } else {
    tbItems = [
      ["home", "home", "Home"],
      ["gigs", "search", "Gigs"],
      ["map", "map", "Map"],
      ["hire", "wallet", "Hire"],
    ];
  }

  $("#tb").innerHTML =
    tbItems
      .map(
        ([h, i, l]) =>
          `<button class="${r === h ? "on" : ""}" onclick="go('${h}')" aria-label="${l}">${ic(i)}<span>${l}${h === "inbox" && un ? ' <i class="dot"></i>' : ""}</span></button>`
      )
      .join("") +
    `<button onclick="menu()" aria-label="${u ? "Account menu" : "Menu"}">${ic("user")}<span>${u ? "Me" : "Menu"}</span></button>`;

  const cb = $("#cb");
  const chatBox = $("#chat");
  if (cb && chatBox) {
    if (userRole === "admin") {
      cb.style.display = "none";
      chatBox.classList.remove("open");
    } else {
      cb.style.display = "";
    }
  }

  const ft = document.querySelector("footer");
  if (ft) {
    const fl = (k, label) =>
      `<a href="/${k}" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();go('${k}');}">${label}</a>`;
    const qrSiteUrl = /^https:\/\/giglet\.site$/i.test(location.origin) ? "https://giglet.site" : location.origin;
    const miniQrSvg = renderQrSvg(qrSiteUrl, { size: 56, quiet: 2, dark: "#152C14", light: "#FFFFFF" });
    ft.className = "foot";
    ft.innerHTML = `<div class="wrap"><div class="cols">
      <div>
        <h4 style="display:flex;align-items:center;gap:8px"><img class="logo-img" src="/assets/gigi-logo.png?v=37" alt="" width="28" height="28" style="width:28px;height:28px"><span>Giglet</span></h4>
        <p class="note">${esc(tx.footer.desc)}</p>
        <button type="button" class="foot-qr-card" onclick="openShareQrModal()">
          <span class="foot-qr-mini">${miniQrSvg}</span>
          <span><b style="display:block;font-size:.9rem">📱 Website QR Code</b><small style="opacity:.88;font-size:.76rem">Tap to scan, download PNG, or print poster</small></span>
        </button>
      </div>
      <div><h4>${esc(tx.footer.students)}</h4>${fl("gigs", esc(tx.nav.find || "Find Gigs"))}${fl("dispatch", "Giglet Dispatch")}${fl("map", esc(tx.nav.map))}${fl("learn", "Learning Corner")}${fl("parents", "Guardian Portal")}</div>
      <div><h4>${esc(tx.footer.employers)}</h4>${fl("hire", esc(tx.nav.hire || "Hire a Gigler"))}${u ? fl(dash(), "Open Dashboard") + fl("settings", "Notification Settings") : fl("signup", esc(tx.nav.signup))}</div>
      <div><h4>${esc(tx.footer.help)}</h4>${fl("fees", "Fees &amp; Pricing")}${fl("safety", esc(tx.nav.safety))}${fl("faq", esc(tx.footer.faq))}${fl("contact", "Support")}</div>
      <div><h4>${esc(tx.footer.legal)}</h4>${fl("terms", esc(tx.footer.terms))}${fl("privacy", esc(tx.footer.privacy))}${fl("about", esc(tx.nav.about))}<a href="mailto:dpo@giglet.site">DPO: dpo@giglet.site</a><a href="#" onclick="openCodesOfConduct();return false">Codes of Conduct</a></div>
    </div><p class="note" style="margin-top:18px">© ${new Date().getFullYear()} Giglet Philippines · Koronadal City, South Cotabato · <a href="/privacy" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();go('privacy');}">RA 10173 Privacy Notice &amp; Retention</a> · <a href="/terms" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();go('terms');}">Terms of Use</a></p></div>`;
  }
}

/* ---------- Account Menu ---------- */
function menu() {
  const u = S.p || (S.user ? { role: role(), email_notifs: true } : null);
  const userRole = role();
  const d = dash();
  const I = (i, t, f, b = "") => `<button class="menu-item" onclick="${f}">${ic(i)}<span style="flex:1">${t}</span>${b}</button>`;
  const un = unr();
  const nn = unn();
  const tx = T();

  const menuAva = u && userRole === "student" ? safeAvatarUrl(getPortfolio().avatar) : "";
  const roleBadgeLabel = userRole === "student" ? (classifyAccountAge(S.p).isAdult ? "Adult Gigler (18+)" : "Student Gigler (15–17)") : userRole === "employer" ? "Employer Hub" : userRole === "admin" ? "🛡️ Platform Admin" : "Member";
  modal(`
    <div style="display:flex;gap:12px;align-items:center;margin-bottom:6px">
      <div class="av">${menuAva ? `<img src="${esc(menuAva)}" alt="${esc(myName())}">` : userRole === "admin" ? "🛡️" : u ? esc((myName() || "?")[0].toUpperCase()) : ic("leaf")}</div>
      <div>
        <h3 style="margin:0">${u ? esc(myName()) : "Welcome to Giglet"}</h3>
        ${u ? `<span class="chip ${userRole === "admin" ? "sun" : "v"}">${esc(roleBadgeLabel)}</span>` : `<span class="note">${esc(tx.brand.tagline)}</span>`}
      </div>
      <button class="btn sm alt" style="margin-left:auto" onclick="closeM()" aria-label="Close menu">${ic("x")}</button>
    </div>
    ${
      u
        ? I("dash", tx.nav.dashboard, `closeM();go('${d}')`) +
          (userRole !== "admin" ? I("clock", "📋 Giglet Dispatch", "closeM();go('dispatch')") + I("bell", "🔔 Notification Settings", "closeM();go('settings')") : "") +
          I("user", "My profile", "profile()") +
          (userRole === "student"
            ? I("clock", "My calendar", "closeM();TB.s='c';go('student');render()")
            : userRole === "employer"
              ? I("clock", "My calendar", "closeM();TB.e='c';go('employer');render()")
              : "") +
          (userRole !== "admin"
            ? I("chat", tx.nav.chats, "closeM();go('inbox')", un ? `<span class="cnt">${un}</span>` : "") +
              I("bell", tx.nav.alerts, "notes()", nn ? `<span class="cnt">${nn}</span>` : "")
            : "")
        : I("user", tx.nav.login, "closeM();go('login')") + I("leaf", tx.nav.signup, "closeM();go('signup')")
    }
    ${I("search", tx.nav.find || "Find Gigs", "closeM();go('gigs')")}
    ${I("map", tx.nav.map, "closeM();go('map')")}
    ${I("book", "Learning Corner & Tips", "closeM();go('learn')")}
    ${I("star", "💳 Fees &amp; Pricing", "closeM();go('fees')")}
    ${u ? I("wand", "🎨 Website Theme Studio", "openThemeCustomizer()") : ""}
    ${userRole !== "student" ? I("wallet", tx.nav.hire || "Hire a Gigler", "closeM();go('hire')") : ""}
    ${I("users", "Guardian Portal", "closeM();go('parents')")}
    ${I("shield", "Safety Center", "closeM();go('safety')")}
    ${I("book", "📜 Codes of Conduct", "openCodesOfConduct()")}
    ${I("info", "FAQ & help", "closeM();go('faq')")}
    ${I("mail", "Support", "closeM();go('contact')")}
    ${I("star", "📱 Website QR Code", "openShareQrModal()")}
    <div class="row" style="border:0">
      <span>${ic("globe")} Language</span>
      <select aria-label="Language" style="width:auto" onchange="setLang(this.value)">
        ${LANGUAGES.map(([k, n]) => `<option value="${k}" ${S.lang === k ? "selected" : ""}>${n}</option>`).join("")}
      </select>
    </div>
    <div class="row" style="border:0">
      <span>🌓 Theme</span>
      <span><button class="btn sm ${ls("theme", "light") === "dark" ? "alt" : "sun"}" onclick="setTheme('light')">Light</button> <button class="btn sm ${ls("theme", "light") === "dark" ? "sun" : "alt"}" onclick="setTheme('dark')">Dark</button> <button class="btn sm alt" onclick="openThemeCustomizer()">More…</button></span>
    </div>
    ${u ? `<div class="row" style="border:0"><span>✉️ Email alerts</span><button class="btn sm alt" onclick="togEmail()">${u.email_notifs === false ? "Off · turn on" : "On · turn off"}</button></div>` : ""}
    ${u ? `<button class="btn alt" style="width:100%;margin-top:8px" onclick="logoutAllDevices()">🔒 Sign Out All Devices</button><button class="btn bad" style="width:100%;margin-top:8px" onclick="logout()">${ic("out")} ${esc(tx.nav.out)}</button>` : ""}
  `);
}

let QR_MODAL_STATE = { url: "", title: "Share Giglet Website QR", sub: "Scan with any phone camera to open Giglet." };

function openShareQrModal(customUrl = "", customTitle = "", customSub = "") {
  const defaultLive = location.origin && !/127\.0\.0\.1|localhost/i.test(location.hostname) ? location.origin : "https://giglet.site";
  QR_MODAL_STATE = {
    url: String(customUrl || defaultLive).trim(),
    title: customTitle || "📱 Giglet Website QR Code",
    sub: customSub || "Scan with any smartphone camera to open Giglet instantly.",
    hasCustom: !!customUrl,
  };
  renderShareQrModal();
}

function setQrTarget(targetUrl) {
  QR_MODAL_STATE.url = String(targetUrl || "https://giglet.site").trim();
  renderShareQrModal();
}

function renderShareQrModal() {
  const url = QR_MODAL_STATE.url || "https://giglet.site";
  const svgHtml = renderQrSvg(url, { size: 210, quiet: 3, dark: "#152C14", light: "#FFFFFF" });
  const curOrigin = location.origin || "https://giglet.site";
  const showToggle = !QR_MODAL_STATE.hasCustom && curOrigin !== "https://giglet.site";
  modal(`
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
      <h2 style="margin:0">${esc(QR_MODAL_STATE.title)}</h2>
      <button type="button" class="btn sm alt" onclick="closeM()" aria-label="Close">×</button>
    </div>
    <p class="note" style="margin:4px 0 8px">${esc(QR_MODAL_STATE.sub)}</p>
    ${showToggle ? `<div style="text-align:center"><div class="qr-toggle-row" role="group" aria-label="Choose QR destination">
      <button type="button" class="${url === "https://giglet.site" ? "on" : ""}" onclick="setQrTarget('https://giglet.site')">🌐 giglet.site</button>
      <button type="button" class="${url === curOrigin ? "on" : ""}" onclick="setQrTarget('${escJsAttr(curOrigin)}')">⚡ This Live Link</button>
    </div></div>` : ""}
    <div class="qr-share-stage" id="qr-poster-area">
      <div class="qr-frame">${svgHtml}</div>
      <div class="qr-crest">
        <img src="/assets/gigi-logo.png?v=37" alt="" width="22" height="22" style="border-radius:6px">
        <span>Giglet · South Cotabato 15+</span>
      </div>
      <div class="qr-url-pill">${esc(url)}</div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
      <button type="button" class="btn sun" onclick="downloadWebsiteQrPng()">⬇ Download QR PNG</button>
      <button type="button" class="btn alt" onclick="copyTxt('${escJsAttr(url)}','Website link copied!')">🔗 Copy Link</button>
      <button type="button" class="btn alt" onclick="printWebsiteQrPoster()">🖨️ Print QR Poster</button>
    </div>
  `);
}

function downloadWebsiteQrPng() {
  const url = QR_MODAL_STATE.url || "https://giglet.site";
  const qrCanvas = document.createElement("canvas");
  drawQrToCanvas(qrCanvas, url, { size: 520, quiet: 4, dark: "#152C14", light: "#FFFFFF" });
  const out = document.createElement("canvas");
  out.width = 760;
  out.height = 900;
  const ctx = out.getContext("2d");
  // Dark forest poster card
  ctx.fillStyle = "#1B462B";
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.strokeStyle = "#F6C453";
  ctx.lineWidth = 8;
  ctx.strokeRect(20, 20, out.width - 40, out.height - 40);
  // White QR container
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(100, 145, 560, 560, 32);
  ctx.fill();
  ctx.drawImage(qrCanvas, 120, 165, 520, 520);
  // Title & URL footer
  ctx.fillStyle = "#F6C453";
  ctx.font = "800 44px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Giglet · South Cotabato", out.width / 2, 92);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 26px sans-serif";
  ctx.fillText("Scan for Safe One-Day Student Gigs (15+)", out.width / 2, 765);
  ctx.fillStyle = "#CBE7C4";
  ctx.font = "600 22px monospace";
  ctx.fillText(url.slice(0, 52), out.width / 2, 815);
  const a = document.createElement("a");
  a.href = out.toDataURL("image/png");
  a.download = "giglet-qr-code.png";
  a.click();
  toast("Downloaded giglet-qr-code.png! 📱");
}

function printWebsiteQrPoster() {
  document.body.classList.remove("printing-resume");
  document.body.classList.add("printing-packet");
  window.print();
}

function setLang(lang) {
  S.lang = lang;
  ss("lang", lang);
  closeM();
  render();
  toast(`Language: ${T().langName}`);
}

function setTheme(m) {
  const mode = m === "dark" ? "dark" : "light";
  ss("theme", mode);
  const cur = getSiteTheme();
  if (mode === "dark") {
    if (!cur || !isThemeDark(cur)) {
      const midnight = SITE_THEME_PRESETS.find((x) => x.id === "midnight");
      if (S.user && cur && !isThemeDark(cur) && midnight) {
        saveSiteTheme({ presetId: midnight.id, custom: false, bg: midnight.bg, card: midnight.card, pale: midnight.pale, forest: midnight.forest, sun: midnight.sun });
      }
      applySiteTheme(null);
      document.documentElement.dataset.theme = "dark";
    } else {
      applyTheme();
    }
  } else {
    if (cur && isThemeDark(cur)) {
      if (S.user) saveSiteTheme(null);
      else writeStore(ukey("site_theme"), null);
    }
    applyTheme();
  }
  closeM();
  render();
}
function applyTheme() {
  const mode = ls("theme", "light") === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = mode;
  applySiteTheme();
}
applyTheme();

async function logout() {
  closeM();
  try { await sb.auth.signOut(); } catch {}
  clearTimeout(IDLE_TIMER);
  S.user = null;
  S.p = null;
  S.apps = [];
  S.escrowTxns = [];
  S.msgs = [];
  S.notes = [];
  S.profs = [];
  S.reps = [];
  S.cr = null;
  S.crs_me = [];
  S.crs = [];
  S.fbs = [];
  S.anns = [];
  S.safetyAlerts = [];
  S.adminDbSyncNeeded = false;
  THEME_PREVIEW = null;
  applySiteTheme(undefined);
  toast("Logged out. See you soon!");
  go("home");
  render();
}

/* ---------- Cards ---------- */
function card(g) {
  const s = S.saved.includes(g.id);
  const r = formatRating(S.emp[g.eid]?.rating);
  const own = g.eid === S.user?.id;
  const acceptedMe = role() === "student" && S.apps.some((x) => x.gig_id === g.id && x.student_id === S.user?.id && ["Accepted", "Completed"].includes(x.status));
  const comp = formatCompensationSummary(g);
  const covTl = gigTimeline(g);
  const avail = computeSlotAvailability(g, S.apps, S.gigCoverage?.[g.id] || covTl);
  const sm = getGigSchedulingMode(g);
  const applicantCount = S.gigCounts?.[g.id]?.applicant_count ?? S.gigCounts?.[g.id]?.total_applicants ?? S.apps.filter((x) => x.gig_id === g.id && !["Rejected", "Withdrawn", "Cancelled"].includes(x.status)).length;
  const upfront = detectUpfrontCostRisk(g);
  const isPast = !!(g.d && g.d < tdy());
  const tx = T();
  const vp = parseVenuePrivacy(g.loc);
  const modeLabel = g.mode === "online" ? "💻 Remote Online" : "🏢 Physical On-Site";
  const whereLine = g.mode === "online" ? "💻 Online · Remote (15+ Safe)" : `📍 ${esc(formatPublicLocation(g, own || acceptedMe))}`;
  const privacyLabel = g.mode === "online" ? "🌐 Work from home" : vp.isPrivate ? "🔒 Private Residence (masked)" : "📍 Public Venue";
  const schedLabel = sm === "flexible" ? "🔀 Split-Shift" : "🕒 Full-Shift";
  const postedLabel = g.ca ? `Posted ${dstr(g.ca)}` : "";
  const gs = getGigStaffingSettings(g);
  const staffSum = summarizeGigStaffing(g, S.apps, S.gigCoverage?.[g.id] || covTl);
  const uniqueAcc = staffSum.acceptedCount;
  const schedFit = role() === "student" && S.p && !own
    ? checkGigFitsStudentSchedule(g, getPrefs(), getClassSchedule(), mine(), gg)
    : { fits: true, primaryReason: "" };
  const slotStatusBadge = g.pca || staffSum.partialCoverageAccepted
    ? `<span class="chip sun">Partial Coverage Closed</span>`
    : g.st !== "open" || staffSum.remainingPositions <= 0 || (sm === "full" && avail.isFull)
      ? `<span class="chip warn">Full (${uniqueAcc}/${staffSum.positionsRequested})</span>`
      : sm === "flexible"
        ? `<span class="chip v">${uniqueAcc}/${staffSum.positionsRequested} hired · ${staffSum.remainingPositions} left</span>`
        : `<span class="chip v">${uniqueAcc}/${staffSum.positionsRequested} filled · ${staffSum.remainingPositions} open</span>`;
  const ap = getGigAgePolicy(g);
  const apMeta = AGE_POLICIES[ap] || AGE_POLICIES.daytime_15_plus;
  return `<div class="card interactive-card anim-card gig-card${!schedFit.fits ? " gig-mismatch" : ""}">
    <div class="gig-top">
      <span class="gig-cat-label">${CI[g.c] || "🧰"} ${esc(g.c)}</span>
      <div class="gig-badges">
        ${g.f ? '<span class="chip sun">⭐ Featured</span>' : ""}
        ${ver(g) ? '<span class="chip v">✔ Verified</span>' : '<span class="chip" style="border-style:dashed">Pending Review</span>'}
        <span class="chip ${ap === "adults_18_plus" ? "warn" : ap === "split_8pm_adults" ? "sun" : "v"}" title="${esc(apMeta.description)}">${esc(apMeta.shortLabel)}</span>
        ${slotStatusBadge}
        ${!schedFit.fits ? `<span class="chip warn" title="${esc(schedFit.primaryReason)}">⚠️ Doesn't fit schedule</span>` : ""}
        ${g.rs === "flagged" ? '<span class="chip warn">Under review</span>' : ""}
      </div>
    </div>
    <h3 style="margin:0 0 4px">${esc(g.t)}</h3>
    <div class="note">${esc(en(g))}${ver(g) ? " ✔" : ""} · ${whereLine}${r ? ` · ⭐ ${r}` : ""}${postedLabel ? ` · ${esc(postedLabel)}` : ""}</div>
    <div class="gig-meta-line">
      📅 ${fmt(g.d)} · ${esc(g.h)} (${comp.hours} hr${comp.hours === 1 ? "" : "s"})${isPast ? ' · <b class="txt-warn">Past date</b>' : ""} · ${schedLabel}<br>
      ${modeLabel} · ${privacyLabel}<br>
      👥 ${uniqueAcc}/${staffSum.positionsRequested} hired (${staffSum.remainingPositions} open) · ${applicantCount} applicant${applicantCount === 1 ? "" : "s"}${g.dl ? ` · Apply by ${fmt(g.dl)}` : ""}${g.p && g.p !== "—" ? " · 🎁 " + esc(g.p) : ""}<br>
      💳 ${esc(tx.gigs.directPay)}
    </div>
    ${!schedFit.fits ? `<div class="note txt-warn" style="font-weight:700;margin-bottom:6px">${esc(schedFit.primaryReason)}</div>` : ""}
    ${upfront.hasRisk ? `<div class="upfront-warn">${esc(upfront.warning)}</div>` : ""}
    <div class="gig-paybar">
      <div class="pay">${esc(comp.rateLabel)}</div>
      <span class="note" style="font-weight:800;font-variant-numeric:tabular-nums">Est. total: ₱${comp.totalPay} (${comp.compType === "fixed" ? "Fixed task" : `${comp.hours}h hourly`})</span>
    </div>
    <div class="gig-actions">
      <button class="btn sm" onclick="detail(${g.id})">${esc(tx.gigs.viewGig)}</button>
      <button class="btn sm alt" onclick="tog(${g.id})">${s ? `<span class="stary">★</span> ${esc(tx.gigs.saved)}` : `<span class="stary">☆</span> ${esc(tx.gigs.save)}`}</button>
      <button class="btn sm alt" onclick="rep(${g.id})" aria-label="Report gig">🚩 Report</button>
    </div>
  </div>`;
}

function tog(id) {
  S.saved = S.saved.includes(id) ? S.saved.filter((i) => i !== id) : [...S.saved, id];
  ss("saved", JSON.stringify(S.saved));
  syncCloudBackup();
  if (route() === "gigs") drawList();
  else render();
}

const nl = (r) =>
  `<section class="card"><h2>Please log in</h2><p>You need a ${r} account to view this page.</p><button class="btn sun" onclick="go('login')">Log in</button></section>`;

/* ---------- Skeletons ---------- */
function skelStats() {
  return `<div class="g4">
    ${[1, 2, 3, 4].map(() => `<div class="card stat"><div class="skel" style="height:14px;width:60%;margin-bottom:8px"></div><div class="skel" style="height:30px;width:40%"></div></div>`).join("")}
  </div>`;
}
function skelCards(count = 3) {
  return `<div class="grid">
    ${Array.from({ length: count }, () => `<div class="card">
      <div class="skel" style="height:20px;width:70%;margin-bottom:10px"></div>
      <div class="skel" style="height:16px;width:50%;margin-bottom:10px"></div>
      <div class="skel" style="height:44px;width:90%;margin-bottom:12px"></div>
      <div class="skel" style="height:28px;width:45%"></div>
    </div>`).join("")}
  </div>`;
}

/* ---------- Views ---------- */
const HOW = {
  s: [
    ["search", "1. Verify & Filter", "Confirm age (15+, with 3-doc guardian consent if 15–17), set Class Hours Guard, and filter gigs by town, rate, schedule, or remote mode."],
    ["chat", "2. Ask & Confirm Shift", "Message the verified employer in-app, review full duties & cancellation rules, then submit your shift application."],
    ["check", "3. Check In & Cash Out", "Track progress in Giglet Dispatch with your 4-digit check-in PIN, get paid 100% directly (₱0 fee), and stamp your Passport."],
  ],
  e: [
    ["leaf", "1. Verify Business & Post", "Upload DTI, Permit, or Gov ID for Admin review. Preview exact wages + flat ₱20 completed-worker fee before publishing."],
    ["users", "2. Accept & Dispatch Team", "Review Trust Scores, skills, and minor safety compliance, then confirm shifts and verify 4-digit check-in codes in Giglet Dispatch."],
    ["wallet", "3. Pay Direct & Settle Fee", "Pay each Gigler 100% directly via GCash/Maya/Cash, then settle ₱20 only for completed worker-gigs (₱0 if cancelled or absent)."],
  ],
  g: [
    ["shield", "1. Approve via Private Link", "Minors (15–17) generate a private consent token link. Parents/guardians upload Valid ID, live selfie, and digital signature."],
    ["clock", "2. Class Hours & Curfew Guard", "Giglet warns/blocks shifts overlapping school class hours and enforces 6:00 AM–8:00 PM light work caps under RA 9231."],
    ["check", "3. Audit & Revoke Anytime", "Check active consent status via the Parent & Guardian Portal or revoke consent immediately with your consent token or support ticket."],
  ],
};

const WHY = [
  ["shield", "Admin-checked businesses", "Manual review of permits/IDs for Approved badges; unverified accounts cannot publish shifts."],
  ["users", "3-doc guardian consent", "Ages 15–17 require verified parent ID, selfie, and signature before applying."],
  ["chat", "Protected in-app chat", "Coordinate safely without exposing personal phone numbers publicly before acceptance."],
  ["clock", "4-digit Dispatch check-in", "Giglet Dispatch logs shift acceptances, 4-digit arrival PINs, check-outs, and cancellations."],
  ["wallet", "Clear direct pay & fees", "₱0 deducted from Gigler wages; employers pay ₱20 only per completed worker-gig."],
  ["star", "Two-way accountability", "Verified completion gates ratings — Trust Scores show newcomer neutrality honestly."],
  ["leaf", "Read-only Passport", "Activity records log completed shifts and optional Readiness Micro-Certificates."],
  ["map", "Physical vs Remote clarity", "Active physical pins on the map (with private homes masked); remote gigs stay off physical pins."],
];

const FAQ = [
  ["s", "Who is Giglet built for?", "Giglet is built first for students aged 15+ looking for flexible, free-time shifts, and is also open to non-student adult Giglers aged 18+ across South Cotabato."],
  ["s", "How do I know I got the job?", "You get an instant notification, your Giglet Dispatch tracker moves to Confirmed, and private meetup details + your 4-digit check-in PIN unlock."],
  ["s", "Is Giglet free for workers / students?", "Yes. Creating an account, applying (up to fair-use daily limits), Dispatch, chat, and cashing out wages are ₱0 for Giglers — zero subscriptions and ₱0 taken from wages."],
  ["s", "How old do I need to be?", "15 or older. Ages 15–17 must hold approved 3-doc guardian consent under RA 9231; ages 18+ do not need guardian consent. Under 15 cannot register."],
  ["s", "How do you protect student class schedules?", "Students declare class hours inside Class Hours Guard. Giglet flags overlapping shifts so students work before/after class, on vacant days, or weekends."],
  ["s", "Can Giglers take online gigs like video editing or Canva design?", "Yes! Anyone 15+ (with verified guardian consent for 15–17, 6 AM–8 PM light work rules) and 18+ adult Giglers can take 💻 Remote Online gigs alongside local physical gigs."],
  ["s", "How do I get paid?", "The employer pays 100% of your wage directly via GCash, Maya, MariBank, QR Ph, or Cash (with optional Digital Escrow protection). They record the payout ref and you confirm receipt."],
  ["s", "What is the Giglet Passport?", "An activity record of your employer-confirmed completed shifts, ratings, and optional Readiness Micro-Certificates. It is an activity record and does not guarantee employment."],
  ["s", "What if a gig asks for money or looks like a scam?", "Never pay any fee or buy upfront kits to get a gig. Listings with cost keywords show an upfront warning, and you can tap Report immediately for Admin review."],
  ["p", "How does Giglet protect minors under DOLE DO 149-16 and RA 9231?", "Accounts under 15 are blocked, minors 15–17 require 3-doc guardian consent + manual Admin review, shifts are limited to 6 AM–8 PM light non-hazardous work (max 8h/day), and chats are screened under RA 11930. These safeguards supplement, and do not replace, parental and school supervision."],
  ["p", "What documents are collected from parents, and can guardians revoke consent?", "Name, contact info, valid ID, live selfie, and signature—stored privately for safety compliance under RA 10173. Guardians can look up status or revoke consent immediately using their consent token in the Parent & Guardian Portal."],
  ["e", "What counts as a 'Completed Worker-Gig' for the ₱20 fee?", "Only when an accepted worker checks in/completes the shift and the employer confirms completion. Cancelled gigs, withdrawn applications, and absent/no-show workers cost ₱0. Example: 2 completed workers = ₱40."],
  ["e", "How do employers verify their business?", "Upload a DTI Certificate, Business/Mayor's Permit, Barangay Clearance, or Valid Gov ID. Admins review documents manually before gig publishing unlocks."],
  ["e", "Are private home tutoring addresses hidden on the map?", "Yes! Toggling Private Residence shows only the town zone on Find Gigs and Pond Map — the exact street address unlocks only for accepted workers."],
  ["e", "What is the difference between Employer Star Rating and Gigler Trust Score?", "Employer Star Rating is a 1–5★ average from completed-shift Gigler reviews. Gigler Trust Score (0–100) combines completed shifts, employer ratings, attendance reliability, and skill endorsements — newcomers start 'New (Neutral)' without penalty."],
  ["g", "Which towns and support SLAs apply?", "Koronadal City, Banga, Tantangan, Norala, Surallah, Tupi, Polomolok, T'boli, Lake Sebu, Sto. Niño, and Tampakan — plus Remote Online gigs. Support responds via support@giglet.site within <2h for urgent safety issues and 24–48h for standard tickets."],
];
const FG = { s: "Students & Adult Giglers", p: "Parents, Schools & Protection", e: "Employers & Billing", g: "General & Support" };

const views = {
  home() {
    const tx = T();
    const L = live();
    const gd = [...L].filter(ver).sort((a, b) => b.r - a.r)[0];
    const towns = Object.keys(MU).map((m) => [m, L.filter((g) => g.m === m).length]);
    const catCount = (c) => L.filter((g) => g.c === c).length;
    const isAdmin = role() === "admin";
    const isEmp = role() === "employer";

    return `
      <div class="hero">
        <div>
          <span class="chip sun hero-anim">${ic("leaf")} Student-First Platform · Open to Ages 15+</span>
          <h1 class="hero-anim">${esc(tx.brand.tagline)}</h1>
          <p class="hero-anim">Built first for South Cotabato students earning during free time — and open to anyone aged 15+ (with parent consent for 15–17 minors and full adult Gigler accounts for 18+). Safety-focused, verified short-term physical &amp; online gigs with ₱0 cut from worker wages.</p>
          <form class="sb hero-anim" onsubmit="event.preventDefault();F={q:$('#hq').value,m:$('#hm').value};go('gigs')" role="search">
            <input id="hq" placeholder="${esc(tx.home.searchPh)}" aria-label="Search gigs">
            <select id="hm" aria-label="Town">
              <option value="">${esc(tx.home.allTowns)}</option>
              ${Object.keys(MU).map((m) => `<option>${m}</option>`).join("")}
            </select>
            <button class="btn coral">${esc(tx.home.findBtn)}</button>
          </form>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 6px" class="hero-anim">
            ${S.user ? `<button type="button" class="btn sun" onclick="go('${dash()}')">Open My Dashboard →</button>` : `<button type="button" class="btn sun" onclick="go('signup')">Sign Up Free →</button>`}
            <button type="button" class="btn alt" onclick="go('gigs')">🔍 Find Gigs</button>
            <button type="button" class="btn alt" onclick="${isEmp ? "TB.e='p';go('employer');render()" : "go('hire')"}">🏢 Hire a Gigler</button>
            <button type="button" class="btn alt" onclick="go('learn')">🎓 Learning Corner</button>
          </div>
          <p class="note hero-anim">${esc(tx.home.popular)}: ${["booth", "tutor", "encoder", "packing"]
            .map((k) => `<a href="/gigs" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();F={q:'${k}'};go('gigs');}" style="margin:0 4px">${k}</a>`)
            .join(" · ")}</p>
          <div class="trust hero-anim">
            <span class="good">${ic("shield")} Safety-focused · Admin-reviewed businesses</span>
            <span class="good">${ic("users")} Guardian-approved minors (15–17)</span>
            <span class="good">${ic("wallet")} ₱0 taken from worker wages</span>
          </div>
          <p class="note hero-anim" style="margin:6px 0 0">💚 <b>100% direct pay (₱${MIN_RATE}+/hr floor)</b> · Zero Giglet deductions; employers pay a separate <b>₱${FEE} fee only per completed worker-gig</b> (<a href="/fees" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();go('fees');}">see transparent fee guide</a>). <small>(Note: <b>Giglers</b> = verified student/adult workers; <b>Pond Map</b> = South Cotabato gig map.)</small></p>
        </div>
        <div class="hero-anim">${heroScene()}</div>
      </div>

      ${
        !S.ready
          ? skelStats()
          : `<div class="g4">
              <div class="card stat interactive-card">${esc(tx.home.statOpen)}<b data-count="${L.length}">${L.length}</b></div>
              <div class="card stat interactive-card">${esc(tx.home.statEmp)}<b data-count="${Object.values(S.emp).filter((e) => e.verified).length}">${Object.values(S.emp).filter((e) => e.verified).length}</b></div>
              <div class="card stat interactive-card">Active Towns Now<b data-count="${new Set(L.filter((g) => g.mode !== "online").map((g) => g.m)).size}">${new Set(L.filter((g) => g.mode !== "online").map((g) => g.m)).size}</b></div>
              <div class="card stat interactive-card">${esc(tx.home.statCats)}<b data-count="${CATS.length}">${CATS.length}</b></div>
            </div>`
      }

      <section>
        <h2>Clear Account Types on Giglet</h2>
        <p class="note">While Giglet is designed around students building income and work experience, non-student adults aged 18+ can also join as Adult Giglers.</p>
        <div class="acct-type-grid">
          <div class="card acct-card">
            <span class="chip sun">Student Minor (15–17)</span>
            <h3>Protected Youth Mode</h3>
            <p class="note">Requires approved 3-doc Parent/Guardian consent, daytime-only hours (6 AM–8 PM, max 8h/day), Class Hours Guard, and AI chat safety monitoring.</p>
          </div>
          <div class="card acct-card">
            <span class="chip v">Student (18+)</span>
            <h3>Full Flexible Access</h3>
            <p class="note">Independent student Gigler access for on-site shifts and remote gigs, Class Hours Guard optional, Read-only Resume Passport &amp; Instant Alerts.</p>
          </div>
          <div class="card acct-card">
            <span class="chip v">Adult Gigler (18+)</span>
            <h3>Non-Student Workers</h3>
            <p class="note">Community earners aged 18+ welcome for short-term physical or remote gigs without school schedule restrictions or guardian paperwork.</p>
          </div>
          <div class="card acct-card">
            <span class="chip">Verified Employer</span>
            <h3>Local Businesses</h3>
            <p class="note">Upload DTI, Business Permit, or Gov ID for Admin verification. Post gigs, manage applicants &amp; attendance in Dispatch, pay ₱${FEE} per completed worker.</p>
          </div>
          <div class="card acct-card">
            <span class="chip">Parent / Guardian</span>
            <h3>Consent &amp; Audit Access</h3>
            <p class="note">Approve minors via private 3-document upload link, review visible safety protections, and revoke consent anytime via the Guardian Portal.</p>
          </div>
        </div>
      </section>

      <section>
        <h2>${esc(tx.home.browseCat)}</h2>
        <div class="cats">
          ${CATS.map(
            (c) =>
              `<button class="card cat interactive-card anim-card" onclick="F={c:'${c}'};go('gigs')"><span class="cat-ico">${CI[c]}</span><span class="cat-title">${esc(c)}</span><span class="cat-cnt">${catCount(c)} ${esc(tx.home.gigSuffix)}</span></button>`
          ).join("")}
        </div>
        <div class="online-promo-band anim-card">
          <div>
            <span class="chip v" style="margin:0 0 6px">💻 Digital &amp; Remote Gigs (Open 15+ · Safe Daytime)</span>
            <h3 style="margin:0 0 4px">Physical Shifts &amp; Remote Online Gigs</h3>
            <p class="note" style="margin:0">Students (15+) and adult Giglers (18+) can take remote <b>Video Editing</b>, <b>Canva Design</b>, <b>Social Media</b>, and <b>Encoding</b> gigs (6 AM–8 PM safe hours &amp; guardian consent for 15–17).</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn sm sun" onclick="F={mo:'online'};go('gigs')">💻 Browse Online Gigs</button>
            <button type="button" class="btn sm alt" onclick="${isEmp ? "TB.e='p';go('employer');render()" : "go('hire')"}">Hire a Gigler →</button>
          </div>
        </div>
      </section>

      ${
        !S.ready
          ? ""
          : gd
            ? `<section><div class="band anim-card"><span class="chip sun">⭐ ${esc(tx.home.gigOfDay)}</span><h2>${esc(gd.t)} · ${esc(formatCompensationSummary(gd).rateLabel)}</h2><p>${esc(en(gd))} in ${esc(gd.mode === "online" ? "Remote Online" : gd.m)} on ${fmt(gd.d)} (${effHrs(gd)} hrs ≈ ₱${P(gd)}).</p><button class="btn sun" onclick="detail(${gd.id})">${esc(tx.home.seeThisGig)}</button></div></section>`
            : `<section><div class="band anim-card"><h2>${esc(tx.home.beFirstEmp)}</h2><p>${esc(tx.home.beFirstDesc)}</p><button class="btn sun" onclick="go('hire')">Hire a Gigler →</button></div></section>`
      }

      <section>
        <h2>${esc(tx.home.freshGigs)}</h2>
        ${
          !S.ready
            ? skelCards(3)
            : `<div class="grid">${L.slice(0, 6).map(card).join("") || `<div class="card" style="grid-column:1/-1;text-align:center">${gigi("happy", "cap", 88)}<h3>No Open Gigs Posted Right This Moment</h3><p class="note">There are currently 0 active open shifts in the feed. Employers post new shifts across South Cotabato regularly—enable Instant Alerts in Settings to get pinged first, or complete 3-minute readiness quizzes while waiting.</p><p style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn sun" onclick="go('learn')">🎓 Learning Corner</button><button class="btn alt" onclick="go('${S.user ? "settings" : "signup"}')">⚡ Instant Gig Alerts</button><button class="btn alt" onclick="go('hire')">🏢 Hire a Gigler</button></p></div>`}</div>
               <p style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap"><button class="btn alt" onclick="go('gigs')">${esc(tx.home.seeAllGigs)}</button><button class="btn alt" onclick="go('dispatch')">📋 Open Giglet Dispatch</button></p>`
        }
      </section>

      <section>
        <h2>${esc(tx.home.howWorks)}</h2>
        <div class="tgl" id="how-tgl" role="tablist" aria-label="How Giglet works">
          <button type="button" role="tab" aria-selected="${HT === "s" ? "true" : "false"}" class="${HT === "s" ? "on" : ""}" onclick="setHowTab('s')">Students &amp; Workers</button>
          <button type="button" role="tab" aria-selected="${HT === "e" ? "true" : "false"}" class="${HT === "e" ? "on" : ""}" onclick="setHowTab('e')">Employers</button>
          <button type="button" role="tab" aria-selected="${HT === "g" ? "true" : "false"}" class="${HT === "g" ? "on" : ""}" onclick="setHowTab('g')">Parents &amp; Guardians</button>
        </div>
        <div class="g4" id="how-steps" style="margin-top:16px">
          ${(HOW[HT] || HOW.s).map(
            ([i, a, b], k) =>
              `<div class="card step interactive-card anim-card"><span class="n">${k + 1}</span><span class="ibox ${ICOL[k % 4]}">${ic(i)}</span><h3>${a}</h3><p class="note">${b}</p></div>`
          ).join("")}
        </div>
        <div class="workflow-steps" style="margin-top:16px">
          <div class="workflow-step"><b>1. Employer Verifies &amp; Publishes</b><span class="note">Permit/ID checked by Admin; duties, schedule, and ₱${FEE} completed-worker fee previewed upfront.</span></div>
          <div class="workflow-step"><b>2. Gigler Applies &amp; Confirms</b><span class="note">Age/minor consent &amp; shift hours checked automatically before acceptance.</span></div>
          <div class="workflow-step"><b>3. 4-Digit Dispatch Check-In</b><span class="note">PIN check-in &amp; safety arrival ping lock in verified shift attendance.</span></div>
          <div class="workflow-step"><b>4. Completion &amp; Direct Payout</b><span class="note">Employer pays 100% directly; Giglet records Passport stamp &amp; ₱${FEE} invoice item.</span></div>
        </div>
      </section>

      <section>
        <h2>Platform Preview: Key Built-In Tools</h2>
        <p class="note">Real tools live on Giglet today — click any module to inspect:</p>
        <div class="showcase-grid">
          <div class="showcase-card">
            <span class="chip sun">⚡ Giglet Dispatch</span>
            <h3>Application &amp; 4-Digit Shift Tracker</h3>
            <p class="note">Real-time 5-stage progress (Applied → Accepted → Checked In → Completed → Settled), PIN check-ins, replacements &amp; cancellations.</p>
            <div class="showcase-mock">
              <div class="row"><span><b>KCC Booth Assistant</b></span><span class="st Accepted">Checked In</span></div>
              <div class="note">PIN: <b>4829</b> · Check-in logged 08:55 AM · Direct Pay: ₱400</div>
            </div>
            <p style="margin:10px 0 0"><button type="button" class="btn sm sun" onclick="go('dispatch')">Open Dispatch →</button></p>
          </div>
          <div class="showcase-card">
            <span class="chip v">🔔 Instant Alerts Panel</span>
            <h3>Per-Channel Alert &amp; Trigger Controls</h3>
            <p class="note">Filter new verified gig alerts by town, pay floor, hourly vs fixed type, class-free window, and 4 delivery channels.</p>
            <div class="showcase-mock">
              <div class="row"><span>Koronadal · ₱80+/hr · After-Class</span><span class="chip v">On</span></div>
              <div class="note">Channels: In-App Popup · Alert Chime · Push · Email</div>
            </div>
            <p style="margin:10px 0 0"><button type="button" class="btn sm alt" onclick="go('settings')">Configure Alerts →</button></p>
          </div>
          <div class="showcase-card">
            <span class="chip">🗺️ Pond Map &amp; Privacy Zones</span>
            <h3>Active Physical Pins Only</h3>
            <p class="note">Plots active physical venues only (remote gigs separated cleanly), hides private homes behind town zones, and offers an accessible List View.</p>
            <div class="showcase-mock">
              <div class="row"><span>🏢 Mall Booth (Public Pin)</span><span class="chip v">Exact</span></div>
              <div class="row" style="border:0"><span>🔒 Home Tutor (Residential)</span><span class="chip sun">Masked</span></div>
            </div>
            <p style="margin:10px 0 0"><button type="button" class="btn sm alt" onclick="go('map')">Open Pond Map →</button></p>
          </div>
        </div>
      </section>

      <section>
        <h2>Why Giglet vs. Random Facebook Job Groups?</h2>
        <div class="card tw">
          <table class="cmp">
            <tr><th>Protection / Feature</th><th>Giglet</th><th>Facebook Job Groups</th></tr>
            ${[
              "Business Permit / ID checked by human Admins before posting",
              "3-document parent/guardian consent & token revocation for ages 15–17",
              "In-app chat + RA 11930 automated scam/curfew monitoring",
              "Upfront warning on listings mentioning upfront buys or fees",
              "Private residential address masking until application acceptance",
              "4-digit check-in/out PIN & Dispatch accountability",
              "Explicit ₱65+/hr floor & transparent ₱20 completed-worker ledger",
            ]
              .map((r) => `<tr><td>${r}</td><td class="good">${ic("check")}</td><td class="badx">${ic("x")}</td></tr>`)
              .join("")}
          </table>
        </div>
      </section>

      <section>
        <h2>South Cotabato Coverage</h2>
        <p class="note">Counts reflect open gigs currently live in each municipality (not guaranteed availability in every town at all times):</p>
        <div class="g4">
          ${towns
            .map(
              ([m, n]) =>
                `<button class="card cat interactive-card anim-card" onclick="F={m:'${escJsAttr(m)}'};go('gigs')"><span class="ibox ${ICOL[m.length % 4]}">${ic("pin")}</span><span class="cat-title" style="font-size:1.05rem">${esc(m)}</span><span class="cat-cnt">${n} open now</span></button>`
            )
            .join("")}
        </div>
      </section>

      <section>
        <div class="band band-split anim-card">
          ${gigi("happy", "shield", 90)}
          <div>
            <h2 style="margin:0 0 6px">${esc(tx.home.safetyTitle)}</h2>
            <p style="margin:0 0 10px">${esc(tx.home.safetyDesc)} Built with <b>Class Hours Guard</b> and School/Registrar coordination packet to support DOLE DO 149-16 &amp; RA 9231 compliance (safeguards supplement, never replace, parental and school supervision).</p>
            <p style="display:flex;gap:8px;flex-wrap:wrap;margin:0">
              <button class="btn sun" onclick="go('safety')">${esc(tx.home.visitSafety)}</button>
              <button class="btn alt" onclick="openSchoolCompliancePacket()">🏫 School &amp; Registrar Packet</button>
              <button class="btn alt" onclick="go('contact')">🛟 Support Center</button>
            </p>
          </div>
        </div>
      </section>

      <section>
        <h2>${esc(tx.home.quickAnswers)}</h2>
        ${FAQ.slice(0, 4).map((f) => `<details><summary>${f[1]}</summary><p>${f[2]}</p></details>`).join("")}
        <p><button class="btn alt" onclick="go('faq')">${esc(tx.home.moreQuestions)}</button></p>
      </section>

      <section>
        <div class="band anim-card" style="text-align:center">
          ${
            S.user
              ? `<h2>Welcome back, ${esc(myName().split(" ")[0])}! 🐸</h2>
                 <p>${isEmp ? "Manage your applicants, Dispatch shifts, and completed payouts in your Employer dashboard." : isAdmin ? "Review pending verifications and monitor Minor Protection alerts from the Admin queue." : "₱0 deducted from worker wages — hop into open South Cotabato gigs or track shifts in Dispatch."}</p>
                 <p style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:10px 0 0">
                   <button class="btn sun" onclick="go('${dash()}')">Open My Dashboard →</button>
                   <button class="btn alt" onclick="go('dispatch')">📋 Giglet Dispatch</button>
                   ${isEmp ? `<button class="btn alt" onclick="TB.e='p';go('employer');render()">Post a New Gig</button>` : `<button class="btn alt" onclick="go('gigs')">🔍 Find Gigs</button>`}
                 </p>`
              : `<h2>Ready to find safe work or hire locally?</h2>
                 <p>${esc(tx.home.readySub)}</p>
                 <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
                   <button class="btn sun" onclick="go('gigs')">🔍 Find Gigs</button>
                   <button class="btn sun" onclick="go('hire')">🏢 Hire a Gigler</button>
                   <button class="btn alt" onclick="go('contact')">🛟 Support</button>
                 </div>`
          }
        </div>
      </section>
    `;
  },

  gigs() {
    const tx = T();
    const recGigs = S.recent.map(gg).filter(Boolean).slice(0, 3);
    return `<section>
      <h2>${esc(tx.gigs.title)}</h2>
      <p class="note">Active upcoming gigs only (expired shifts auto-hide). Built for students 15+ and adult Giglers 18+ across South Cotabato &amp; remote online shifts.</p>
      <div class="filter-grid">
        <input id="fq" placeholder="${esc(tx.gigs.searchPh)}" aria-label="Search gigs">
        <select id="fm" aria-label="Filter by town"><option value="">${esc(tx.gigs.allTowns)}</option>${Object.keys(MU).map((m) => `<option>${m}</option>`).join("")}</select>
        <select id="fc" aria-label="Filter by category"><option value="">${esc(tx.gigs.allCats)}</option>${CATS.map((m) => `<option>${m}</option>`).join("")}</select>
        <select id="fmo" aria-label="Filter by mode"><option value="">${esc(tx.gigs.allModes)}</option><option value="physical">🏢 Physical On-Site</option><option value="online">💻 Remote Online</option></select>
        <select id="fcomp" aria-label="Compensation type"><option value="">All pay types</option><option value="hourly">Hourly (₱/hr)</option><option value="fixed">Fixed-task</option></select>
        <select id="fwin" aria-label="Schedule window">
          <option value="">Any schedule window</option>
          <option value="morning">Morning (6 AM–12 PM)</option>
          <option value="afternoon">Afternoon (12 PM–6 PM)</option>
          <option value="after_class">After-Class (3 PM+)</option>
          <option value="weekend">Weekends (Sat–Sun)</option>
        </select>
        <input type="hidden" id="fd" value="${esc(F.d || "")}">
        <div class="dtp-trig-wrap">
          <button type="button" class="dtp-trig" id="fd-btn" onclick="openCalPicker({title:'Filter gigs by date',value:$('#fd')?.value,allowClear:true,targetId:'fd',labelId:'fd-lbl',syncFn:(val)=>{F.d=val;if($('#fd-clr'))$('#fd-clr').style.display=val?'':'none';drawList();}})" aria-label="Filter by date">
            <span class="dtp-val"><span class="dtp-ico">📅</span><span id="fd-lbl">${F.d ? esc(formatDateChipLabel(F.d)) : "Any date"}</span></span>
            <span class="dtp-sub">Pick</span>
          </button>
          <button type="button" class="dtp-clear-btn" id="fd-clr" style="display:${F.d ? "" : "none"}" onclick="F.d='';if($('#fd'))$('#fd').value='';if($('#fd-lbl'))$('#fd-lbl').textContent='Any date';this.style.display='none';drawList();" aria-label="Clear date filter">×</button>
        </div>
        <select id="fr" aria-label="Minimum hourly rate"><option value="">${esc(tx.gigs.anyRate)}</option>${[65, 80, 100, 120].map((x) => `<option value="${x}">₱${x}+/hr</option>`).join("")}</select>
        <input id="fskill" placeholder="Filter by skill / keyword (e.g. Canva, Excel)…" aria-label="Required skill">
        <select id="fo" aria-label="Sort gigs">
          <option value="newest">Sort: Newest posted</option>
          <option value="nearest">Sort: Nearest to me</option>
          <option value="r">${esc(tx.gigs.sortRate)}</option>
          <option value="p">Sort: Highest est. earnings</option>
          <option value="d">${esc(tx.gigs.sortDate)}</option>
        </select>
        <div class="filter-checks">
          <label><input type="checkbox" id="fv"> ${esc(tx.gigs.verifiedOnly)}</label>
          <label><input type="checkbox" id="fs"> ${esc(tx.gigs.savedOnly)}</label>
          ${role() === "student" ? `<label><input type="checkbox" id="ffit"> Fits my schedule</label>` : ""}
          <button type="button" class="btn sm alt" onclick="clearFilters()">${esc(tx.gigs.clearFilters)}</button>
        </div>
      </div>
      <div class="qfilter-bar">
        <div class="qfilter-pills" role="group" aria-label="Quick filters">
          <button type="button" class="qpill" data-qf="all" onclick="qFilter('all')">All</button>
          <button type="button" class="qpill" data-qf="physical" onclick="qFilter('physical')">🏢 Physical</button>
          <button type="button" class="qpill" data-qf="online" onclick="qFilter('online')">💻 Remote Online (15+)</button>
          <button type="button" class="qpill" data-qf="verified" onclick="qFilter('verified')">✔ Verified</button>
          <button type="button" class="qpill" data-qf="rate100" onclick="qFilter('rate100')">₱100+/hr</button>
        </div>
        <div id="gigs-count" class="gigs-count" style="margin:0"></div>
      </div>
      <div class="online-promo-band" style="margin:10px 0 14px;padding:12px 16px">
        <span>💻 <b>Remote Online &amp; Physical Gigs:</b> Students (15+) and adult Giglers (18+) can filter by <i>Remote Online</i> for Video Editing, Canva Design &amp; Encoding shifts alongside local South Cotabato booths.</span>
        <button type="button" class="btn sm sun" onclick="qFilter('online')">Filter Remote Online</button>
      </div>
      ${!S.ready ? skelCards(6) : '<div id="list" class="grid"></div>'}
      <div id="past-preview"></div>
      ${recGigs.length ? `<div style="margin-top:26px"><h3>${esc(tx.gigs.recentlyViewed)}</h3><div class="grid">${recGigs.map(card).join("")}</div></div>` : ""}
    </section>`;
  },

  map() {
    const tx = T();
    return `<section>
      <h2>${esc(tx.map.title)}</h2>
      <p class="note">Only active, upcoming <b>Physical On-Site gigs</b> are pinned on this map. Expired shifts disappear automatically, and Remote Online gigs are listed separately below.</p>
      <div class="tabs" id="map-ctrl-tabs">
        ${[["s", tx.map.street], ["a", tx.map.sat], ["t", tx.map.terr]].map(([k, n]) => `<button type="button" class="btn sm map-mode-btn ${MODE === k ? "sun" : "alt"}" data-mapmode="${k}" onclick="setMapMode('${k}')">${n}</button>`).join("")}
        <button type="button" class="btn sm alt" onclick="mapZoom(1)" aria-label="Zoom in">＋</button>
        <button type="button" class="btn sm alt" onclick="mapZoom(-1)" aria-label="Zoom out">－</button>
        <button type="button" class="btn sm alt" id="map-near-btn" onclick="loc()">${esc(tx.map.nearMe)}</button>
        <button type="button" class="btn sm ${PIN_SPOT_MODE ? "sun" : "alt"}" id="map-pin-spot-btn" onclick="togglePinMySpot()">${PIN_SPOT_MODE ? "🎯 Tap Map to Pin…" : USER_GEO ? "📍 Move My Pin" : "📍 Pin My Spot"}</button>
        ${USER_GEO ? `<button type="button" class="btn sm alt" onclick="clearMyPin()">✕ Clear Pin</button>` : ""}
        <button type="button" class="btn sm ${MAP_VIEW_MODE === "list" ? "sun" : "alt"}" id="map-view-btn" onclick="toggleMapViewMode()">${MAP_VIEW_MODE === "list" ? "🗺️ Show Map + List" : "📋 Accessible List View"}</button>
        <select id="map-town-sel" aria-label="Filter map by municipality" onchange="setMapTown(this.value)" style="width:auto;min-width:170px">
          <option value="">All South Cotabato Towns</option>
          ${Object.keys(MU).map((m) => `<option value="${esc(m)}" ${MS === m ? "selected" : ""}>${esc(m)}</option>`).join("")}
        </select>
        ${role() === "employer" ? `<button type="button" class="btn sm sun" onclick="TB.e='p';go('employer');render()">➕ Post &amp; Pin Gig</button>` : ""}
      </div>
      ${PIN_SPOT_MODE ? `<div class="pin-banner">🎯 <b>Location Pinner Active:</b> Tap anywhere on the map below to drop your personal pin and sort nearby gigs by exact distance. <button type="button" class="btn sm alt" onclick="togglePinMySpot()">Cancel</button></div>` : USER_GEO ? `<div class="pin-banner ok">📍 <b>Location Pinned (${USER_GEO[0].toFixed(4)}, ${USER_GEO[1].toFixed(4)})</b> — Drag your blue pin anytime to re-center distances.</div>` : ""}
      <div class="map-legend">
        <span><span class="dot" style="background:#2E6F40"></span> Exact Public Venue Pin</span>
        <span><span class="dot" style="background:#F59E0B"></span> 🔒 Private Residence Zone (~420m masked radius — street hidden)</span>
        <span><span class="dot" style="background:#3B82F6"></span> Your Location Pin</span>
        <span>💻 Remote Online gigs stay off map pins</span>
      </div>
      <div class="card" style="box-shadow:none;background:var(--pale);margin-bottom:12px;padding:10px 14px">
        <p class="note" style="margin:0">🔒 <b>Location Privacy Protection:</b> Only towns with active physical gigs show markers. Listings marked <b>Private Residence</b> mask exact street addresses publicly behind a town zone—exact meetup notes unlock only for accepted Giglers.</p>
      </div>
      <div class="map-split" style="${MAP_VIEW_MODE === "list" ? "grid-template-columns:1fr" : ""}">
        <div style="${MAP_VIEW_MODE === "list" ? "display:none" : ""}">
          <div id="lm" class="lm ${PIN_SPOT_MODE ? "pin-crosshair" : ""}"></div>
          <p id="mn" class="note"></p>
        </div>
        <div class="card">
          <div style="display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:10px">
            <h3 style="margin:0" id="mh"></h3>
            <button type="button" class="btn sm alt" id="map-all-towns" style="display:${MS ? "inline-flex" : "none"}" onclick="clearMapTown()">All towns</button>
          </div>
          <div id="map-modes" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
            ${[["physical", "🏢 Physical Only"], ["", "All Active Gigs"], ["online", "💻 Remote List"]].map(([k, l]) => `<button type="button" class="btn sm ${MAP_MODE_F === k ? "sun" : "alt"}" data-mode="${k}" onclick="setMapFilter('${k}')">${l}</button>`).join("")}
          </div>
          <div class="map-panel" id="ml"></div>
          <div id="remote-gigs-box" class="remote-gigs-box" style="margin-top:12px"></div>
        </div>
      </div>
    </section>`;
  },

  about() {
    const ax = T().about;
    return `<section>
      <h2>${esc(ax.title)}</h2>
      <div class="card">
        <p><b>${esc(ax.whatTitle)}</b> ${esc(ax.whatBody)}</p>
        <p><b>${esc(ax.probTitle)}</b> ${esc(ax.probBody)}</p>
        <p><b>${esc(ax.missionTitle)}</b> ${esc(ax.missionBody)}</p>
      </div>
      <h2 style="margin-top:22px">${esc(ax.lawsTitle)}</h2>
      <div class="card">
        <p class="note" style="margin:0 0 8px">${esc(ax.lawsNote)}</p>
        <ul>
          <li><b>${lawLink("10173", "RA 10173 (Data Privacy Act of 2012)")}:</b> minimal collection, private guardian records, and deletion requests.</li>
          <li><b>${lawLink("9231", "RA 9231 (Child Labor Protections)")}:</b> under 15 cannot register; ages 15–17 are restricted to light, daytime (6 AM–8 PM), non-hazardous work up to 8 hrs/day with 3-doc guardian consent.</li>
          <li><b>${lawLink("11930", "RA 11930 (Anti-OSAEC &amp; Anti-CSAEM)")}:</b> in-app chat screening, hidden personal contact details, and one-tap incident reporting.</li>
        </ul>
      </div>
      <h2 style="margin-top:22px">${esc(ax.opsTitle)}</h2>
      <div class="card">
        <p><b>Zero-Subscription, Zero-Student-Cut Model:</b> Accounts, applications, Dispatch check-ins, and 100% direct wages cost ₱0 for Giglers (subject to daily fair-use limits of 15 applications/day).</p>
        <p>Employers pay a flat <b>₱${FEE} service fee only per completed worker-gig</b> (₱0 to post, ₱0 if cancelled or worker absent/no-show).</p>
        <p>Minimum pay is set at <b>₱${MIN_RATE}/hr</b> to align with Region XII daily minimum wage benchmarks; statutory wage orders always apply.</p>
      </div>
      <h2 style="margin-top:22px">${esc(ax.calcTitle)}</h2>
      <div class="card">
        <p class="note" style="margin-top:0">Serverless hosting baseline runs ~₱1,500/mo, funded sustainably by the ₱${FEE} completed worker-gig fee without touching student wages.</p>
        <div class="g4">
          <div><label>Completed worker-gigs / month</label><input type="number" id="b1" value="500" min="0" oninput="bizCalc()"></div>
          <div><label>Fee per completed worker-gig (₱)</label><input type="number" id="b2" value="${FEE}" min="0" oninput="bizCalc()"></div>
          <div><label>Monthly hosting/infra (₱)</label><input type="number" id="b3" value="1500" min="0" oninput="bizCalc()"></div>
        </div>
        <div class="g4">
          <div class="card stat">Revenue / month<b id="bo1"></b></div>
          <div class="card stat">Net profit / month<b id="bo5"></b></div>
          <div class="card stat">Break-even / month<b id="bo6"></b></div>
          <div class="card stat">Revenue / year<b id="bo2"></b></div>
          <div class="card stat">8% option tax / year<b id="bo3"></b></div>
          <div class="card stat">3% percentage tax / year<b id="bo4"></b></div>
        </div>
        <p style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn sun" onclick="calc()">${esc(ax.openCalc)}</button>
          <a class="btn alt" href="/fees" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();go('fees');}">${esc(ax.pricingBtn)}</a>
        </p>
      </div>
    </section>`;
  },

  fees() {
    const samples = computeEmployerFeeSamples([1, 2, 3, 5], FEE);
    return `<section>
      <div class="plans-hero">
        <span class="chip sun" style="margin:0">💚 Transparent Pricing · Zero Subscriptions</span>
        <h1 style="margin:10px 0 6px">₱0 Worker Fees · Flat ₱${FEE} Employer Fee Per Completed Worker-Gig</h1>
        <p style="margin:0;max-width:740px">Workers always keep <b>100% of their wages</b> (₱0 platform fee). Employers pay <b>₱${FEE} only for each worker who checks in and completes the shift</b> — not per job listing.</p>
      </div>

      <div class="g4" style="margin-top:16px">
        <div class="card">
          <span class="chip v">Students &amp; Adult Giglers (15+)</span>
          <h3>₱0 Account &amp; Wage Cut</h3>
          <ul>
            <li>✔ Keep <b>100% of agreed wages</b> (paid directly by employer; ₱${MIN_RATE}+/hr floor)</li>
            <li>✔ Subject to fair-use cap of <b>15 applications/day</b> to keep responses fast</li>
            <li>✔ Included free: Dispatch tracker, Class Hours Guard, Theme Studio &amp; Passport</li>
          </ul>
        </div>
        <div class="card">
          <span class="chip sun">Verified Employers</span>
          <h3>₱${FEE} × Completed Workers</h3>
          <ul>
            <li>✔ Charged per <b>Completed Worker-Gig</b> — 2 completed workers = <b>₱${FEE * 2}</b></li>
            <li>✔ <b>₱0</b> to publish, and <b>₱0</b> for cancelled shifts, withdrawn applicants, or absent/no-show workers</li>
            <li>✔ Partial completion: if 1 of 3 hired workers completes, fee is <b>₱${FEE}</b> (only the 1 completed worker)</li>
          </ul>
        </div>
      </div>

      <div class="card" style="margin-top:16px">
        <h3 style="margin-top:0">Sample Completed Worker-Gig Calculations &amp; Interactive Estimator</h3>
        <div class="g4" style="margin-bottom:14px">
          ${samples.map((s) => `<div class="card stat" style="box-shadow:none;background:var(--pale)">${s.workers} Completed Worker${s.workers > 1 ? "s" : ""}<b>₱${s.totalFeePhp}</b><span class="note">₱${FEE} × ${s.workers}</span></div>`).join("")}
        </div>
        <div class="fee-calc-box">
          <div class="g4">
            <div><label>Completed workers</label><input type="number" id="fc-w" min="0" max="50" value="2" oninput="updateFeesCalc()"></div>
            <div><label>Hours per worker</label><input type="number" id="fc-h" min="1" max="12" value="4" oninput="updateFeesCalc()"></div>
            <div><label>Hourly rate (₱/hr)</label><input type="number" id="fc-r" min="${MIN_RATE}" value="80" oninput="updateFeesCalc()"></div>
          </div>
          <p id="fc-out" class="note" style="margin:8px 0 0;font-weight:800">Estimated direct wages: ₱640 + Giglet fee: ₱40 (₱20 × 2 completed workers) = Total ₱680</p>
        </div>
      </div>

      <div class="g4" style="margin-top:16px">
        <div class="card">
          <h3>🧾 Student Wages vs. Platform Fee Channels</h3>
          <p class="note"><b>Separate flows:</b> Employers pay <b>Student Wages</b> via GCash, Maya, MariBank, QR Ph, or Cash (direct or held safely in Digital Escrow before completion). The separate <b>₱${FEE} Platform Fee</b> statement is settled via GCash, Maya, or QR Ph / PayMongo with downloadable CSV &amp; printable invoices/receipts.</p>
        </div>
        <div class="card">
          <h3>⚖️ Billing Cadence, Overdue &amp; Refund Policy</h3>
          <p class="note">What qualifies as a <b>Completed Worker-Gig</b>: the worker was Accepted, checked in (or written attendance note logged), and marked Completed by the employer. Fees incur ₱0 if cancelled or no-show. Unsettled fees overdue past <b>14 days</b> (or 5+ unpaid fees) pause new postings until paid. Disputed completions or double-paid fees are reviewed and credited/refunded within 48 hours via Moderation.</p>
        </div>
      </div>

      <div class="card" style="margin-top:16px">
        <h3 style="margin-top:0">Wage Floor (₱${MIN_RATE}+/hr), E-Wallet Transfer Fees &amp; What ₱${FEE} Covers</h3>
        <p class="note"><b>₱${MIN_RATE}+/hr Minimum Wage Floor:</b> ₱${MIN_RATE}/hr is Giglet's platform hourly floor (benchmarked around Region XII non-agricultural/retail daily rates for an 8-hour shift). Employers remain legally responsible for paying any higher statutory wage rate applicable to their business category under current RTWPB XII Wage Orders.</p>
        <p class="note"><b>Online Wallet &amp; Cash Transfers (No Bank Forms Needed):</b> Workers pay ₱0 to Giglet and receive 100% of agreed wages via GCash, Maya, MariBank (free InstaPay/QR Ph), or Cash. If an employer sends via a channel that charges a third-party wallet fee, the employer covers that fee so the worker still receives the full agreed wage.</p>
        <p class="note"><b>Zero Subscriptions &amp; Free Customization:</b> All core features — including Theme Studio (custom color &amp; readability presets) — are free, subject only to fair-use anti-spam limits (15 student applies/day; up to 5 active employer listings) and Admin verification.</p>
        <p style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn sun" onclick="go('${S.user ? dash() : "signup"}')">${S.user ? "Open My Dashboard →" : "Create Account →"}</button>
          <button type="button" class="btn alt" onclick="go('dispatch')">📋 Open Giglet Dispatch</button>
        </p>
      </div>
    </section>`;
  },
  plans() {
    try { if (location.pathname === "/plans") history.replaceState(null, "", "/fees"); } catch {}
    return views.fees();
  },

  login() { return auth(false); },
  signup() { return auth(true); },
  reset() {
    if (S.user) {
      return `<section class="auth-shell"><div class="card auth-card" style="text-align:center"><h2>Already logged in</h2><p class="auth-sub">Logged in as <b>${esc(myName())}</b>.</p><p style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn sun" onclick="go(dash())">Open Dashboard</button><button class="btn alt" onclick="go('gigs')">Find Gigs</button></p></div></section>`;
    }
    return `<section class="auth-shell">
      <div class="card auth-card">
        <div class="auth-reset-head">
          <button type="button" class="auth-back" onclick="go('login')" aria-label="Back to log in">&#8249;</button>
          <h2>Reset password</h2>
          <span></span>
        </div>
        <p class="auth-sub">Enter your email</p>
        <form onsubmit="sendReset(event)">
          <input type="text" name="hp_check" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px;opacity:0" aria-hidden="true">
          <input class="auth-pill" type="email" name="em" placeholder="Email" aria-label="Email" required autocomplete="email" value="${esc(PREFILL_EMAIL || "")}">
          ${renderCaptchaBox()}
          <button type="submit" class="btn auth-submit dark-pill">Reset password</button>
          <div id="auth-err-box"></div>
        </form>
      </div>
    </section>`;
  },

  inbox() {
    const tx = T();
    if (!S.user) return nl("Gigler or employer");
    if (role() === "admin") return `<section class="card"><p>Admin accounts focus on moderation and do not use the Gigler/employer chat inbox.</p></section>`;
    return `<section>
      <h2>${esc(tx.chat.inboxTitle)}</h2>
      <div class="msgr ${SEL ? "open" : ""}" id="msgr">
        <div class="cl">
          <div style="padding:10px">
            <input id="cq" placeholder="${esc(tx.chat.searchConvs)}" aria-label="${esc(tx.chat.searchConvs)}" value="${esc(QS)}" oninput="QS=this.value;renderConvs()">
          </div>
          <div id="convs"></div>
        </div>
        <div class="th" id="thr"></div>
      </div>
    </section>`;
  },

  notifications() {
    if (!S.user) return nl("Gigler or employer");
    const L = S.notes.filter((n) => NF === "all" || !n.read);
    const IC = { app: "check", chat: "chat", gig: "booth", alert: "bell", pay: "wallet", consent: "shield", admin: "info" };
    const actionLabel = (n) => {
      const tgt = inferNotificationTarget(n, { gigs: S.gigs, apps: S.apps, msgs: S.msgs, role: role() });
      if (tgt.type === "chat") return "Open chat →";
      if (tgt.type === "gig") return "View gig →";
      if (tgt.type === "gigs") return "Find gigs →";
      if (tgt.type === "verify") return "Open Verification Tracker →";
      if (tgt.type === "alerts") return "Manage Instant Alerts →";
      if (tgt.type === "app") return "View applications →";
      if (tgt.type === "pay") return "View payment →";
      if (tgt.type === "queue") return "Open review queue →";
      return "Open dashboard →";
    };
    const topPanel =
      role() === "student"
        ? renderInstantAlertsCard()
        : role() === "employer"
          ? `<div class="card alert-prefs-card" style="margin-bottom:16px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
                <div>
                  <span class="chip v" style="margin:0 0 6px">📢 Student Gig Broadcast</span>
                  <h3 style="margin:0 0 4px">Inform Students When You Post a Gig</h3>
                  <p class="note" style="margin:0">When you publish a gig (or click <b>Inform Students</b> under My listings), nearby verified students get instant alerts — you'll only be notified here when students apply, message, check in/out, or confirm pay.</p>
                </div>
                <button type="button" class="btn sm sun" onclick="TB.e='l';go('employer');render()">📢 Alert From My Listings →</button>
              </div>
            </div>`
          : "";
    return `<section>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">
        <h2 style="margin:0">🔔 Instant Alerts &amp; Notifications</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn sm sun" onclick="go('settings')">⚙️ Notification Preferences</button>
          <button type="button" class="btn sm alt" onclick="go('dispatch')">📋 Giglet Dispatch</button>
        </div>
      </div>
      ${topPanel}
      <div class="tabs">
        <button type="button" class="btn sm ${NF === "all" ? "sun" : "alt"}" onclick="setNotifFilter('all')">All (${S.notes.length})</button>
        <button type="button" class="btn sm ${NF === "unread" ? "sun" : "alt"}" onclick="setNotifFilter('unread')">Unread (${unn()})</button>
        <button type="button" class="btn sm alt" onclick="markRead2()">Mark all read</button>
        ${S.notes.some((n) => n.read) ? `<button type="button" class="btn sm alt" onclick="clearAllNotifications(true)">🧹 Clear read</button>` : ""}
        ${S.notes.length ? `<button type="button" class="btn sm bad" onclick="clearAllNotifications(false)">🗑️ Clear all</button>` : ""}
      </div>
      ${
        L.map(
          (n) => `<div class="nrow ${n.read ? "" : "unread"}">
            <button type="button" class="nrow-main" style="display:flex;align-items:center;gap:12px;flex:1;min-width:0;text-align:left;background:none;border:0;padding:0;color:inherit;font:inherit;cursor:pointer" onclick="openN(${n.id})">
              <span class="nic">${ic(IC[n.kind] || "bell")}</span>
              <span style="flex:1">
                <b style="display:block">${esc(n.body)}</b>
                <span class="note">${new Date(n.created_at).toLocaleString("en-PH")} · <span style="color:var(--forest-deep);font-weight:800">${actionLabel(n)}</span></span>
              </span>
            </button>
            <span style="display:flex;gap:6px;align-items:center">
              ${n.read ? "" : '<span class="cnt">new</span>'}
              <button type="button" class="btn sm alt" onclick="deleteNotification(${n.id})" aria-label="Delete notification" title="Delete notification">🗑️</button>
            </span>
          </div>`
        ).join("") || `<div class="card" style="text-align:center">${gigi("happy", "", 80)}<p class="note">${NF === "unread" ? "No unread notifications." : "Nothing here yet."}</p></div>`
      }
    </section>`;
  },

  dispatch() {
    if (!S.user) return nl("Gigler or employer");
    const r = role();
    const isEmp = r === "employer";
    const allItems = computeDispatchItems(S.apps, S.gigs, r, { userId: S.user.id, empMap: S.emp, stuMap: S.stu, pinMap: EMP_PINS });
    const stats = computeDispatchStats(allItems);
    const items = DISPATCH_F === "all" ? allItems : allItems.filter((it) => it.bucket === DISPATCH_F);
    const buckets = [
      ["all", `All (${stats.total})`],
      ["pending", `Pending (${stats.pending})`],
      ["confirmed", `Confirmed (${stats.confirmed})`],
      ["active", `Checked In (${stats.active})`],
      ["completed", `Completed (${stats.completed})`],
      ["cancelled", `Cancelled / Absent (${stats.cancelled})`],
    ];
    return `<section>
      <div class="cmd-hero">
        <div class="cmd-hero-id">
          ${gigi("happy", "hat", 64)}
          <div>
            <span class="chip sun" style="margin:0 0 4px">📋 Live Shift &amp; Application Operations</span>
            <h2 style="margin:0">Giglet Dispatch — Student Application &amp; Shift Update</h2>
            <p class="note" style="margin:2px 0 0">${isEmp ? "Accept applicants, approve schedule change requests, verify 4-digit PIN arrivals, handle cancellations or replacements, and settle wages." : "Follow every application through Confirmed, Check-In PIN, Schedule Adjustments, Safe Arrival Ping, Check-Out, and Direct Wage Settlement."}</p>
          </div>
        </div>
        <div class="cmd-hero-actions">
          <button type="button" class="btn sm alt" onclick="go('settings')">🔔 Alert Preferences</button>
          <button type="button" class="btn sm sun" onclick="go('${dash()}')">Open Full Dashboard</button>
        </div>
      </div>

      <div class="g4" style="margin-top:16px">
        <div class="card stat ${stats.pending ? "warn" : ""}">Pending Review<b>${stats.pending}</b></div>
        <div class="card stat">Confirmed / Pre-Shift<b>${stats.confirmed}</b></div>
        <div class="card stat">Checked In / Active<b>${stats.active}</b></div>
        <div class="card stat">Completed / Cancelled<b>${stats.completed} / ${stats.cancelled}</b></div>
      </div>

      <div class="tabs" style="margin-top:14px">
        ${buckets.map(([k, lbl]) => `<button type="button" class="btn sm ${DISPATCH_F === k ? "sun" : "alt"}" onclick="setDispatchFilter('${k}')">${esc(lbl)}</button>`).join("")}
      </div>

      <div class="dispatch-list">
        ${
          items.map(({ app: a, gig: g, pin: code, payAmount: wagePhp, assignedWindow }) => {
            const stuProf = S.stu[a.student_id] || {};
            const personLabel = isEmp ? (stuProf.full_name || "Gigler") : en(g);
            const payState = pst(a);
            const winLabel = `${formatClockLabel(assignedWindow.startTime)} – ${formatClockLabel(assignedWindow.endTime)} (${assignedWindow.hours}h)`;
            const modStatus = a.schedule_change_status || "none";
            const modReq = a.schedule_change_request;
            const sm = getGigSchedulingMode(g);
            const steps = [
              ["Applied", true],
              ["Accepted", ["Accepted", "Completed"].includes(a.status)],
              ["Checked In", !!a.checked_in || a.status === "Completed"],
              ["Checked Out", !!a.checked_out || a.status === "Completed"],
              ["Wage Settled", payState === "confirmed"],
            ];
            return `<div class="card dispatch-card">
              <div class="dispatch-top">
                <div>
                  <span class="st ${a.status}">${esc(a.status)}</span>
                  <span class="chip">${esc(g.mode === "online" ? "💻 Online" : `📍 ${g.m}`)}</span>
                  <span class="chip ${sm === "flexible" ? "sun" : ""}">${sm === "flexible" ? "🔀 Split-Shift" : "🕒 Full-Shift"}</span>
                  ${a.no_show ? '<span class="chip warn">Absent / No-show (₱0 fee)</span>' : ""}
                  <h3 style="margin:6px 0 2px">${esc(g.t)}</h3>
                  <div class="note">${isEmp ? "Worker" : "Employer"}: <b>${esc(personLabel)}</b> · 📅 ${fmt(g.d)} · Assigned: <b>${esc(winLabel)}</b> · <b>₱${wagePhp}</b></div>
                </div>
                <div style="text-align:right">
                  ${
                    a.status === "Accepted"
                      ? isEmp
                        ? `<div class="note">4-Digit Check-In PIN</div>${code ? `<span class="chip sun" style="font-size:1rem">${esc(code)}</span>` : '<span class="chip">Syncing PIN…</span>'}`
                        : `<div class="note">Shift Check-In</div><span class="chip">${a.checked_in ? "✔ Checked In" : "Ask employer for PIN on arrival"}</span>`
                      : ""
                  }
                </div>
              </div>
              ${
                modStatus === "pending" && modReq
                  ? `<div class="sched-req-box">
                      <b>🕒 Pending Schedule Change Request:</b> ${esc(formatClockLabel(modReq.new_start))} – ${esc(formatClockLabel(modReq.new_end))}
                      ${modReq.reason ? ` · <i>“${esc(modReq.reason)}”</i>` : ""}
                      ${isEmp ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn sm sun" onclick="respondScheduleMod(${a.id},true)">✔ Approve Change</button><button type="button" class="btn sm bad" onclick="respondScheduleMod(${a.id},false)">✖ Decline</button></div>` : `<div class="note" style="margin-top:4px">Waiting for employer approval — your confirmed shift remains ${esc(winLabel)}.</div>`}
                    </div>`
                  : modStatus === "approved"
                    ? `<div class="note txt-ok" style="margin-top:6px;font-weight:700">✅ Schedule change approved: ${esc(winLabel)}</div>`
                  : modStatus === "rejected"
                    ? `<div class="note" style="margin-top:6px">❌ Last schedule change request was declined. Confirmed shift: ${esc(winLabel)}</div>`
                    : ""
              }
              ${(() => {
                const ec = getEarlyCheckoutInfo(a, g);
                if (!ec) return "";
                return `<div class="sched-req-box" style="margin-top:8px">
                  <b>⏰ Early Check-Out (${ec.earlyMinutes}m early · ${ec.actualWorkedHours}h of ${ec.scheduledHours}h · Prorated Est: ₱${ec.proratedPayPhp})</b>
                  ${ec.decision === "approved"
                    ? `<div class="note txt-ok" style="font-weight:700;margin-top:4px">✅ Employer approved early exit — prorated completion applies.</div>`
                    : ec.decision === "declined"
                      ? `<div class="note txt-err" style="font-weight:700;margin-top:4px">⚠️ Marked unexcused early departure by employer.</div>`
                      : isEmp
                        ? `<div class="note" style="margin-top:4px">Approve prorated hours (<b>₱${ec.proratedPayPhp}</b> for ${ec.actualWorkedHours}h) to rate &amp; complete, or decline as unexcused.</div>
                           <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn sm sun" onclick="respondEarlyCheckOut(${a.id},true)">✔ Approve Prorated (${ec.actualWorkedHours}h · ₱${ec.proratedPayPhp})</button><button type="button" class="btn sm bad" onclick="respondEarlyCheckOut(${a.id},false)">✖ Decline (Unexcused)</button></div>`
                        : `<div class="note" style="margin-top:4px">⏳ Waiting for employer approval of your early check-out &amp; prorated pay (₱${ec.proratedPayPhp}).</div>`}
                </div>`;
              })()}
              <div class="dispatch-pipeline">
                ${steps.map(([lbl, ok], idx) => `<div class="pipe-step ${ok ? "done" : idx > 0 && steps[idx - 1][1] ? "curr" : ""}"><span>${ok ? "✔" : idx + 1}</span> ${lbl}</div>`).join("")}
              </div>
              <div class="note" style="margin:8px 0">
                ${a.checked_in ? `✔ Checked in at ${tm(a.checked_in)}` : "⏳ Check-in pending"}
                ${a.checked_out ? ` · ✔ Checked out at ${tm(a.checked_out)}` : ""}
                ${a.rejection_reason ? ` · Note: ${esc(a.rejection_reason)}` : ""}
                ${a.withdrawal_reason ? ` · Reason: ${esc(a.withdrawal_reason)}` : ""}
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="btn sm alt" onclick="chat('${g.id}|${a.student_id}')">💬 Chat</button>
                <button type="button" class="btn sm alt" onclick="detail(${g.id})">📋 Gig Info</button>
                ${
                  !isEmp
                    ? `${a.status === "Accepted" && !a.checked_in ? `<button type="button" class="btn sm sun" onclick="checkInPrompt(${a.id},${g.id})">📍 PIN Check In</button>` : ""}
                       ${a.status === "Accepted" ? `<button type="button" class="btn sm alt" onclick="arrivedSafely(${a.id})">🛡️ I Arrived Safely</button> <button type="button" class="btn sm bad" onclick="rep(${g.id})">🚨 Emergency / Report</button>` : ""}
                       ${a.status === "Accepted" && sm === "flexible" && !a.checked_out && modStatus !== "pending" ? `<button type="button" class="btn sm alt" onclick="openModifyScheduleModal(${a.id})">🕒 Request Shift Change</button>` : ""}
                       ${a.status === "Accepted" && a.checked_in && !a.checked_out ? `<button type="button" class="btn sm sun" onclick="confirmCheckOutPrompt(${a.id})">🏁 Check Out</button>` : ""}
                       ${["Pending", "Waitlisted", "Accepted"].includes(a.status) ? `<button type="button" class="btn sm bad" onclick="withdrawApp(${a.id})">Withdraw</button>` : ""}
                       ${canDeleteStudentApp(a, g) ? `<button type="button" class="btn sm alt" onclick="deleteStudentApp(${a.id})">🗑️ Delete</button>` : ""}
                       ${a.status === "Completed" && payState === "paid" ? `<button type="button" class="btn sm sun" onclick="confPay(${a.id})">💸 Confirm Pay</button>` : ""}`
                    : `${a.status === "Pending" ? `<button type="button" class="btn sm sun" onclick="setApp(${a.id},'Accepted')">Accept</button> <button type="button" class="btn sm bad" onclick="openReasonActionModal('reject',${a.id})">Reject</button>` : ""}
                       ${a.status === "Accepted" ? `<button type="button" class="btn sm sun" onclick="rateStu(${a.id})">✔ Confirm Completion &amp; Rate</button> <button type="button" class="btn sm alt" onclick="openReasonActionModal('noshow',${a.id})">Report Absent</button> <button type="button" class="btn sm alt" onclick="openReplaceWorkerModal(${a.id})">🔁 Replace / Backup</button> <button type="button" class="btn sm bad" onclick="openCancelGigModal(${g.id})">Cancel Gig</button>` : ""}
                       ${a.status === "Cancelled" && g.st === "open" ? `<button type="button" class="btn sm sun" onclick="openReplaceWorkerModal(${a.id})">🔁 Reopen Slot / Backup</button>` : ""}
                       ${a.status === "Completed" && payState === "unpaid" ? `<button type="button" class="btn sm sun" onclick="payModal(${a.id})">💳 Pay ₱${wagePhp}</button>` : ""}`
                }
              </div>
            </div>`;
          }).join("") || `<div class="card" style="text-align:center">${gigi("happy", "hat", 76)}<h3>No ${DISPATCH_F === "all" ? "" : esc(DISPATCH_F) + " "}Dispatch items right now</h3><p class="note">${isEmp ? "Post a gig or accept incoming applicants to track shift check-ins here." : "Browse open gigs and apply to start tracking your shift status here."}</p><p><button class="btn sun" onclick="go('${isEmp ? "employer" : "gigs"}')">${isEmp ? "Open Employer Dashboard" : "Find Gigs"}</button></p></div>`
        }
      </div>
    </section>`;
  },

  settings() {
    if (!S.user) return nl("Gigler or employer");
    const ap = getAlertPrefs();
    const isEmp = role() === "employer";
    const pushSupported = typeof window !== "undefined" && "Notification" in window;
    const pushPerm = pushSupported ? Notification.permission : "unsupported";
    return `<section>
      <div class="cmd-hero">
        <div class="cmd-hero-id">
          ${gigi("happy", "cap", 62)}
          <div>
            <span class="chip v" style="margin:0 0 4px">⚙️ User Notification Preferences</span>
            <h2 style="margin:0">Alert Channels &amp; Instant Trigger Settings</h2>
            <p class="note" style="margin:2px 0 0">Control <b>Giglet Instant Alert — New Verified Gig Posted Near You</b> and <b>Giglet Dispatch</b> updates across In-App, Chime, Browser Push, and Email.</p>
          </div>
        </div>
        <div class="cmd-hero-actions">
          <button type="button" class="btn sm sun" onclick="testInstantAlert()">🔔 Send Test Alert</button>
          <button type="button" class="btn sm alt" onclick="go('dispatch')">📋 Dispatch</button>
        </div>
      </div>

      <form class="card settings-panel" style="margin-top:16px" onsubmit="saveNotificationSettingsPanel(event)">
        <h3>1. Delivery Channels</h3>
        <div class="channel-grid">
          <label class="channel-card"><input type="checkbox" name="inApp" ${ap.inApp ? "checked" : ""}><span><b>⚡ Live In-App Popups</b><small class="note">Instant banners inside Giglet while browsing</small></span></label>
          <label class="channel-card"><input type="checkbox" name="sound" ${ap.sound ? "checked" : ""}><span><b>🔊 Alert Chime</b><small class="note">Gentle audio tone on incoming alerts</small></span></label>
          <label class="channel-card"><input type="checkbox" name="email" ${ap.email ? "checked" : ""}><span><b>📧 Email Alerts</b><small class="note">Branded summary sent to ${esc(S.user?.email || "your inbox")}</small></span></label>
          <div class="channel-card">
            ${
              pushSupported && pushPerm === "granted"
                ? `<label style="display:flex;gap:10px;align-items:flex-start;margin:0"><input type="checkbox" name="push" ${ap.push ? "checked" : ""}><span><b>📲 Browser Push</b><small class="note">Background desktop &amp; mobile alerts (Permission granted)</small></span></label>`
                : `<div><b>📲 Browser Push</b><div class="note" style="margin:2px 0 6px">Status: ${esc(pushPerm)}</div><button type="button" class="btn sm alt" onclick="requestBrowserPushPermission()">Enable Browser Push</button></div>`
            }
          </div>
        </div>

        ${
          !isEmp
            ? `<hr style="border:0;border-top:1px solid var(--bd);margin:18px 0">
               <h3>2. Giglet Instant Alert — New Verified Gig Posted Near You</h3>
               <label class="alert-tgl" style="margin-bottom:10px"><input type="checkbox" name="studentEnabled" ${ap.studentEnabled !== false ? "checked" : ""}> <b>Enable Instant Alerts for matching new verified gigs</b></label>
               <div class="filter-grid">
                 <div>
                   <label>Target Town / Municipality</label>
                   <select name="town"><option value="">All South Cotabato Towns</option>${Object.keys(MU).map((m) => `<option ${ap.towns[0] === m ? "selected" : ""}>${esc(m)}</option>`).join("")}</select>
                 </div>
                 <div>
                   <label>Preferred Category</label>
                   <select name="category"><option value="">All Categories</option>${CATS.map((c) => `<option ${ap.categories[0] === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>
                 </div>
                 <div>
                   <label>Compensation Type</label>
                   <select name="compType">
                     <option value="">Any (Hourly or Fixed)</option>
                     <option value="hourly" ${ap.compType === "hourly" ? "selected" : ""}>Hourly (₱/hr)</option>
                     <option value="fixed" ${ap.compType === "fixed" ? "selected" : ""}>Fixed-task</option>
                   </select>
                 </div>
                 <div>
                   <label>Minimum Hourly Floor</label>
                   <select name="minRate">${[65, 80, 100, 120, 150].map((r) => `<option value="${r}" ${Number(ap.minRate) === r ? "selected" : ""}>₱${r}+/hr</option>`).join("")}</select>
                 </div>
                 <div>
                   <label>Free Schedule Window</label>
                   <select name="scheduleWindow">
                     <option value="">Any Window</option>
                     <option value="morning" ${ap.scheduleWindow === "morning" ? "selected" : ""}>Morning (6 AM–12 PM)</option>
                     <option value="afternoon" ${ap.scheduleWindow === "afternoon" ? "selected" : ""}>Afternoon (12 PM–6 PM)</option>
                     <option value="after_class" ${ap.scheduleWindow === "after_class" ? "selected" : ""}>After-Class (3 PM+)</option>
                     <option value="weekend" ${ap.scheduleWindow === "weekend" ? "selected" : ""}>Weekends (Sat–Sun)</option>
                   </select>
                 </div>
                 <div>
                   <label>Work Mode</label>
                   <select name="mode">
                     <option value="">Physical &amp; Remote Online</option>
                     <option value="physical" ${ap.mode === "physical" ? "selected" : ""}>🏢 Physical On-Site Only</option>
                     <option value="online" ${ap.mode === "online" ? "selected" : ""}>💻 Remote Online Only</option>
                   </select>
                 </div>
               </div>`
            : `<hr style="border:0;border-top:1px solid var(--bd);margin:18px 0">
               <h3>2. Giglet Dispatch — Employer Triggers</h3>
               <div class="alert-toggles-row">
                 <label class="alert-tgl"><input type="checkbox" name="empNewApp" ${ap.empNewApp !== false ? "checked" : ""}> 👤 New student applications &amp; withdrawals</label>
                 <label class="alert-tgl"><input type="checkbox" name="empCheckInOut" ${ap.empCheckInOut !== false ? "checked" : ""}> 📍 Worker 4-digit check-ins &amp; check-outs</label>
                 <label class="alert-tgl"><input type="checkbox" name="empNearbyGiglers" ${ap.empNearbyGiglers !== false ? "checked" : ""}> 📣 Nearby Gigler availability pings</label>
                 <label class="alert-tgl"><input type="checkbox" name="empBilling" ${ap.empBilling !== false ? "checked" : ""}> 💳 Verification &amp; ₱20 billing updates</label>
               </div>`
        }

        <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px">
          <button type="submit" class="btn sun">💾 Save Notification Preferences</button>
          <button type="button" class="btn alt" onclick="testInstantAlert()">🔔 Test Alert</button>
          <button type="button" class="btn alt" onclick="notes()">View Notification History</button>
        </p>
      </form>
    </section>`;
  },

  student() {
    if (role() === "admin") {
      setTimeout(() => { if (route() === "student" && role() === "admin") history.replaceState(null, "", "/admin"); }, 0);
      return views.admin();
    }
    if (role() !== "student") return nl("Gigler");
    const stuAgeSt = classifyAccountAge(S.p);
    if (stuAgeSt.kind === "underage") {
      return `<section><div class="card" style="max-width:620px;margin:16px auto;text-align:center">
        ${gigi("wow", "shield", 90)}
        <h2>🚫 Account Restricted — Under 15 (${stuAgeSt.age} yrs)</h2>
        <p class="note">Under ${lawLink("9231", "RA 9231 (Child Labor Law)")}, Giglet accounts under age 15 are locked from browsing, applying, or working gigs.</p>
        <p class="note">If your birthdate was entered incorrectly or a parent/guardian needs help, contact an admin moderator with a valid School ID / PSA birth certificate.</p>
        <p style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px">
          <button type="button" class="btn sun" onclick="go('contact')">Contact Admin</button>
          <button type="button" class="btn alt" onclick="logout()">Log out</button>
        </p>
      </div></section>`;
    }
    const t = TB.s;
    const ms = mine();
    const d = dn();
    const pSum = computePayoutSummary(mine(), gg);
    const conf = pSum.confirmed;
    const wait = pSum.awaitingConfirm;
    const owed = pSum.unpaid;
    const upc = ms.filter((a) => a.status === "Accepted");
    const prefs = getPrefs();
    const rec = live()
      .filter((g) => !ms.some((a) => a.gig_id === g.id))
      .map((g) => ({ g, m: scoreSmartMatch(g, { ...prefs, skills: S.p?.skills || [] }, S.emp) }))
      .sort((a, b) => b.m.score - a.m.score)
      .slice(0, 3);

    const certs = getCerts();
    const gameStats = getGameStats();
    const rankInfo = computePassportRank(d.length, certs.length, gameStats);
    const { xp, rank: lvl, nextXp, nextRank, xpPct, rewards: pondRw } = rankInfo;
    const heroHat = pondRw.equippedHat || "cap";

    const tabs = `${setupBanner()}<div class="tabs">${[["o", "Overview"], ["verify", "✅ Verification"], ["a", "Applications"], ["e", "Earnings"], ["tx", "💳 Transactions"], ["c", "Calendar"], ["p", "Passport"], ["safety", "🛡️ Minor Safety"], ["r", "Reviews"], ["s", "Saved"]].map(([k, n]) => `<button class="btn sm ${t === k ? "sun" : "alt"}" onclick="TB.s='${k}';render()">${n}</button>`).join("")}<button class="btn sm alt" onclick="go('learn')">🎓 Learn</button><button class="btn sm alt" onclick="go('play')">🐸 Play</button></div>`;
    let b = "";

    if (t === "verify") {
      b = `${renderVerificationTracker(false)}
      <div class="grid" style="margin-top:16px">
        <div class="card">
          <h3>🪪 School ID / Age Proof Upload</h3>
          <p class="note">Upload your School ID, PhilSys National ID, or Birth Certificate for your verified badge.</p>
          <p class="note">Status: <b>${S.p?.verified ? "✔ Verified by Admin" : S.p?.verification_path ? "⏳ Document submitted — awaiting Admin check" : "Not uploaded yet"}</b></p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px">
            <input type="file" class="stu-id-file" accept="image/*,.pdf" style="max-width:280px">
            <button type="button" class="btn sm sun" onclick="upStuId()">Upload ID Proof</button>
          </div>
        </div>
        <div class="card">
          <h3>📧 Official Email &amp; Mobile Verification</h3>
          <p class="note">Account Email: <b>${esc(S.user?.email || "—")}</b> · ${S.user?.email_confirmed_at ? '<span class="chip v">✔ Verified</span>' : '<span class="chip sun">⏳ Unverified</span>'}</p>
          <p class="note">Mobile Number: <b>${esc(S.p?.phone || "Not set")}</b> · ${S.p?.app_state?.phone_verified_at ? '<span class="chip v">✔ Confirmed</span>' : '<span class="chip">Recommended</span>'}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
            ${!S.user?.email_confirmed_at ? `<button type="button" class="btn sm sun" onclick="verifyModal('${escJsAttr(S.user?.email || "")}',true)">Resend Email</button><button type="button" class="btn sm alt" onclick="refreshEmailVerificationStatus()">🔄 Refresh Status</button>` : ""}
            <button type="button" class="btn sm alt" onclick="verifyPhoneModal()">📱 Verify Mobile</button>
          </div>
        </div>
      </div>
      ${ageVerificationCard(false)}
      ${stuAgeSt.isMinor ? `<div style="margin-top:14px">${consentCard()}</div>` : ""}`;
    }

    if (t === "o") {
      const wk = d.length;
      const ageSt = stuAgeSt;
      const chk = [
        ["Verify age / birthdate (Minor vs 18+ Adult)", !!S.p?.birthdate, "setupModal()", "Add DOB"],
        ["Upload School ID / Age Proof (Anti-Spoofing)", !!S.p?.verified || !!S.p?.verification_path, "TB.s='verify';render()", "Upload ID"],
        ["Add 3 or more skills", (S.p?.skills || []).length >= 3, "profile()", "Add skills"],
        ["Add an emergency contact", !!S.p?.emergency_contact, "profile()", "Add"],
        ["Save a payout method (GCash/Maya/MariBank/Cash)", isPayoutConfigured(S.p), "TB.s='e';render()", "Set up"],
        [ageSt.isAdult ? "Adult 18+ status verified (no consent needed)" : "Guardian consent & 3 docs approved", isMinorConsentVerified(S.p, approvedConsentReq(), true), S.p?.birthdate ? "openConsentNow()" : "setupModal()", S.p?.birthdate ? "Upload Docs" : "Add DOB"],
        ["Apply to your first gig", ms.length > 0, "go('gigs')", "Browse gigs"],
        ["Complete your first gig", d.length > 0, "go('gigs')", "Find a gig"],
      ];
      const ok = chk.filter((x) => x[1]).length;
      const freshPosts = live().slice(0, 3);

      const minorNeedsConsent = ageSt.isMinor && !isMinorConsentVerified(S.p, approvedConsentReq(), true);
      b = `
        ${ageVerificationCard(true)}
        ${renderVerificationTracker(true)}
        ${minorNeedsConsent ? `<div style="margin-top:14px">${consentCard()}</div>` : ""}
        <details class="card" style="margin-top:14px">
          <summary><b>📖 Step-by-Step Guide: How to Apply, Check In &amp; Cash Out</b></summary>
          <ol style="margin:10px 0 0;padding-left:20px;line-height:1.65;font-size:.9rem">
            <li><b>Verify Age &amp; ID:</b> Confirm your birthdate + attach a School ID / Valid ID in <b>🛡️ Minor Safety</b>.</li>
            <li><b>Guardian Consent (Ages 15–17):</b> Share your private consent link with your parent/guardian to upload their ID, selfie, and signature.</li>
            <li><b>Ask &amp; Apply:</b> Open any gig under <b>Find Gigs</b>, message the employer safely inside Giglet, and submit your availability.</li>
            <li><b>Work Safely:</b> When Accepted, open your <b>4-digit check-in code</b>, tap <b>Check In</b> at the venue, and send your <b>Safe Ping</b>.</li>
            <li><b>Cash Out 100% Pay:</b> After completion, tap <b>💸 Cash Out</b> in Earnings to get paid via GCash, Maya, MariBank, or Cash — then print your Receipt &amp; Resume!</li>
          </ol>
        </details>
        <div class="card" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-top:14px">
          ${gigi("happy", heroHat, 84)}
          <div style="flex:1;min-width:220px">
            <h3>${greet()}, Gigler ${esc(myName().split(" ")[0])}! 🍃</h3>
            <p class="note">${["Reply to employers within a day—it boosts your Trust score!", "Arrive 10 minutes early and say hello with a smile.", "Play Pond Hop or finish courses to level up your Passport Rank & unlock badges!"][new Date().getDate() % 3]}</p>
            <p>
              <span class="chip sun">${esc(lvl)}</span>
              ${(() => {
                const sq = checkFairUsageQuota("student_daily_apply", ms, { todayKey: tdy() });
                return `<span class="quota-pill ${sq.allowed ? "" : "full"}">📋 ${sq.used}/${sq.limit} daily applies</span>`;
              })()}
              <span class="chip">🔥 ${d.length} gigs done</span>
              <span class="chip v">🎓 ${certs.length} certs</span>
              <span class="chip">🪙 ${pondRw.stats.coins} coins · 🏆 ${pondRw.stats.best} best</span>
              ${pondRw.scamSpotterReady ? '<span class="chip v">🛡️ Scam-Spotter Ready</span>' : ""}
            </p>
            <div class="xp-strip">
              <div class="xp-head"><span>⚡ ${xp} Passport XP</span><span>Next: ${nextRank} (${nextXp} XP)</span></div>
              <div class="xp-bar"><span class="xp-fill" style="width:${xpPct}%"></span></div>
            </div>
          </div>
          ${ring(Math.min(100, Math.round((wk / 3) * 100)), "Weekly goal", wk + "/3")}
        </div>

        <div class="g4" style="margin-top:16px">
          <div class="card stat">Confirmed received<b>₱${conf}</b><span class="note">${pSum.confirmedCount} confirmed</span></div>
          <div class="card stat ${wait > 0 ? "warn" : ""}">Paid · confirm<b>₱${wait}</b><span class="note">${wait > 0 ? "Tap Earnings to confirm!" : "Awaiting confirmation"}</span></div>
          <div class="card stat">Unpaid · pending<b>₱${owed}</b><span class="note">${pSum.unpaidCount} completed unpaid</span></div>
          <div class="card stat">Upcoming pay<b>₱${pSum.upcoming}</b><span class="note">${pSum.upcomingCount} accepted · ⚡ ${xp} XP</span></div>
        </div>
        ${
          wait > 0
            ? `<div class="payout-banner"><div><b>💸 ₱${wait} sent by your employer!</b><div class="note">Check your ${esc(normalizePayoutMethod(S.p?.payout_method) || "wallet / cash")} and confirm receipt to cash out &amp; update your Confirmed Earnings counter.</div></div><button class="btn sm sun" onclick="TB.s='e';render()">Confirm Cash Out →</button></div>`
            : owed > 0
              ? `<div class="payout-banner"><div><b>💸 ₱${owed} completed earnings ready to Cash Out!</b><div class="note">Send a Cash Out request to your employer with your ${esc(normalizePayoutMethod(S.p?.payout_method) || "GCash / Maya / MariBank / Cash")} details.</div></div><button class="btn sm sun" onclick="openCashOutModal()">💸 Cash Out ₱${owed}</button></div>`
              : ""
        }

        <div class="grid">
          <div class="card"><h3>Earnings, last 6 weeks</h3>${spark(wkEarn(d))}</div>
          <div class="card">
            <h3>✅ Gigler checklist (${ok}/${chk.length})</h3>
            <div class="bar"><i style="width:${(ok / chk.length) * 100}%"></i></div>
            ${chk.map((c) => `<div class="row"><span>${c[1] ? "✔" : "○"} ${c[0]}</span>${c[1] ? "" : `<button class="btn sm sun" onclick="${c[2]}">${c[3]}</button>`}</div>`).join("")}
          </div>
        </div>
        ${gigRewardsCard(d, certs.length)}

        <div class="card" style="margin-top:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <div>
            <h3 style="margin:0 0 4px">☁️ Account Backup & Pond Hop</h3>
            <span class="backup-pill">✔ Auto-backed up to your Giglet account${CLOUD_SYNCED_AT ? ` (${esc(CLOUD_SYNCED_AT)})` : ""} · Saved gigs, certs, calendar & XP stay safe</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn sm sun" onclick="go('play')">🐸 Play Pond Hop</button>
            <button type="button" class="btn sm alt" onclick="syncNow()">☁️ Sync Now</button>
            <button type="button" class="btn sm alt" onclick="downloadBackup()">⬇ Export JSON</button>
          </div>
        </div>

        ${renderInstantAlertsCard()}
        <div class="card" style="margin-top:16px">
          <h3>🎯 Smart Gig Match Schedule Filter</h3>
          <p class="note">Save your preferred town, category, and free window to rank the best gigs for your schedule.</p>
          <form class="filter-grid" style="margin-bottom:0" onsubmit="svPrefs(event)">
            <select name="town" aria-label="Preferred town"><option value="">Any town</option>${Object.keys(MU).map((m) => `<option ${prefs.town === m ? "selected" : ""}>${m}</option>`).join("")}</select>
            <select name="category" aria-label="Preferred category"><option value="">Any category</option>${CATS.map((c) => `<option ${prefs.category === c ? "selected" : ""}>${c}</option>`).join("")}</select>
            <select name="window" aria-label="Preferred schedule">
              <option value="">Anytime</option>
              <option value="weekend" ${prefs.window === "weekend" ? "selected" : ""}>Weekends (Sat–Sun)</option>
              <option value="after_class" ${prefs.window === "after_class" ? "selected" : ""}>After-class (3PM+)</option>
            </select>
            <select name="minRate" aria-label="Minimum target rate"><option value="">Any rate</option>${[65, 80, 100, 120].map((r) => `<option value="${r}" ${String(prefs.minRate) === String(r) ? "selected" : ""}>₱${r}+/hr</option>`).join("")}</select>
            <button class="btn sm sun">Save smart schedule</button>
          </form>
        </div>

        <div class="card" style="margin-top:16px">
          <h3>📣 Pond Updates & New Gigs</h3>
          ${S.ann ? `<div class="warnbox" style="margin-bottom:10px"><b>Announcement:</b> ${esc(S.ann.body)}</div>` : ""}
          ${freshPosts.map((g) => `<div class="row"><span><b>${esc(g.t)}</b> · ${esc(g.m)} · ₱${g.r}/hr</span><button class="btn sm alt" onclick="detail(${g.id})">View</button></div>`).join("") || '<p class="note">No new gigs posted right now.</p>'}
          <p class="note" style="margin-top:8px">Gig email alerts: <b>${S.p?.gig_alerts ? "On" : "Off"}</b> · <a href="#" onclick="notes();return false">Manage Instant Alerts</a></p>
        </div>

        <h3 style="margin-top:18px">Smart picks for you</h3>
        <div class="grid">${rec.map((r) => `<div>${card(r.g)}<div style="margin:8px 4px"><span class="chip sun">${r.m.score}% match</span>${r.m.reasons.slice(0, 3).map((rs) => `<span class="match-chip">${esc(rs)}</span>`).join("")}</div></div>`).join("") || `<div class="card" style="text-align:center">${gigi("happy", "", 80)}<p class="note">All open gigs are already applied to or none match yet — check Find Gigs!</p></div>`}</div>

        <div class="card" style="margin-top:18px">
          <h3>📅 Next gigs</h3>
          ${upc
            .slice(0, 3)
            .map((a) => {
              const g = gg(a.gig_id);
              return g
                ? `<div class="row"><span><b>${fmt(g.d)}</b> ${esc(g.t)}<br><span class="note">${esc(g.h)} · ${esc(g.m)} · Ask employer on arrival for check-in PIN</span></span><span><button class="btn sm alt" onclick="pdet(${g.id})">📍 Details</button> <button class="btn sm sun" onclick="arrivedSafely(${a.id})">🛡️ Arrived safely</button> <button class="btn sm bad" onclick="rep(${g.id})">🚨 Report</button></span></div>`
                : "";
            })
            .join("") || '<p class="note">No upcoming gigs.</p>'}
        </div>
      `;
    }

    if (t === "a") {
      const hiddenIds = getHiddenApps();
      const visibleApps = STU_SHOW_HIDDEN_APPS ? ms : ms.filter((a) => !hiddenIds.includes(a.id));
      const hiddenCount = ms.filter((a) => hiddenIds.includes(a.id)).length;
      const overdueConfirm = flagUnconfirmedCompletions(ms, gg, new Date());
      const overdueBanner = overdueConfirm.length
        ? `<div class="warnbox" style="margin-bottom:12px"><b>⏰ Employer Completion Overdue (${overdueConfirm.length})</b><br>${overdueConfirm
            .map((fl) => `<span>${esc(fl.gigTitle)}: ${esc(fl.reason)} <button type="button" class="btn sm alt" onclick="openWageDisputeModal(${fl.appId})">⚖️ Escalate / Dispute</button></span>`)
            .join("<br>")}</div>`
        : "";
      b = `${overdueBanner}<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px"><h3 style="margin:0">My applications &amp; 5-step tracker</h3>${hiddenCount ? `<button type="button" class="btn sm alt" onclick="toggleStuHiddenAppsView()">${STU_SHOW_HIDDEN_APPS ? "Hide archived/previous" : `Show hidden previous (${hiddenCount})`}</button>` : ""}</div>${
        visibleApps
          .map((a) => {
            const g = gg(a.gig_id);
            if (!g) return "";
            const win = parseAppTimeWindow(a, g);
            const wPay = appPay(a, g);
            const sm = getGigSchedulingMode(g);
            const modSt = a.schedule_change_status || "none";
            const modReq = a.schedule_change_request;
            const appExpired = isApplicationExpired(a, g, tdy());
            const canHidePrev = ["Rejected", "Withdrawn", "Cancelled", "Completed"].includes(a.status) || appExpired;
            const isHidden = hiddenIds.includes(a.id);
            const steps = [
              ["Applied", true],
              ["Accepted", ["Accepted", "Completed"].includes(a.status)],
              ["Checked In", !!a.checked_in || a.status === "Completed"],
              ["Completed", a.status === "Completed"],
              ["Paid", pst(a) === "confirmed"],
            ];
            return `<div class="row">
              <div style="flex:1;min-width:220px">
                <b>${esc(g.t)}</b> · ${esc(en(g))} <span class="chip ${sm === "flexible" ? "sun" : ""}" style="margin:0 0 0 4px">${sm === "flexible" ? "🔀 Split-Shift" : "🕒 Full-Shift"}</span>${appExpired ? ' <span class="chip warn" style="margin:0 0 0 4px">⏰ Expired</span>' : ""}${isHidden ? ' <span class="chip">📦 Hidden</span>' : ""}
                <div class="note">${fmt(g.d)} · Full Gig: ${esc(g.h)} · Your Shift: <b>${esc(formatClockLabel(win.startTime))} – ${esc(formatClockLabel(win.endTime))}</b> (${win.hours}h · <b>₱${wPay}</b>)${a.created_at ? " · Applied " + dstr(a.created_at) : ""}${a.checked_in ? " · In " + tm(a.checked_in) : ""}${a.checked_out ? " · Out " + tm(a.checked_out) : ""}</div>
                ${a.status === "Pending" && !appExpired ? '<div class="note">⏳ Employers usually respond within 24 hours — message them in chat if you have questions!</div>' : ""}
                ${appExpired ? '<div class="note">⏰ This gig\'s shift date or deadline has already passed without confirmation.</div>' : ""}
                ${a.status === "Waitlisted" ? '<div class="note">📋 <b>Waitlisted:</b> All current slots are full; you will be notified if a spot opens up.</div>' : ""}
                ${a.status === "Accepted" ? '<div class="note">🔐 <b>Gig-day check-in:</b> Ask your employer in person for the 4-digit PIN when you arrive. <b>No isolated 1-on-1 private meetups</b> for minors (<a href="#" onclick="openCodesOfConduct();return false">Safety rule</a>).</div>' : ""}
                ${modSt === "pending" && modReq ? `<div class="sched-req-box">⏳ <b>Schedule Change Pending Employer Approval:</b> ${esc(formatClockLabel(modReq.new_start))} – ${esc(formatClockLabel(modReq.new_end))}</div>` : modSt === "approved" ? '<div class="note txt-ok" style="font-weight:700">✅ Schedule change approved by employer.</div>' : modSt === "rejected" ? '<div class="note">❌ Previous schedule change request declined; original confirmed shift applies.</div>' : ""}
                ${(() => {
                  const ec = getEarlyCheckoutInfo(a, g);
                  if (!ec) return "";
                  return `<div class="note ${ec.decision === "approved" ? "txt-ok" : ec.decision === "declined" ? "txt-err" : "txt-warn"}" style="font-weight:700">${ec.decision === "approved" ? `✅ Early check-out approved (${ec.actualWorkedHours}h · ₱${ec.proratedPayPhp})` : ec.decision === "declined" ? "⚠️ Early check-out flagged as unexcused by employer" : `⏳ Early check-out logged (${ec.actualWorkedHours}h · Est. ₱${ec.proratedPayPhp}) — awaiting employer approval`}</div>`;
                })()}
                ${
                  ["Rejected", "Withdrawn", "Cancelled"].includes(a.status)
                    ? ""
                    : `<div class="prog-steps">${steps
                        .map(([lbl, ok], idx) => `<span class="prog-dot ${ok ? "done" : idx > 0 && steps[idx - 1][1] ? "curr" : ""}">${ok ? "✔ " : ""}${lbl}</span>`)
                        .join(" › ")}</div>`
                }
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                <span class="st ${a.status}">${a.status}</span>
                <button class="btn sm alt" onclick="chat('${g.id}|${S.user.id}')" aria-label="Message employer">💬</button>
                ${["Accepted", "Completed"].includes(a.status) ? `<button class="btn sm alt" onclick="pdet(${g.id})">📍 Details</button>` : ""}
                ${a.status === "Accepted" && sm === "flexible" && !a.checked_out && modSt !== "pending" ? `<button class="btn sm alt" onclick="openModifyScheduleModal(${a.id})">🕒 Change Shift</button>` : ""}
                ${
                  a.status === "Accepted"
                    ? !a.checked_in
                      ? `<button class="btn sm sun" onclick="checkInPrompt(${a.id},${g.id})">📍 Check in</button>`
                      : !a.checked_out
                        ? `<button class="btn sm sun" onclick="confirmCheckOutPrompt(${a.id})">🏁 Check out</button> <button class="btn sm alt" onclick="arrivedSafely(${a.id})">🛡️ Safe ping</button>`
                        : '<span class="chip v">Checked out</span>'
                    : ""
                }
                ${a.status === "Accepted" ? `<button class="btn sm bad" onclick="rep(${g.id})">🚨 Emergency / Report</button>` : ""}
                ${["Pending", "Waitlisted", "Accepted"].includes(a.status) ? `<button class="btn sm alt" onclick="withdrawApp(${a.id})">Withdraw</button>` : ""}
                ${canDeleteStudentApp(a, g) ? `<button class="btn sm bad" onclick="deleteStudentApp(${a.id})" title="Permanently delete this application">🗑️ Delete</button>` : ""}
                ${(a.status === "Accepted" && (a.checked_in || (g.d && g.d <= tdy()))) || a.status === "Cancelled" ? `<button class="btn sm alt" onclick="openWageDisputeModal(${a.id})">⚖️ Dispute Refusal</button>` : ""}
                ${a.status === "Completed" ? `${payChip(a)}${pst(a) === "paid" ? ` <button class="btn sm sun" onclick="confPay(${a.id})">Confirm received</button>` : ""}${!a.employer_rating ? ` <button class="btn sm sun" onclick="rateEmp(${a.id})">Rate employer</button>` : ""} <button class="btn sm alt" onclick="openWageDisputeModal(${a.id})">⚖️ Dispute</button>` : ""}
                ${canHidePrev ? `<button class="btn sm alt" onclick="hideStudentApp(${a.id},${!isHidden})">${isHidden ? "↩️ Unhide" : "📦 Hide"}</button>` : ""}
              </div>
            </div>`;
          })
          .join("") || `<div style="text-align:center;padding:12px">${gigi("happy", "", 72)}<p class="note">${hiddenCount ? "All previous applications are currently hidden." : "No applications yet. Hop into Find Gigs and use a Quick Pitch to apply in seconds!"}</p><button class="btn sm sun" onclick="go('gigs')">Browse gigs</button></div>`
      }</div>`;
    }

    if (t === "e") {
      const avgGig = pSum.avgPerGig;
      const bestWk = Math.max(...wkEarn(d), 0);
      const curPM = normalizePayoutMethod(S.p?.payout_method);
      const pmMeta = getPayoutMethodMeta(curPM);
      const unpaidCompleted = d.filter((a) => pst(a) === "unpaid");
      const paidWaiting = d.filter((a) => pst(a) === "paid");
      const cashOuts = getCashOuts();
      const appById = Object.fromEntries(d.map((a) => [a.id, a]));
      b = `<div class="g4">
        <div class="card stat">Confirmed cashed out<b>₱${conf}</b><span class="note">${pSum.confirmedCount} gig(s)</span></div>
        <div class="card stat ${wait > 0 ? "warn" : ""}">Sent · tap confirm<b>₱${wait}</b><span class="note">${pSum.awaitingConfirmCount} awaiting you</span></div>
        <div class="card stat">Ready to cash out<b>₱${owed}</b><span class="note">${pSum.unpaidCount} unpaid completed</span></div>
        <div class="card stat">Total earned<b>₱${pSum.totalCompleted}</b><span class="note">Avg ₱${avgGig} · Best wk ₱${bestWk}</span></div>
      </div>
      <div class="card cashout-hero" style="margin-top:12px">
        <div class="cashout-hero-row">
          <div>
            <span class="chip ${wait > 0 ? "sun" : owed > 0 ? "v" : ""}" style="margin:0 0 6px">${wait > 0 ? "🎉 Transfer Sent — Confirm Now" : owed > 0 ? "💸 Ready for Cash Out" : conf > 0 ? "✔ All Earnings Cashed Out" : "🐸 0% Fee Payouts"}</span>
            <h3 style="margin:0 0 4px">💸 Cash Out &amp; Payout Center</h3>
            <p class="note" style="margin:0">
              ${wait > 0
                ? `Your employer recorded <b>₱${wait}</b> sent to you. Confirm receipt below to finalize your Cash Out &amp; print your official receipt.`
                : owed > 0
                  ? `You have <b>₱${owed}</b> in completed gig earnings. Request a Cash Out to send your <b>${esc(curPM || "GCash / Maya / MariBank / Cash")}</b> details straight to your employer.`
                  : "Employers pay 100% of your gig pay via GCash, Maya, MariBank, QR Ph, or Cash (direct or released from Digital Escrow) — ₱0 fee deducted."}
            </p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            ${paidWaiting.length ? `<button type="button" class="btn sm sun" onclick="confirmAllPays()">✔ Confirm Received (₱${wait})</button>` : ""}
            ${unpaidCompleted.length ? `<button type="button" class="btn sm ${paidWaiting.length ? "alt" : "sun"}" onclick="openCashOutModal()">💸 Request Cash Out (₱${owed})</button>` : `<button type="button" class="btn sm alt" onclick="openCashOutModal()">💸 Cash Out / Channels</button>`}
            <button type="button" class="btn sm alt" onclick="printEarningsReceipt()">🧾 Print Receipt</button>
          </div>
        </div>
        ${(() => {
          const paySteps = [
            ["1. Completed", d.length > 0],
            ["2. Wallet / Cash Out", !!(curPM && (curPM === "Cash" || S.p?.payout_number))],
            ["3. Employer Paid", paidWaiting.length > 0 || pSum.confirmedCount > 0],
            ["4. Confirmed", pSum.confirmedCount > 0 && paidWaiting.length === 0],
          ];
          return `<div class="dispatch-pipeline" style="margin-top:10px">${paySteps.map(([lbl, ok], idx) => `<div class="pipe-step ${ok ? "done" : idx > 0 && paySteps[idx - 1][1] ? "curr" : ""}"><span>${ok ? "✔" : idx + 1}</span> ${lbl}</div>`).join("")}</div>`;
        })()}
      </div>
      <div class="payout-channels" style="margin-top:12px">
        ${PAYOUT_METHODS.map((m) => {
          const st = pSum.byMethod[m.id] || { count: 0, amount: 0 };
          return `<span class="payout-ch-pill ${curPM === m.id ? "active" : ""}">${m.icon} ${m.short}: <b>₱${st.amount}</b> (${st.count})</span>`;
        }).join("")}
      </div>
      ${
        cashOuts.length
          ? `<div class="card" style="margin-top:14px">
              <h3>📤 Cash Out Request Tracker (${cashOuts.length})</h3>
              ${cashOuts
                .map((co) => {
                  const appsLinked = (co.appIds || []).map((id) => appById[id]).filter(Boolean);
                  const allConf = appsLinked.length > 0 && appsLinked.every((a) => pst(a) === "confirmed");
                  const anyPaid = appsLinked.some((a) => pst(a) === "paid");
                  const badge = allConf
                    ? '<span class="chip v">✔ Cashed Out</span>'
                    : anyPaid
                      ? '<span class="chip sun">⏳ Sent · Tap Confirm</span>'
                      : '<span class="chip">📤 Requested</span>';
                  return `<div class="row">
                    <span><b>${esc(co.ref)}</b> · <b>₱${Number(co.amount || 0)}</b> via ${esc(co.method || "Wallet")}${co.accountNum ? ` (${esc(co.accountNum)})` : ""}<br><span class="note">${co.createdAt ? new Date(co.createdAt).toLocaleString("en-PH") : ""} · ${(co.gigTitles || []).map(esc).join(", ")}</span></span>
                    <span>${badge}</span>
                  </div>`;
                })
                .join("")}
            </div>`
          : ""
      }
      <div class="card" style="margin-top:12px">
        <h3>⚙️ My Cash Out Destination (GCash · Maya · MariBank · Cash)</h3>
        <p class="note">Save where employers should send your pay. 100% goes to you with ₱0 platform cut.</p>
        ${curPM && curPM !== "Cash" && S.p?.payout_number ? `<div class="qr-gw-card" style="margin-bottom:12px">
          <div>${renderQrSvg(`GIGLET-PAYOUT|${curPM}|${S.p?.payout_name || myName()}|${S.p.payout_number}`, { size: 96, quiet: 2, dark: "#152C14", light: "#FFFFFF" })}</div>
          <div class="qr-gw-meta">
            <b>📱 Your Scannable Payout QR (${esc(curPM)})</b>
            <p class="note" style="margin:4px 0 6px">Employers see this directly in their Pay modal so they can pay your exact number with ₱0 fee: <b>${esc(S.p.payout_number)}</b>.</p>
            <button type="button" class="btn sm alt" onclick="copyTxt('${escJsAttr(S.p.payout_number)}','Wallet number copied!')">📋 Copy My Wallet</button>
          </div>
        </div>` : ""}
        <form onsubmit="svEarnPayout(event)">
          <label>Preferred channel</label>
          <select name="payout_method" id="earn-pm" onchange="onPayMethodUi(this.value,'earn')">
            <option value="">Choose channel…</option>
            ${PAYOUT_METHODS.map((m) => `<option value="${m.id}" ${curPM === m.id ? "selected" : ""}>${m.icon} ${m.label}</option>`).join("")}
          </select>
          <p class="note" id="earn-pm-hint" style="margin:6px 0">${pmMeta ? pmMeta.hint : "Pick how you want employers to send your earnings."}</p>
          <div id="earn-pm-fields" style="display:${curPM === "Cash" ? "none" : "block"}">
            <label>Account name (must match your wallet)</label>
            <input name="payout_name" value="${esc(S.p?.payout_name || myName())}" placeholder="e.g. Maria Santos">
            <label>Mobile / Account number</label>
            <input name="payout_number" id="earn-pm-num" value="${esc(S.p?.payout_number || "")}" inputmode="numeric" maxlength="20" placeholder="${esc(pmMeta?.placeholder || "09XXXXXXXXX")}" oninput="this.value=this.value.replace(/\\D/g,'')">
          </div>
          <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
            <button class="btn sm sun" type="submit">💾 Save payout account</button>
            <button class="btn sm alt" type="button" onclick="calc()">🧮 Pay calculator</button>
          </p>
        </form>
      </div>
      <div class="card" style="margin-top:16px">
        <h3>Earnings &amp; Cash Out History (${d.length})</h3>
        ${d
          .map((a) => {
            const g = gg(a.gig_id);
            const wPay = appPay(a, g);
            const wHrs = g ? computeApplicationHours(a, g) : 0;
            return g
              ? `<div class="row"><span><b>${esc(g.t)}</b> · ${fmt(g.d)} (${wHrs}h)<br><span class="note">${esc(en(g))}${a.pay_method ? " · " + esc(normalizePayoutMethod(a.pay_method)) : ""}${a.pay_ref ? " · ref " + esc(a.pay_ref) : ""}</span></span><span><b>₱${wPay}</b> ${payChip(a)}${pst(a) === "paid" ? ` <button class="btn sm sun" onclick="confPay(${a.id})">✔ Confirm Cash Out</button>` : ""}${pst(a) === "unpaid" ? ` <button class="btn sm alt" onclick="openCashOutModal(${a.id})">💸 Cash Out</button> <button class="btn sm alt" onclick="openWageDisputeModal(${a.id})">⚖️ Report Non-Pay</button> <button class="btn sm alt" onclick="chat('${g.id}|${S.user.id}')">💬 Chat</button>` : ""}</span></div>`
              : "";
          })
          .join("") || '<p class="note">No completed gigs yet. Once an employer marks your gig Completed, it appears here so you can request Cash Out or confirm receipt.</p>'}
        <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
          <button class="btn sm alt" onclick="expEarnings()">⬇ Download CSV</button>
          <button class="btn sm alt" onclick="printEarningsReceipt()">🧾 Print / Save PDF Receipt</button>
          <button class="btn sm alt" onclick="TB.s='tx';render()">💳 Escrow &amp; GCash Ledger →</button>
        </p>
      </div>
      ${(() => {
        const ins = buildSouthCotabatoPayInsights(S.gigs, d, { goalPhp: getEarningsGoal() });
        return `<div class="card" style="margin-top:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div>
              <span class="chip v" style="margin:0">✔ Free for Every Gigler</span>
              <h3 style="margin:6px 0 2px">🎯 Monthly Goal &amp; South Cotabato Pay Insights</h3>
              <p class="note" style="margin:0">Live market average across ${ins.openGigCount} open South Cotabato gig(s): <b>₱${ins.avgMarketRate}/hr</b>.</p>
            </div>
            <div style="display:flex;gap:6px;align-items:center"><input type="number" id="stu-goal-inp" min="500" max="50000" step="100" value="${ins.goalPhp}" style="width:120px" aria-label="Monthly goal PHP"><button type="button" class="btn sm sun" onclick="saveEarningsGoal(document.getElementById('stu-goal-inp')?.value)">Save Goal</button></div>
          </div>
          <div style="margin:12px 0">
            <div style="display:flex;justify-content:space-between;font-size:.84rem;font-weight:800;margin-bottom:5px"><span>Progress toward ₱${ins.goalPhp.toLocaleString()} goal</span><span>₱${ins.earnedPhp.toLocaleString()} (${ins.goalPct}%)</span></div>
            <div class="bar"><i style="width:${ins.goalPct}%"></i></div>
          </div>
          <div class="insights-grid">
            <div class="card" style="box-shadow:none;background:var(--bg);padding:12px"><b>🔥 Highest-Paying Categories</b>${ins.topCategories.map((c) => `<div class="insight-pill-row"><span>${esc(c.category)} (${c.count})</span><b>Avg ₱${c.avgRate}/hr</b></div>`).join("") || '<p class="note">No open listings yet.</p>'}</div>
            <div class="card" style="box-shadow:none;background:var(--bg);padding:12px"><b>📍 Most Active Towns</b>${ins.topTowns.map((tw) => `<div class="insight-pill-row"><span>${esc(tw.town)} (${tw.count})</span><b>Avg ₱${tw.avgRate}/hr</b></div>`).join("") || '<p class="note">No town data yet.</p>'}</div>
          </div>
        </div>`;
      })()}`;
    }

    if (t === "tx") {
      const txData = buildStudentTransactionHistory(ms, S.escrowTxns, getCashOuts(), gg, S.emp);
      const txSum = txData.summary;
      const filteredTx = txData.rows.filter((r) => {
        if (TX_FILTER === "escrow") return r.escrowStatus !== "none" || /escrow/i.test(r.kind);
        if (TX_FILTER === "gcash") return r.isGcash;
        if (TX_FILTER === "completed") return r.payStatus === "confirmed";
        return true;
      });
      b = `<div class="g4">
        <div class="card stat ${txSum.escrowHeldPhp > 0 ? "warn" : ""}">Held in Digital Escrow<b>₱${txSum.escrowHeldPhp.toLocaleString()}</b><span class="note">${txSum.escrowHeldCount} active shift(s) locked</span></div>
        <div class="card stat">Escrow Released<b>₱${txSum.escrowReleasedPhp.toLocaleString()}</b><span class="note">Released on completion</span></div>
        <div class="card stat">Completed GCash Payouts<b>₱${txSum.completedGcashPhp.toLocaleString()}</b><span class="note">${txSum.completedGcashCount} confirmed GCash transfer(s)</span></div>
        <div class="card stat">Awaiting Confirmation<b>₱${txSum.pendingConfirmPhp.toLocaleString()}</b><span class="note">${txSum.refundedPhp > 0 ? `₱${txSum.refundedPhp} refunded` : "Tap Confirm below"}</span></div>
      </div>
      <div class="card" style="margin-top:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div>
            <h3 style="margin:0">💳 Transaction History · Escrow &amp; GCash Payouts</h3>
            <p class="note" style="margin:3px 0 0">Live ledger tracking Digital Escrow holds, escrow releases, and confirmed GCash / wallet payouts.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn sm alt" onclick="expEarnings()">⬇ Export CSV</button>
            <button type="button" class="btn sm alt" onclick="TB.s='e';render()">💸 Cash Out Center</button>
          </div>
        </div>
        <div class="tx-filter-bar" role="group" aria-label="Filter transactions">
          ${[
            ["all", `All (${txData.rows.length})`],
            ["escrow", `🔒 Escrow (${txData.rows.filter((x) => x.escrowStatus !== "none" || /escrow/i.test(x.kind)).length})`],
            ["gcash", `💙 GCash (${txData.rows.filter((x) => x.isGcash).length})`],
            ["completed", `✔ Completed Payouts (${txData.rows.filter((x) => x.payStatus === "confirmed").length})`],
          ]
            .map(([k, lbl]) => `<button type="button" class="btn sm ${TX_FILTER === k ? "sun" : "alt"}" onclick="setTxFilter('${k}')">${lbl}</button>`)
            .join("")}
        </div>
        ${
          filteredTx.length
            ? `<div class="tw"><table class="tx-table">
                <thead>
                  <tr>
                    <th>Gig &amp; Employer</th>
                    <th>Activity / Date</th>
                    <th>Channel &amp; Ref</th>
                    <th>Escrow Status</th>
                    <th>Payout Status</th>
                    <th>Amount</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredTx
                    .map((tx) => {
                      const aObj = tx.appId ? ms.find((a) => Number(a.id) === Number(tx.appId)) : null;
                      const whenTxt = tx.createdAt ? new Date(tx.createdAt).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }) : tx.workDate ? fmt(tx.workDate) : "—";
                      return `<tr>
                        <td><b>${esc(tx.gigTitle)}</b><br><span class="note">${esc(tx.employerName)}</span></td>
                        <td><b>${esc(tx.kindLabel)}</b><br><span class="note">${esc(whenTxt)}</span></td>
                        <td><b>${esc(tx.channel)}</b>${tx.reference ? `<br><span class="tx-ref">${esc(tx.reference)}</span>` : ""}</td>
                        <td><span class="tx-escrow-pill ${esc(tx.escrowStatus)}">${tx.escrowStatus === "held" ? "🔒 Held" : tx.escrowStatus === "released" ? "🔓 Released" : tx.escrowStatus === "refunded" ? "↩ Refunded" : "— Direct"}</span></td>
                        <td><span class="chip ${tx.payStatus === "confirmed" ? "v" : tx.payStatus === "paid" ? "sun" : ""}" style="margin:0">${esc(tx.payLabel)}</span></td>
                        <td class="tx-amt">₱${tx.amountPhp.toLocaleString()}</td>
                        <td>
                          ${aObj && pst(aObj) === "paid" ? `<button type="button" class="btn sm sun" onclick="confPay(${aObj.id})">✔ Confirm</button> ` : ""}
                          ${aObj?.pay_proof_path ? `<button type="button" class="btn sm alt" onclick="viewC('${escJsAttr(aObj.pay_proof_path)}')">🧾 Proof</button> ` : ""}
                          ${tx.gigId ? `<button type="button" class="btn sm alt" onclick="chat('${tx.gigId}|${S.user.id}')">💬</button>` : ""}
                        </td>
                      </tr>`;
                    })
                    .join("")}
                </tbody>
              </table></div>`
            : `<div class="analytics-empty" style="margin-top:8px"><p class="note" style="margin:0">No transactions match this filter yet. Once an employer locks Digital Escrow or completes a GCash payout, every record appears here.</p></div>`
        }
      </div>`;
    }

    if (t === "c") b = calStudent();
    if (t === "p") {
      const certs = getCerts();
      const port = getPortfolio();
      const prv = getPrivacy();
      const trExp = explainTrustScore(S.stu[S.user.id]);
      const pStats = getGameStats();
      const pInfo = computePassportRank(d.length, certs.length, pStats);
      const { xp: pXp, rank: pRank, nextXp: pNextXp, xpPct: pXpPct, rewards: pRw } = pInfo;
      const r3 = (a) => Math.round(((a.rating_quality || 0) + (a.rating_punctuality || 0) + (a.rating_attitude || 0)) / 3);
      const emptySlots = Math.max(0, 3 - d.length);
      const quests = [
        ["First Hop!", d.length >= 1, `${Math.min(d.length, 1)}/1 gig`, "🌱", "+35 XP"],
        ["Pond Regular", d.length >= 5, `${Math.min(d.length, 5)}/5 gigs`, "🐸", "+175 XP"],
        ["Pond Champion", d.length >= 10, `${Math.min(d.length, 10)}/10 gigs`, "🏆", "+350 XP"],
        ["Trusted 5★", d.some((a) => r3(a) >= 5), "5-star employer review", "⭐", "+30 XP"],
        ["Skill Explorer", (S.p?.skills || []).length >= 3, `${Math.min((S.p?.skills || []).length, 3)}/3 skills`, "🧰", "+20 XP"],
        ["Learning Grad", certs.length >= 2, `${Math.min(certs.length, 2)}/2 micro-certs`, "🎓", "+100 XP"],
        ["Lily Hopper", pRw.unlockedIds.includes("lily_hopper"), `${Math.min(pRw.stats.coins, 30)}/30 Pond Coins`, "🪷", "+15 XP & Cap"],
        ["Scam-Spotter Ready", pRw.scamSpotterReady, `Best: ${pRw.stats.best}/120 pts`, "🛡️", "Employer badge"],
        ["Golden Lotus", pRw.unlockedIds.includes("golden_lotus"), `${Math.min(pRw.stats.coins, 120)}/120 Pond Coins`, "👑", "+40 XP & Crown"],
        ["Public Ready", !!S.p?.share_passport, "Shareable CV link on", "🔗", "+Bonus"],
      ];
      const unlockedCnt = quests.filter((q) => q[1]).length;
      const passportAcc = pRw.equippedHat || (isMinorConsentVerified(S.p, approvedConsentReq(), true) ? "shield" : "cap");
      const portAva = safeAvatarUrl(port.avatar);
      b =
        `<div class="passport-hero">
          <div class="passport-top">
            <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
              ${portAva ? `<div class="passport-ava-wrap"><img src="${esc(portAva)}" alt="${esc(myName())}" class="passport-ava-img"><span class="passport-ava-mini">${gigi(d.length >= 1 || pRw.unlocked.length ? "wink" : "happy", passportAcc, 34)}</span></div>` : gigi(d.length >= 1 || pRw.unlocked.length ? "wink" : "happy", passportAcc, 76)}
              <div>
                <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:4px">
                  <span class="passport-rank-pill">${pRank}</span>
                  <span class="chip" style="margin:0;background:rgba(255,255,255,0.16);color:#FFF;border-color:rgba(255,255,255,0.3)">🛂 ${d.length} Stamp${d.length === 1 ? "" : "s"}</span>
                  ${pRw.scamSpotterReady ? '<span class="chip" style="margin:0;background:#22C55E;color:#fff;border-color:#16A34A">🛡️ Scam-Spotter Ready</span>' : ""}
                </div>
                <h2 style="margin:0;font-size:1.75rem">${esc(myName())} · Giglet Passport</h2>
                <p style="margin:2px 0 0;opacity:0.9;font-size:0.88rem">${esc(S.p?.school || "South Cotabato Student")} ${S.p?.municipality ? "· " + esc(S.p.municipality) : ""}</p>
              </div>
            </div>
            <button class="btn sm sun" onclick="printPassport()">🖨️ Print / Save PDF</button>
          </div>
          <div class="passport-xp-box">
            <div class="passport-xp-head">
              <span>⚡ ${pXp} Passport XP (${d.length * 35} Gigs + ${certs.length * 50} Learn + ${pRw.stats.xp + pRw.bonusXp} Pond Hop)</span>
              <span>Next milestone: ${pNextXp} XP</span>
            </div>
            <div class="passport-xp-bar"><span class="passport-xp-fill" style="width:${pXpPct}%"></span></div>
          </div>
          <div class="passport-stats-row">
            <div class="passport-mini-stat"><span>Trust Score</span><b>${trExp.score != null ? `${trExp.score}/100` : "New"}</b></div>
            <div class="passport-mini-stat"><span>Verified Stamps</span><b>${d.length}</b></div>
            <div class="passport-mini-stat"><span>Quests Done</span><b>${unlockedCnt}/${quests.length}</b></div>
            <div class="passport-mini-stat"><span>Pond Coins</span><b>🪙 ${pRw.stats.coins}</b></div>
          </div>
        </div>` +
        ageVerificationCard(true) +
        consentCard() +
        gigRewardsCard(d, certs.length) +
        `<div class="card" style="margin-top:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <h3 style="margin:0">🐸 Pond Hop Rewards & Gigi Companion Look (${pRw.unlocked.length}/${POND_REWARDS.length})</h3>
            <button class="btn sm sun" onclick="go('play')">🐸 Play Pond Hop</button>
          </div>
          <p class="note" style="margin:4px 0 8px">Collect Pond Coins & beat high scores to rank up faster, equip Gigi accessories on your Passport, and unlock the <b>🛡️ Scam-Spotter Ready</b> badge employers see on your applications.</p>
          ${
            pRw.unlocked.length
              ? `<div class="hat-picker">
                  ${pRw.unlocked.map((u) => `<button type="button" class="btn sm ${pRw.equippedHat === u.hat ? "sun" : "alt"}" onclick="equipGigiHat('${u.hat}')">${u.icon} Equip ${u.title}</button>`).join("")}
                </div>`
              : `<div class="note">Next up: <b>${pRw.next.icon} ${pRw.next.title}</b> — ${pRw.next.reqLabel} (${pRw.next.current}/${pRw.next.target})</div>`
          }
        </div>
        <div class="card" style="margin-top:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <h3 style="margin:0">🛂 Verified Stamp Book (${d.length})</h3>
            <span class="note">${esc(trExp.summary)}</span>
          </div>
          <p class="note" style="margin:6px 0 10px">Records are employer-confirmed and platform-sealed (read-only). Found an error? Tap Report Error on any stamp.</p>
          <div class="stamp-grid">
            ${validatePassportStamps(d, gg)
              .map((st) => {
                const a = d.find((x) => x.id === st.appId) || {};
                const g = gg(st.gigId);
                return g
                  ? `<div class="stamp-card">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px">
                        <span class="stamp-seal">✔ ${esc(st.verifiedSeal)}</span>
                        <span class="stamp-stars">${"⭐".repeat(Math.max(1, r3(a)))}</span>
                      </div>
                      <b style="font-size:1rem;display:block">${esc(st.title)}</b>
                      <div class="note" style="margin:3px 0 6px">${esc(en(g))} · 📍 ${esc(g.loc ? `${g.loc}, ${g.m}` : g.m)}</div>
                      ${g.x ? `<p class="note" style="margin:4px 0 6px">${esc(g.x.slice(0, 120))}${g.x.length > 120 ? "…" : ""}</p>` : ""}
                      <div style="font-size:0.82rem;font-weight:800;color:var(--forest-deep)">${fmt(st.date)} · ${st.hours} hrs · ₱${st.payPhp}</div>
                      ${a.feedback ? `<p class="note" style="margin:6px 0 0;font-style:italic">“${esc(a.feedback)}”</p>` : ""}
                      <div style="margin-top:8px"><button type="button" class="btn sm alt" onclick="reportPassportRecord(${st.appId})">🚩 Report Error</button></div>
                    </div>`
                  : "";
              })
              .join("")}
            ${Array.from({ length: emptySlots }, (_, idx) => `<div class="stamp-slot-empty"><div style="font-size:1.5rem;opacity:0.7">🪷</div><b>Stamp Slot #${d.length + idx + 1}</b><div class="note">Complete a verified gig to ink this Passport stamp!</div></div>`).join("")}
          </div>
          ${!d.length ? `<p style="margin-top:12px"><button class="btn sm sun" onclick="go('gigs')">Find Your First Stamp →</button></p>` : ""}
          <p class="note" style="margin-top:10px"><b>Transparency notice:</b> Passport stamps are immutable platform activity records from employer-completed shifts — they are <b>not</b> work experience guarantees or government clearances.</p>
        </div>
        <div class="card" style="margin-top:16px">
          <h3>🎓 Readiness Micro-Certificates (${certs.length}/${COURSES.length}) <span class="note">(Quiz-based — distinct from Work Stamps)</span></h3>
          ${certs.length ? `<div style="display:flex;gap:8px;flex-wrap:wrap">${certs.map((cid) => { const c = COURSES.find((x) => x.id === cid); return c ? `<span class="cert-badge">${c.icon} ${esc(c.badge)} (Readiness)</span>` : ""; }).join("")}</div>` : '<p class="note">Complete 3-minute readiness quizzes in the Learning Corner to earn Readiness Micro-Certificates (+50 XP each).</p>'}
          <p style="margin-top:10px"><button class="btn sm sun" onclick="go('learn')">Open Learning Corner</button> <button class="btn sm alt" onclick="go('play')">Play Pond Hop (Optional)</button></p>
        </div>
        <div class="card" style="margin-top:16px">
          <h3>📁 Gigler Portfolio, Bio & Resume Photo</h3>
          ${photoUploadWidget("passport")}
          <form onsubmit="svPort(event)" style="margin-top:12px">
            <label>Short bio / career objective (seen on your CV & Printable Resume)</label>
            <textarea name="bio" maxlength="280" placeholder="Reliable Senior High / College student in South Cotabato ready for events, encoding, or store support.">${esc(port.bio || "")}</textarea>
            <label>Sample work / resume / portfolio links (optional)</label>
            <input name="l1" type="url" placeholder="https://…" value="${esc(port.links?.[0] || "")}" style="margin-bottom:6px">
            <input name="l2" type="url" placeholder="https://…" value="${esc(port.links?.[1] || "")}">
            <p style="margin-top:10px"><button class="btn sm sun">Save portfolio</button></p>
          </form>
        </div>
        <div class="card" style="margin-top:16px">
          <h3>🔗 Share & Privacy Controls (${lawLink("10173", "RA 10173 Data Privacy")})</h3>
          <p class="note">Share a public link on your CV. Toggle what appears alongside your verified gig stamps.</p>
          <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" ${S.p?.share_passport ? "checked" : ""} onchange="act(sb.from('profiles').update({share_passport:this.checked}).eq('id','${S.user.id}'))"> Public link on</label>
          <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" ${prv.hidePhoto ? "checked" : ""} onchange="savePrivacy({...getPrivacy(),hidePhoto:this.checked});toast('Privacy updated');render()"> Hide profile photo on public Passport link</label>
          <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" ${prv.hideSchool ? "checked" : ""} onchange="savePrivacy({...getPrivacy(),hideSchool:this.checked});toast('Privacy updated')"> Hide school name on Passport preview</label>
          <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" ${prv.hideTown ? "checked" : ""} onchange="savePrivacy({...getPrivacy(),hideTown:this.checked});toast('Privacy updated')"> Hide home town on Passport preview</label>
          ${S.p?.share_passport ? `<input readonly value="${location.origin}/#passport-${S.user.id}" onclick="this.select()"><p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm sun" onclick="navigator.clipboard?.writeText('${location.origin}/#passport-${S.user.id}');toast('Link copied')">Copy link</button> <button class="btn sm alt" onclick="openShareQrModal('${location.origin}/#passport-${S.user.id}','🪪 My Giglet Passport QR','Employers can scan this QR code to verify your work stamps &amp; skills.')">📱 Passport QR</button> <button class="btn sm alt" onclick="go('passport-${S.user.id}')">Preview public Passport</button></p>` : ""}
        </div>
        <h3 style="margin-top:18px">🏆 Passport Quests & Achievements (${unlockedCnt}/${quests.length})</h3>
        <div class="g4">
          ${quests
            .map(
              ([title, doneFlag, sub, ico, xpTag]) => `<div class="card ach-card ${doneFlag ? "unlocked" : "locked"}">
                <span class="ach-xp-tag">${doneFlag ? "✔ Unlocked" : xpTag}</span>
                <b style="font-size:2rem">${ico}</b>
                <h3>${title}</h3>
                <p class="note">${doneFlag ? "Unlocked! " : ""}${sub}</p>
              </div>`
            )
            .join("")}
        </div>`;
    }
    if (t === "safety") b = studentSafetyTab();
    if (t === "s") b = `<div class="grid">${S.saved.map(gg).filter(Boolean).map(card).join("") || `<div class="card" style="grid-column:1/-1;text-align:center">${gigi("happy", "", 72)}<p class="note">No saved gigs yet. Tap ☆ Save on any listing to bookmark it for later!</p><button class="btn sm sun" onclick="go('gigs')">Browse gigs</button></div>`}</div>`;
    if (t === "r") b = revTab();

    const stuAva = safeAvatarUrl(getPortfolio().avatar);
    const stuHeader = `<div class="cmd-hero">
      <div class="cmd-hero-id">
        <div class="av" style="width:54px;height:54px;font-size:1.35rem">${stuAva ? `<img src="${esc(stuAva)}" alt="${esc(myName())}">` : esc((myName()[0] || "G").toUpperCase())}</div>
        <div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:4px">
            <span class="chip v" style="margin:0">${esc(lvl)}</span>
            <span class="chip ${stuAgeSt.isMinor ? "sun" : "v"}" style="margin:0">${esc(stuAgeSt.shortBadge)}</span>
            ${S.p?.municipality ? `<span class="chip" style="margin:0">📍 ${esc(S.p.municipality)}</span>` : ""}
          </div>
          <h2 style="margin:0">Kumusta, ${esc(myName().split(" ")[0])}! 🐸</h2>
          <p class="note" style="margin:2px 0 0">${d.length} completed · ₱${conf.toLocaleString()} confirmed earned · ⚡ ${xp} Passport XP</p>
        </div>
      </div>
      <div class="cmd-hero-actions">
        <button type="button" class="btn sm sun" onclick="go('dispatch')">📋 Dispatch</button>
        <button type="button" class="btn sm alt" onclick="go('settings')">🔔 Alert Prefs</button>
        <button type="button" class="btn sm alt" onclick="openThemeCustomizer()">🎨 Theme</button>
        <button type="button" class="btn sm alt" onclick="profile()">✏️ Profile</button>
      </div>
    </div>`;

    return `<section>${stuHeader}${tabs}${b}</section>`;
  },

  employer() {
    if (role() === "admin") {
      setTimeout(() => { if (route() === "employer" && role() === "admin") history.replaceState(null, "", "/admin"); }, 0);
      return views.admin();
    }
    if (role() !== "employer") return nl("employer");
    const t = TB.e;
    const mg = S.gigs.filter((g) => g.eid === S.user.id);
    const openGigs = mg.filter((g) => g.st === "open" && g.d >= tdy());
    const penApps = S.apps.filter((a) => a.status === "Pending");
    const cd = S.apps.filter((a) => a.status === "Completed");
    const unpaidCnt = cd.filter((a) => pst(a) === "unpaid").length;
    const feeInfo = computeEffectiveFeeDue(cd, {}, FEE);
    const due = feeInfo.unpaidCount;
    const pd = feeInfo.paidCount;
    const vf = S.p?.verified;
    const rt = formatRating(S.emp[S.user.id]?.rating);
    const v = (k) => esc(DUP?.[k] ?? "");

    const tabItems = [
      ["o", "Overview", 0],
      ["verify", "✅ Verification", vf ? 0 : 1],
      ["a", "Applicants", penApps.length],
      ["l", "My listings", openGigs.length],
      ["p", "➕ Post a gig", 0],
      ["y", "Payments", unpaidCnt],
      ["c", "Calendar", 0],
      ["f", "Fees", due],
      ["r", "Reviews", 0],
    ];
    const tabs = `<div class="tabs">${tabItems
      .map(([k, n, cnt]) => `<button class="btn sm ${t === k ? "sun" : "alt"}" onclick="TB.e='${k}';render()">${n}${cnt ? ` <span class="cnt">${cnt}</span>` : ""}</button>`)
      .join("")}</div>`;
    let b = "";

    if (t === "o") b = empOv();
    if (t === "verify") {
      b = `${renderVerificationTracker(false)}
      <div class="card" style="margin-top:16px">
        <h3>📄 Business Permit / DTI / Gov ID Upload</h3>
        <p class="note">Upload clear proof of business operation (<b>DTI Certificate, Business/Mayor's Permit, Barangay Clearance, or Valid Government ID</b>). Publishing gigs &amp; sending instant student alerts unlock once approved.</p>
        <p class="note">Status: <b>${vf ? "✔ Verified Employer" : S.p?.verification_path ? "⏳ Submitted — awaiting manual Admin review" : "Upload required"}</b></p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px">
          <input type="file" class="vfile" accept="image/*,.pdf" style="max-width:300px">
          <button type="button" class="btn sm sun" onclick="upV()">Upload Business Document</button>
          ${S.p?.verification_path ? `<button type="button" class="btn sm alt" onclick="viewC('${escJsAttr(S.p.verification_path)}')">👁️ View Submitted Doc</button>` : ""}
        </div>
      </div>`;
    }
    if (t === "a") {
      const gsAll = mg.filter((g) => S.apps.some((a) => a.gig_id === g.id));
      const gs = filterEmployerGigsByShiftCategory(gsAll, EMP_AGE_F);
      const appFilterBar = `<div class="card" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            ${[["all", "All"], ["Pending", `Pending (${penApps.length})`], ["Waitlisted", "Waitlisted"], ["Accepted", "Confirmed"], ["Completed", "Completed"]].map(([fk, fl]) => `<button type="button" class="btn sm ${EMP_APP_F === fk ? "sun" : "alt"}" onclick="setEmpAppFilter('${fk}')">${fl}</button>`).join("")}
          </div>
          ${renderEmpShiftCategoryToggle(gsAll)}
        </div>
        <span class="note">🛡️ Minors (15–17) may work 6 AM – 8 PM only (${lawLink("9231", "RA 9231")}). Shifts marked 18+ stay restricted to adult Giglers.</span>
      </div>`;
      const filteredBlocks = gs
        .map((g) => {
          const gappsAll = S.apps.filter((a) => a.gig_id === g.id);
          const gapps = EMP_APP_F === "all" ? gappsAll : gappsAll.filter((a) => a.status === EMP_APP_F);
          if (!gapps.length) return "";
          const tl = buildShiftCoverageTimeline(g, gappsAll);
          const sum = summarizeGigStaffing(g, gappsAll, tl);
          const apBadge = AGE_POLICIES[getGigAgePolicy(g)] || AGE_POLICIES.daytime_15_plus;
          return `<div class="card" style="margin-bottom:16px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <h3 style="margin:0">${esc(g.t)} <span class="chip">${esc(apBadge.shortLabel)}</span> <span class="chip ${sum.remainingPositions <= 0 ? "v" : "sun"}">${sum.acceptedCount}/${sum.positionsRequested} Hired (${sum.remainingPositions} left)</span> ${sum.pendingCount ? `<span class="chip">${sum.pendingCount} pending</span>` : ""} <span class="chip">${fmt(g.d)} · ${esc(g.h)}</span></h3>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                ${g.st === "open" && sum.schedulingMode === "flexible" ? `<button type="button" class="btn sm ${tl.isFullyStaffed ? "v" : "alt"}" onclick="markGigFilled(${g.id})">✔ Mark Fully Staffed</button>` : g.st !== "open" ? `<span class="chip v">Status: ${esc(g.st)}${g.pca ? " (Partial)" : ""}</span>` : ""}
                ${g.st === "open" && sum.schedulingMode === "flexible" && !tl.isFullyStaffed && sum.acceptedCount >= 1 ? `<button type="button" class="btn sm alt" onclick="openAcceptPartialModal(${g.id})">✔ Accept Partial Coverage</button>` : ""}
                <button type="button" class="btn sm alt" onclick="openIncreaseLimitModal(${g.id})">➕ Worker Limit (${sum.positionsRequested})</button>
                ${gappsAll.length >= 2 ? `<button class="btn sm sun" onclick="compareApps(${g.id})">⚖️ Compare (${gappsAll.length})</button>` : ""}
              </div>
            </div>
            ${renderShiftCoverageTimeline(tl, { showEmployerActions: false, employerGigId: g.id, gig: g })}
            ${gapps.map((a) => arow(a, g)).join("")}
          </div>`;
        })
        .filter(Boolean)
        .join("");
      b = appFilterBar + (filteredBlocks || `<div class="card" style="text-align:center">${gigi("happy", "hat", 72)}<p class="note">${gsAll.length ? "No applicants match the selected status and shift category filter." : "No applicants yet. Share your open gigs or adjust the pay rate to attract Giglers!"}</p></div>`);
    }
    if (t === "l") {
      const archivedIds = getArchivedGigs();
      const archivedCount = mg.filter((g) => archivedIds.includes(g.id)).length;
      const visibleMg = EMP_SHOW_ARCHIVED ? mg : mg.filter((g) => !archivedIds.includes(g.id));
      const filteredMg = filterEmployerGigsByShiftCategory(visibleMg, EMP_AGE_F);
      const activeListings = filteredMg.filter((g) => g.st === "open" && g.d >= tdy());
      const previousListings = filteredMg.filter((g) => g.st !== "open" || g.d < tdy());
      const renderListingCard = (g) => {
        const tl = buildShiftCoverageTimeline(g, S.apps);
        const sm = getGigSchedulingMode(g);
        const isArch = archivedIds.includes(g.id);
        const isPast = g.d < tdy();
        return `<div>${card(g)}<p style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 4px">
        ${g.st === "open" && g.rs === "approved" && !isGigExpired(g, tdy()) ? `<button class="btn sm sun" onclick="openAnnounceGigModal(${g.id})">📢 Inform Students</button>` : ""}
        ${g.st === "open" ? `${sm === "flexible" ? `<button class="btn sm ${tl.isFullyStaffed ? "v" : "alt"}" onclick="markGigFilled(${g.id})">✔ Mark Fully Staffed</button> ` : ""}<button class="btn sm alt" onclick="openCancelGigModal(${g.id})">✖ Cancel Gig</button>` : !isPast ? `<button class="btn sm alt" onclick="g2(${g.id},'open')">Reopen</button>` : ""}
        <button class="btn sm alt" onclick="go('dispatch')">📋 Dispatch</button>
        <button class="btn sm alt" onclick="ed(${g.id})">Edit pay &amp; perks</button>
        ${g.mode !== "online" ? `<button class="btn sm alt" onclick="editGigLoc(${g.id})">📍 Pin / Address</button>` : ""}
        <button class="btn sm alt" onclick="editPD(${g.id})">🔐 Private notes</button>
        <button class="btn sm alt" onclick="DUP=gg(${g.id});TB.e='p';render()">${isPast ? "Duplicate for New Date" : "Duplicate"}</button>
        <button class="btn sm alt" onclick="toggleArchiveGig(${g.id},${!isArch})">${isArch ? "↩️ Unarchive" : "📦 Archive"}</button>
        <button class="btn sm bad" onclick="rm(${g.id})">🗑️ Delete Gig</button>
      </p></div>`;
      };
      const listingsToolbar = `<div class="card" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <div>
          <div style="margin-bottom:8px">${renderEmpShiftCategoryToggle(visibleMg)}</div>
          <div class="note">Showing <b>${activeListings.length}</b> active/upcoming and <b>${previousListings.length}</b> previous/closed gig(s)${archivedCount ? ` · <b>${archivedCount}</b> archived` : ""}. You can archive or permanently delete active and completed listings.</div>
        </div>
        ${archivedCount ? `<button type="button" class="btn sm alt" onclick="toggleEmpArchivedView()">${EMP_SHOW_ARCHIVED ? "Hide archived gigs" : `📦 Show archived (${archivedCount})`}</button>` : ""}
      </div>`;
      b = visibleMg.length
        ? `${listingsToolbar}
           ${activeListings.length ? `<h3 style="margin:6px 0 10px">🟢 Active &amp; Upcoming Gigs (${activeListings.length})</h3><div class="grid">${activeListings.map(renderListingCard).join("")}</div>` : ""}
           ${previousListings.length ? `<h3 style="margin:18px 0 10px">🕒 Previous / Closed Gigs (${previousListings.length})</h3><div class="grid">${previousListings.map(renderListingCard).join("")}</div>` : ""}
           ${!filteredMg.length ? `<div class="card" style="text-align:center"><p class="note">No gigs match this shift category filter. Switch back to <b>All Shifts</b> to view all listings.</p></div>` : ""}`
        : `${archivedCount ? listingsToolbar : ""}<div class="card" style="text-align:center">${gigi("happy", "hat", 72)}<p class="note">${archivedCount ? "All your previous gigs are archived cleanly." : "No listings yet. Start from a template in Post a gig!"}</p><button class="btn sm sun" onclick="TB.e='p';render()">➕ Post Your First Gig</button></div>`;
    }
    if (t === "p") {
      const defTown = DUP?.m || S.p?.municipality || "Koronadal City";
      const defCoords = DUP?.lat != null && DUP?.lng != null ? [DUP.lat, DUP.lng] : MU[defTown] || [6.503, 124.847];
      const defSm = getGigSchedulingMode(DUP);
      const defAp = getGigAgePolicy(DUP);
      const defTwl = DUP ? (DUP.total_worker_limit ?? DUP.twl ?? DUP.n ?? 1) : 1;
      const defSim = defSm === "full" ? defTwl : (DUP?.simultaneous_staff ?? DUP?.sim ?? 1);
      const verifyGate = !vf
        ? `<div class="warnbox" style="margin-bottom:14px"><b>🔒 Business Identity Verification Required Before Publishing</b><br>${S.p?.verification_path ? "Your business document was submitted and is awaiting manual Admin review. Publishing unlocks once approved." : "Upload a DTI Certificate, Business/Mayor's Permit, Barangay Clearance, or Valid Government ID above before publishing gigs."}</div>`
        : "";
      b = `${verifyGate}<div class="card"><h3>Post a new gig</h3>
        <form onsubmit="postGig(event)" oninput="est()">
          <label>Start from a template (optional)</label>
          <select onchange="tpl(this.value)" aria-label="Template"><option value="">Blank gig</option>${TPLS.map((tp, i) => `<option value="${i}">${tp[0]}</option>`).join("")}</select>
          <label>Job title</label><input name="t" required value="${v("t")}">
          <label>Worker Age Policy &amp; Shift Curfew</label>
          <div class="age-policy-grid">
            ${["daytime_15_plus", "split_8pm_adults", "adults_18_plus"].map((apKey) => {
              const info = AGE_POLICIES[apKey];
              return `<label class="age-policy-card ${defAp === apKey ? "active" : ""}">
                <input type="radio" name="age_policy" value="${apKey}" ${defAp === apKey ? "checked" : ""} onchange="onPostAgePolicyChange(this)">
                <span><b>${esc(info.shortLabel)}</b><small>${esc(info.description)}</small></span>
              </label>`;
            }).join("")}
          </div>
          <label>Shift Scheduling Mode</label>
          <div class="shift-mode-grid">
            <label class="shift-mode-card ${defSm === "full" ? "active" : ""}">
              <input type="radio" name="scheduling_mode" value="full" ${defSm === "full" ? "checked" : ""} onchange="onPostSchedModeChange(this)">
              <span><b>🕒 Full-Shift Only <span class="chip v" style="margin:0 0 0 4px">Default · Safest for Ages 15–17</span></b><small>Every accepted Gigler covers your entire shift from start to end (e.g. 10 AM – 5 PM). Prevents partial-hour gaps and locks fee to exact positions.</small></span>
            </label>
            <label class="shift-mode-card ${defSm === "flexible" ? "active" : ""}">
              <input type="radio" name="scheduling_mode" value="flexible" ${defSm === "flexible" ? "checked" : ""} onchange="onPostSchedModeChange(this)">
              <span><b>🔀 Split-Shift Blocks (Advanced)</b><small>Let applicants claim open sub-blocks inside your window while keeping simultaneous &amp; total worker caps enforced.</small></span>
            </label>
          </div>
          <div class="g4">
            <div><label>Mode</label><select name="mode" onchange="empModeSw(this.value)"><option value="physical" ${DUP?.mode !== "online" ? "selected" : ""}>🏢 Physical (in person)</option><option value="online" ${DUP?.mode === "online" ? "selected" : ""}>💻 Online (remote, 15+ safe daytime)</option></select></div>
            <div id="emp-mu-wrap" ${DUP?.mode === "online" ? 'style="display:none"' : ""}><label>City / Municipality</label><select name="m" id="post-mu" onchange="onTownChangePost(this.value,'post');est()">${Object.keys(MU).map((m) => `<option ${defTown === m ? "selected" : ""}>${m}</option>`).join("")}</select></div>
            <div><label>Category</label><select name="c">${CATS.map((m) => `<option ${DUP?.c === m ? "selected" : ""}>${m}</option>`).join("")}</select></div>
            <div>
              <label>Date</label>
              <input type="hidden" name="d" id="post-d" value="${tdy()}">
              <button type="button" class="dtp-trig" id="post-d-btn" onclick="openCalPicker({title:'Pick Gig Date',value:$('#post-d')?.value,min:tdy(),targetId:'post-d',labelId:'post-d-lbl',syncFn:est})" aria-label="Pick gig date">
                <span class="dtp-val"><span class="dtp-ico">📅</span><span id="post-d-lbl">${esc(formatDateChipLabel(tdy()))}</span></span>
                <span class="dtp-sub">Pick</span>
              </button>
            </div>
            <div>
              <label>Gig Start Time</label>
              <input type="hidden" name="st" id="post-st" value="${DUP?.stt || "09:00"}">
              <button type="button" class="dtp-trig" id="post-st-btn" onclick="openClockPicker({title:'Gig Start Time',value:$('#post-st')?.value,targetId:'post-st',labelId:'post-st-lbl',syncFn:est})" aria-label="Start time">
                <span class="dtp-val"><span class="dtp-ico">🕒</span><span id="post-st-lbl">${esc(formatClockLabel(DUP?.stt || "09:00"))}</span></span>
                <span class="dtp-sub">Dial</span>
              </button>
            </div>
            <div>
              <label>Gig End Time (max 8 hrs)</label>
              <input type="hidden" name="et" id="post-et" value="${DUP?.ett || "12:00"}">
              <button type="button" class="dtp-trig" id="post-et-btn" onclick="openClockPicker({title:'Gig End Time',value:$('#post-et')?.value,targetId:'post-et',labelId:'post-et-lbl',syncFn:est})" aria-label="End time">
                <span class="dtp-val"><span class="dtp-ico">🕕</span><span id="post-et-lbl">${esc(formatClockLabel(DUP?.ett || "12:00"))}</span></span>
                <span class="dtp-sub">Dial</span>
              </button>
            </div>
            <div><label>Rate ₱/hr (min ${MIN_RATE})</label><input type="number" name="r" min="${MIN_RATE}" required value="${v("r")}"></div>
            <div><label>Total Students Needed (1–50)</label><input type="number" name="twl" min="1" max="50" required value="${defTwl}" oninput="onWorkerLimitInput(this)"></div>
            <input type="hidden" name="n" id="post-sim-input" value="${defSim}">
            <div><label>Application deadline</label><input type="date" name="dl" min="${tdy()}" value="${esc(DUP?.dl || "")}"></div>
            <div><label>Break policy (optional)</label><select name="break_policy"><option value="">No scheduled break (&lt;4h shift)</option><option value="Paid 15-min rest break included">Paid 15-min rest break</option><option value="Paid 30-min meal break included">Paid 30-min meal break</option><option value="Unpaid 30-min meal break">Unpaid 30-min meal break</option></select></div>
          </div>
          <div id="post-sim-opt-wrap" style="margin:6px 0;${defSm === "flexible" ? "" : "display:none"}">
            <details class="note">
              <summary style="cursor:pointer;font-weight:700">⚙️ Optional: Simultaneous worker setting for split shifts (defaults to 1 at a time)</summary>
              <div style="margin-top:6px;max-width:260px">
                <label>Workers on duty at once (1–50)</label>
                <input type="number" id="post-sim-vis" min="1" max="50" value="${defSim}" oninput="onSimStaffInput(this)">
              </div>
            </details>
          </div>
          <label style="margin-top:8px">Perks (check all that apply or type your own)</label>
          ${buildPerksPickerHtml("post", DUP && DUP.p !== "—" ? DUP.p : "")}
          <div id="emp-loc-wrap" ${DUP?.mode === "online" ? 'style="display:none"' : ""}>
            <label>Venue / Street / Barangay address <span class="note">(public for booths/markets; toggle private below for home tutoring)</span></label>
            <div class="pin-addr-row">
              <input name="loc_addr" id="post-loc-addr" ${DUP?.mode === "online" ? "" : "required"} maxlength="160" value="${esc(parseVenuePrivacy(DUP?.loc || "").address)}" placeholder="e.g. KCC Mall of Marbel, Morales Ave or Brgy. Sto. Niño Public Market">
              <button type="button" class="btn sm alt" id="post-find-pin" onclick="geocodeGigPin('post')">📍 Find on Map</button>
            </div>
            <label class="venue-privacy-check">
              <input type="checkbox" name="is_private_venue" id="post-priv-venue" ${parseVenuePrivacy(DUP?.loc || "").isPrivate ? "checked" : ""}>
              <span>🔒 <b>Private Residence / Home Tutoring:</b> Keep the exact house street address hidden on Find Gigs &amp; Map (shows only town zone publicly — exact address is shared via chat after acceptance).</span>
            </label>
            <input type="hidden" name="lat" id="post-lat" value="${DUP?.lat != null ? DUP.lat : defCoords[0]}">
            <input type="hidden" name="lng" id="post-lng" value="${DUP?.lng != null ? DUP.lng : defCoords[1]}">
            <div id="post-pin-map" class="pin-picker-map" aria-label="Exact gig location pin picker"></div>
            <div class="pin-status">
              <span id="post-pin-label">📍 Pin set near ${esc(defTown)} (${defCoords[0].toFixed(4)}, ${defCoords[1].toFixed(4)}) — tap or drag the pin to the exact venue!</span>
            </div>
          </div>
          <label>Requirements <span class="note">(disclose before students apply)</span></label><input name="q" required minlength="3" placeholder="e.g. Punctual, clean casual attire, Grade 11+/college, or None / beginner-friendly" value="${DUP && DUP.q !== "—" ? v("q") : ""}">
          <label>Clear job duties &amp; description <span class="note">(min 25 characters explaining actual tasks)</span></label><textarea name="x" required minlength="25" placeholder="Describe exact tasks, shift expectations, and tools provided…">${v("x")}</textarea>
          <h3 style="margin-top:14px">🔐 Private meeting details <span class="note">(room/gate/contact person — only accepted Giglers see these)</span></h3>
          <label>Exact meetup spot / booth / room</label><input name="addr" placeholder="e.g. Ground Floor Main Atrium, Booth #4">
          <label>Contact person</label><input name="cp">
          <label>Contact number</label><input name="cn" ${PHA}>
          <label>Instructions (dress code, what to bring)</label><textarea name="ins"></textarea>
          <div id="est" class="card" style="box-shadow:none;background:var(--pale);margin:12px 0">Set Gig Start and End Time, rate, and Total Students Needed to see wage &amp; ₱20 per completed worker-gig fee breakdown.</div>
          <div id="post-preview-card" class="listing-preview-card" style="margin:12px 0"></div>
          <div class="broadcast-box">
            <label style="font-weight:700;display:flex;gap:8px;align-items:flex-start;margin:0"><input type="checkbox" name="notify_students" checked style="margin-top:4px"> <span>📢 <b>Instant Student Alert:</b> Automatically notify matching South Cotabato students as soon as this gig is published (employers are not alerted for their own post).</span></label>
            <input name="notify_note" maxlength="140" placeholder="Optional announcement note for students (e.g. Free merienda included, beginners welcome!)" style="margin-top:8px">
          </div>
          <label style="font-weight:600;display:flex;gap:8px;align-items:flex-start;margin:10px 0"><input type="checkbox" name="affordability_confirmed" required style="margin-top:4px"> <span>I confirm I have funds ready to pay workers directly or via Digital Escrow in full plus ₱${FEE} per completed worker-gig (₱0 if cancelled or no-show).</span></label>
          <p class="note">Minimum ₱${MIN_RATE}/hr aligns with Region XII minimum wage. Light, non-hazardous shifts comply with ${lawLink("9231", "RA 9231")} &amp; ${lawLink("11930", "RA 11930")}.</p>
          <button class="btn sun">Publish gig</button>
        </form>
      </div>`;
    }
    if (t === "y") {
      const ep = computePayoutSummary(S.apps, gg);
      const escSum = summarizeEmployerEscrow(S.apps, mg, S.user.id);
      const acceptedApps = S.apps.filter((a) => a.status === "Accepted" && !a.no_show);
      const payoutPipe = [
        ["1. Fund / Complete", ep.completedCount > 0 || escSum.heldCount > 0],
        ["2. Pay / Release Escrow", ep.awaitingConfirmCount + ep.confirmedCount > 0],
        ["3. Gigler Confirms", ep.confirmedCount > 0],
        ["4. Settle ₱20 Fee", ep.confirmedCount > 0 && ep.unpaidCount === 0],
      ];
      b = `<div class="g4">
        <div class="card stat ${ep.unpaid > 0 ? "warn" : ""}">To pay now<b>₱${ep.unpaid}</b><span class="note">${ep.unpaidCount} unpaid gig(s)</span></div>
        <div class="card stat">Held in Digital Escrow<b>₱${escSum.heldTotalPhp}</b><span class="note">${escSum.heldCount} active hold(s) · ₱${escSum.heldFeesPhp} fee</span></div>
        <div class="card stat">Confirmed paid<b>₱${ep.confirmed}</b><span class="note">${ep.confirmedCount} confirmed</span></div>
        <div class="card stat">Total completed pay<b>₱${ep.totalCompleted}</b><span class="note">${ep.completedCount} completed</span></div>
      </div>
      <div class="card" style="margin-top:12px">
        <b style="display:block;margin-bottom:6px">🔒 Integrated In-App Payment &amp; Digital Escrow (GCash · Maya · QR Ph · Cash)</b>
        <div class="dispatch-pipeline">${payoutPipe.map(([lbl, ok], idx) => `<div class="pipe-step ${ok ? "done" : idx > 0 && payoutPipe[idx - 1][1] ? "curr" : ""}"><span>${ok ? "✔" : idx + 1}</span> ${lbl}</div>`).join("")}</div>
        <p class="note" style="margin:8px 0 0">Lock worker wage + ₱${FEE} service fee into <b>Digital Escrow</b> before the shift (via GCash / Maya / QR Ph) so completion automatically releases 100% worker pay and settles the ₱${FEE} fee — or pay directly after completion via <b>GCash</b>, <b>Maya</b>, <b>MariBank</b>, or <b>Cash</b>.</p>
      </div>
      <div class="payout-channels">
        ${PAYOUT_METHODS.map((m) => {
          const st = ep.byMethod[m.id] || { count: 0, amount: 0 };
          return `<span class="payout-ch-pill ${st.count ? "active" : ""}">${m.icon} ${m.short}: <b>₱${st.amount}</b> (${st.count})</span>`;
        }).join("")}
      </div>
      ${
        acceptedApps.length
          ? `<div class="card" style="margin-top:12px">
              <h3>🔒 Accepted Shifts · Optional Digital Escrow Protection (${acceptedApps.length})</h3>
              <p class="note">Pre-fund via GCash/Maya/QR Ph or record an escrow lock ref. Held escrow releases automatically when you click <b>Confirm &amp; rate</b> (or refunds if cancelled/no-show).</p>
              ${acceptedApps
                .map((a) => {
                  const g = gg(a.gig_id);
                  if (!g) return "";
                  const wPay = appPay(a, g);
                  const escSt = String(a.escrow_status || "none").toLowerCase();
                  const qInfo = calculateEscrowQuote(wPay, !a.fee_paid && !a.fee_waived, FEE);
                  return `<div class="row">
                    <span><b>${esc(S.stu[a.student_id]?.full_name || "Gigler")}</b> · ${esc(g.t)} · ${fmt(g.d)}<br><span class="note">Wage ₱${wPay} + ₱${qInfo.feePhp} fee = <b>₱${qInfo.totalPhp}</b>${a.escrow_ref ? ` · Ref: ${esc(a.escrow_ref)}` : ""}</span></span>
                    <span style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                      ${escSt === "held" ? `<span class="escrow-badge">🔒 Escrow Held ₱${Number(a.escrow_amount_php || wPay) + Number(a.escrow_fee_php || 0)}</span>` : `<button type="button" class="btn sm sun" onclick="openEscrowFundModal(${a.id})">🔒 Lock Escrow (₱${qInfo.totalPhp})</button>`}
                      <button type="button" class="btn sm alt" onclick="rateStu(${a.id})">✔ Complete &amp; Release</button>
                    </span>
                  </div>`;
                })
                .join("")}
            </div>`
          : ""
      }
      <div class="card" style="margin-top:12px"><h3>💳 Payments to Giglers</h3><p class="note">Partial, early check-out, and split-shift workers are automatically calculated using their approved/actual hours.</p>
        ${cd
          .map((a) => {
            const g = gg(a.gig_id);
            if (!g) return "";
            const wPay = appPay(a, g);
            const wHrs = computeApplicationHours(a, g);
            const win = parseAppTimeWindow(a, g);
            const escSt = String(a.escrow_status || "none").toLowerCase();
            return `<div class="row"><span><b>${esc(S.stu[a.student_id]?.full_name || "Gigler")}</b> · ${esc(g.t)} · ${fmt(g.d)} (${esc(formatClockLabel(win.startTime))}–${esc(formatClockLabel(win.endTime))} · ${wHrs}h)<br><span class="note">${pst(a) !== "unpaid" ? esc(normalizePayoutMethod(a.pay_method || "")) + (a.pay_ref ? " · ref " + esc(a.pay_ref) : "") : "Waiting for your payout"}${escSt === "released" ? " · 🔒 Released from Escrow" : ""}</span></span><span style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><b>₱${wPay}</b> ${payChip(a)}${a.pay_proof_path && role() === "employer" ? `<button class="btn sm alt" onclick="viewC('${escJsAttr(a.pay_proof_path)}')">🧾 Proof</button>` : ""}<button class="btn sm alt" onclick="chat('${g.id}|${escJsAttr(a.student_id)}')" title="Chat with Gigler">💬</button>${pst(a) === "unpaid" ? `<button class="btn sm sun" onclick="payModal(${a.id})">💳 Pay ₱${wPay}</button>` : ""}</span></div>`;
          })
          .join("") || '<p class="note">Completed gigs will appear here once you Confirm & rate a Gigler.</p>'}
      </div>`;
    }
    if (t === "c") b = calEmployer();
    if (t === "f") {
      const feeSettles = getFeeSettlements();
      const pendingAppIds = feeSettles.flatMap((x) => Array.isArray(x.appIds) ? x.appIds : []);
      const inv = computeInvoiceBillingSummary(S.apps, mg, S.user.id, FEE, { todayIso: tdy(), pendingSettlementAppIds: pendingAppIds });
      const pendingFeeSettle = inv.unpaidCount > 0 ? feeSettles.find((x) => Number(x.amount) > 0) : null;
      const settleCount = inv.lineItems.filter((li) => !li.alreadyCoveredBySettlement).length;
      b = `${inv.isPostingLocked ? `<div class="verify-banner" style="background:#FEE2E2;color:#7F1D1D;border:1.5px solid #DC2626;border-radius:14px;margin-bottom:14px"><span>⛔ <b>New Gig Posting Paused:</b> ${inv.unpaidCount} unpaid or ${inv.overdueCount} overdue worker-gig fee(s). Settle below to unlock posting.</span></div>` : ""}
      <div class="g4">
        <div class="card stat">Completed worker-gigs<b>${inv.completedWorkersCount}</b><span class="note">₱${FEE} flat per worker · ₱0 student cut</span></div>
        <div class="card stat ${inv.dueFeesPhp > 0 ? "warn" : ""}">Fees due now<b>₱${inv.dueFeesPhp}</b><span class="note">${inv.unpaidCount} unpaid${inv.overdueCount ? ` (${inv.overdueCount} overdue)` : ""}</span></div>
        <div class="card stat">Fees paid<b>₱${inv.paidFeesPhp}</b><span class="note">Worker wages: ₱${inv.studentWagesPhp.toLocaleString()}</span></div>
        <div class="card stat">Waived / Cancelled<b>${inv.waivedCount}</b><span class="note">Cancelled/no-show = ₱0 fee</span></div>
      </div>
      <div class="card cashout-hero" style="margin-top:14px">
        <div class="cashout-hero-row">
          <div>
            <span class="chip ${inv.unpaidCount > 0 ? "sun" : "v"}" style="margin:0 0 6px">${inv.unpaidCount > 0 ? "💳 Platform Fee Invoice" : "✔ Account Settled"}</span>
            <h3 style="margin:0 0 4px">${inv.unpaidCount > 0 ? `Settle ₱${settleCount * FEE} Platform Fee` : "All Platform Fees Paid"}</h3>
            <p class="note" style="margin:0">${inv.unpaidCount > 0 ? `Giglet charges a flat ₱${FEE} per completed worker-gig via GCash, Maya, QR Ph, or Digital Escrow. Cancelled or no-show shifts cost ₱0.` : "Thank you for supporting fair, zero-deduction student gigs in South Cotabato!"}</p>
            ${pendingFeeSettle && inv.unpaidCount > 0 ? `<p class="note" style="margin:6px 0 0">⏳ Latest submission: <b>${esc(pendingFeeSettle.ref)}</b> via ${esc(pendingFeeSettle.channel)} (₱${pendingFeeSettle.amount}) — awaiting Admin verification.</p>` : ""}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            ${settleCount > 0 ? `<button type="button" class="btn sm sun" onclick="openFeeSettleModal(${settleCount},${settleCount * FEE})">💳 Settle ₱${settleCount * FEE} Now</button>` : inv.unpaidCount > 0 ? `<span class="chip sun">⏳ Settlement Verifying</span>` : ""}
            <button type="button" class="btn sm alt" onclick="openFeeInvoiceModal()">🧾 View Invoice</button>
            <button type="button" class="btn sm alt" onclick="expFees()">⬇ Download CSV</button>
          </div>
        </div>
      </div>
      <div class="card" style="margin-top:16px"><h3>Itemized Fee Statement</h3><p class="note">Only completed unique worker-gigs are billed ₱${FEE}. Giglers keep 100% of their wages.</p>
        ${inv.lineItems
          .map((li) => `<div class="row"><span>${fmt(li.workDate)} · ${esc(li.gigTitle)} · ${esc(S.stu[li.studentId]?.full_name || "Gigler")}${li.assignedSchedule ? ` <span class="note">(${esc(li.assignedSchedule)} · ${li.workerHours}h)</span>` : ""}<br><span class="note">Txn: <code>${esc(li.txnId)}</code> · Worker wage: ₱${li.wagesPhp}</span></span><span>₱${li.feePhp} <span class="st ${li.billingStatus === "Paid" || li.billingStatus === "Waived" ? "Completed" : ""}">${esc(li.billingStatus)}</span></span></div>`)
          .join("") || '<p class="note">No completed worker-gigs yet.</p>'}
      </div>`;
    }
    if (t === "r") b = revTab();
    const headerCard = `<div class="cmd-hero">
      <div class="cmd-hero-id">
        <span class="av" style="width:52px;height:52px;font-size:1.3rem">${esc((myName()[0] || "E").toUpperCase())}</span>
        <div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:4px">
            <span class="chip ${vf ? "v" : "sun"}" style="margin:0">${vf ? "✔ Verified Employer" : "⏳ Pending Verification"}</span>
            ${S.p?.municipality ? `<span class="chip" style="margin:0">📍 ${esc(S.p.municipality)}</span>` : ""}
            ${rt ? `<span class="chip sun" style="margin:0">⭐ ${rt}</span>` : ""}
          </div>
          <h2 style="margin:0">${esc(myName())}</h2>
        </div>
      </div>
      <div class="cmd-hero-actions">
        <button type="button" class="btn sm sun" onclick="TB.e='p';render()">➕ Post &amp; Pin Gig</button>
        <button type="button" class="btn sm alt" onclick="openShareQrModal('','','Employers &amp; schools: print or display this QR poster at your booth or shop.')">📱 Booth QR Poster</button>
        <button type="button" class="btn sm alt" onclick="profile()">✏️ Business Profile</button>
      </div>
    </div>`;

    const vbox = vf
      ? ""
      : `<div class="card" style="box-shadow:none;margin-bottom:14px;border-color:var(--sun-deep)">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div>
              <b>🔒 Business Identity Verification Required Before Publishing Gigs</b>
              <p class="note" style="margin:4px 0 0">Upload clear proof of legitimate operation (<b>DTI Certificate, Business/Mayor's Permit, Barangay Clearance, or Valid Government ID</b>). An Admin manually verifies your business before publishing is unlocked.</p>
            </div>
            ${S.p?.verification_path ? '<span class="chip sun">⏳ Doc submitted · awaiting manual Admin review</span>' : '<span class="chip warn">📄 Upload required</span>'}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px">
            <input type="file" class="vfile" accept="image/*,.pdf" style="max-width:300px">
            <button type="button" class="btn sm sun" onclick="upV()">Upload Business Document</button>
          </div>
        </div>`;

    return `<section>${headerCard}${setupBanner()}${vbox}${tabs}${b}</section>`;
  },

  admin() {
    if (role() !== "admin") return nl("admin");
    const t = TB.a;
    const P2 = S.profs;
    const emps = P2.filter((p) => p.role === "employer");
    const stus = P2.filter((p) => p.role === "student");
    const cd = S.apps.filter((a) => a.status === "Completed");
    const owns = (e) => S.gigs.filter((g) => g.eid === e).map((g) => g.id);
    const due = (e) => cd.filter((a) => !a.fee_paid && owns(e).includes(a.gig_id)).length;
    const allDue = cd.filter((a) => !a.fee_paid).length;
    const coll = cd.length - allDue;
    const bar = (l, v, m) => `<div style="margin:6px 0"><div class="note">${esc(l)} · ${v}</div><div class="bar"><i style="width:${m ? Math.round((v / m) * 100) : 0}%"></i></div></div>`;

    const queueCnt =
      S.gigs.filter((g) => g.rs === "flagged").length +
      P2.filter((p) => p.role === "employer" && !p.verified && p.verification_path && !p.suspended).length +
      P2.filter((p) => p.role === "employer" && p.verified && (p.verify_level === "auto" || !p.verification_path)).length +
      P2.filter((p) => p.role === "student" && ageOf(p.birthdate) != null && ageOf(p.birthdate) < 18 && p.consent_status === "verified" && !(S.crs || []).some((c) => c.student_id === p.id && c.status === "approved" && hasAllConsentDocs(c))).length +
      (S.crs || []).filter((c) => ["submitted", "approved"].includes(c.status) && !c.reviewed && !c.revoked).length +
      (S.safetyAlerts || []).filter((x) => x.status === "Open").length +
      S.reps.filter((r) => r.status === "Open").length;
    const openSafetyCnt = (S.safetyAlerts || []).filter((x) => x.status === "Open").length;
    const pendingConsentsCnt = (S.crs || []).filter((c) => c.status === "submitted" && !c.revoked).length;
    const openRepsCnt = S.reps.filter((r) => r.status === "Open").length;
    const newMsgsCnt = (S.fbs || []).filter((m) => m.status === "New").length;

    const adminHero = `<div class="cmd-hero admin">
      <div class="cmd-hero-id">
        ${gigi(openSafetyCnt || queueCnt ? "wow" : "happy", "shield", 68)}
        <div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:4px">
            <span class="chip sun" style="margin:0">🛡️ Platform Moderator</span>
            <span class="chip" style="margin:0">${esc(S.user?.email || "")}</span>
          </div>
          <h2 style="margin:0">${esc(myName())} · Command Console</h2>
          <p class="note" style="margin:2px 0 0">${queueCnt ? `${queueCnt} moderation item(s) waiting · ${openSafetyCnt} open safety alert(s)` : "All moderation queues clear · Minor protection & compliance active"}</p>
        </div>
      </div>
      <div class="cmd-hero-actions">
        <button type="button" class="btn sm sun" onclick="TB.a='mprot';render()">🛡️ Minors Hub${openSafetyCnt ? ` (${openSafetyCnt})` : ""}</button>
        <button type="button" class="btn sm alt" onclick="openEmailTemplatesModal()">📧 Email Studio</button>
        <button type="button" class="btn sm alt" onclick="profile()">⚙️ Admin Profile</button>
      </div>
    </div>`;

    const tabList = [
      ["q", "Review queue", queueCnt],
      ["mprot", "🛡️ Minors Protection", openSafetyCnt],
      ["o", "Overview", 0],
      ["e", "Employers", emps.length],
      ["c", "Consents", pendingConsentsCnt],
      ["g", "Gigs", S.gigs.length],
      ["r", "Reports", openRepsCnt],
      ["s", "Giglers", stus.length],
      ["v", "Revenue", allDue],
      ["x", "Sheets & Docs", 0],
      ["m", "Messages", newMsgsCnt],
      ["n", "Announce", 0],
    ];
    const tabs = `<div class="tabs">${tabList.map(([k, n, cnt]) => `<button class="btn sm ${t === k ? "sun" : "alt"}" onclick="TB.a='${k}';render()">${n}${cnt ? ` <span class="cnt">${cnt}</span>` : ""}</button>`).join("")}</div>`;
    let b = "";
    if (t === "mprot") b = admMinorsProtection();

    if (t === "o") {
      const tw = Object.keys(MU).map((m) => [m, S.gigs.filter((g) => g.m === m).length]).filter((x) => x[1]).sort((a, c) => c[1] - a[1]);
      const ct = CATS.map((c) => [c, S.gigs.filter((g) => g.c === c).length]).filter((x) => x[1]).sort((a, c) => c[1] - a[1]);
      const fin2 = S.apps.filter((a) => ["Accepted", "Completed", "Cancelled"].includes(a.status)).length;
      const verifiedMinorIds = new Set((S.crs || []).filter((c) => c.status === "approved" && hasAllConsentDocs(c)).map((c) => c.student_id));
      const minorsList = stus.filter((s) => ageOf(s.birthdate) != null && ageOf(s.birthdate) < 18);
      const vMinorsCnt = minorsList.filter((s) => s.consent_status === "verified" && verifiedMinorIds.has(s.id)).length;
      b = `<div class="g4">
        <div class="card stat">Giglers<b>${stus.length}</b><span class="note">${minorsList.length} minors (15–17)</span></div>
        <div class="card stat">Employers<b>${emps.length}</b><span class="note">${emps.filter((e) => e.verified).length} verified</span></div>
        <div class="card stat">Gigs<b>${S.gigs.length}</b><span class="note">${S.gigs.filter((g) => g.st === "open").length} open</span></div>
        <div class="card stat">Applications<b>${S.apps.length}</b><span class="note">${cd.length} completed</span></div>
        <div class="card stat">Fees collected<b>₱${coll * FEE}</b></div>
        <div class="card stat ${allDue ? "warn" : ""}">Fees pending<b>₱${allDue * FEE}</b></div>
        <div class="card stat ${openSafetyCnt ? "warn" : ""}">Open AI alerts<b>${openSafetyCnt}</b></div>
        <div class="card stat ${openRepsCnt ? "warn" : ""}">Open reports<b>${openRepsCnt}</b></div>
      </div>
      <div class="grid">
        <div class="card"><h3>Gigs by town</h3>${tw.map((x) => bar(x[0], x[1], tw[0][1])).join("") || '<p class="note">No data yet.</p>'}</div>
        <div class="card"><h3>Gigs by category</h3>${ct.map((x) => bar(x[0], x[1], ct[0][1])).join("") || '<p class="note">No data yet.</p>'}</div>
        <div class="card">
          <h3>Platform Health &amp; Safety</h3>
          ${bar("Completion rate (%)", fin2 ? Math.round((cd.length / fin2) * 100) : 0, 100)}
          ${bar("Verified employers", emps.filter((e) => e.verified).length, Math.max(emps.length, 1))}
          ${bar("Minors w/ 3-doc consent", vMinorsCnt, Math.max(minorsList.length, 1))}
          ${bar("Platform fee settlement", coll, Math.max(cd.length, 1))}
        </div>
      </div>`;
    }
    if (t === "e") {
      b = `<div class="card">
        <div class="adm-filter-bar">
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${[["all", "All"], ["pending_doc", "Doc Pending Review"], ["verified", "Verified"], ["no_doc", "No Doc"], ["suspended", "Suspended"]].map(([k, lbl]) => `<button type="button" class="btn sm ${ADM_F.eStatus === k ? "sun" : "alt"}" onclick="setAdmFilter('eStatus','${k}')">${lbl}</button>`).join("")}
          </div>
          <input class="adm-search" placeholder="Search employer or town…" value="${esc(ADM_F.eQuery)}" oninput="setAdmSearch('eQuery',this.value,'e')">
        </div>
        <div id="adm-list-body">${admEmployersList()}</div>
      </div>`;
    }
    if (t === "c") {
      b = `<div class="card">
        <h3>👪 Guardian Consents</h3>
        <div class="adm-filter-bar">
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${[["all", "All"], ["submitted", "Pending Review"], ["incomplete", "Incomplete Docs"], ["approved", "Approved"], ["revoked", "Revoked"]].map(([k, lbl]) => `<button type="button" class="btn sm ${ADM_F.cStatus === k ? "sun" : "alt"}" onclick="setAdmFilter('cStatus','${k}')">${lbl}</button>`).join("")}
          </div>
          <input class="adm-search" placeholder="Search Gigler or guardian…" value="${esc(ADM_F.cQuery)}" oninput="setAdmSearch('cQuery',this.value,'c')">
        </div>
        <div id="adm-list-body">${admConsentsList()}</div>
      </div>`;
    }
    if (t === "g") {
      b = `<div class="card">
        <div class="adm-filter-bar">
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${[["all", "All"], ["open", "Open"], ["flagged", "Flagged"], ["featured", "Featured"], ["closed", "Closed"]].map(([k, lbl]) => `<button type="button" class="btn sm ${ADM_F.gStatus === k ? "sun" : "alt"}" onclick="setAdmFilter('gStatus','${k}')">${lbl}</button>`).join("")}
          </div>
          <input class="adm-search" placeholder="Search gig title, town, employer…" value="${esc(ADM_F.gQuery)}" oninput="setAdmSearch('gQuery',this.value,'g')">
        </div>
        <div id="adm-list-body">${admGigsList()}</div>
      </div>`;
    }
    if (t === "r") {
      b = `<div class="card"><h3>📣 Gig &amp; Chat Reports</h3>${S.reps.map((r) => `<div class="row"><span>🚩 <b>${esc(gg(r.gig_id)?.t || "Removed gig")}</b>: ${esc(r.reason)}</span><span><span class="st">${esc(r.status)}</span> ${r.status === "Open" ? `<button class="btn sm" onclick="act(sb.from('reports').update({status:'Resolved'}).eq('id',${r.id}))">Resolve</button>` : ""}</span></div>`).join("") || '<p class="note">No reports.</p>'}</div>`;
    }
    if (t === "s") {
      b = `<div class="card">
        <div class="adm-filter-bar">
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${[["all", "All"], ["minor", "Minors (15–17)"], ["missing_consent", "Missing / Mismatch Consent"], ["adult", "Adults (18+)"], ["suspended", "Suspended"]].map(([k, lbl]) => `<button type="button" class="btn sm ${ADM_F.sStatus === k ? "sun" : "alt"}" onclick="setAdmFilter('sStatus','${k}')">${lbl}</button>`).join("")}
          </div>
          <input class="adm-search" placeholder="Search Gigler or town…" value="${esc(ADM_F.sQuery)}" oninput="setAdmSearch('sQuery',this.value,'s')">
        </div>
        <div id="adm-list-body">${admStudentsList()}</div>
      </div>`;
    }
    if (t === "v") {
      const rev = computeAdminRevenueSummary(S.apps, S.gigs, emps, FEE);
      const econ = computePlatformUnitEconomics({ completedGigsMonth: rev.completedCount, feePerGig: FEE, fixedMonthlyCostPhp: 1500 });
      const pendingSettles = (S.fbs || []).filter((m) => m.status === "New").map(parseFeeSettlementNote).filter(Boolean);
      const empById = Object.fromEntries(emps.map((e) => [e.id, e]));
      b = `<div class="g4">
        <div class="card stat">Fees Collected<b>₱${rev.collectedFees}</b><span class="note">${rev.collectedCount} settled worker-gig(s)</span></div>
        <div class="card stat ${rev.pendingFees ? "warn" : ""}">Fees Pending<b>₱${rev.pendingFees}</b><span class="note">${rev.pendingCount} unpaid worker-gig(s) · ${rev.collectionRate}% rate</span></div>
        <div class="card stat">Subscriptions<b>₱0 (Free)</b><span class="note">Theme Studio &amp; Insights are free for all</span></div>
        <div class="card stat ${pendingSettles.length ? "warn" : ""}">Pending Fee Claims<b>${pendingSettles.length}</b><span class="note">Awaiting admin review</span></div>
      </div>
      <div class="card" style="margin-top:14px">
        <h3 style="margin:0 0 6px">📈 Sustainability &amp; Break-Even Guardrail</h3>
        <p class="note" style="margin:0 0 10px">Zero subscriptions and zero student wage cuts. Direct P2P student wages avoid escrow gateway cuts. Break-even at paid server scale (₱${econ.fixedCost.toLocaleString()}/mo) is <b>${econ.breakEvenGigs} completed worker-gigs/month</b> at ₱${FEE} flat employer fee.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <span class="chip sun">Gross Gig Fees: ₱${rev.totalFees}</span>
          <span class="chip">GMV Paid to Giglers: ₱${rev.totalGmv}</span>
          <span class="chip ${rev.collectedFees >= econ.fixedCost ? "v" : "sun"}">${rev.collectedFees >= econ.fixedCost ? "✔ Above Paid-Tier Break-Even" : `${Math.max(0, econ.breakEvenGigs - rev.collectedCount)} paid worker-gigs to break-even`}</span>
        </div>
      </div>
      ${
        pendingSettles.length
          ? `<div class="card admin-settle-card" style="margin-top:14px">
              <h3>🧾 Employer Fee Settlements Awaiting Confirmation (${pendingSettles.length})</h3>
              <p class="note">Employers submitted payment references below. Verify and click <b>Confirm &amp; Collect</b> to record Admin Revenue immediately.</p>
              ${pendingSettles
                .map((s) => {
                  const matchedEmp = empById[s.empId] || emps.find((e) => (e.business_name || e.full_name || "").toLowerCase() === String(s.name || "").toLowerCase());
                  const targetEmpId = matchedEmp?.id || s.empId;
                  const liveDue = targetEmpId ? due(targetEmpId) : s.gigsCount;
                  const collectAmt = (liveDue || s.gigsCount || 1) * FEE;
                  return `<div class="row">
                    <span>
                      <b>${esc(matchedEmp?.business_name || s.name)}</b> · <span class="chip sun">${esc(s.channel)}</span>
                      ${s.ref ? `<code>${esc(s.ref)}</code>` : ""}
                      <br><span class="note">Submitted ₱${s.amount || collectAmt} for ${s.gigsCount || liveDue} worker-gig(s)${s.note ? " · " + esc(s.note) : ""}${s.createdAt ? " · " + new Date(s.createdAt).toLocaleString("en-PH") : ""}</span>
                    </span>
                    <span style="display:flex;gap:6px;flex-wrap:wrap">
                      ${targetEmpId && liveDue > 0 ? `<button type="button" class="btn sm sun" onclick="confirmFeeSettlement(${s.id},'${escJsAttr(targetEmpId)}',${liveDue})">✔ Confirm &amp; Collect ₱${liveDue * FEE}</button>` : `<button type="button" class="btn sm sun" onclick="act(sb.from('feedback').update({status:'Done'}).eq('id',${s.id}),'Settlement verified.')">✔ Mark Verified</button>`}
                      <button type="button" class="btn sm alt" onclick="act(sb.from('feedback').update({status:'Done'}).eq('id',${s.id}),'Claim dismissed.')">Dismiss</button>
                    </span>
                  </div>`;
                })
                .join("")}
            </div>`
          : ""
      }
      <div class="card" style="margin-top:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px">
          <h3 style="margin:0">🏢 Revenue Breakdown by Employer (₱${FEE}/completed gig)</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn sm sun" onclick="expAdminRevenue()">⬇ Export Revenue CSV</button>
            <button type="button" class="btn sm alt" onclick="docReport()">⬇ Word Summary</button>
          </div>
        </div>
        ${rev.perEmployer
          .map(
            (r) => `<div class="row">
              <span><b>${esc(r.name)}</b>${r.municipality ? ` · ${esc(r.municipality)}` : ""}<br><span class="note">${r.completedCount} completed gig(s) · Student pay GMV: ₱${r.gmv} · Paid: <b>₱${r.feesPaid}</b> · Pending: <b>₱${r.feesPending}</b></span></span>
              <span><b>₱${r.feesPending}</b> ${r.unpaidCount ? `<button class="btn sm sun" onclick="admMarkPaid('${r.empId}',${r.unpaidCount})">Mark ₱${r.feesPending} paid</button>` : '<span class="chip v">✔ Settled</span>'}</span>
            </div>`
          )
          .join("") || '<p class="note">No employers yet.</p>'}
      </div>`;
    }
    if (t === "q") b = admQueue();
    if (t === "x") b = admExport();
    if (t === "m") b = admMsgs();
    if (t === "n") b = admAnn();

    return `<section>${adminHero}${tabs}${b}</section>`;
  },

  faq() {
    const fx = T().faq;
    return `<section><h2>${esc(fx.title)}</h2>
      <input id="fqs" placeholder="${esc(fx.searchPh)}" aria-label="${esc(fx.searchPh)}" oninput="faqF(this.value)">
      ${Object.keys(FG).map((g) => `<div class="fg"><h3 style="margin-top:18px">${FG[g]}</h3>${FAQ.filter((f) => f[0] === g).map((f) => `<details><summary>${f[1]}</summary><p>${f[2]}</p></details>`).join("")}</div>`).join("")}
      ${schoolRegistrarComplianceCard()}
      <div class="card" style="margin-top:18px"><b>${esc(fx.stillNeed)}</b> <button class="btn sm sun" onclick="go('contact')">${esc(fx.contactBtn)}</button></div>
    </section>`;
  },

  safety() {
    const sx = T().safety;
    return page(
      sx.title,
      gigi("happy", "shield", 90),
      `<p class="note" style="font-size:1rem;margin:4px 0 12px">${esc(sx.sub)}</p>
      <div class="warnbox" style="margin-top:14px">
        <b>⚖️ Legal &amp; Scope Disclosure:</b> Giglet's safeguards (Admin ID checks, 3-doc parent consent, Class Hours Guard, curfew limits, AI chat screening, and Codes of Conduct) <b>supplement — and never replace — Philippine laws</b> (${lawLink("9231", "RA 9231")}, ${lawLink("10173", "RA 10173")}, ${lawLink("11930", "RA 11930")}, DOLE DO 149-16, and Region XII Wage Orders) or parent, school, and employer supervision.
      </div>
      <div class="card notice-accent-danger" style="margin-top:14px">
        <h2 style="margin-top:0">🚨 Strict Rule for Minors (Ages 15–17): No Isolated 1-on-1 Private Meetups</h2>
        <p>Minors aged 15–17 may <b>never</b> meet an employer alone in a locked room, hotel, private bedroom, or isolated location. Home tutoring is permitted only when a <b>parent or guardian is physically present</b>, and exact residential street addresses remain hidden behind a masked town zone until an application is accepted.</p>
        <ul>
          <li><b>How Guardian Notification &amp; Revocation Work:</b> Guardians submit a Gov ID, live photo, and e-signature via a private unique token link, gain live visibility into approved shifts in the <a href="/parents" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();go('parents');}">Guardian Portal</a>, and can revoke consent in 1 tap (immediately blocking future applications).</li>
          <li><b>How Location Sharing Works:</b> Physical gigs verify coordinates on the South Cotabato map; private residences stay masked publicly; accepted workers get a 1-tap <i>Arrived Safely</i> SMS/share card for their emergency contact.</li>
          <li><b>Emergency &amp; Panic Escalation:</b> In immediate physical danger, call <b>911</b> or local barangay/PNP first, then submit an urgent report via Dashboard or <a href="/contact" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();go('contact');}">Support</a>.</li>
        </ul>
      </div>
      <div class="g4" style="margin-top:18px">
        <div class="card"><span class="ibox p">${ic("shield")}</span><h3>${esc(sx.ageTitle)}</h3><p class="note">${esc(sx.ageDesc)}</p></div>
        <div class="card"><span class="ibox t">${ic("users")}</span><h3>${esc(sx.vetTitle)}</h3><p class="note">${esc(sx.vetDesc)}</p></div>
        <div class="card"><span class="ibox g">${ic("lock")}</span><h3>${esc(sx.chatTitle)}</h3><p class="note">${esc(sx.chatDesc)}</p></div>
      </div>
      <div class="g4" style="margin-top:18px">
        ${[
          ["For Student & Adult Workers", ["Apply only to Admin-checked ✔ Verified employers.", "Never pay a placement, registration, or kit fee (₱0 worker cut).", "Set your Class Hours Guard: declares your school hours & blocks/warns on overlapping shifts.", "Ask the employer for your single-day, rate-limited 4-digit check-in PIN at the venue—never share PINs early.", "If an employer refuses to confirm a completed shift or skips payment, tap ⚖️ Dispute immediately."]],
          ["What Human Moderators Verify", ["<b>Employers:</b> Human Admins manually review uploaded DTI Certificate, Business/Mayor's Permit, Barangay Clearance, or Gov ID before enabling gig publishing.", "<b>Minors (15–17):</b> Human Admins manually compare Guardian Valid ID + live guardian selfie + digital signature + Student School ID.", "<b>Class Hours Guard:</b> Database triggers & UI block shifts outside 6:00 AM–8:00 PM or over 8h/day for minors, and flag overlaps with declared school hours."]],
          ["Wage Floor & Private Storage", [`Minimum rate is ₱${MIN_RATE}/hr (benchmarked against Region XII daily wage rates); statutory wage orders always apply.`, "IDs and guardian documents sit in a <b>private bucket (not public URLs)</b>, viewed only by authorized users/Admins via 120-second signed URLs.", "Both worker & employer record payout references inside Giglet; disputes escalate to Admins within 24 hours."]],
        ]
          .map(([h, l], k) => `<div class="card"><span class="ibox ${ICOL[k + 1]}">${ic(["user", "users", "store"][k])}</span><h3>${h}</h3><ul>${l.map((x) => `<li>${x}</li>`).join("")}</ul></div>`)
          .join("")}
      </div>
      ${schoolRegistrarComplianceCard()}
      <div class="card" style="margin-top:18px">
        <h2>Trust Scores, AI Limitations &amp; Data Protection</h2>
        <ul>
          <li><b>Trust Score Criteria:</b> Scored 0–100 from verified completed gigs, multi-criteria ratings (Quality, Punctuality, Attitude), and attendance reliability. Newcomers start neutral with no penalty; scores reflect platform activity only.</li>
          <li><b>Gigi AI Assistant Boundaries:</b> Ask Gigi cannot invent gigs, verify accounts, grant refunds, give legal advice, or alter accounts. Prompt-injection attempts are blocked and AI answers are rate-limited.</li>
          <li><b>RA 10173 Privacy &amp; DPO:</b> Guardian docs &amp; IDs expire from active use upon consent revocation or deletion request (within 30 days) and breaches are reported within 72 hours. Contact Data Protection Officer: <a href="mailto:dpo@giglet.site">dpo@giglet.site</a>.</li>
        </ul>
        <p style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn sun" onclick="go('parents')">${esc(sx.openParents)}</button>
          <button type="button" class="btn alt" onclick="go('terms')">${esc(sx.viewTerms)}</button>
          <button type="button" class="btn alt" onclick="go('privacy')">${esc(sx.viewPrivacy)}</button>
          <button type="button" class="btn alt" onclick="go('contact')">Report a concern</button>
          <button type="button" class="btn alt" onclick="openCodesOfConduct()">📜 Read Codes of Conduct</button>
        </p>
      </div>`
    );
  },

  parents() {
    const px = T().parents;
    const cm = T().common;
    const urlTok = new URLSearchParams(location.search).get("token") || "";
    const curTok = GUARDIAN_PORTAL_DATA?.token || urlTok || "";
    const d = GUARDIAN_PORTAL_DATA;
    const isRevoked = !!(d && (d.revoked || d.consent_status === "revoked"));
    const isVerified = !!(d && !isRevoked && d.consent_status === "verified");
    const shifts = Array.isArray(d?.shifts) ? d.shifts : [];
    const portalResultHtml = d
      ? `<div class="${isRevoked ? "portal-revoked-box" : "portal-status-card"}" style="margin-top:14px">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap">
            <div>
              <span class="chip ${isRevoked ? "warn" : isVerified ? "v" : "sun"}" style="margin:0 0 6px">${esc(px.statusLabel)}: ${esc(isRevoked ? "Revoked" : d.consent_status || d.request_status || "Pending")}</span>
              <h3 style="margin:2px 0">${esc(px.studentLabel)}: ${esc(d.student_name || "Minor Gigler")}</h3>
              <p class="note" style="margin:2px 0">${esc(d.student_town || "South Cotabato")}${d.student_school ? " · " + esc(d.student_school) : ""}</p>
              <p class="note" style="margin:4px 0 0"><b>${esc(px.guardianLabel)}:</b> ${esc(d.guardian_name || "—")}${d.masked_phone || d.maskedGuardianPhone ? ` (${esc(d.masked_phone || d.maskedGuardianPhone)})` : ""}${d.submitted_at ? ` · Submitted ${esc(dstr(d.submitted_at))}` : ""}</p>
            </div>
            ${!isRevoked ? `<button type="button" class="btn sm bad" onclick="revokeGuardianPortal('${escJsAttr(d.token)}')">🛡️ ${esc(px.revokeBtn)}</button>` : ""}
          </div>
          <h4 style="margin:14px 0 6px">${esc(px.shiftsTitle)} (${shifts.length})</h4>
          ${
            shifts.length
              ? `<div class="tw"><table class="cmp">
                  <tr><th>Gig</th><th>Employer</th><th>Date &amp; Hours</th><th>Status</th></tr>
                  ${shifts.map((sh) => `<tr>
                    <td><b>${esc(sh.title || "Gig")}</b><br><span class="note">${esc(sh.mode === "online" ? "Online" : sh.municipality || "South Cotabato")}</span></td>
                    <td>${esc(sh.employer_name || "Employer")}</td>
                    <td>${esc(fmt(sh.work_date) || sh.work_date || "")} · ${esc(sh.hours_text || "")}</td>
                    <td><span class="st ${esc(sh.status || "")}">${esc(sh.no_show ? "Absent" : sh.checked_in ? `${sh.status} · In` : sh.status || "—")}</span></td>
                  </tr>`).join("")}
                </table></div>`
              : `<p class="note" style="margin:6px 0 0">${esc(px.noShifts)}</p>`
          }
        </div>`
      : "";

    return page(
      px.title,
      gigi("happy", "", 90),
      `<p class="note" style="font-size:1rem;margin:4px 0 12px">${esc(px.sub)}</p>
      <div class="card" style="margin-top:14px">
        <h2 style="margin-top:0">🔎 ${esc(px.tokenLabel)}</h2>
        <form onsubmit="lookupGuardianPortal(event)">
          <label for="guardian-portal-tok">${esc(px.tokenLabel)}</label>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <input id="guardian-portal-tok" name="token" value="${esc(curTok)}" required minlength="12" maxlength="64" placeholder="${esc(px.tokenPh)}" style="flex:1;min-width:220px;margin:0">
            <button type="submit" class="btn sun" ${GUARDIAN_PORTAL_BUSY ? "disabled" : ""}>${GUARDIAN_PORTAL_BUSY ? esc(cm.loading) : esc(px.lookupBtn)}</button>
          </div>
        </form>
        ${portalResultHtml}
      </div>
      <div class="card" style="margin-top:18px"><h2>${esc(px.stepsTitle)}</h2>
        <div class="g4">
          ${[
            [px.step1T, px.step1D],
            [px.step2T, px.step2D],
            [px.step3T, px.step3D],
            [px.step4T, px.step4D],
          ]
            .map(([a, b], k) => `<div class="card step"><span class="n">${k + 1}</span><h3>${esc(a)}</h3><p class="note">${esc(b)}</p></div>`)
            .join("")}
        </div>
      </div>
      ${schoolRegistrarComplianceCard()}
      <div class="card" style="margin-top:18px"><h2>${esc(px.rulesTitle)}</h2><ul><li><b>No 1-on-1 private meetups:</b> minors (15–17) may never meet adults alone in isolated/private rooms; home tutoring requires a parent/guardian present.</li><li>Light, non-hazardous daytime physical or safe online gigs — strictly outside declared school class hours (6:00 AM – 8:00 PM, max 8 hrs/day).</li><li>Guardian documents stay in a private encrypted bucket with short-lived (120s) Admin-only signed URLs under ${lawLink("10173", "RA 10173")}.</li><li>All wages go 100% directly to your child (₱0 worker deduction).</li></ul><p class="note">${esc(px.helpPrompt)}</p><p style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn sun" onclick="go('contact')">${esc(px.helpBtn)}</button><button type="button" class="btn alt" onclick="go('privacy')">${esc(T().safety.viewPrivacy)}</button></p></div>`
    );
  },

  hire() {
    const hx = T().hire;
    return page(
      hx.title,
      gigi("happy", "hat", 90),
      `<p class="note" style="font-size:1rem;margin:4px 0 12px">${esc(hx.sub)}</p>
      <div class="g4" style="margin-top:18px">
        ${[
          [hx.c1T, hx.c1D],
          [hx.c2T, hx.c2D],
          [hx.c3T, hx.c3D],
          [hx.c4T, `Flat ₱${FEE} service fee per completed worker-gig (e.g. 2 workers = ₱${FEE * 2}). ₱0 if cancelled/no-show.`],
        ]
          .map(([a, b], k) => `<div class="card"><span class="ibox ${ICOL[k]}">${ic(["shield", "users", "clock", "wallet"][k])}</span><h3>${esc(a)}</h3><p class="note">${esc(b)}</p></div>`)
          .join("")}
      </div>
      <div class="card" style="margin-top:18px"><h2>${esc(hx.stepsTitle)}</h2><ol><li>Sign up as an employer, verify your email &amp; phone, and upload proof of business operation for human Admin review.</li><li>Publish clear shifts (exact location, duties, requirements, start/end time, ₱${MIN_RATE}+/hr, workers needed, deadline, and affordability confirmation).</li><li>Review applicants, share the 4-digit check-in PIN only when the worker arrives at the venue, and confirm completion promptly.</li><li>Pay each worker 100% directly via GCash, Maya, MariBank, or Cash (or lock wages in Digital Escrow first), then settle the flat ₱${FEE} fee per completed worker-gig.</li></ol><p style="display:flex;gap:8px;flex-wrap:wrap">${S.user ? `<button type="button" class="btn sun" onclick="go('${dash()}')">${esc(hx.ctaPost)}</button>` : `<button type="button" class="btn sun" onclick="go('signup')">${esc(hx.ctaSignup)}</button>`} <button type="button" class="btn alt" onclick="go('fees')">${esc(hx.ctaFees)}</button></p></div>`
    );
  },

  contact() {
    const cx = T().contact;
    const topicOpts = Array.isArray(cx.topics) && cx.topics.length ? cx.topics : ["Question", "Report a concern", "Revoke parent consent", "Feedback or idea", "Delete my data"];
    return page(
      cx.title,
      gigi("wow", "", 90),
      `<p class="note" style="font-size:1rem;margin:4px 0 12px">${esc(cx.sub)}</p>
      <div class="g4" style="margin-top:18px">
        <div class="card"><h3>${esc(cx.opTitle)}</h3><p class="note"><b>Giglet Philippines</b><br>Koronadal City, South Cotabato, Philippines<br>General Support: <a href="mailto:support@giglet.site">support@giglet.site</a><br>Safety urgent SLA: &lt;2 hours · Standard: 24–48h</p></div>
        <div class="card"><h3>${esc(cx.dpoTitle)}</h3><p class="note">For privacy requests, minor consent revocation, or data deletion:<br><b>Data Protection Officer</b><br><a href="mailto:dpo@giglet.site">dpo@giglet.site</a> · <a href="/privacy" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();go('privacy');}">${esc(T().safety.viewPrivacy)}</a></p></div>
      </div>
      <div class="card" style="margin-top:18px;max-width:640px">
        <h2>${esc(cx.formTitle)}</h2>
        <form onsubmit="sendFB(event)">
          <label>${esc(cx.nameLabel)}</label><input name="name" required maxlength="120" value="${esc(S.p?.full_name || "")}">
          <label>${esc(cx.emailLabel)}</label><input type="email" name="email" required maxlength="200" value="${esc(S.user?.email || "")}">
          <label>${esc(cx.topicLabel)}</label><select name="topic">${topicOpts.map((op) => `<option>${esc(op)}</option>`).join("")}</select>
          <label>${esc(cx.msgLabel)}</label><textarea name="message" required minlength="5" maxlength="2000"></textarea>
          <input name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">
          <p><button type="submit" class="btn sun">${esc(cx.sendBtn)}</button></p>
        </form>
        <p class="note"><b>${esc(cx.emergencyNote)}</b></p>
      </div>`
    );
  },

  terms() {
    const tx = T().terms;
    return page(
      tx.title,
      gigi("happy", "shield", 90),
      `<p class="note" style="font-size:1rem;margin:4px 0 12px">${esc(tx.sub)}</p>
      <div class="card" style="margin-top:18px">
        <h2>${esc(tx.cardTitle)}</h2>
        <p class="note">${esc(tx.effective)}</p>
        <ul>
          <li><b>1. Eligibility &amp; Age Rules:</b> Users under 15 are strictly prohibited under ${lawLink("9231", "RA 9231")}. Users aged 15–17 require Admin-verified 3-document guardian consent and are restricted to non-hazardous, daytime shifts (6:00 AM–8:00 PM, max 8 hours/day) outside declared school hours.</li>
          <li><b>2. Ban on Isolated 1-on-1 Meetups:</b> Minors aged 15–17 may never meet adults alone in private rooms, hotels, or isolated locations. Home tutoring requires a parent/guardian present.</li>
          <li><b>3. Direct Wages &amp; Platform Fees:</b> Workers pay ₱0 to Giglet and keep 100% of wages (minimum ₱${MIN_RATE}/hr floor, benchmarked against Region XII daily rates; applicable DOLE/RTWPB wage orders always govern). Employers pay ₱${FEE} only per completed worker-gig and cover any third-party e-wallet transfer fee so workers receive full agreed wages.</li>
          <li><b>4. Attendance, Check-In PIN &amp; Disputes:</b> Workers must obtain the single-shift 4-digit PIN directly from the employer on site. Employers must confirm completed attendance and record payout reference proof promptly; overdue unconfirmed shifts block new gig postings and disputes escalate to Moderation within 24 hours.</li>
          <li><b>5. Moderation &amp; Termination:</b> Requesting upfront fees from applicants, falsifying IDs/permits, bypassing safety rules, or harassment leads to account suspension (appealable via Dashboard or <a href="mailto:support@giglet.site">support@giglet.site</a>).</li>
        </ul>
      </div>`
    );
  },

  privacy() {
    const prx = T().privacy;
    return page(
      prx.title,
      gigi("happy", "shield", 90),
      `<p class="note" style="font-size:1rem;margin:4px 0 12px">${esc(prx.sub)}</p>
      <div class="card" style="margin-top:18px">
        <h2>${esc(prx.cardTitle)} (${lawLink("10173", "Republic Act No. 10173")})</h2>
        <p class="note"><b>Data Protection Officer (DPO):</b> <a href="mailto:dpo@giglet.site">dpo@giglet.site</a> · Koronadal City, South Cotabato, Philippines</p>
        <ul>
          <li><b>Personal Data Collected:</b> Name, email, mobile number, birthdate, school, municipality, emergency contact, in-app gig chats/attendance timestamps, and—for verification—Student/Gov IDs, employer permits, and 3-document guardian consent files (Gov ID, live photo, e-signature).</li>
          <li><b>Storage &amp; Access Controls:</b> Verification IDs and guardian documents are stored in a <b>private non-public storage bucket</b> (<code>consent-docs</code>) and accessed only by authorized owners and Admins through short-lived (120-second) signed URLs under PostgreSQL Row-Level Security (RLS).</li>
          <li><b>Data Retention Schedule:</b> Active account records are retained while your account is open. Upon consent revocation or account deletion request, identity/guardian documents and personal profiles are purged within <b>30 days</b> (except minimal financial/tax invoice references required by Philippine accounting regulations, retained up to 5 years with PII minimized). Inactive unconfirmed signups are pruned periodically.</li>
          <li><b>Breach Notification SLA:</b> Any confirmed personal data breach is reported to affected users and the National Privacy Commission (NPC) within <b>72 hours</b>.</li>
          <li><b>Your Data Subject Rights:</b> You may access, correct, export, revoke guardian consent, or request permanent deletion anytime via Dashboard, <a href="/contact" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();go('contact');}">Support</a>, or <a href="mailto:dpo@giglet.site">dpo@giglet.site</a>.</li>
        </ul>
        <p style="display:flex;gap:8px;flex-wrap:wrap">${S.user ? `<button type="button" class="btn sm bad" onclick="requestAccountDeletion()">${esc(prx.deleteBtn)}</button>` : ""}<button type="button" class="btn sm alt" onclick="go('contact')">${esc(prx.dpoBtn)}</button></p>
      </div>`
    );
  },

  play() {
    LEARN_TAB = "game";
    return views.learn();
  },

  learn() {
    const certs = getCerts();
    const tips = getTips();
    const gameStats = getGameStats();
    const courseXp = certs.length * 50;
    const maxXp = COURSES.length * 50;
    const rw = computePondRewards(gameStats);
    const totalXp = courseXp + (gameStats.xp || 0) + rw.bonusXp;
    const pct = maxXp ? Math.min(100, Math.round((courseXp / maxXp) * 100)) : 0;
    const backDest = S.user ? dash() : "home";
    const backLabel = S.user ? "← Return to Dashboard" : "← Return Home";
    return `<section>
      <div class="learn-topbar">
        <button type="button" class="btn sm alt" onclick="go('${backDest}')">${backLabel}</button>
        ${LEARN_TAB !== "courses" ? `<button type="button" class="btn sm alt" onclick="setLearnTab('courses')">🎓 Back to Courses</button>` : ""}
      </div>
      <div class="card" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
        ${gigi("happy", rw.equippedHat || "cap", 84)}
        <div style="flex:1;min-width:220px">
          <span class="chip sun">🎓 Micro-Certificates, Pond Hop & Tips</span>
          <h1 style="font-size:2.1rem;margin:4px 0">Giglet Learning Corner</h1>
          <p class="note" style="margin:0">Take 3-minute mini-lessons or play <b>Pond Hop: Shift Rush</b> to stack <b>Passport XP</b>, unlock <b>Gigi Hats</b>, and earn your <b>🛡️ Scam-Spotter</b> badge.</p>
          <div class="xp-strip">
            <div class="xp-head"><span>⚡ ${totalXp} Total XP (${courseXp} Learn + ${rw.stats.xp + rw.bonusXp} Pond Hop · 🪙 ${rw.stats.coins} coins)</span><span>${certs.length}/${COURSES.length} certs · ${rw.unlocked.length}/${POND_REWARDS.length} rewards</span></div>
            <div class="xp-bar"><i class="xp-fill" style="width:${Math.max(4, pct)}%"></i></div>
          </div>
          <div class="learn-seg" role="tablist" aria-label="Learning Corner views">
            <button type="button" role="tab" aria-selected="${LEARN_TAB === "courses"}" class="${LEARN_TAB === "courses" ? "on" : ""}" onclick="setLearnTab('courses')">🎓 Courses (${COURSES.length})</button>
            <button type="button" role="tab" aria-selected="${LEARN_TAB === "game"}" class="${LEARN_TAB === "game" ? "on" : ""}" onclick="setLearnTab('game')">🐸 Pond Hop Game</button>
            <button type="button" role="tab" aria-selected="${LEARN_TAB === "tips"}" class="${LEARN_TAB === "tips" ? "on" : ""}" onclick="setLearnTab('tips')">💬 Gigler Tips (${tips.length})</button>
          </div>
        </div>
      </div>

      ${
        LEARN_TAB === "game"
          ? `<div id="pond-game-root"></div>`
          : LEARN_TAB === "tips"
            ? `<div class="card" style="margin-top:18px">
                <h3>💬 South Cotabato Gigler Tips & Stories</h3>
                <p class="note">Real, practical advice shared by local Giglers to help everyone succeed safely.</p>
                <div class="grid" style="margin-top:12px">
                  ${tips.map((t) => `<div class="card" style="box-shadow:none;background:var(--pale)"><span class="chip sun">${esc(t.tag)}</span><p style="margin:6px 0">${esc(t.body)}</p><div class="note"><b>${esc(t.author)}</b> · ${esc(t.date)}</div></div>`).join("")}
                </div>
                <form onsubmit="postTip(event)" style="margin-top:16px">
                  <h4>Share a quick tip for fellow Giglers</h4>
                  <div class="filter-grid" style="margin-bottom:8px">
                    <input name="author" placeholder="Your name & town (e.g. Carlo · Tupi)" maxlength="60" value="${S.p ? esc(`${myName().split(" ")[0]} · ${S.p.municipality || "South Cotabato"}`) : ""}" required>
                    <select name="tag"><option>Booth Gig</option><option>First Gig</option><option>Safety</option><option>Study & Balance</option><option>Customer Care</option></select>
                  </div>
                  <textarea name="body" maxlength="240" required placeholder="What helped you do great on a one-day gig?"></textarea>
                  <p><button class="btn sm sun">Post tip</button></p>
                </form>
              </div>`
            : `<div class="grid" style="margin-top:18px">
                ${COURSES.map((c) => {
                  const done = certs.includes(c.id);
                  return `<div class="card interactive-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                      <span class="chip">${c.icon} ${c.mins} min</span>
                      ${done ? `<span class="cert-badge">✔ ${esc(c.badge)}</span>` : '<span class="chip">+50 XP ready</span>'}
                    </div>
                    <h3 style="margin-top:8px">${esc(c.title)}</h3>
                    <p class="note">${esc(c.summary)}</p>
                    <ul style="padding-left:18px;font-size:0.9rem;margin:10px 0">${c.lessons.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
                    <details>
                      <summary>${done ? "Retake quick check" : "Take 2-question quiz → Earn badge"}</summary>
                      <form onsubmit="subQuiz(event,'${c.id}')">
                        ${c.quiz.map((q, qi) => `<p style="font-weight:700;font-size:0.88rem;margin:10px 0 4px">${qi + 1}. ${esc(q.q)}</p>${q.opts.map((o, oi) => `<label class="quiz-opt" data-q="${qi}"><input type="radio" name="q${qi}" value="${oi}" required> <span>${esc(o)}</span></label>`).join("")}`).join("")}
                        <p><button class="btn sm sun">${done ? "Check answers" : "Unlock badge (+50 XP)"}</button></p>
                      </form>
                    </details>
                  </div>`;
                }).join("")}
              </div>

              <div class="card" style="margin-top:20px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
                <div>
                  <h3 style="margin:0 0 4px">🐸 Need a study break? Play Pond Hop: Shift Rush!</h3>
                  <p class="note" style="margin:0">Catch pay coins & water lilies, dodge storm hazards, and earn bonus XP saved to your account.</p>
                </div>
                <button type="button" class="btn sun" onclick="setLearnTab('game')">Play Now →</button>
              </div>`
      }
    </section>`;
  },
};

function schoolRegistrarComplianceCard() {
  return `<div class="card school-gov-card">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
      <div>
        <span class="chip v" style="margin:0 0 6px">🏫 School, Principal, Registrar &amp; Gov Governance</span>
        <h3 style="margin:0 0 4px">How Giglet Coordinates With Schools &amp; Protects Student Class Hours</h3>
        <p class="note" style="margin:0">Built for South Cotabato schools, Principals, Registrars, Parents, and DOLE DO 149-16 / RA 9231 compliance — guaranteeing zero truancy and zero child labor.</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn sm sun" onclick="openSchoolCompliancePacket()">📜 Printable School &amp; Registrar Packet</button>
        ${role() === "student" ? `<button type="button" class="btn sm alt" onclick="TB.s='safety';go('student');render()">📚 Set Class Hours Guard</button>` : ""}
      </div>
    </div>
    <div class="g4" style="margin-top:14px">
      <div class="card" style="box-shadow:none">
        <b>1. Zero Class-Time Conflicts</b>
        <p class="note" style="margin:4px 0 0">Students declare school hours (e.g., 7:30 AM – 3:30 PM). Giglet flags/blocks overlapping shifts so youth work strictly <b>before/after class, on vacant days, or weekends</b>.</p>
      </div>
      <div class="card" style="box-shadow:none">
        <b>2. Registrar &amp; School ID Check</b>
        <p class="note" style="margin:4px 0 0">School ID / Certificate of Enrollment (COE) upload cross-checks age &amp; school enrollment. Printable Registrar Clearance verifies the student is in good academic standing.</p>
      </div>
      <div class="card" style="box-shadow:none">
        <b>3. Government Labor &amp; Anti-Abuse Laws</b>
        <p class="note" style="margin:4px 0 0">Enforces <b>DOLE DO 149-16</b> &amp; <b>RA 9231</b> (under-15 blocked; 15–17 limited to safe 6 AM–8 PM light physical &amp; online gigs), <b>RA 11930</b> AI chat monitor, <b>RA 10173</b> privacy, and <b>₱65+/hr</b> Region XII wage floor.</p>
      </div>
      <div class="card" style="box-shadow:none">
        <b>4. Principal &amp; Guardian Visibility</b>
        <p class="note" style="margin:4px 0 0">Parents submit 3 verification documents (ID, selfie, signature) and can revoke consent any time; principals/guidance offices receive verifiable attendance &amp; check-in audit trails.</p>
      </div>
    </div>
  </div>`;
}

function openSchoolCompliancePacket() {
  const stuName = S.p?.role === "student" ? myName() : "______________________________";
  const school = S.p?.school || "__________________________________________";
  const sched = S.p?.role === "student" ? getClassSchedule() : DEFAULT_CLASS_SCHEDULE;
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const schedTxt = sched.enabled
    ? `${(sched.days || []).map((d) => dayNames[d]).join(", ") || "Mon–Fri"} · ${formatClockLabel(sched.start)} – ${formatClockLabel(sched.end)}`
    : "Mon–Fri · 7:30 AM – 3:30 PM (Default DepEd / CHED Class Hours)";
  const docId = `GIG-SCH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  document.body.classList.add("printing-packet");
  modal(`<div class="resume-toolbar">
      <div><b>📜 Official School, Registrar &amp; Gov Compliance Packet</b><br><span class="note">Print or Save PDF for Principal, School Registrar, Parent, or DOLE compliance review.</span></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn sm sun" onclick="printCompliancePacket()">🖨️ Print / Save Official PDF</button>
        <button type="button" class="btn sm alt" onclick="closeM()">Close</button>
      </div>
    </div>
    <div class="packet-sheet">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;border-bottom:2px solid #1E4427;padding-bottom:12px;margin-bottom:14px">
        <div style="display:flex;align-items:center;gap:10px">
          <img src="/assets/gigi-logo.png?v=37" alt="Giglet" width="44" height="44" style="border-radius:12px">
          <div>
            <h2 style="margin:0">Giglet Student Employment &amp; School Coordination Certificate</h2>
            <p class="note" style="margin:2px 0 0">South Cotabato Micro-Employment Platform · DOLE DO 149-16 · RA 9231 · RA 11930 · RA 10173</p>
          </div>
        </div>
        <div style="text-align:right;font-size:.82rem">
          <b>Doc Ref:</b> ${esc(docId)}<br>
          <b>Date Issued:</b> ${new Date().toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" })}
        </div>
      </div>

      <div class="g4" style="margin-bottom:14px">
        <div class="card" style="box-shadow:none"><b>Student Name</b><div class="note">${esc(stuName)}</div></div>
        <div class="card" style="box-shadow:none"><b>School / Institution</b><div class="note">${esc(school)}</div></div>
        <div class="card" style="box-shadow:none"><b>Protected Class Hours</b><div class="note">${esc(schedTxt)}</div></div>
        <div class="card" style="box-shadow:none"><b>Permitted Work Window</b><div class="note">Strictly before/after class, vacant periods, or weekends (6 AM – 8 PM for 15–17)</div></div>
      </div>

      <h3 style="margin:10px 0 6px">I. Statutory &amp; Government Compliance Guarantees</h3>
      <ul style="font-size:.88rem;line-height:1.55;margin:0 0 12px;padding-left:20px">
        <li><b>DOLE Department Order No. 149-16 &amp; RA 9231 (Zero Child Labor):</b> Hard birthdate enforcement blocks anyone under age 15; minors aged 15–17 are limited to light, non-hazardous daytime physical or safe online shifts (strictly 6:00 AM – 8:00 PM curfew, max 8 hours/day) with verified 3-document guardian consent.</li>
        <li><b>RA 11930 (Anti-OSAEC / Safe Workspace):</b> Real-time AI Safety Monitor screens all employer chats and listings for upfront fees, night work, private photo requests, or off-platform coercion.</li>
        <li><b>RA 10173 (Data Privacy Act):</b> School IDs, COE, and Guardian Valid IDs are accessible only to verified moderators. Private home-tutoring addresses stay masked until application acceptance.</li>
        <li><b>Region XII (SOCCSKSARGEN) Minimum Wage Alignment:</b> Platform rate floor is locked at <b>₱65+/hr</b> with 0% commission deducted from student wages.</li>
      </ul>

      <h3 style="margin:10px 0 6px">II. Academic Priority &amp; School Registrar Verification</h3>
      <p style="font-size:.88rem;margin:0 0 14px">This confirms the student is duly enrolled, authorized to accept light part-time one-day gigs strictly outside declared class schedules, and has parental/guardian consent on file (if aged 15–17). Schools or parents may request instant consent revocation at any time via <b>Safety Center → Contact</b>.</p>

      <div class="packet-sigs">
        <div class="packet-sig-box"><b>School Registrar / Enrolment Officer</b><span>Printed Name, Signature &amp; Dry Seal / Date</span></div>
        <div class="packet-sig-box"><b>Principal / Guidance Counselor</b><span>Noted / Academic Good Standing Approval</span></div>
        <div class="packet-sig-box"><b>Parent / Legal Guardian (For Ages 15–17)</b><span>Printed Name, Signature &amp; Contact No.</span></div>
        <div class="packet-sig-box"><b>Student Gigler Attestation</b><span>Attests to working only during free time / non-class hours</span></div>
      </div>
    </div>`);
}

function printCompliancePacket() {
  document.body.classList.remove("printing-resume");
  document.body.classList.add("printing-packet");
  window.print();
}

const page = (t, i, body) =>
  `<section><div class="card" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">${i}<div style="flex:1;min-width:220px"><h1 style="font-size:2.1rem;margin:0">${t}</h1></div></div>${body}</section>`;

/* ---------- Auth (Gizmo-Inspired Card + 3-part Birthdate Picker + Pond Shield CAPTCHA) ---------- */
function auth(su) {
  if (S.user) {
    return `<section class="auth-shell"><div class="card auth-card" style="text-align:center"><h2>Welcome back, ${esc(myName().split(" ")[0])}! 🐸</h2><p class="auth-sub">You are already logged in to Giglet.</p><p style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn sun" onclick="go(dash())">Open Dashboard</button><button class="btn alt" onclick="go('gigs')">Find Gigs</button><button class="btn alt" onclick="logout()">Log out</button></p></div></section>`;
  }
  const tx = T().auth;
  const currentYear = new Date().getFullYear();
  const years = [];
  for (let y = currentYear - 10; y >= 1960; y--) years.push(y);
  const days = Array.from({ length: 31 }, (_, i) => i + 1);

  const preEmp = su && /\+?employer\b/i.test(PREFILL_EMAIL || "");
  return `<section class="auth-shell">
    <div class="card auth-card">
      <div class="auth-brand">
        <img class="auth-brand-img" src="/assets/gigi-logo.png?v=37" alt="Giglet frog logo" width="44" height="44">
        <span>Giglet</span>
      </div>
      <div class="auth-seg" role="tablist" aria-label="Authentication mode">
        <button type="button" role="tab" aria-selected="${su ? "true" : "false"}" class="${su ? "on" : ""}" onclick="go('signup')">${esc(tx.signUpBtn)}</button>
        <button type="button" role="tab" aria-selected="${su ? "false" : "true"}" class="${!su ? "on" : ""}" onclick="go('login')">${esc(tx.logInBtn || "Log in")}</button>
      </div>
      <p class="auth-sub">${su ? "Sign up with your Gmail or email" : "Log in with your Gmail or email"}</p>
      <form onsubmit="doAuth(event,${su})">
        <input type="text" name="hp_check" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px;opacity:0" aria-hidden="true">
        <input class="auth-pill" type="email" name="em" id="auth-em-in" placeholder="${esc(tx.email)}" aria-label="${esc(tx.email)}" required autocomplete="email" value="${esc(PREFILL_EMAIL || "")}" oninput="onAuthEmailInput(this)">
        <div id="auth-typo-box" class="auth-typo-hint"></div>
        <div class="auth-pw-wrap">
          <input class="auth-pill" type="password" name="pw" id="pw" placeholder="${esc(tx.password)}" aria-label="${esc(tx.password)}" required minlength="${su ? 8 : 6}" autocomplete="${su ? "new-password" : "current-password"}">
          <button type="button" class="auth-pw-tog" aria-label="${esc(tx.showPw)}" onclick="const i=document.getElementById('pw');const s=i.type==='password';i.type=s?'text':'password';this.textContent=s?'Hide':'Show'">Show</button>
        </div>
        ${
          su
            ? `<div class="auth-extra-box">
                <label>${esc(tx.iAmA)}</label>
                <select name="role" onchange="roleSw(this.value)">
                  <option value="student" ${preEmp ? "" : "selected"}>${esc(tx.studentRole)}</option>
                  <option value="employer" ${preEmp ? "selected" : ""}>${esc(tx.employerRole)}</option>
                </select>
                <label>${esc(tx.fullName)}</label><input name="name" required maxlength="100" autocomplete="name">
                <div id="sx" style="display:${preEmp ? "none" : "block"}">
                  <label>${esc(tx.dob)}</label>
                  <div class="dob-grid">
                    <select id="bd_m" aria-label="${esc(tx.month)}" onchange="syncDob()" ${preEmp ? "disabled" : ""}>
                      <option value="">${esc(tx.month)}</option>
                      ${MONTHS.map((m, idx) => `<option value="${idx + 1}">${m}</option>`).join("")}
                    </select>
                    <select id="bd_d" aria-label="${esc(tx.day)}" onchange="syncDob()" ${preEmp ? "disabled" : ""}>
                      <option value="">${esc(tx.day)}</option>
                      ${days.map((d) => `<option value="${d}">${d}</option>`).join("")}
                    </select>
                    <select id="bd_y" aria-label="${esc(tx.year)}" onchange="syncDob()" ${preEmp ? "disabled" : ""}>
                      <option value="">${esc(tx.year)}</option>
                      ${years.map((y) => `<option value="${y}">${y}</option>`).join("")}
                    </select>
                  </div>
                  <input type="hidden" name="bd" id="bd" ${preEmp ? "disabled" : ""}>
                  <span class="note">${esc(tx.dobHint)}</span>

                  <label>${esc(tx.city)}</label><select name="mu" ${preEmp ? "disabled" : "required"}>${muOpts("")}</select>
                  <label>${esc(tx.school)}</label><input name="sc" ${preEmp ? "disabled" : ""}>
                  <label>${esc(tx.mobile)}</label><input name="ph" ${PHA} ${preEmp ? "disabled" : ""}>

                  <h3 style="margin-top:14px">${esc(tx.emergTitle)}</h3>
                  <label>${esc(tx.emergName)}</label><input name="ecn" ${preEmp ? "disabled" : "required"} maxlength="100">
                  <label>${esc(tx.emergPhone)}</label><input name="ecp" ${preEmp ? "disabled" : "required"} ${PHA}>

                  <div id="gd" style="display:none">
                    <h3 style="margin-top:14px">${esc(tx.guardTitle)}</h3>
                    <label>${esc(tx.guardName)}</label><input name="pg" maxlength="100" ${preEmp ? "disabled" : ""}>
                    <label>${esc(tx.guardPhone)}</label><input name="pn" ${PHA} ${preEmp ? "disabled" : ""}>
                    <p class="note">Your guardian will also complete a quick consent link after you sign up.</p>
                  </div>
                </div>
                <div id="ex" style="display:${preEmp ? "block" : "none"}">
                  <label>${esc(tx.bizName)}</label><input name="biz" ${preEmp ? "required" : "disabled"} maxlength="120">
                  <label>${esc(tx.bizPhone)}</label><input name="bph" ${preEmp ? "required" : "disabled"} ${PHA}>
                  <label>${esc(tx.city)}</label><select name="mu2" ${preEmp ? "required" : "disabled"}>${muOpts("")}</select>
                  <p class="note" style="margin-top:8px">💡 <b>Using the same Gmail for both Student &amp; Employer?</b> One email can only hold one role (anti-self-dealing rule). Enter <code>yourname+employer@gmail.com</code> above and verification emails still arrive in your main Gmail inbox!</p>
                </div>
                <label style="font-weight:600;display:flex;align-items:flex-start;gap:6px;margin-top:12px">
                  <input type="checkbox" required style="margin-top:4px">
                  <span>I agree to the <a href="/privacy" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();event.stopPropagation();priv();return false}">Privacy Notice (RA 10173)</a> and the <a href="/terms" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();event.stopPropagation();terms();return false}">Terms of Use</a>.</span>
                </label>
              </div>`
            : `<p style="text-align:right;margin:10px 4px 0"><a href="/reset" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();go('reset');}" style="font-size:.86rem;font-weight:700">${esc(tx.forgot)}</a></p>`
        }
        ${renderCaptchaBox()}
        <button type="submit" class="btn sun auth-submit">${esc(su ? tx.signUpBtn : tx.logInBtn || "Log in")}</button>
        <div id="auth-err-box"></div>
      </form>
      <div class="auth-or"><span>${su ? "Or sign up with" : "Or continue with"}</span></div>
      <div class="auth-oauth-grid">
        <button type="button" class="btn auth-oauth" onclick="oauthSignIn('google',${su})">
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"/>
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.37 24 12 24z"/>
            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"/>
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"/>
          </svg>
          <span>Google</span>
        </button>
        <button type="button" class="btn auth-oauth" onclick="oauthSignIn('facebook',${su})">
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#1877F2" d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.971H15.83c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/>
          </svg>
          <span>Facebook</span>
        </button>
      </div>
      <p class="note" style="text-align:center;margin:10px 0 0;font-size:.8rem">${su ? "Signed up with Google or Facebook? You can choose Student or Employer during profile setup." : "Works for Student, Employer, and Admin accounts. Signed up with Google or Facebook? Tap the matching button above."}</p>
    </div>
  </section>`;
}

function buildGmailRoleAlias(email, targetRole = "employer") {
  const clean = String(email || "").trim().toLowerCase();
  const m = clean.match(/^([^+@]+)(?:\+[^@]*)?@(gmail\.com|googlemail\.com)$/i);
  if (!m) return "";
  const tag = targetRole === "employer" ? "employer" : "student";
  return `${m[1]}+${tag}@${m[2]}`;
}

function useGmailAliasSignup(email, targetRole = "employer") {
  const alias = buildGmailRoleAlias(email, targetRole);
  if (!alias) return;
  PREFILL_EMAIL = alias;
  if (route() !== "signup") {
    go("signup");
    return;
  }
  const inp = $("#auth-em-in");
  if (inp) inp.value = alias;
  const roleSel = document.querySelector('#app form select[name="role"]');
  if (roleSel && (targetRole === "employer" || targetRole === "student")) {
    roleSel.value = targetRole;
    roleSw(targetRole);
  }
  const box = $("#auth-typo-box");
  if (box) box.innerHTML = "";
  const errBox = $("#auth-err-box");
  if (errBox) errBox.innerHTML = "";
  toast(`Filled ${alias} — still delivers to your same Gmail inbox!`);
}

function onAuthEmailInput(inp) {
  const box = $("#auth-typo-box");
  if (!box || !inp) return;
  const typo = checkGmailTypo(inp.value);
  if (typo) {
    box.innerHTML = `Did you mean <button type="button" onclick="applyEmailTypo('${escJsAttr(typo.suggestion)}')">${esc(typo.suggestion)}</button>?`;
    return;
  }
  const roleSel = document.querySelector('#app form select[name="role"]');
  const val = String(inp.value || "").trim();
  if (route() === "signup" && roleSel?.value === "employer" && /^[^+@]+@(gmail\.com|googlemail\.com)$/i.test(val)) {
    const alias = buildGmailRoleAlias(val, "employer");
    box.innerHTML = `Already used this Gmail as a Student? <button type="button" onclick="useGmailAliasSignup('${escJsAttr(val)}','employer')">Use ${esc(alias)}</button>`;
    return;
  }
  box.innerHTML = "";
}

function applyEmailTypo(fixed) {
  const inp = $("#auth-em-in");
  if (inp) inp.value = fixed;
  const box = $("#auth-typo-box");
  if (box) box.innerHTML = "";
}

function goSignupWithEmail(em = "") {
  PREFILL_EMAIL = String(em || "").trim();
  go("signup");
}

function goResetWithEmail(em = "") {
  PREFILL_EMAIL = String(em || "").trim();
  go("reset");
}

function syncDob() {
  const y = $("#bd_y")?.value;
  const m = $("#bd_m")?.value;
  const d = $("#bd_d")?.value;
  const val = assembleBirthdate(y, m, d);
  if ($("#bd")) $("#bd").value = val;
  gdTog(val);
}

function roleSw(v) {
  const isStu = v === "student";
  if ($("#sx")) $("#sx").style.display = isStu ? "block" : "none";
  if ($("#ex")) $("#ex").style.display = isStu ? "none" : "block";
  document.querySelectorAll("#sx input, #sx select, #sx textarea").forEach((el) => {
    el.disabled = !isStu;
  });
  document.querySelectorAll("#ex input, #ex select, #ex textarea").forEach((el) => {
    el.disabled = isStu;
  });
  document.querySelectorAll('#sx input[name="ecn"], #sx input[name="ecp"], #sx select[name="mu"]').forEach((el) => {
    el.required = isStu;
  });
  document.querySelectorAll('#ex input[name="biz"], #ex input[name="bph"], #ex select[name="mu2"]').forEach((el) => {
    el.required = !isStu;
  });
  const inp = $("#auth-em-in");
  if (inp) onAuthEmailInput(inp);
}

function gdTog(v) {
  const a = ageOf(v);
  if ($("#gd")) $("#gd").style.display = a != null && a >= 15 && a < 18 ? "block" : "none";
}

async function postAuthEmailRecovery(payload) {
  try {
    const res = await fetch(apiUrl("/api/auth-email"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const j = await res.json().catch(() => ({}));
    return { status: res.status, ok: res.ok && !!j.ok, ...j };
  } catch (err) {
    return { status: 0, ok: false, fallbackRequired: true, error: err?.message || "Network error" };
  }
}

async function fireTransactionalEmail(payload) {
  try {
    const { data } = await sb.auth.getSession();
    const token = data?.session?.access_token;
    if (!token) return;
    await fetch(apiUrl("/api/notify"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  } catch {}
}

async function doAuth(e, su) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  if (String(f.hp_check || "").trim()) return;
  f.em = String(f.em || "").trim().toLowerCase();
  const b = e.target.querySelector('button[type="submit"], button.sun');
  const errBox = $("#auth-err-box");
  if (errBox) errBox.innerHTML = "";
  if (!CAPTCHA_ST.ok) {
    if (errBox) {
      errBox.innerHTML = `<div class="auth-err-hint"><b>🤖 Complete the verification box above first.</b><p class="note" style="margin:4px 0 0">Tap <b>"I'm not a robot"</b> (or the Turnstile check) right above the submit button.</p></div>`;
    }
    const cbox = $("#pond-captcha-box");
    if (cbox) {
      cbox.style.outline = "2px solid #DC2626";
      setTimeout(() => { if (cbox.isConnected) cbox.style.outline = ""; }, 2000);
      cbox.scrollIntoView?.({ behavior: "smooth", block: "center" });
    }
    toast("Please complete the human verification check first.");
    return;
  }
  const readFailMap = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(LOGIN_ATTEMPT_KEY) || "{}");
      return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    } catch { return {}; }
  };
  const readLoginFails = (emKey) => {
    const map = readFailMap();
    return Array.isArray(map[emKey]) ? map[emKey] : [];
  };
  const writeLoginFails = (emKey, arr) => {
    try {
      const map = readFailMap();
      if (arr && arr.length) map[emKey] = arr;
      else delete map[emKey];
      localStorage.setItem(LOGIN_ATTEMPT_KEY, JSON.stringify(map));
    } catch {}
  };
  if (!su) {
    const th = computeLoginThrottle(readLoginFails(f.em), Date.now());
    if (th.locked) {
      if (errBox) {
        errBox.innerHTML = `<div class="auth-err-hint"><b>🔒 Password login temporarily locked for ${esc(f.em)}.</b><p class="note" style="margin:4px 0 8px">${esc(th.message)} You can sign in with Google/Facebook, reset your password, or log in with a different email:</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn sm sun" onclick="oauthSignIn('google',false)">Continue with Google</button><button type="button" class="btn sm alt" onclick="oauthSignIn('facebook',false)">Continue with Facebook</button><button type="button" class="btn sm alt" onclick="goResetWithEmail('${escJsAttr(f.em)}')">Reset password</button></div></div>`;
      }
      toast(th.message);
      return;
    }
  }
  if (b) b.disabled = true;
  const renderAlreadyExistsHint = (email, targetRole) => {
    if (!errBox) return;
    const alias = buildGmailRoleAlias(email, targetRole);
    errBox.innerHTML = `<div class="auth-err-hint">
      <b>This email already has a Giglet account.</b>
      <p class="note" style="margin:4px 0 8px">If you previously signed up with <b>Google</b> or <b>Facebook</b>, log in with those buttons or click <b>Reset / Set Password</b> to add a password.${alias ? `<br>Want a separate <b>${esc(targetRole === "employer" ? "Employer" : "Student")}</b> account using your same Gmail inbox? Use <code>${esc(alias)}</code>.` : ""}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn sm sun" onclick="oauthSignIn('google',false)">Log in with Google</button>
        <button type="button" class="btn sm alt" onclick="oauthSignIn('facebook',false)">Log in with Facebook</button>
        <button type="button" class="btn sm alt" onclick="goResetWithEmail('${escJsAttr(email)}')">Set / Reset Password</button>
        ${alias ? `<button type="button" class="btn sm alt" onclick="useGmailAliasSignup('${escJsAttr(email)}','${escJsAttr(targetRole)}')">Use ${esc(alias)}</button>` : ""}
      </div>
    </div>`;
  };
  try {
    if (su) {
      const emp = f.role === "employer";
      if (!emp) {
        if (isUnder15Locked()) {
          ageMsg(true);
          throw Error("Under-15 registration blocked on this device under RA 9231.");
        }
        const dob = f.bd || assembleBirthdate($("#bd_y")?.value, $("#bd_m")?.value, $("#bd_d")?.value);
        const a = ageOf(dob);
        if (a == null || Number.isNaN(a)) throw Error("Please select your complete birth month, day, and year.");
        if (a < 15) {
          lockUnder15();
          ageMsg(true);
          throw Error("Giglet is strictly for ages 15 and up (RA 9231).");
        }
        f.bd = dob;
        if (!f.mu) throw Error("Please choose your city or municipality.");
        if (!isPH(f.ecp)) throw Error("Emergency contact number must be 11 digits starting with 09.");
        if (f.ph && !isPH(f.ph)) throw Error("Your mobile number must be 11 digits starting with 09.");
        if (a < 18 && (!f.pg || !isPH(f.pn))) throw Error("Guardian name and an 11-digit number are required for ages 15–17.");
      } else {
        if (!f.biz) throw Error("Please enter your business name.");
        if (!isPH(f.bph)) throw Error("Business mobile number must be 11 digits starting with 09.");
        if (!f.mu2) throw Error("Please choose your city or municipality.");
      }

      const userMetadata = {
        role: f.role,
        full_name: f.name,
        business_name: emp ? f.biz : null,
        birthdate: emp ? null : f.bd,
        municipality: emp ? f.mu2 : f.mu,
        school: f.sc,
        phone: emp ? f.bph : f.ph,
        emergency_contact: f.ecn,
        emergency_phone: f.ecp,
        guardian_name: f.pg,
        guardian_phone: f.pn,
      };

      const srvSignup = await postAuthEmailRecovery({
        action: "signup_confirm",
        email: f.em,
        password: f.pw,
        redirectTo: location.origin,
        userMetadata,
        turnstileToken: CAPTCHA_CFG?.turnstileSiteKey ? (CAPTCHA_ST.token || "") : "",
        branding: getEmailBranding(),
      });

      if (srvSignup.ok) {
        PREFILL_EMAIL = "";
        resetCaptcha(false);
        setResendCooldown(f.em, 65000);
        verifyModal(f.em, false, { provider: srvSignup.provider });
        return;
      }

      if (!srvSignup.fallbackRequired) {
        if (srvSignup.status === 403) resetCaptcha();
        if (srvSignup.status === 409) {
          renderAlreadyExistsHint(f.em, f.role);
          throw Error(srvSignup.error || "An account with this verified email already exists. Please log in or reset your password.");
        }
        if (srvSignup.status === 429) {
          setResendCooldown(f.em, 300000);
          throw Error(srvSignup.error || "Too many signup attempts. Please wait a few minutes.");
        }
        throw Error(dedupeErrorMessage(srvSignup.error || "Could not send verification email."));
      }

      const r = await sb.auth.signUp({
        email: f.em,
        password: f.pw,
        options: {
          emailRedirectTo: location.origin,
          data: userMetadata,
        },
      });
      if (r.error) {
        if (/already\s+registered|already\s+exists|duplicate/i.test(r.error.message || "")) {
          renderAlreadyExistsHint(f.em, f.role);
          throw Error("An account with this email already exists. Log in with Google/Facebook or reset your password.");
        }
        if (isEmailRateLimitError(r.error)) {
          setResendCooldown(f.em, 300000);
          if (errBox) {
            errBox.innerHTML = `<div class="auth-err-hint">
              <b>Email delivery rate limit reached (429).</b>
              <p class="note" style="margin:4px 0 8px">Supabase's built-in emailer limits signup emails. Sign up instantly with <b>Google</b> or <b>Facebook</b> below (no email confirmation needed):</p>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="btn sm sun" onclick="oauthSignIn('google',true)">Continue with Google →</button>
                <button type="button" class="btn sm alt" onclick="oauthSignIn('facebook',true)">Continue with Facebook →</button>
              </div>
            </div>`;
          }
          throw Error("Email limit reached (429). Sign up with Google or Facebook below.");
        }
        throw Error(dedupeErrorMessage(r.error.message));
      }
      if (Array.isArray(r.data?.user?.identities) && r.data.user.identities.length === 0) {
        renderAlreadyExistsHint(f.em, f.role);
        throw Error("This email is already registered (via Google, Facebook, or Email). Log in or reset your password below.");
      }
      PREFILL_EMAIL = "";
      resetCaptcha(false);
      if (!r.data.session) {
        setResendCooldown(f.em, 65000);
        verifyModal(f.em);
      } else {
        toast("Welcome to Giglet!");
      }
    } else {
      if (CAPTCHA_CFG?.turnstileSiteKey) {
        const tsVer = await postAuthEmailRecovery({
          action: "verify_turnstile",
          turnstileToken: CAPTCHA_ST.token || "",
        });
        if (!tsVer.ok && (tsVer.status === 403 || tsVer.status === 429 || tsVer.enforced)) {
          resetCaptcha();
          throw Error(tsVer.error || "Human verification failed. Please complete the Turnstile check again.");
        }
      }
      const r = await sb.auth.signInWithPassword({ email: f.em, password: f.pw });
      if (r.error) {
        if (/confirm/i.test(r.error.message)) {
          const cd = getResendCooldownState(f.em);
          if (errBox) {
            errBox.innerHTML = `<div class="auth-err-hint">
              <b>Please confirm your email first.</b>
              <p class="note" style="margin:4px 0 8px">Open the verification link sent to <b>${esc(f.em)}</b> (check Spam/Promotions), or sign in instantly with Google/Facebook:</p>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="btn sm sun" onclick="resend('${escJsAttr(f.em)}')">${cd.allowed ? "Resend confirmation email" : `Wait ${cd.remainingSec}s`}</button>
                <button type="button" class="btn sm alt" onclick="oauthSignIn('google',false)">Continue with Google →</button>
                <button type="button" class="btn sm alt" onclick="oauthSignIn('facebook',false)">Continue with Facebook →</button>
              </div>
            </div>`;
          }
          verifyModal(f.em, true, { rateLimited: !cd.allowed });
          toast("Email not confirmed yet — check your inbox, use Google/Facebook, or resend.");
          return;
        }
        if (/invalid login credentials/i.test(r.error.message)) {
          const nextFails = [...readLoginFails(f.em), Date.now()].slice(-10);
          writeLoginFails(f.em, nextFails);
          const thNow = computeLoginThrottle(nextFails, Date.now());
          if (errBox) {
            errBox.innerHTML = `<div class="auth-err-hint">
              <b>Wrong password, or this account uses Google / Facebook Sign-In.</b>
              <p class="note" style="margin:4px 0 8px">If you signed up with <b>Google</b> or <b>Facebook</b>, your account doesn't have a password yet — tap Google/Facebook below or click <b>Set / Reset Password</b> once to add a password.<br>${thNow.locked ? esc(thNow.message) : `Password attempts left for ${esc(f.em)} before cooldown: <b>${thNow.remainingAttempts}</b>.`}</p>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="btn sm sun" onclick="oauthSignIn('google',false)">Continue with Google</button>
                <button type="button" class="btn sm alt" onclick="oauthSignIn('facebook',false)">Continue with Facebook</button>
                <button type="button" class="btn sm alt" onclick="goResetWithEmail('${escJsAttr(f.em)}')">Set / Reset Password</button>
                <button type="button" class="btn sm alt" onclick="goSignupWithEmail('${escJsAttr(f.em)}')">Create new account</button>
              </div>
            </div>`;
          }
          toast(thNow.locked ? thNow.message : "Wrong password or OAuth-only account. See options above.");
          return;
        }
        throw Error(dedupeErrorMessage(r.error.message));
      }
      writeLoginFails(f.em, []);
      PREFILL_EMAIL = "";
      resetCaptcha(false);
      if (r.data?.session?.user) {
        S.user = r.data.session.user;
        await load();
        initRealtimeAlerts();
        if (["login", "signup", "reset"].includes(route())) go(dash());
        else render();
        if (needsSetup() && !$("#mod")) {
          setTimeout(() => { if (!$("#mod") && needsSetup()) setupModal(); }, 200);
        }
      }
      toast("Logged in!");
    }
  } catch (er) {
    const cleanErr = dedupeErrorMessage(er.message);
    if (errBox && !errBox.innerHTML.trim()) {
      errBox.innerHTML = `<div class="auth-err-hint"><b>⚠️ ${esc(cleanErr)}</b></div>`;
    }
    toast(cleanErr);
  } finally {
    if (b) b.disabled = false;
  }
}

const RESEND_COOLDOWN_KEY = "giglet_resend_cooldown_v1";
let RESEND_IN_FLIGHT = false;

function readResendCooldownMap() {
  try { return JSON.parse(localStorage.getItem(RESEND_COOLDOWN_KEY) || "{}") || {}; } catch { return {}; }
}

function getResendCooldownState(em) {
  const email = String(em || "").trim().toLowerCase();
  const rec = readResendCooldownMap()[email];
  if (!rec) return { allowed: true, remainingSec: 0 };
  return computeResendCooldown(rec.at, Date.now(), rec.ms || 65000);
}

function setResendCooldown(em, durationMs = 65000) {
  const email = String(em || "").trim().toLowerCase();
  if (!email) return;
  try {
    const map = readResendCooldownMap();
    map[email] = { at: Date.now(), ms: Math.max(1000, Number(durationMs) || 65000) };
    localStorage.setItem(RESEND_COOLDOWN_KEY, JSON.stringify(map));
  } catch {}
}

function verifyModal(em, again, opts = {}) {
  const b = getEmailBranding();
  const cd = getResendCooldownState(em);
  const sbRef = SB_URL.replace(/^https?:\/\//i, "").split(".")[0] || "hqyasaqcvmziooegipap";
  const rateLimited = !!(opts.rateLimited || !cd.allowed);
  const isGmail = /@gmail\.com$/i.test(String(em || "").trim());
  const viaNote = opts.provider ? ` (dispatched via ${String(opts.provider).toUpperCase()})` : "";
  modal(`<div class="formal-verify-head">
      <img src="${esc(b.logoUrl)}" alt="${esc(b.senderName)}" width="44" height="44" style="border-radius:12px;border:2px solid var(--sun)">
      <div>
        <div class="note" style="font-weight:800;text-transform:uppercase;letter-spacing:.6px">${esc(b.senderName)} · Account Security</div>
        <h2 style="margin:0">${again ? "Verify Your Official Email" : "Confirmation Email Sent"}</h2>
      </div>
    </div>
    <p>${again ? "Your email address isn't confirmed yet. " : ""}We sent an official verification email to <b>${esc(em)}</b>${esc(viaNote)}.</p>
    <div class="card" style="box-shadow:none;background:var(--pale);margin:10px 0">
      <b>What to look for in your inbox:</b>
      <div class="note" style="margin-top:4px">Sender: <b>${esc(b.senderName)}</b> · Subject: <i>${esc(b.templates.confirmSignup.subject)}</i></div>
      <div class="note" style="margin-top:4px">Check Spam or Promotions if it hasn't arrived after 60 seconds, then tap the confirmation button inside the email.</div>
    </div>
    ${rateLimited ? `<div class="warnbox" style="margin:10px 0">
      <b>⏳ Email Resend Cooldown Active (${cd.remainingSec || 60}s left)</b>
      <p class="note" style="margin:4px 0 0">${isGmail ? "Need instant verification right now? Tap <b>Continue with Google</b> below to verify your Gmail and sign in immediately!" : "Please wait for the cooldown timer to finish before requesting another email."}</p>
      ${role() === "admin" ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
        <a class="btn sm alt" href="https://supabase.com/dashboard/project/${sbRef}/auth/users" target="_blank" rel="noopener">↗ Confirm User Manually</a>
        <a class="btn sm alt" href="https://supabase.com/dashboard/project/${sbRef}/auth/smtp" target="_blank" rel="noopener">↗ SMTP Settings</a>
        <a class="btn sm alt" href="https://supabase.com/dashboard/project/${sbRef}/auth/rate-limits" target="_blank" rel="noopener">↗ Rate Limits</a>
      </div>` : ""}
    </div>` : ""}
    <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
      <button type="button" class="btn sun" ${!cd.allowed ? "disabled" : ""} onclick="resend('${escJsAttr(em)}')">${cd.allowed ? "📧 Resend Verification Email" : `⏳ Resend in ${cd.remainingSec}s`}</button>
      ${isGmail ? `<button type="button" class="btn alt" onclick="closeM();oauthSignIn('google',false)">🟢 Continue with Google (Instant)</button>` : ""}
      ${S.user ? `<button type="button" class="btn alt" onclick="refreshEmailVerificationStatus()">🔄 I Verified — Check Now</button>` : `<button type="button" class="btn alt" onclick="closeM();go('login')">Go to Login</button>`}
      ${role() === "admin" ? `<button type="button" class="btn alt" onclick="openEmailTemplatesModal()">🎨 Customize This Email</button>` : ""}
      <button type="button" class="btn alt" onclick="closeM()">Close</button>
    </p>`);
}

async function resend(em) {
  const email = String(em || "").trim().toLowerCase();
  if (!email) return toast("Enter your email address first.");
  if (RESEND_IN_FLIGHT) return;
  const cd = getResendCooldownState(email);
  if (!cd.allowed) {
    toast(`Please wait ${cd.remainingSec}s before resending.`);
    return;
  }
  RESEND_IN_FLIGHT = true;
  try {
    const srvResend = await postAuthEmailRecovery({
      action: "resend_confirm",
      email,
      redirectTo: location.origin,
      branding: getEmailBranding(),
    });
    if (srvResend.ok) {
      setResendCooldown(email, 65000);
      if ($("#mod")) verifyModal(email, true, { provider: srvResend.provider });
      toast(srvResend.message || "Verification email sent! Check Spam/Promotions if it takes 30–60s.");
      return;
    }
    if (!srvResend.fallbackRequired) {
      if (srvResend.status === 429) {
        setResendCooldown(email, 300000);
        verifyModal(email, true, { rateLimited: true });
      }
      toast(dedupeErrorMessage(srvResend.error || "Could not resend verification email."));
      return;
    }

    const r = await sb.auth.resend({ type: "signup", email, options: { emailRedirectTo: location.origin } });
    if (r.error) {
      if (isEmailRateLimitError(r.error)) {
        setResendCooldown(email, 300000);
        verifyModal(email, true, { rateLimited: true });
        toast("429: Supabase email rate limit reached. Wait 5 min, use Google Sign-In, or configure server mailer.");
        return;
      }
      setResendCooldown(email, 30000);
      toast(dedupeErrorMessage(r.error.message));
      return;
    }
    setResendCooldown(email, 65000);
    if ($("#mod")) verifyModal(email, true);
    toast("Verification email sent again! Check Spam/Promotions if it takes 30–60s.");
  } finally {
    RESEND_IN_FLIGHT = false;
  }
}

function forgot() {
  closeM();
  go("reset");
}

async function sendReset(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  if (String(fd.get("hp_check") || "").trim()) return;
  const errBox = $("#auth-err-box");
  if (errBox) errBox.innerHTML = "";
  if (!CAPTCHA_ST.ok) {
    if (errBox) {
      errBox.innerHTML = `<div class="auth-err-hint"><b>🤖 Complete the verification box above first.</b><p class="note" style="margin:4px 0 0">Tap <b>"I'm not a robot"</b> (or the Turnstile check) right above the submit button.</p></div>`;
    }
    const cbox = $("#pond-captcha-box");
    if (cbox) {
      cbox.style.outline = "2px solid #DC2626";
      setTimeout(() => { if (cbox.isConnected) cbox.style.outline = ""; }, 2000);
      cbox.scrollIntoView?.({ behavior: "smooth", block: "center" });
    }
    toast("Please complete the human verification check first.");
    return;
  }
  const b = e.target.querySelector('button[type="submit"], button.auth-submit');
  if (b) b.disabled = true;
  try {
    const em = String(fd.get("em") || "").trim().toLowerCase();
    const srvReset = await postAuthEmailRecovery({
      action: "reset_password",
      email: em,
      redirectTo: location.origin,
      turnstileToken: CAPTCHA_CFG?.turnstileSiteKey ? (CAPTCHA_ST.token || "") : "",
      branding: getEmailBranding(),
    });
    if (srvReset.ok) {
      closeM();
      resetCaptcha(false);
      toast(srvReset.message || "If that email has an account, a reset link is on its way.");
      go("login");
      return;
    }
    if (!srvReset.fallbackRequired) {
      if (srvReset.status === 403) resetCaptcha();
      const msg = dedupeErrorMessage(srvReset.error || "Could not send password reset email.");
      if (errBox) errBox.innerHTML = `<div class="auth-err-hint"><b>⚠️ ${esc(msg)}</b></div>`;
      toast(msg);
      return;
    }

    const r = await sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin });
    closeM();
    if (r.error) {
      const msg = isEmailRateLimitError(r.error)
        ? "429: Email limit reached. Wait a few minutes, or sign in with Google / Facebook."
        : dedupeErrorMessage(r.error.message);
      if (errBox) {
        errBox.innerHTML = `<div class="auth-err-hint"><b>⚠️ ${esc(msg)}</b>${isEmailRateLimitError(r.error) ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn sm sun" onclick="oauthSignIn('google',false)">Continue with Google →</button><button type="button" class="btn sm alt" onclick="oauthSignIn('facebook',false)">Continue with Facebook →</button></div>` : ""}</div>`;
      }
      toast(msg);
    } else {
      toast("If that email has an account, a reset link is on its way.");
      go("login");
    }
  } finally {
    if (b) b.disabled = false;
  }
}

function cleanRedirectUrl(bridgeId = "") {
  return bridgeId ? `${location.origin}/?oauth_bridge=${encodeURIComponent(bridgeId)}` : `${location.origin}/`;
}

let OAUTH_BRIDGE_TIMER = null;
function stopOAuthBridgePoll() {
  if (OAUTH_BRIDGE_TIMER) {
    clearInterval(OAUTH_BRIDGE_TIMER);
    OAUTH_BRIDGE_TIMER = null;
  }
}

function startOAuthBridgePoll(bridgeId) {
  stopOAuthBridgePoll();
  if (!bridgeId) return;
  const startedAt = Date.now();
  OAUTH_BRIDGE_TIMER = setInterval(async () => {
    if (Date.now() - startedAt > 180000 || !$("#mod")) {
      stopOAuthBridgePoll();
      return;
    }
    try {
      const r = await fetch(apiUrl(`/api/oauth-bridge?id=${encodeURIComponent(bridgeId)}`));
      if (r.status === 404) {
        stopOAuthBridgePoll();
        return;
      }
      if (!r.ok) return;
      const j = await r.json().catch(() => ({}));
      if (j?.ready && j.access_token && j.refresh_token) {
        stopOAuthBridgePoll();
        const sr = await sb.auth.setSession({
          access_token: j.access_token,
          refresh_token: j.refresh_token,
        });
        if (!sr.error && sr.data?.session?.user) {
          S.user = sr.data.session.user;
          closeM();
          await load();
          initRealtimeAlerts();
          if (["login", "signup", "reset"].includes(route())) go(dash());
          else render();
          if (needsSetup() && !$("#mod")) {
            setTimeout(() => { if (!$("#mod") && needsSetup()) setupModal(); }, 200);
          }
          toast("Signed in! 🐸");
        }
      }
    } catch {}
  }, 1200);
}

function copyTxt(txt, msg = "Copied!") {
  navigator.clipboard?.writeText(txt).then(
    () => toast(msg),
    () => toast("Copy manually: " + txt)
  );
}

const OAUTH_META = {
  google: { name: "Google", console: "Google Cloud Console → Credentials → Web OAuth Client" },
  facebook: { name: "Facebook", console: "Meta for Developers → App → Facebook Login → Settings" },
};

function oauthHelpModal(provider = "google") {
  const pm = OAUTH_META[provider] || { name: provider, console: `${provider} Developer Portal` };
  const cbUrl = `${SB_URL}/auth/v1/callback`;
  const curOrig = location.origin;
  const redirectList = [...new Set([`${curOrig}/**`, "https://gigletph.web.app/**", "https://gigletph.firebaseapp.com/**", "https://giglet-2.pages.dev/**", "https://*.giglet-2.pages.dev/**", "https://giglet.site/**"])];
  modal(`<h2>🔑 Connect ${esc(pm.name)} Sign-In</h2>
    <p class="note">${esc(pm.name)} Sign-In uses your Supabase project's <b>${esc(pm.name)}</b> OAuth provider.</p>
    <div style="text-align:left;font-size:0.9rem;line-height:1.55">
      <p><b>1. In ${esc(pm.console)}:</b><br>
      Add this Authorized Callback / Redirect URI:<br>
      <code style="display:inline-block;padding:4px 8px;background:var(--pale);border-radius:8px;word-break:break-all">${esc(cbUrl)}</code>
      <button type="button" class="btn sm alt" onclick="copyTxt('${escJsAttr(cbUrl)}','Callback URL copied!')">Copy</button></p>
      ${provider === "facebook" ? `<p><b>Facebook Scope Fix (<code>Invalid Scopes: email</code>):</b><br>In Meta for Developers → <b>Use cases → Authenticate and request data from users with Facebook Login → Customize → Permissions</b>, add <b><code>email</code></b> and <b><code>public_profile</code></b> (set to Advanced Access) and switch App Mode to <b>Live</b>.</p>` : ""}
      <p><b>2. In Supabase Dashboard → Authentication → Providers → ${esc(pm.name)}:</b><br>
      Toggle <b>Enable Sign in with ${esc(pm.name)}</b> ON and paste your Client/App ID + Secret.</p>
      <p><b>3. In Supabase → Authentication → URL Configuration → Redirect URLs:</b><br>
      Add these URLs:<br>
      ${redirectList.map((u) => `<code style="display:inline-block;padding:3px 7px;margin:2px 4px 2px 0;background:var(--pale);border-radius:8px;word-break:break-all">${esc(u)}</code>`).join("")}<br>
      <button type="button" class="btn sm alt" style="margin-top:4px" onclick="copyTxt('${escJsAttr(redirectList.join("\n"))}','Redirect URLs copied!')">📋 Copy All Redirect URLs</button></p>
    </div>
    <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
      <button type="button" class="btn sun" onclick="retestOAuth('${escJsAttr(provider)}')">Check Connection & Sign In</button>
      <button type="button" class="btn alt" onclick="closeM()">Use Email Instead</button>
    </p>`);
}

function oauthErrorModal(errDesc = "", errCode = "") {
  const isStateErr = /state/i.test(`${errDesc} ${errCode}`);
  const title = isStateErr ? "Sign-In Session Expired (OAuth State)" : "Sign-In Couldn't Complete";
  const detail = isStateErr
    ? "The temporary OAuth login state expired, was already used (e.g. from refreshing or going Back), or the preview URL isn't in Supabase's Redirect URLs yet."
    : errDesc || "The sign-in provider returned an error before completing login.";
  modal(`<h2>⚠️ ${esc(title)}</h2>
    <p class="note">${esc(detail)}</p>
    ${errCode || errDesc ? `<div class="warnbox" style="margin:10px 0;font-size:.85rem"><b>Details:</b> ${esc(errCode ? `${errCode} — ` : "")}${esc(errDesc)}</div>` : ""}
    <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
      <button type="button" class="btn sun" onclick="closeM();oauthSignIn('google',false)">Continue with Google (Fresh Link)</button>
      <button type="button" class="btn alt" onclick="closeM();oauthSignIn('facebook',false)">Try Facebook Again</button>
      <button type="button" class="btn alt" onclick="closeM();go('login')">Use Email &amp; Password</button>
    </p>`);
}

async function retestOAuth(provider = "google") {
  closeM();
  await oauthSignIn(provider, route() === "signup");
}
const retestGoogle = () => retestOAuth("google");

async function oauthSignIn(provider, isSignup = false) {
  const pm = OAUTH_META[provider] || { name: provider };
  const selectedRole = document.querySelector('#app form select[name="role"]')?.value || "student";
  try {
    localStorage.setItem("g_oauth_intent", JSON.stringify({ mode: isSignup ? "signup" : "login", role: selectedRole }));
  } catch {}

  try {
    try {
      const sr = await fetch(`${SB_URL}/auth/v1/settings`, { headers: { apikey: SB_KEY } });
      if (sr.ok) {
        const st = await sr.json();
        if (st?.external && st.external[provider] === false) {
          oauthHelpModal(provider);
          return;
        }
      }
    } catch {}

    const inFrame = window.self !== window.top;
    let bridgeId = "";
    if (inFrame) {
      try {
        const br = await fetch(apiUrl("/api/oauth-bridge"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "create" }),
        });
        const bj = await br.json().catch(() => ({}));
        if (br.ok && bj?.id) bridgeId = String(bj.id);
      } catch {}
    }

    const opts = {
      redirectTo: cleanRedirectUrl(bridgeId),
      skipBrowserRedirect: true,
    };
    if (provider === "google") {
      opts.queryParams = { access_type: "offline", prompt: "select_account" };
    } else if (provider === "facebook") {
      opts.scopes = "email,public_profile";
    }

    const { data, error } = await sb.auth.signInWithOAuth({ provider, options: opts });
    if (error) throw error;
    if (!data?.url) throw Error(`Could not generate ${pm.name} sign-in URL.`);

    if (!inFrame) {
      window.location.assign(data.url);
      return;
    }
    try {
      window.top.location.href = data.url;
      return;
    } catch {}
    if (bridgeId) startOAuthBridgePoll(bridgeId);
    modal(`<h2>Continue with ${esc(pm.name)}</h2>
      <p class="note">For security, ${esc(pm.name)} Sign-In opens in a full browser tab outside this preview frame. Click below to finish signing ${isSignup ? "up" : "in"} — don't refresh that tab, and this preview will sign in automatically once you finish!</p>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
        <a class="btn sun" href="${esc(data.url)}" target="_blank" rel="noopener noreferrer" onclick="this.textContent='⏳ Waiting for ${escJsAttr(pm.name)} sign-in…';">Continue with ${esc(pm.name)} →</a>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>`);
  } catch (er) {
    if (/provider is not enabled|unsupported provider/i.test(er?.message || "")) {
      oauthHelpModal(provider);
    } else {
      toast(er?.message || `Could not start ${pm.name} sign-in.`);
    }
  }
}

function recov() {
  modal(`<h2>Set a new password</h2>
    <p class="note">Choose a strong new password (at least 8 characters).</p>
    <form onsubmit="saveNewPw(event)">
      <div class="auth-pw-wrap">
        <input class="auth-pill" type="password" id="np" minlength="8" required placeholder="New password (8+ chars)" autocomplete="new-password">
        <button type="button" class="auth-pw-tog" onclick="const i=document.getElementById('np');const s=i.type==='password';i.type=s?'text':'password';this.textContent=s?'Hide':'Show'">Show</button>
      </div>
      <p style="display:flex;gap:8px;margin-top:14px">
        <button type="submit" class="btn sun">Save password</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
}

async function saveNewPw(e) {
  e.preventDefault();
  const pw = $("#np")?.value || "";
  if (pw.length < 8) return toast("Password must be at least 8 characters.");
  const r = await sb.auth.updateUser({ password: pw });
  if (r.error) return toast(r.error.message);
  toast("Password updated!");
  closeM();
}

/* ---------- Gigs List, Filters, Detail & Apply ---------- */
function qFilter(key) {
  if (key === "all") {
    delete F.mo;
    delete F.v;
    delete F.r;
  } else if (key === "physical" || key === "online") {
    F.mo = F.mo === key ? "" : key;
  } else if (key === "verified") {
    F.v = !F.v;
  } else if (key === "rate100") {
    F.r = Number(F.r) === 100 ? "" : "100";
  }
  if ($("#fmo")) $("#fmo").value = F.mo || "";
  if ($("#fv")) $("#fv").checked = !!F.v;
  if ($("#fr")) $("#fr").value = F.r || "";
  drawList();
}

function togglePastPreview() {
  SHOW_PAST_PREVIEW = !SHOW_PAST_PREVIEW;
  drawList();
}

function drawList() {
  const f = F;
  const rawSort = $("#fo")?.value || f.o || "newest";
  F.o = rawSort;
  const sortKey = rawSort === "r" ? "rate" : rawSort === "p" ? "pay" : rawSort === "d" ? "date" : rawSort;
  const tx = T();
  let L = filterAndSortGigs(
    S.gigs.filter((g) => !S.emp[g.eid]?.suspended),
    {
      q: f.q || "",
      town: f.m || "",
      category: f.c || "",
      mode: f.mo || "",
      compType: f.comp || "",
      scheduleWindow: f.win || "",
      date: f.d || "",
      minRate: f.r || "",
      skill: f.skill || "",
      verifiedOnly: !!f.v,
      savedOnly: !!f.s,
      sort: sortKey,
    },
    {
      empMap: S.emp,
      savedIds: S.saved,
      todayIso: tdy(),
      origin: S.p?.municipality || f.m || "Koronadal City",
      hideExpired: true,
    }
  );
  if (f.fit && role() === "student" && S.p) {
    const stuApps = mine();
    const stuPrefs = getPrefs();
    const clsSched = getClassSchedule();
    L = L.filter((g) => checkGigFitsStudentSchedule(g, stuPrefs, clsSched, stuApps, gg).fits);
  }
  if (sortKey === "rate") {
    L.sort((a, b) => (b.f ? 1 : 0) - (a.f ? 1 : 0) || (ver(b) ? 1 : 0) - (ver(a) ? 1 : 0) || b.r - a.r);
  }
  document.querySelectorAll(".qpill").forEach((b) => {
    const qk = b.dataset.qf;
    const on =
      (qk === "all" && !f.mo && !f.v && Number(f.r || 0) < 100 && !f.comp && !f.win && !f.skill) ||
      (qk === "physical" && f.mo === "physical") ||
      (qk === "online" && f.mo === "online") ||
      (qk === "verified" && !!f.v) ||
      (qk === "rate100" && Number(f.r) === 100);
    b.classList.toggle("on", on);
  });
  const activeFilters = [f.q, f.m, f.c, f.mo, f.comp, f.win, f.d, f.r, f.skill, f.v, f.s, f.fit].filter(Boolean).length;
  if ($("#gigs-count")) {
    $("#gigs-count").textContent = `Showing ${L.length} open gig${L.length === 1 ? "" : "s"}${activeFilters ? ` (${activeFilters} filter${activeFilters === 1 ? "" : "s"} active)` : " across South Cotabato"}`;
  }
  const pastOpen = S.gigs
    .filter((g) => g.st === "open" && !S.emp[g.eid]?.suspended && g.d < tdy())
    .sort((a, b) => (b.d > a.d ? 1 : -1));
  const autoPast = !L.length && !activeFilters && pastOpen.length > 0;

  if ($("#list")) {
    $("#list").innerHTML =
      L.map(card).join("") ||
      `<div class="card" style="grid-column:1/-1;text-align:center">
        ${gigi("happy", "cap", 84)}
        <h3>${activeFilters ? esc(tx.gigs.noMatch) : "No upcoming shifts open right this moment"}</h3>
        <p class="note">${activeFilters ? "Try clearing a filter or broadening your search." : "Employers post fresh one-day shifts regularly. Earn a 3-minute badge in Learning Corner or inspect recent listings below!"}</p>
        <p style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
          ${activeFilters ? `<button class="btn sm sun" onclick="clearFilters()">${esc(tx.gigs.clearFilters)}</button>` : ""}
          <button class="btn sm sun" onclick="go('learn')">🎓 Learning Corner</button>
          ${autoPast
            ? `<button class="btn sm alt" onclick="document.getElementById('past-preview')?.scrollIntoView({behavior:'smooth'})">↓ View ${pastOpen.length} recent listing${pastOpen.length === 1 ? "" : "s"}</button>`
            : pastOpen.length
              ? `<button class="btn sm alt" onclick="togglePastPreview()">${SHOW_PAST_PREVIEW ? "Hide recent listings" : `Preview ${pastOpen.length} recent past-date gig${pastOpen.length === 1 ? "" : "s"}`}</button>`
              : ""}
        </p>
      </div>`;
  }

  const pp = $("#past-preview");
  if (pp) {
    const showPast = pastOpen.length && (SHOW_PAST_PREVIEW || autoPast);
    pp.innerHTML = showPast
      ? `<div style="margin-top:26px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
            <h3 style="margin:0">📋 Recent South Cotabato Listings <span class="chip warn">Preview only · past date</span></h3>
            <span class="note">Open these cards to test the pay calculator — applications are closed on past dates.</span>
          </div>
          <div class="grid">${pastOpen.slice(0, 6).map(card).join("")}</div>
        </div>`
      : "";
  }
}

function clearFilters() {
  F = {};
  if (route() === "gigs") render();
}

function bindF() {
  const m = { fq: "q", fm: "m", fc: "c", fmo: "mo", fcomp: "comp", fwin: "win", fd: "d", fr: "r", fskill: "skill" };
  for (const [i, k] of Object.entries(m)) {
    const el = $("#" + i);
    if (!el) continue;
    el.value = F[k] || "";
    if (i === "fd") {
      if ($("#fd-lbl")) $("#fd-lbl").textContent = el.value ? formatDateChipLabel(el.value) : "Any date";
      if ($("#fd-clr")) $("#fd-clr").style.display = el.value ? "" : "none";
    }
    el.oninput = el.onchange = () => {
      F[k] = el.value;
      if (i === "fd") {
        if ($("#fd-lbl")) $("#fd-lbl").textContent = el.value ? formatDateChipLabel(el.value) : "Any date";
        if ($("#fd-clr")) $("#fd-clr").style.display = el.value ? "" : "none";
      }
      drawList();
    };
  }
  if ($("#fv")) {
    $("#fv").checked = !!F.v;
    $("#fv").onchange = (e) => { F.v = e.target.checked; drawList(); };
  }
  if ($("#fs")) {
    $("#fs").checked = !!F.s;
    $("#fs").onchange = (e) => { F.s = e.target.checked; drawList(); };
  }
  if ($("#ffit")) {
    $("#ffit").checked = !!F.fit;
    $("#ffit").onchange = (e) => { F.fit = e.target.checked; drawList(); };
  }
  if ($("#fo")) {
    $("#fo").value = F.o || "newest";
    $("#fo").onchange = drawList;
  }
  drawList();
}

function myBookedHoursOn(workDate) {
  if (!workDate || role() !== "student") return 0;
  return S.apps
    .filter((a) => a.student_id === S.user?.id && ["Pending", "Accepted", "Completed"].includes(a.status))
    .map((a) => {
      const g = gg(a.gig_id);
      return g && g.d === workDate ? computeApplicationHours(a, g) : 0;
    })
    .reduce((sum, h) => sum + h, 0);
}

let DETAIL_GIG_ID = null;

async function refreshDetailCoverage(id) {
  try {
    const { data } = await sb.auth.getSession();
    const token = data?.session?.access_token;
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const r = await fetch(apiUrl(`/api/shift-coverage/${id}`), { headers });
    if (!r.ok) return;
    const j = await r.json().catch(() => null);
    const g = gg(id);
    if (j?.ok && j.coverage && g && Number(DETAIL_GIG_ID) === Number(id)) {
      const publicRows = (j.coverage.intervals || []).map((iv) => ({
        ...iv,
        total_worker_limit: j.coverage.totalWorkerLimit,
        simultaneous_staff: j.coverage.simultaneousStaff,
        unique_accepted_count: j.coverage.uniqueAcceptedCount,
        partial_coverage_accepted: j.coverage.partialCoverageAccepted,
      }));
      const cov = buildCoverageTimelineFromPublicRows(g, publicRows);
      S.gigCoverage[id] = cov;
      const box = $("#detail-cov-wrap");
      if (box) {
        box.innerHTML = renderShiftCoverageTimeline(cov, { allowPick: true, gig: g });
        syncApplyAvailability(id);
      }
    }
  } catch {}
}

function detail(id) {
  const g = gg(id);
  if (!g) return;
  DETAIL_GIG_ID = g.id;
  S.recent = [g.id, ...S.recent.filter((x) => x !== g.id)].slice(0, 6);
  ss("recent", JSON.stringify(S.recent));

  const r = formatRating(S.emp[g.eid]?.rating);
  const v = ver(g);
  const on = g.mode === "online";
  const bounds = getGigBoundsMinutes(g);
  const hrs = bounds.hours;
  const totalPay = calculatePay(g);
  const expired = isGigExpired(g, tdy());
  const isPast = !!(g.d && g.d < tdy());
  const sm = getGigSchedulingMode(g);
  const gs = getGigStaffingSettings(g);
  const tl = gigTimeline(g);
  const avail = computeSlotAvailability(g, S.apps, S.gigCoverage?.[g.id] || tl);
  const staffSum = summarizeGigStaffing(g, S.apps, S.gigCoverage?.[g.id] || tl);
  const uniqueAcc = staffSum.acceptedCount;
  const ageInfo = role() === "student" ? classifyAccountAge(S.p) : null;
  const minor = !!ageInfo?.isMinor;
  const safetyCheck = role() === "student" ? checkMinorGigSafety(g, S.p, myBookedHoursOn(g.d)) : { allowed: true, reasons: [] };
  const ok = role() === "student" && S.apps.some((x) => x.gig_id === id && x.student_id === S.user?.id && ["Accepted", "Completed"].includes(x.status));
  const unlocked = ok || g.eid === S.user?.id;
  const vp = parseVenuePrivacy(g.loc);
  const whereTxt = on
    ? "Online (remote). Meeting link is shared after acceptance."
    : formatPublicLocation(g, unlocked) + (ok ? " (meetup notes unlocked below)" : !g.loc || (vp.isPrivate && !unlocked) ? " (exact spot shared via chat after acceptance)" : "");
  const mapsQuery =
    vp.isPrivate && !unlocked
      ? `${g.m}, South Cotabato`
      : g.lat != null && g.lng != null
        ? `${g.lat},${g.lng}`
        : (vp.address ? `${vp.address}, ` : "") + g.m + ", South Cotabato";
  const classClash = role() === "student" ? checkClassScheduleConflict(g, getClassSchedule()) : { conflict: false };
  const schedFit = role() === "student" ? checkGigFitsStudentSchedule(g, getPrefs(), getClassSchedule(), mine(), gg) : { fits: true, primaryReason: "" };
  const defStart = sm === "flexible" && tl?.understaffedGaps?.[0] ? tl.understaffedGaps[0].startTime : bounds.startTime;
  const defEnd = sm === "flexible" && tl?.understaffedGaps?.[0] ? tl.understaffedGaps[0].endTime : bounds.endTime;
  const fixedFullCta = `I can work ${formatClockLabel(bounds.startTime)} – ${formatClockLabel(bounds.endTime)} · Apply`;
  const ap = getGigAgePolicy(g);
  const apMeta = AGE_POLICIES[ap] || AGE_POLICIES.daytime_15_plus;

  modal(`<h2>${esc(g.t)}</h2>
    <p>
      ${v ? '<span class="chip v">✔ Verified employer</span>' : '<span class="chip" style="border-style:dashed">⚠ Unverified employer</span>'}
      <span class="chip">${CI[g.c] || "🧰"} ${esc(g.c)}</span>
      <span class="chip">${on ? "💻 Online (15+ Safe)" : "🏢 Physical (15+)"}</span>
      <span class="chip ${ap === "adults_18_plus" ? "warn" : ap === "split_8pm_adults" ? "sun" : "v"}" title="${esc(apMeta.description)}">${esc(apMeta.badge)}</span>
      <span class="chip ${sm === "flexible" ? "sun" : "v"}">${sm === "flexible" ? "🔀 Split-Shift Blocks" : "🕒 Full-Shift Only"}</span>
      ${vp.isPrivate && !on ? '<span class="chip sun">🔒 Private Residence</span>' : !on && vp.address ? '<span class="chip v">🎪 Public Venue</span>' : ""}
      ${expired ? `<span class="chip warn">📅 ${isPast ? "Past date" : "Deadline passed"}</span>` : gs.partialCoverageAccepted ? '<span class="chip sun">✔ Partial Coverage Closed</span>' : avail.shouldWaitlist ? '<span class="chip sun">📋 Waitlist Open</span>' : `<span class="chip v">${uniqueAcc}/${staffSum.positionsRequested} Hired · ${staffSum.remainingPositions} Open</span>`}
      ${minor ? '<span class="chip sun">🛡️ Minor Protected</span>' : ageInfo?.isAdult ? '<span class="chip v">✔ Adult 18+</span>' : ""}
      ${r ? `<a href="#" class="chip sun" style="text-decoration:none" onclick="ecard('${g.eid}');return false">⭐ ${r}</a>` : ""}
    </p>
    ${v ? "" : '<div class="card" style="box-shadow:none;background:var(--pale);margin-bottom:10px"><b>⚠ Awaiting verification</b><br>An admin has not verified this employer yet. You can read the gig, and applying unlocks once verification is complete.</div>'}
    ${expired ? `<div class="warnbox" style="margin-bottom:10px">📅 <b>${isPast ? "Past date" : "Application deadline passed"}:</b> Applications are closed for this listing.</div>` : ""}
    ${gs.partialCoverageAccepted ? `<div class="card" style="box-shadow:none;background:var(--pale);margin-bottom:10px">✔ <b>Partial Coverage Finalized</b> — Employer closed hiring with ${uniqueAcc}/${staffSum.positionsRequested} confirmed workers.</div>` : avail.shouldWaitlist && !expired ? `<div class="card" style="box-shadow:none;background:var(--pale);margin-bottom:10px">📋 <b>All ${staffSum.positionsRequested} position${staffSum.positionsRequested === 1 ? "" : "s"} currently filled (${uniqueAcc}/${staffSum.positionsRequested})</b> — you can still apply to join the <b>Waitlist</b> in case someone withdraws.</div>` : ""}
    ${S.user && !S.user.email_confirmed_at && role() === "student" ? `<div class="warnbox" style="margin-bottom:10px">📧 <b>Email verification required:</b> Confirm your email before applying. <button type="button" class="btn sm sun" onclick="resend('${escJsAttr(S.user.email)}')">Resend link</button></div>` : ""}
    ${classClash.conflict ? `<div class="warnbox" style="margin-bottom:10px">📚 <b>Class Hours Conflict (${esc(classClash.dayName)}):</b> ${esc(classClash.reason)}</div>` : !schedFit.fits ? `<div class="warnbox" style="margin-bottom:10px">⚠️ <b>${esc(schedFit.primaryReason)}</b> — This is a Full-Shift gig with fixed hours. Only apply if you are genuinely free for the full posted shift.</div>` : role() === "student" && getClassSchedule().enabled ? '<p class="chip v" style="margin-bottom:10px">✔ Fits Your Schedule &amp; Class Guard</p>' : ""}
    <p>${esc(g.x)}</p>
    <p>
      <b>Employer:</b> <a href="#" onclick="ecard('${g.eid}');return false">${esc(en(g))}</a><br>
      <b>Where:</b> ${esc(whereTxt)}${on ? "" : ` · <a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}">${vp.isPrivate && !unlocked ? "Town Area Map" : "Directions"}</a> · <a href="#" onclick="focusGigOnMap(${g.id});return false">🗺️ View on Map</a>`}<br>
      <b>When:</b> ${fmt(g.d)}, ${esc(g.h)} (${hrs} hr${hrs === 1 ? "" : "s"})${g.dl ? ` · <b>Apply by:</b> ${fmt(g.dl)}` : ""}<br>
      <b>Age Eligibility:</b> ${esc(apMeta.label)}<br>
      <b>Requirements:</b> ${esc(g.q)}<br>
      <b>Perks:</b> ${esc(g.p)} · <b>Positions:</b> ${uniqueAcc}/${staffSum.positionsRequested} hired (${staffSum.remainingPositions} remaining)<br>
      <b>Payout:</b> GCash, Maya, MariBank, QR Ph, Cash, or Digital Escrow (Giglers keep 100%)
    </p>
    <div id="detail-cov-wrap">${renderShiftCoverageTimeline(tl, { allowPick: role() === "student" || !S.user, gig: g })}</div>
    <div id="pd"></div>
    <div class="card" style="box-shadow:none;background:var(--pale)">
      <b>Pay calculator</b><br>
      ₱${g.r}/hr × <input type="number" id="hrs" value="${hrs}" min="0.5" max="8" step="0.5" style="width:76px;display:inline;padding:3px 8px" oninput="document.getElementById('cp').textContent='₱'+Math.round(${g.r}*this.value)"> hrs = <b class="pay" id="cp">₱${totalPay}</b>
    </div>
    <p class="note">Safety: meet in public or staffed places, ping your emergency contact, and never pay a fee to get a gig. <a href="#" onclick="rep(${id});return false">🚩 Report</a></p>
    ${
      expired
        ? `<p style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="btn alt" onclick="closeM()">Close</button>${g.eid === S.user?.id || role() === "admin" ? `<button type="button" class="btn sm bad" onclick="closeM();rm(${g.id})">🗑️ Delete Gig</button>` : ""}</p>`
        : g.st !== "open" || gs.partialCoverageAccepted
          ? `<p style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="chip">${gs.partialCoverageAccepted ? "Hiring closed (partial coverage accepted)" : `This gig is ${g.st === "filled" ? "fully staffed" : "closed"}`}</span>${g.eid === S.user?.id || role() === "admin" ? `<button type="button" class="btn sm bad" onclick="closeM();rm(${g.id})">🗑️ Delete Gig</button>` : ""}</p>`
          : role() === "employer" || role() === "admin"
            ? `<p style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="note">Log in as a Gigler (student) to apply.</span>${g.eid === S.user?.id || role() === "admin" ? `<button type="button" class="btn sm bad" onclick="closeM();rm(${g.id})">🗑️ Delete Gig</button>` : ""}</p>`
            : !v
              ? '<button class="btn alt" onclick="closeM()">Close</button>'
              : !safetyCheck.allowed
                ? `<div class="warnbox" style="margin:10px 0"><b>🛡️ Blocked by Minor Safety Protocol</b><ul style="margin:6px 0 0 18px">${safetyCheck.reasons.map((rs) => `<li>${esc(rs)}</li>`).join("")}</ul></div><button class="btn alt" onclick="closeM()">Close</button>`
                : `<input type="hidden" id="avd" value="${esc(g.d && g.d >= tdy() ? g.d : tdy())}">
                   <input type="hidden" id="avs" value="${esc(defStart)}">
                   <input type="hidden" id="ave" value="${esc(defEnd)}">
                   ${
                     sm === "full"
                       ? `<div class="card" style="box-shadow:none;background:var(--pale);margin:10px 0">
                            <b>🕒 Full-Shift Only · Fixed Schedule</b>
                            <div style="margin-top:4px;font-weight:800">📅 ${fmt(g.d && g.d >= tdy() ? g.d : tdy())} · ${esc(formatClockLabel(bounds.startTime))} – ${esc(formatClockLabel(bounds.endTime))} (${hrs} hr${hrs === 1 ? "" : "s"} · Est. ₱${totalPay})</div>
                            <p class="note" style="margin:4px 0 0">Every accepted Gigler covers the full shift from start to end.</p>
                          </div>`
                       : `<label>Select your available block (inside ${esc(formatClockLabel(bounds.startTime))} – ${esc(formatClockLabel(bounds.endTime))})</label>
                          <div class="dtp-field-row">
                            <button type="button" class="dtp-trig" id="avd-btn" disabled aria-label="Gig shift date">
                              <span class="dtp-val"><span class="dtp-ico">📅</span><span id="avd-lbl">${esc(formatDateChipLabel(g.d && g.d >= tdy() ? g.d : tdy()))}</span></span>
                              <span class="dtp-sub">Fixed</span>
                            </button>
                            <button type="button" class="dtp-trig" id="avs-btn" onclick="openClockPicker({title:'Available From',value:$('#avs')?.value,targetId:'avs',labelId:'avs-lbl',syncFn:()=>syncApplyAvailability(${id})})" aria-label="Available from">
                              <span class="dtp-val"><span class="dtp-ico">🕒</span><span id="avs-lbl">${esc(formatClockLabel(defStart))}</span></span>
                              <span class="dtp-sub">Dial</span>
                            </button>
                            <button type="button" class="dtp-trig" id="ave-btn" onclick="openClockPicker({title:'Available Until',value:$('#ave')?.value,targetId:'ave',labelId:'ave-lbl',syncFn:()=>syncApplyAvailability(${id})})" aria-label="Available until">
                              <span class="dtp-val"><span class="dtp-ico">🕕</span><span id="ave-lbl">${esc(formatClockLabel(defEnd))}</span></span>
                              <span class="dtp-sub">Dial</span>
                            </button>
                          </div>`
                   }
                   <p class="note" id="av-dur-note" style="margin:6px 0 0"></p>
                   <div id="av-val-warn"></div>
                   <label>Short intro (one-tap Quick Pitch)</label>
                   <div class="quick-pitch">
                     <button type="button" onclick="$('#im').value=this.dataset.p" data-p="Hi! I'm reliable, punctual, and excited to help with ${esc(g.t)}.">⚡ Reliable & punctual</button>
                     <button type="button" onclick="$('#im').value=this.dataset.p" data-p="Good day! I have experience in ${esc(g.c)} and great communication skills.">✨ Experienced</button>
                     <button type="button" onclick="$('#im').value=this.dataset.p" data-p="Hello! I live nearby in ${esc(S.p?.municipality || g.m)} and can arrive early.">📍 Local & ready</button>
                   </div>
                   <input id="im" placeholder="Hi! I'm a reliable Gigler…">
                   <label style="font-weight:600;display:flex;gap:6px;align-items:flex-start"><input type="checkbox" id="ag" style="margin-top:4px"> <span>Work agreement: I reviewed the job requirements (${esc(g.q)}), shift pay (₱${g.r}/hr), and confirm I can work ${sm === "full" ? `${esc(formatClockLabel(bounds.startTime))} – ${esc(formatClockLabel(bounds.endTime))}` : "the confirmed shift"} on time.</span></label>
                   <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
                     <button class="btn sun" id="apply-sub-btn" onclick="apply(${id},this)">${avail.shouldWaitlist ? "Join Waitlist" : sm === "full" ? esc(fixedFullCta) : "Apply for this gig"}</button>
                     <button class="btn" onclick="ask(${id})">💬 Message employer</button>
                     <button class="btn alt" onclick="closeM()">Close</button>
                   </p>`
    }`);
  fillPD(id, unlocked);
  syncApplyAvailability(id);
  refreshDetailCoverage(id);
}

const needStu = () => {
  if (role() !== "student") {
    toast("Log in as a Gigler (student) first.");
    closeM();
    go("login");
    return true;
  }
  return false;
};

async function submitApp(id, av, msg, btn, status = "Pending", s1 = "", e1 = "") {
  if (btn) btn.disabled = true;
  try {
    const fullRow = {
      gig_id: id,
      student_id: S.user.id,
      availability: av,
      avail_start: s1 || null,
      avail_end: e1 || null,
      assigned_start: s1 || null,
      assigned_end: e1 || null,
      message: msg,
      status,
    };
    let r = await sb.from("applications").insert(fullRow);
    if (r.error && /avail_start|avail_end|assigned_start|assigned_end|column/i.test(r.error.message || "")) {
      const fallbackRow = { gig_id: id, student_id: S.user.id, availability: av, message: msg, status };
      r = await sb.from("applications").insert(fallbackRow);
    }
    if (r.error) return toast(r.error.message.includes("one_active") ? "You already applied." : r.error.message);
    closeM();
    confetti(45);
    TB.s = "a";
    await load();
    toast(status === "Waitlisted" ? "Added to Waitlist & employer notified! 📋" : "Application sent & employer informed! Confirmation saved in Notifications. 🐸");
    go("student");
  } finally {
    if (btn) btn.disabled = false;
  }
}

function syncApplyAvailability(gigId = DETAIL_GIG_ID) {
  const s1 = $("#avs")?.value;
  const e1 = $("#ave")?.value;
  const d1 = $("#avd")?.value;
  const note = $("#av-dur-note");
  const warnEl = $("#av-val-warn");
  const subBtn = $("#apply-sub-btn");
  if (!s1 || !e1 || !note) return;
  const g = gg(gigId);
  if (!g) return;
  const stuApps = role() === "student" ? S.apps.filter((a) => a.student_id === S.user?.id) : [];
  const tl = gigTimeline(g);
  const sel = validateStudentShiftSelection(g, { startTime: s1, endTime: e1, workDate: d1 || g.d }, { timeline: tl, studentApps: stuApps, gigLookup: gg, studentProfile: S.p });

  note.textContent = sel.selectedHours > 0
    ? `Selected shift: ${formatClockLabel(sel.startTime)} – ${formatClockLabel(sel.endTime)} (${sel.selectedHours} hr${sel.selectedHours === 1 ? "" : "s"} · Est. ₱${sel.estimatedPay})`
    : "Select a valid shift window.";
  if (warnEl) {
    if (!sel.ok) {
      warnEl.innerHTML = `<div class="warnbox" style="margin-top:8px">⛔ ${esc(sel.errors[0])}</div>`;
    } else if (sel.shouldWaitlist) {
      warnEl.innerHTML = `<div class="card" style="box-shadow:none;background:var(--pale);margin-top:8px;padding:8px 10px">📋 ${sel.totalWorkerLimitReached ? "Total Worker Limit is currently full" : "All workers needed during this window are currently filled"} — submitting joins the <b>Waitlist</b>.</div>`;
    } else if (sel.pendingOverlap) {
      warnEl.innerHTML = `<div class="note" style="margin-top:6px">⚠️ Note: You also have a pending application on this date (${esc(sel.pendingOverlap.gig.t)}). Only one can be accepted for overlapping hours.</div>`;
    } else {
      warnEl.innerHTML = "";
    }
  }
  if (subBtn) {
    const smNow = getGigSchedulingMode(g);
    const boundsNow = getGigBoundsMinutes(g);
    subBtn.textContent = sel.shouldWaitlist
      ? "Join Waitlist"
      : smNow === "full"
        ? `I can work ${formatClockLabel(boundsNow.startTime)} – ${formatClockLabel(boundsNow.endTime)} · Apply`
        : "Apply for this gig";
  }
}

async function apply(id, btn) {
  if (needStu()) return;
  if (!S.user?.email_confirmed_at) {
    verifyModal(S.user?.email || "", true);
    return toast("Please verify your email address before applying.");
  }
  if (S.p?.suspended) return toast("Your account is suspended.");
  const g = gg(id);
  if (!g) return;
  if (isGigExpired(g, tdy())) return toast("This gig's deadline or shift date has already passed.");
  if (g.st !== "open" || g.pca) return toast("This gig is closed.");
  if (!ver(g)) return toast("This employer isn't verified yet.");
  const conflict = hasCrossRoleConflict({
    userId: S.user.id,
    email: S.user.email,
    phone: S.p?.phone,
    targetUserId: g.eid,
    existingProfiles: Object.values(S.emp).concat(S.profs || []),
  });
  if (conflict.conflict) return toast(conflict.reason);
  if (!S.p?.birthdate) {
    toast("Please add your birthdate first.");
    setupModal();
    return;
  }
  const d1 = g.d || $("#avd")?.value || tdy();
  const s1 = $("#avs")?.value;
  const e1 = $("#ave")?.value;
  if (d1 < tdy()) return toast("Choose today or a future availability date.");

  const stuApps = S.apps.filter((a) => a.student_id === S.user.id);
  const tl = gigTimeline(g);
  const sel = validateStudentShiftSelection(
    g,
    { startTime: s1, endTime: e1, workDate: d1 },
    { timeline: tl, studentApps: stuApps, gigLookup: gg, studentProfile: S.p }
  );
  if (!sel.ok) return toast(sel.errors[0]);

  const minorCheck = checkMinorGigSafety({ ...g, d: d1, stt: sel.startTime, ett: sel.endTime }, S.p, myBookedHoursOn(d1));
  if (!minorCheck.allowed) return toast(minorCheck.reasons[0]);
  if (!can()) return toast("Guardian consent with all 3 uploaded documents is needed first.");
  const quota = checkFairUsageQuota("student_daily_apply", stuApps, { todayKey: tdy() });
  if (!quota.allowed) {
    return toast(`Fair-usage limit reached (${quota.used}/${quota.limit} applications today). Resets tomorrow!`);
  }
  const av = `${fmt(d1)}, ${t12(sel.startTime)} – ${t12(sel.endTime)}`;
  if (!$("#ag").checked) return toast("Please accept the work agreement.");
  const msg = $("#im")?.value || "";
  const targetStatus = sel.shouldWaitlist ? "Waitlisted" : "Pending";

  // Server-side cross-role & shift coverage validation
  let serverValidated = false;
  try {
    const { data } = await sb.auth.getSession();
    const token = data?.session?.access_token;
    if (token) {
      const vr = await fetch(apiUrl("/api/shift-validate"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: "apply", gigId: id, startTime: sel.startTime, endTime: sel.endTime }),
      });
      if (!vr.ok && vr.status < 500) {
        const vj = await vr.json().catch(() => ({}));
        return toast(vj.error || "Selected hours conflict or are no longer available.");
      }
      if (vr.ok) serverValidated = true;
    }
  } catch {}
  if (!serverValidated) {
    try {
      const crRes = await sb.rpc("check_cross_role_conflict", { p_gig_id: id });
      if (!crRes.error && crRes.data?.conflict) {
        return toast(crRes.data.reason || "Self-dealing blocked.");
      }
    } catch {}
  }

  const classClash = checkClassScheduleConflict({ ...g, d: d1, stt: sel.startTime, ett: sel.endTime }, getClassSchedule());
  if (classClash.conflict) {
    confirmBox("📚 Class Hours Conflict", `${classClash.reason} Shift pay: ₱${g.r}/hr (${sel.selectedHours} hrs = ₱${sel.estimatedPay}). Proceed only on vacant/free period.`, "Confirm Vacant / Apply", () => submitApp(id, av, msg, btn, targetStatus, sel.startTime, sel.endTime));
    return;
  }
  if (sel.pendingOverlap) {
    const clash = sel.pendingOverlap.gig;
    confirmBox("Pending Schedule Overlap", `You already have a pending application for "${clash.t}" on ${fmt(d1)}. Pay for this shift: ₱${sel.estimatedPay} (${sel.selectedHours} hrs). Apply anyway?`, "Apply anyway", () => submitApp(id, av, msg, btn, targetStatus, sel.startTime, sel.endTime));
    return;
  }
  confirmBox(
    targetStatus === "Waitlisted" ? "📋 Join Gig Waitlist" : "✔ Confirm Shift & Pay Summary",
    `${targetStatus === "Waitlisted" ? "All slots are currently filled, so you'll be placed on the Waitlist. " : ""}Shift: ${fmt(d1)} · ${formatClockLabel(sel.startTime)} – ${formatClockLabel(sel.endTime)} (${sel.selectedHours} hrs) · Est. Pay: ₱${sel.estimatedPay} (₱0 fee). Submit now?`,
    targetStatus === "Waitlisted" ? "Join Waitlist" : "Confirm & Apply",
    () => submitApp(id, av, msg, btn, targetStatus, sel.startTime, sel.endTime)
  );
}

function ask(id) {
  if (needStu()) return;
  closeM();
  openThread(id + "|" + S.user.id);
}

function rep(id) {
  if (!S.user) {
    toast("Log in to report a gig.");
    closeM();
    go("login");
    return;
  }
  const g = gg(id);
  modal(`<h2>🚩 Report gig</h2>
    <p class="note">Reporting <b>${esc(g?.t || "this gig")}</b>. Admins review every report.</p>
    <form onsubmit="submitRep(event,${id})">
      <label>Reason</label>
      <select name="cat" required>
        <option>Asks for placement fee or money</option>
        <option>Suspicious or fake listing</option>
        <option>Pay below minimum or misleading hours</option>
        <option>Unsafe or inappropriate work</option>
        <option>Other concern</option>
      </select>
      <label>Details</label>
      <textarea name="details" required minlength="5" maxlength="500" placeholder="Tell admins what happened…"></textarea>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button class="btn bad">Submit report</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
}

async function submitRep(e, id) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const b = e.target.querySelector("button.bad");
  if (b) b.disabled = true;
  try {
    const reason = `${f.cat}: ${(f.details || "").trim()}`;
    const r = await sb.from("reports").insert({ gig_id: id, reporter_id: S.user.id, reason });
    if (r.error) return toast(r.error.message);
    closeM();
    toast("Report sent to admins. Salamat for keeping Giglet safe!");
  } finally {
    if (b) b.disabled = false;
  }
}

/* ---------- Check-in code & "I Arrived Safely" ---------- */
function readPinFails(appId) {
  const store = readStore(PIN_ATTEMPT_KEY, {});
  return Array.isArray(store?.[String(appId)]) ? store[String(appId)] : [];
}
function recordPinFail(appId) {
  const store = readStore(PIN_ATTEMPT_KEY, {});
  const key = String(appId);
  const now = Date.now();
  const next = (Array.isArray(store[key]) ? store[key] : []).filter((t) => now - Number(t) < 900000);
  next.push(now);
  writeStore(PIN_ATTEMPT_KEY, { ...(store || {}), [key]: next.slice(-8) });
  return next;
}
function clearPinFails(appId) {
  const store = readStore(PIN_ATTEMPT_KEY, {});
  if (store && store[String(appId)]) {
    const next = { ...store };
    delete next[String(appId)];
    writeStore(PIN_ATTEMPT_KEY, next);
  }
}

function checkInPrompt(appId, gigId) {
  const lock = computePinAttemptThrottle(readPinFails(appId), Date.now());
  if (lock.locked) {
    return toast(`Too many wrong check-in PIN attempts. Try again in ${lock.remainingMinutes} min.`);
  }
  modal(`<h2>📍 Check in to your gig</h2>
    <p class="note">Ask the employer in person when you arrive for your single-gig <b>4-digit check-in PIN</b>. Never check in remotely before arriving.</p>
    <label>4-digit check-in PIN</label>
    <input id="chk_code" inputmode="numeric" maxlength="4" autocomplete="off" value="" placeholder="Enter 4-digit PIN from employer">
    <p style="margin-top:12px">
      <button class="btn sun" onclick="confirmCheckIn(${appId})">Confirm Check-in</button>
      <button class="btn alt" onclick="closeM()">Cancel</button>
    </p>`);
  setTimeout(() => $("#chk_code")?.focus(), 40);
}

async function confirmCheckIn(appId) {
  const lock = computePinAttemptThrottle(readPinFails(appId), Date.now());
  if (lock.locked) {
    return toast(`Too many wrong check-in PIN attempts. Wait ${lock.remainingMinutes} min.`);
  }
  const val = ($("#chk_code")?.value || "").replace(/\D/g, "").slice(0, 4);
  if (val.length !== 4) return toast("Enter the 4-digit check-in PIN from your employer.");
  const a = S.apps.find((x) => x.id === appId);
  const g = a ? gg(a.gig_id) : null;
  if (!a || !g) return toast("Gig record not found.");
  const win = validateCheckInWindow(g, a, new Date());
  if (!win.ok) return toast(win.reason);

  // Server-enforced check-in PIN & Manila server-time verification (never validated in browser JS)
  let verifiedOk = false;
  let alreadyLoggedByRpc = false;
  let serverCheckCalled = false;

  try {
    const { data } = await sb.auth.getSession();
    const token = data?.session?.access_token;
    if (!token) return toast("Please log in again to verify your check-in PIN.");
    const vr = await fetch(apiUrl("/api/shift-validate"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action: "verify_pin", gigId: g.id, applicationId: appId, pin: val }),
    });
    if (vr.status !== 503 && vr.status !== 502 && vr.status !== 404) {
      serverCheckCalled = true;
      const vj = await vr.json().catch(() => ({}));
      if (vr.ok && vj.ok === true) {
        verifiedOk = true;
      } else if (vr.status === 429) {
        return toast(vj.error || "Too many check-in attempts. Please wait 15 minutes.");
      } else if (vr.status === 409) {
        return toast(vj.error || "Check-in window is not currently open.");
      } else {
        const fails = recordPinFail(appId);
        const th = computePinAttemptThrottle(fails, Date.now());
        return toast(vj.error || (th.locked ? `PIN locked for ${th.remainingMinutes} min after repeated wrong tries.` : `Check-in PIN doesn't match (${th.attemptsRemaining} tries left).`));
      }
    }
  } catch {}

  if (!serverCheckCalled) {
    try {
      const rpcPin = await sb.rpc("verify_application_checkin_pin", { p_app_id: appId, p_pin: val });
      if (!rpcPin.error && rpcPin.data) {
        serverCheckCalled = true;
        if (rpcPin.data.ok === true) {
          verifiedOk = true;
          alreadyLoggedByRpc = true;
        } else {
          if (!rpcPin.data.locked) recordPinFail(appId);
          return toast(rpcPin.data.error || "Check-in PIN doesn't match.");
        }
      }
    } catch {}
  }

  if (!verifiedOk) {
    return toast("Check-in PIN could not be verified with the server. Refresh and try again.");
  }

  clearPinFails(appId);
  closeM();
  if (alreadyLoggedByRpc) {
    await load();
    confetti(35);
    toast(win.isLate ? `Checked in (${win.lateMinutes} min after shift start). Logged!` : "Checked in! 🐸");
    render();
  } else {
    await chk(appId, "checked_in");
    if (win.isLate) toast(`Checked in (${win.lateMinutes} min after shift start). Logged!`);
  }
}

function arrivedSafely(appId) {
  const a = S.apps.find((x) => x.id === appId);
  const g = a ? gg(a.gig_id) : null;
  const ecName = S.p?.emergency_contact || "your emergency contact";
  const ecPhone = S.p?.emergency_phone || "";
  const msg = `Hi ${ecName}! I arrived safely at my Giglet gig "${g?.t || "Gig"}" in ${g?.m || "South Cotabato"} (${g?.h || ""}).`;
  modal(`<h2>🛡️ I Arrived Safely</h2>
    <p>Let <b>${esc(ecName)}</b>${ecPhone ? ` (${esc(ecPhone)})` : ""} know you arrived safely.</p>
    <div class="card" style="background:var(--pale);box-shadow:none">${esc(msg)}</div>
    <p style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
      ${ecPhone ? `<a class="btn sun" href="sms:${esc(ecPhone)}?body=${encodeURIComponent(msg)}">📱 Open SMS</a>` : ""}
      <button class="btn" onclick="navigator.clipboard?.writeText(${JSON.stringify(msg)});toast('Safety message copied!')">Copy message</button>
      <button class="btn alt" onclick="closeM()">Close</button>
    </p>`);
}

/* ---------- Employer Helpers ---------- */
const TPLS = [
  ["Booth assistant", "Events & Bazaars", 3, 100, 2, "Friendly, responsible", "Set up the booth, greet customers, hand out samples and help pack up.", "physical", 1],
  ["Document encoder (Physical)", "Encoding", 4, 90, 1, "Fast, accurate typing", "Encode forms into spreadsheets. Laptop provided on site.", "physical", 1],
  ["Product packer & labeler", "Packing & Inventory", 4, 85, 3, "Careful and neat", "Pack and label products for orders.", "physical", 1],
  ["Flyer distributor", "Flyers & Promo", 3, 80, 4, "Outgoing, daytime", "Hand out flyers around the area during daytime hours.", "physical", 2],
  ["Tutor (1 student · Private Home)", "Tutoring", 2, 150, 1, "Patient, strong in subject", "Review lessons with a student. A parent is present.", "physical", 1],
  ["Inventory helper", "Store Helper", 4, 95, 2, "Organized and honest", "Count and tag stock and tidy shelves.", "physical", 1],
  ["Food stall crew", "Food Stall", 4, 90, 2, "Clean and quick", "Serve customers and handle orders at a food stall.", "physical", 1],
  ["Event photo assistant", "Creative", 4, 120, 1, "Basic photo skills", "Assist the photographer and tag photos.", "physical", 1],
  ["💻 Online Video Editor (Reels / TikTok)", "Creative", 4, 130, 1, "CapCut or Premiere · 15+ safe daytime", "Edit 3–5 short promotional clips with subtitles and clean transitions from home.", "online", 1],
  ["💻 Canva Poster & Social Media Designer", "Creative", 3, 120, 1, "Canva / clean layout · 15+ safe daytime", "Design 4 matching promo posters and story cards remotely.", "online", 1],
  ["💻 Online Spreadsheet & Data Encoder", "Encoding", 4, 100, 2, "Fast accurate typing · 15+ safe daytime", "Encode scanned receipts and sign-up sheets into Google Sheets remotely.", "online", 1],
  ["💻 Online Chat & Content Coordinator", "Creative", 4, 110, 1, "Clear Tagalog/English · 15+ safe daytime", "Organize caption drafts, reply to customer FAQs, and prep content calendars online.", "online", 1],
];

function buildPerksPickerHtml(prefix = "post", rawPerks = "", fieldName = null) {
  const parsed = parsePerksValue(rawPerks);
  const nameAttr = fieldName || (prefix === "post" ? "p" : "perks");
  const composed = composePerksValue(parsed.selected, parsed.custom);
  return `<div class="perks-picker" id="${prefix}-perks-picker">
    <input type="hidden" name="${esc(nameAttr)}" id="${prefix}-perks-val" value="${esc(composed)}">
    <div class="perks-grid">
      ${PERK_PRESETS.map((pk) => {
        const on = parsed.selected.includes(pk.label);
        return `<label class="perks-chip-opt ${on ? "active" : ""}">
          <input type="checkbox" value="${esc(pk.label)}" ${on ? "checked" : ""} onchange="togglePerkPreset('${prefix}',this)">
          <span>${pk.icon} ${esc(pk.label)}</span>
        </label>`;
      }).join("")}
    </div>
    <div class="perks-custom-row">
      <input type="text" id="${prefix}-perks-custom" maxlength="80" value="${esc(parsed.custom)}" placeholder="Type your own perk (optional, e.g. Wi-Fi access, free dinner)" oninput="syncPerksPicker('${prefix}')">
    </div>
  </div>`;
}

function togglePerkPreset(prefix, cb) {
  const box = $(`#${prefix}-perks-picker`);
  if (!box || !cb) return;
  if (cb.checked && cb.value === "Free Lunch + Snacks") {
    box.querySelectorAll('input[type="checkbox"]').forEach((x) => {
      if (x.value === "Free Lunch" || x.value === "Free Snacks / Merienda") x.checked = false;
    });
  } else if (cb.checked && (cb.value === "Free Lunch" || cb.value === "Free Snacks / Merienda")) {
    box.querySelectorAll('input[type="checkbox"]').forEach((x) => {
      if (x.value === "Free Lunch + Snacks") x.checked = false;
    });
  }
  syncPerksPicker(prefix);
}

function syncPerksPicker(prefix) {
  const box = $(`#${prefix}-perks-picker`);
  if (!box) return;
  const checked = [];
  box.querySelectorAll('input[type="checkbox"]').forEach((x) => {
    x.closest(".perks-chip-opt")?.classList.toggle("active", x.checked);
    if (x.checked) checked.push(x.value);
  });
  const custom = $(`#${prefix}-perks-custom`)?.value || "";
  const hidden = $(`#${prefix}-perks-val`);
  if (hidden) hidden.value = composePerksValue(checked, custom);
  if (prefix === "post") est();
}

function tpl(i) {
  if (i === "") return;
  const tp = TPLS[+i];
  const f = document.querySelector("#app form[onsubmit^=postGig]");
  if (!f || !tp) return;
  const set = (n, v) => { const el = f.elements[n]; if (el) el.value = v; };
  const mode = tp[7] || "physical";
  set("mode", mode);
  empModeSw(mode);
  set("t", tp[0]);
  set("c", tp[1]);
  set("st", "09:00");
  const e = 9 * 60 + Math.round(tp[2] * 60);
  const etVal = pad2(Math.floor(e / 60)) + ":" + pad2(e % 60);
  set("et", etVal);
  if ($("#post-st-lbl")) $("#post-st-lbl").textContent = formatClockLabel("09:00");
  if ($("#post-et-lbl")) $("#post-et-lbl").textContent = formatClockLabel(etVal);
  const twl = tp[4] ?? 1;
  set("twl", twl);
  const sm = normalizeSchedulingMode(f.elements.scheduling_mode?.value || "full");
  const simVal = sm === "full" ? twl : (tp[8] ?? 1);
  set("n", simVal);
  if ($("#post-sim-vis")) $("#post-sim-vis").value = simVal;
  set("q", tp[5]);
  set("x", tp[6]);
  set("r", tp[3]);
  est();
}

function onWorkerLimitInput(inp) {
  const f = inp?.form || document.querySelector("#app form[onsubmit^=postGig]");
  if (f) {
    const sm = normalizeSchedulingMode(f.elements.scheduling_mode?.value || "full");
    const twl = Math.max(1, Math.min(50, Math.round(Number(inp?.value) || 1)));
    if (sm === "full") {
      if (f.elements.n) f.elements.n.value = String(twl);
      if ($("#post-sim-vis")) $("#post-sim-vis").value = String(twl);
    }
  }
  est();
}

function onSimStaffInput(visEl) {
  const f = visEl?.form || document.querySelector("#app form[onsubmit^=postGig]");
  const val = Math.max(1, Math.min(50, Math.round(Number(visEl?.value) || 1)));
  if (f?.elements?.n) f.elements.n.value = String(val);
  est();
}

function onPostSchedModeChange(radioEl) {
  document.querySelectorAll(".shift-mode-card").forEach((c) => c.classList.remove("active"));
  radioEl?.closest(".shift-mode-card")?.classList.add("active");
  const f = radioEl?.form || document.querySelector("#app form[onsubmit^=postGig]");
  const sm = normalizeSchedulingMode(radioEl?.value || "full");
  const twl = Math.max(1, Math.min(50, Math.round(Number(f?.elements?.twl?.value) || 1)));
  const simWrap = $("#post-sim-opt-wrap");
  if (simWrap) simWrap.style.display = sm === "flexible" ? "" : "none";
  if (f?.elements?.n) {
    const nextSim = sm === "full" ? twl : 1;
    f.elements.n.value = String(nextSim);
    if ($("#post-sim-vis")) $("#post-sim-vis").value = String(nextSim);
  }
  est();
}

function onPostAgePolicyChange(radioEl) {
  document.querySelectorAll(".age-policy-card").forEach((c) => c.classList.remove("active"));
  radioEl?.closest(".age-policy-card")?.classList.add("active");
  est();
}

function est() {
  const f = document.querySelector("#app form[onsubmit^=postGig]");
  const el = $("#est");
  if (!f || !el) return;
  const r = +f.elements.r.value || 0;
  const s = f.elements.st.value;
  const e2 = f.elements.et.value;
  const sm = normalizeSchedulingMode(f.elements.scheduling_mode?.value || "full");
  const ap = normalizeGigAgePolicy(f.elements.age_policy?.value || "daytime_15_plus");
  const apInfo = AGE_POLICIES[ap] || AGE_POLICIES.daytime_15_plus;
  const twlRaw = Number(f.elements.twl?.value);
  const twl = Number.isFinite(twlRaw) && twlRaw >= 1 ? Math.round(twlRaw) : 1;
  const nRaw = Number(f.elements.n?.value);
  const n = sm === "full" ? twl : (Number.isFinite(nRaw) && nRaw >= 1 ? Math.round(nRaw) : 1);
  if (f.elements.n && sm === "full") f.elements.n.value = String(twl);
  const bounds = s && e2 ? getGigBoundsMinutes({ start_time: s, end_time: e2, age_policy: ap }) : { hours: 0, spansMidnight: false };
  const h = bounds.hours || 0;
  const cleanH = Math.round(h * 100) / 100;
  const cost = estimateGigCostBreakdown({ rate: r, hours: cleanH, workers: twl, simultaneousStaff: n, totalWorkerLimit: twl, expectedWorkers: twl, feePerGig: FEE });
  const smLabel = sm === "flexible" ? "🔀 Split-Shift" : "🕒 Full-Shift Only";
  const limitErr = sm === "flexible" && twl < n ? ` <span class="badx">Total Students Needed (${twl}) cannot be lower than workers on duty at once (${n}).</span>` : "";
  const mealBreak = evaluateMinorBreakNeed(cleanH, f.elements.break_policy?.value || "", f.elements.q?.value || "");
  const mealNote = mealBreak.needsMealBreak && !mealBreak.compliantForEightHours
    ? `<br><span class="txt-warn" style="font-weight:700">🍽️ ${esc(mealBreak.advisory)}</span>`
    : "";
  el.innerHTML =
    r && h > 0
      ? `<b>${smLabel} Plan · ${esc(apInfo.shortLabel)}:</b> ${twl} student${twl === 1 ? "" : "s"} · ${cleanH}h (${formatClockLabel(s)} – ${formatClockLabel(e2)}${bounds.spansMidnight ? " next day" : ""})<br>
         Est. Total Worker Wages: <b>₱${cost.totalStudentWages.toLocaleString()}</b> (${cleanH}h × ₱${r}/hr × ${sm === "full" ? twl : n})<br>
         <b>Giglet Service Fee Cap:</b> ₱${FEE} × completed unique student = <b>max ₱${cost.maxPlatformFee}</b> (${twl} × ₱${FEE} max · cancelled/no-show = ₱0).${r < MIN_RATE ? ` <span class="badx">Minimum is ₱${MIN_RATE}/hr.</span>` : ""}${h > 8 ? ' <span class="badx">Max 8 hours.</span>' : ""}${limitErr}${mealNote}`
      : "Set Gig Start and End Time, rate, and Total Students Needed to see wage &amp; ₱20 per completed worker-gig fee breakdown.";
}

function empModeSw(mode) {
  const on = mode === "online";
  const w = $("#emp-mu-wrap");
  const lw = $("#emp-loc-wrap");
  const locIn = $("#post-loc-addr");
  if (w) w.style.display = on ? "none" : "";
  if (lw) lw.style.display = on ? "none" : "";
  if (locIn) locIn.required = !on;
  if (!on) {
    setTimeout(() => {
      if (POST_MAP) POST_MAP.invalidateSize();
      else {
        const lat = parseFloat($("#post-lat")?.value);
        const lng = parseFloat($("#post-lng")?.value);
        const town = $("#post-mu")?.value || "Koronadal City";
        initPinPicker("post", Number.isFinite(lat) ? lat : null, Number.isFinite(lng) ? lng : null, town);
      }
    }, 60);
  }
}

function destroyPinPicker() {
  if (POST_MAP) {
    try { POST_MAP.remove(); } catch {}
    POST_MAP = null;
    POST_MARKER = null;
  }
}

function updatePinInputs(prefix, lat, lng, town) {
  const latEl = $(`#${prefix}-lat`);
  const lngEl = $(`#${prefix}-lng`);
  const lbl = $(`#${prefix}-pin-label`);
  if (latEl) latEl.value = lat.toFixed(6);
  if (lngEl) lngEl.value = lng.toFixed(6);
  if (lbl) lbl.textContent = `📍 Exact pin set${town ? ` in ${town}` : ""} (${lat.toFixed(4)}, ${lng.toFixed(4)}) — drag or tap map to adjust`;
}

function initPinPicker(prefix = "post", initLat = null, initLng = null, town = "Koronadal City") {
  const box = $(`#${prefix}-pin-map`);
  if (!box || !window.L) return;
  destroyPinPicker();
  const base = MU[town] || [6.503, 124.847];
  const lat = Number.isFinite(initLat) ? initLat : base[0];
  const lng = Number.isFinite(initLng) ? initLng : base[1];
  POST_MAP = L.map(box, { zoomControl: true }).setView([lat, lng], 14);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "© OpenStreetMap" }).addTo(POST_MAP);
  POST_MARKER = L.marker([lat, lng], { draggable: true }).addTo(POST_MAP);
  const sync = (ll) => updatePinInputs(prefix, ll.lat, ll.lng, $(`#${prefix}-mu`)?.value || town);
  POST_MARKER.on("dragend", () => sync(POST_MARKER.getLatLng()));
  POST_MAP.on("click", (ev) => {
    POST_MARKER.setLatLng(ev.latlng);
    sync(ev.latlng);
  });
  setTimeout(() => POST_MAP?.invalidateSize(), 80);
}

function onTownChangePost(town, prefix = "post") {
  const c = MU[town];
  if (!c) return;
  updatePinInputs(prefix, c[0], c[1], town);
  if (POST_MAP && POST_MARKER) {
    POST_MARKER.setLatLng(c);
    POST_MAP.flyTo(c, 14);
  }
}

async function geocodeGigPin(prefix = "post") {
  const qRaw = ($(`#${prefix}-loc-addr`)?.value || "").trim();
  const town = $(`#${prefix}-mu`)?.value || "Koronadal City";
  if (!qRaw) return toast("Type a venue, street, or barangay first.");
  const btn = $(`#${prefix}-find-pin`);
  if (btn) { btn.disabled = true; btn.textContent = "Finding…"; }
  try {
    const query = `${qRaw}, ${town}, South Cotabato, Philippines`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=ph&viewbox=124.3,6.8,125.4,5.9&q=${encodeURIComponent(query)}`;
    const r = await fetch(url);
    const data = r.ok ? await r.json() : [];
    if (Array.isArray(data) && data[0]) {
      const lat = parseFloat(data[0].lat);
      const lng = parseFloat(data[0].lon);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        updatePinInputs(prefix, lat, lng, town);
        if (POST_MAP && POST_MARKER) {
          POST_MARKER.setLatLng([lat, lng]);
          POST_MAP.flyTo([lat, lng], 16);
        }
        toast("Found address on map! Drag pin slightly if needed 📍");
        return;
      }
    }
    toast("Landmark not in map search — drag or tap the map pin directly to set the exact spot!");
  } catch {
    toast("Map lookup offline — tap or drag the pin on the map manually.");
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "📍 Find on Map"; }
  }
}

async function postGig(e) {
  e.preventDefault();
  if (!S.user?.email_confirmed_at) {
    verifyModal(S.user?.email || "", true);
    return toast("Verify your email address first before publishing a gig.");
  }
  if (S.p?.suspended) return toast("Your employer account is suspended.");
  if (role() === "employer" && !S.p?.verified) {
    const msg = S.p?.verification_path
      ? "Your business document is awaiting manual Admin verification before publishing gigs."
      : "Upload your Business Permit, DTI, Barangay Clearance, or Gov ID and wait for Admin verification before publishing gigs.";
    toast(msg);
    document.querySelector(".vfile")?.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  const f = Object.fromEntries(new FormData(e.target));
  const b = e.target.querySelector("button.sun");
  const on = f.mode === "online";
  const agePolicy = normalizeGigAgePolicy(f.age_policy || "daytime_15_plus");
  const shiftBounds = getGigBoundsMinutes({ start_time: f.st, end_time: f.et, age_policy: agePolicy });
  const hrs = shiftBounds.hours;
  const rawAddr = on ? "" : (f.loc_addr || "").trim();
  const isPrivateVenue = !on && !!f.is_private_venue;
  const locAddr = on ? null : buildPublicLocationValue(rawAddr, isPrivateVenue);
  if (!on && !f.m) return toast("Choose a city or municipality.");
  if (f.cn && !isPH(f.cn)) return toast("Contact number must be 11 digits starting with 09.");
  const exactLatVal = !on && f.lat !== "" && Number.isFinite(Number(f.lat)) ? Number(f.lat) : null;
  const exactLngVal = !on && f.lng !== "" && Number.isFinite(Number(f.lng)) ? Number(f.lng) : null;
  const latVal = isPrivateVenue && exactLatVal != null ? Math.round(exactLatVal * 100) / 100 : exactLatVal;
  const lngVal = isPrivateVenue && exactLngVal != null ? Math.round(exactLngVal * 100) / 100 : exactLngVal;

  const myGigs = S.gigs.filter((g) => g.eid === S.user.id);
  const overdueShiftCheck = hasOverdueUnconfirmedShifts(S.apps, myGigs, S.user.id, new Date());
  if (overdueShiftCheck.locked) {
    toast(`Confirm completion or report no-show for ${overdueShiftCheck.count} overdue checked-in shift(s) before posting new gigs.`);
    TB.e = "a";
    render();
    return;
  }
  const pendingAppIds = getFeeSettlements().flatMap((x) => Array.isArray(x.appIds) ? x.appIds : []);
  const inv = computeInvoiceBillingSummary(S.apps, myGigs, S.user.id, FEE, { todayIso: tdy(), pendingSettlementAppIds: pendingAppIds });
  if (inv.isPostingLocked) {
    toast(`Please settle your ₱${inv.dueFeesPhp} platform fees before posting new gigs.`);
    TB.e = "f";
    render();
    return;
  }

  const empQuota = checkFairUsageQuota("employer_open_gigs", myGigs, { verified: !!S.p?.verified });
  if (!empQuota.allowed) {
    return toast(`Fair-usage limit: up to ${empQuota.limit} active gigs open at once. Close or complete one under My listings first.`);
  }

  const schedulingMode = normalizeSchedulingMode(f.scheduling_mode || "full");
  const totalWorkerLimit = Math.round(+f.twl || 0);
  const simultaneousStaff = schedulingMode === "full" ? totalWorkerLimit : Math.max(1, Math.round(+f.n || 1));
  const breakNote = String(f.break_policy || "").trim();
  const reqCombined = [String(f.q || "").trim(), breakNote].filter(Boolean).join(" · ");
  const gigPostDraft = {
    title: f.t,
    description: f.x,
    requirements: reqCombined,
    mode: f.mode,
    scheduling_mode: schedulingMode,
    age_policy: agePolicy,
    location_address: rawAddr,
    work_date: f.d,
    application_deadline: f.dl || f.d,
    start_time: f.st,
    end_time: f.et,
    rate: +f.r,
    slots: simultaneousStaff,
    simultaneous_staff: simultaneousStaff,
    total_worker_limit: totalWorkerLimit,
    affordability_confirmed: !!f.affordability_confirmed,
  };
  const vRes = validateGigPostingInput(
    gigPostDraft,
    { ...S.p, email_verified: !!S.user?.email_confirmed_at },
    myGigs,
    tdy()
  );
  if (!vRes.ok) return toast(vRes.errors[0]);

  // Backend validation of both Total Worker Limit and Simultaneous Staffing
  try {
    const { data } = await sb.auth.getSession();
    const token = data?.session?.access_token;
    if (token) {
      const vr = await fetch(apiUrl("/api/shift-validate"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: "validate_post", gig: gigPostDraft }),
      });
      if (!vr.ok && vr.status < 500) {
        const vj = await vr.json().catch(() => ({}));
        return toast(vj.error || "Invalid staffing settings.");
      }
    }
  } catch {}

  const basePayload = {
    employer_id: S.user.id,
    title: f.t.trim(),
    category: f.c,
    municipality: on ? "Online" : f.m,
    mode: f.mode || "physical",
    scheduling_mode: schedulingMode,
    age_policy: agePolicy,
    work_date: f.d,
    application_deadline: f.dl || f.d,
    hours_text: t12(f.st) + " – " + t12(f.et) + (shiftBounds.spansMidnight ? " (+1d)" : ""),
    start_time: f.st,
    end_time: f.et,
    hours: hrs,
    rate: +f.r,
    slots: simultaneousStaff,
    simultaneous_staff: simultaneousStaff,
    total_worker_limit: totalWorkerLimit,
    perks: (f.p || "").trim() || null,
    requirements: reqCombined,
    description: (f.x || "").trim(),
    affordability_confirmed: !!f.affordability_confirmed,
  };

  const troll = detectTrollOrFakeGig({ ...basePayload, location_address: rawAddr }, S.p, S.gigs);
  if (troll.risk === "block") {
    return toast(troll.reasons[0] || "Listing blocked by Anti-Troll & Booth Safety filter.");
  }

  if (b) b.disabled = true;
  try {
    const flaggedFields = troll.risk === "flag" ? { review_status: "flagged", review_note: troll.summary.slice(0, 240) } : {};
    const r = await sb
      .from("gigs")
      .insert({ ...basePayload, ...flaggedFields, location_address: locAddr, lat: latVal, lng: lngVal })
      .select("id,review_status,review_note")
      .single();
    if (r.error) return toast(r.error.message);

    if (troll.risk === "flag" && r.data?.id) {
      sb.rpc("log_minor_safety_alert", {
        p_student_id: S.user.id,
        p_kind: "troll_or_fake_booth",
        p_severity: "warn",
        p_detail: troll.summary.slice(0, 240),
        p_gig_id: r.data.id,
      }).catch(() => {});
    }

    const privAddr = (f.addr || rawAddr || "").trim();
    if (privAddr || rawAddr || exactLatVal != null || f.cp || f.cn || f.ins) {
      const privPayload = {
        gig_id: r.data.id,
        address: privAddr || rawAddr,
        exact_address: rawAddr || privAddr,
        exact_lat: exactLatVal,
        exact_lng: exactLngVal,
        contact_person: f.cp,
        contact_number: f.cn,
        instructions: f.ins,
      };
      const prIns = await sb.from("gig_private").insert(privPayload);
      if (prIns.error && /exact_address|exact_lat|exact_lng|column/i.test(prIns.error.message || "")) {
        await sb.from("gig_private").insert({
          gig_id: r.data.id,
          address: privAddr || rawAddr,
          contact_person: f.cp,
          contact_number: f.cn,
          instructions: f.ins,
        });
      }
    }
    DUP = null;
    destroyPinPicker();
    let notifiedStudents = null;
    if (r.data?.id && r.data.review_status !== "flagged" && f.notify_students) {
      try {
        const nr = await sb.rpc("notify_students_for_gig", {
          p_gig_id: r.data.id,
          p_note: String(f.notify_note || "").trim() || null,
        });
        if (!nr.error && nr.data != null) notifiedStudents = Number(nr.data);
      } catch {}
    }
    TB.e = "l";
    await load();
    render();
    if (r.data.review_status === "flagged") {
      modal(`<h2>⚠ Your gig is under review</h2><p>It was held back automatically: <b>${esc(r.data.review_note || "needs a quick check")}</b>.</p><button class="btn sun" onclick="closeM()">OK</button>`);
    } else {
      const broadcastMsg = notifiedStudents != null
        ? `Gig published & ${notifiedStudents} matching student(s) notified! 📍🐸`
        : S.p?.verified
          ? "Gig published with exact location pin! 📍🐸"
          : "Saved. It shows as Unverified until you're verified.";
      toast(broadcastMsg);
      confetti(30);
    }
  } finally {
    if (b) b.disabled = false;
  }
}

function editGigLoc(id) {
  const g = gg(id);
  if (!g || g.mode === "online") return;
  const town = g.m && MU[g.m] ? g.m : "Koronadal City";
  const coords = g.lat != null && g.lng != null ? [g.lat, g.lng] : MU[town] || [6.503, 124.847];
  const vp = parseVenuePrivacy(g.loc);
  modal(`<h2>📍 Edit gig address & map pin</h2>
    <p class="note">${esc(g.t)} · ${esc(town)}</p>
    <form onsubmit="saveGigLoc(event,${id})">
      <label>Town / Municipality</label>
      <select name="m" id="edit-mu" onchange="onTownChangePost(this.value,'edit')">${Object.keys(MU).map((m) => `<option ${town === m ? "selected" : ""}>${m}</option>`).join("")}</select>
      <label>Venue / Street / Barangay address</label>
      <div class="pin-addr-row">
        <input name="loc_addr" id="edit-loc-addr" required maxlength="160" value="${esc(vp.address)}" placeholder="e.g. Robinsons Place Gensan / Morales Ave">
        <button type="button" class="btn sm alt" id="edit-find-pin" onclick="geocodeGigPin('edit')">📍 Find on Map</button>
      </div>
      <label class="venue-privacy-check">
        <input type="checkbox" name="is_private_venue" id="edit-priv-venue" ${vp.isPrivate ? "checked" : ""}>
        <span>🔒 <b>Private Residence / Home Tutoring:</b> Keep exact house address hidden publicly until you accept the Gigler.</span>
      </label>
      <input type="hidden" name="lat" id="edit-lat" value="${coords[0]}">
      <input type="hidden" name="lng" id="edit-lng" value="${coords[1]}">
      <div id="edit-pin-map" class="pin-picker-map" aria-label="Edit gig map pin"></div>
      <div class="pin-status"><span id="edit-pin-label">📍 Pin set (${coords[0].toFixed(4)}, ${coords[1].toFixed(4)}) — tap or drag marker</span></div>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button class="btn sun">Save location & pin</button>
        <button type="button" class="btn alt" onclick="destroyPinPicker();closeM()">Cancel</button>
      </p>
    </form>`);
  setTimeout(() => initPinPicker("edit", coords[0], coords[1], town), 60);
  if (sb && S.user) {
    sb.from("gig_private").select("address,exact_address,exact_lat,exact_lng").eq("gig_id", id).maybeSingle().then(({ data: gp }) => {
      if (!gp) return;
      const addrIn = $("#edit-loc-addr");
      const exactStreet = gp.exact_address || gp.address || "";
      if (addrIn && !addrIn.value && exactStreet) addrIn.value = exactStreet;
      if (gp.exact_lat != null && gp.exact_lng != null) {
        updatePinInputs("edit", Number(gp.exact_lat), Number(gp.exact_lng), $("#edit-mu")?.value || town);
        if (POST_MAP && POST_MARKER) {
          POST_MARKER.setLatLng([Number(gp.exact_lat), Number(gp.exact_lng)]);
          POST_MAP.setView([Number(gp.exact_lat), Number(gp.exact_lng)], 15);
        }
      }
    }).catch(() => {});
  }
}

async function saveGigLoc(e, id) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const exactLat = Number(f.lat);
  const exactLng = Number(f.lng);
  const isPriv = !!f.is_private_venue;
  const rawStreet = String(f.loc_addr || "").trim();
  const locVal = buildPublicLocationValue(rawStreet, isPriv);
  const pubLat = Number.isFinite(exactLat) ? (isPriv ? Math.round(exactLat * 100) / 100 : exactLat) : null;
  const pubLng = Number.isFinite(exactLng) ? (isPriv ? Math.round(exactLng * 100) / 100 : exactLng) : null;
  const b = e.target.querySelector("button.sun");
  if (b) b.disabled = true;
  try {
    const r = await sb
      .from("gigs")
      .update({
        municipality: f.m,
        location_address: locVal,
        lat: pubLat,
        lng: pubLng,
      })
      .eq("id", id);
    if (r.error) return toast(r.error.message);
    if (rawStreet || Number.isFinite(exactLat)) {
      const up = await sb.from("gig_private").upsert({
        gig_id: id,
        address: rawStreet,
        exact_address: rawStreet,
        exact_lat: Number.isFinite(exactLat) ? exactLat : null,
        exact_lng: Number.isFinite(exactLng) ? exactLng : null,
      }, { onConflict: "gig_id" });
      if (up.error && /exact_address|exact_lat|exact_lng|column/i.test(up.error.message || "")) {
        await sb.from("gig_private").upsert({ gig_id: id, address: rawStreet }, { onConflict: "gig_id" });
      }
    }
    destroyPinPicker();
    closeM();
    await load();
    render();
    toast("Gig location & map pin updated! 📍");
  } finally {
    if (b) b.disabled = false;
  }
}

function setEmpAppFilter(f) {
  EMP_APP_F = f || "all";
  render();
}

function setEmpAgeFilter(cat) {
  EMP_AGE_F = ["all", "adults_night", "minor_daytime"].includes(cat) ? cat : "all";
  render();
}

function renderEmpShiftCategoryToggle(gigsList = []) {
  const list = Array.isArray(gigsList) ? gigsList : [];
  const allCnt = list.length;
  const nightCnt = filterEmployerGigsByShiftCategory(list, "adults_night").length;
  const dayCnt = filterEmployerGigsByShiftCategory(list, "minor_daytime").length;
  const opts = [
    ["all", `All Shifts (${allCnt})`],
    ["adults_night", `🌙 18+ Night / After-8 PM (${nightCnt})`],
    ["minor_daytime", `☀️ Daytime Minor-Friendly (${dayCnt})`],
  ];
  return `<div class="emp-age-toggle" role="group" aria-label="Filter employer shifts by age category">${opts
    .map(([key, label]) => `<button type="button" class="emp-age-seg ${EMP_AGE_F === key ? "active" : ""}" onclick="setEmpAgeFilter('${key}')">${label}</button>`)
    .join("")}</div>`;
}

function setTxFilter(f) {
  TX_FILTER = ["all", "escrow", "gcash", "completed"].includes(f) ? f : "all";
  render();
}

function setEmpAnalyticsRange(gran) {
  EMP_ANALYTICS_RANGE = ["day", "week", "month"].includes(gran) ? gran : "week";
  render();
}

function renderEmployerAnalytics() {
  const host = $("#emp-analytics-chart");
  if (!host || !S.user) return;
  const data = buildEmployerAnalyticsSeries(S.apps, S.gigs, {
    employerId: S.user.id,
    granularity: EMP_ANALYTICS_RANGE,
    feePerGig: FEE,
  });
  mountEmployerAnalyticsChart(host, data);
}

function empOv() {
  const mg = S.gigs.filter((g) => g.eid === S.user.id);
  const act2 = mg.filter((g) => g.st !== "closed" && g.d >= tdy());
  const pen = S.apps.filter((a) => a.status === "Pending").length;
  const hi = S.apps.filter((a) => a.status === "Accepted").length;
  const cd = S.apps.filter((a) => a.status === "Completed");
  const ep = computePayoutSummary(S.apps, gg);
  const rt = formatRating(S.emp[S.user.id]?.rating);
  const totalSlots = mg.reduce((s, g) => s + (g.n || 1), 0);
  const fillRate = mg.length
    ? Math.round(mg.reduce((sum, g) => sum + (gigTimeline(g)?.coveragePct || 0), 0) / mg.length)
    : 0;
  const pastStudents = [...new Map(cd.map((a) => [a.student_id, S.stu[a.student_id]])).values()].filter(Boolean);
  const pendingAppIds = getFeeSettlements().flatMap((x) => Array.isArray(x.appIds) ? x.appIds : []);
  const inv = computeInvoiceBillingSummary(S.apps, mg, S.user.id, FEE, { todayIso: tdy(), pendingSettlementAppIds: pendingAppIds });
  const overdueShifts = hasOverdueUnconfirmedShifts(S.apps, mg, S.user.id, new Date());
  const chk = [
    ["Get verified (upload permit or ID)", !!S.p?.verified || !!S.p?.verification_path, "document.querySelector('.vfile')?.scrollIntoView({behavior:'smooth',block:'center'});document.querySelector('.vfile')?.focus()", "Upload doc"],
    ["Post your first gig", mg.length > 0, "TB.e='p';render()", "Post a gig"],
    ["Complete your first gig", cd.length > 0, "TB.e='a';render()", "Applicants"],
  ];

  return `${renderVerificationTracker(true)}${
    overdueShifts.locked
      ? `<div class="payout-banner" style="margin:14px 0"><div><b>⏰ ${overdueShifts.count} Overdue Checked-In Shift(s) Need Confirmation</b><div class="note">Workers checked in over 24 hours ago. Confirm completion (so they get paid) or report no-show before posting new gigs.</div></div><button class="btn sm sun" onclick="TB.e='a';render()">Review Applicants →</button></div>`
      : inv.isPostingLocked
        ? `<div class="payout-banner" style="margin:14px 0"><div><b>⛔ ₱${inv.dueFeesPhp} Unpaid / Overdue Platform Fees</b><div class="note">New gig postings are paused (${inv.unpaidCount} unpaid / ${inv.overdueCount} overdue worker-gig fees). Settle under Fees to resume posting.</div></div><button class="btn sm sun" onclick="TB.e='f';render()">Settle Fees →</button></div>`
        : !S.p?.verified
          ? `<div class="card notice-accent-sun" style="margin:14px 0"><b>🔒 Business Verification Required Before Publishing</b><p class="note" style="margin:4px 0 0">${S.p?.verification_path ? "Your business document is submitted and pending manual Admin review. Publishing unlocks as soon as approved." : "Upload your Business Permit, DTI Certificate, Barangay Clearance, or Gov ID above to unlock gig publishing."}</p></div>`
          : ""
  }<div class="card" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-top:14px">
    ${gigi("happy", "hat", 84)}
    <div style="flex:1;min-width:220px">
      <h3>${greet()}, ${esc(myName().split(" ")[0])}! 🐸</h3>
      <p class="note">${pen ? `${pen} applicant${pen === 1 ? " is" : "s are"} waiting for your review.` : ep.unpaid > 0 ? `₱${ep.unpaid} in completed Gigler payouts waiting to be sent.` : act2.length ? `${act2.length} active gig listing(s) open for Giglers.` : "You're all caught up — ready to post a shift!"}</p>
      ${(() => {
        const eq = checkFairUsageQuota("employer_open_gigs", mg, { verified: !!S.p?.verified });
        return `<p style="margin:6px 0"><span class="quota-pill ${eq.allowed ? "" : "full"}">📋 ${eq.used}/${eq.limit} active gigs (${esc(eq.tierName)})</span></p>`;
      })()}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
        ${pen ? `<button class="btn sm sun" onclick="TB.e='a';render()">👥 Review applicants (${pen})</button>` : ep.unpaid > 0 ? `<button class="btn sm sun" onclick="TB.e='y';render()">💳 Pay Giglers (₱${ep.unpaid})</button>` : `<button class="btn sm sun" onclick="TB.e='p';render()">➕ Post &amp; Pin a Gig</button>`}
        <button class="btn sm alt" onclick="TB.e='l';render()">📋 My listings (${mg.length})</button>
        <button class="btn sm alt" onclick="TB.e='c';render()">📅 Schedule</button>
      </div>
    </div>
  </div>
  <div class="g4" style="margin-top:16px">
    <div class="card stat">Active gigs<b>${act2.length}</b><span class="note">${mg.length} total posted</span></div>
    <div class="card stat ${pen ? "warn" : ""}">Waiting / Confirmed<b>${pen} / ${hi}</b><span class="note">Applicant pipeline</span></div>
    <div class="card stat">Shift coverage<b>${fillRate}%</b><span class="note">${hi + cd.length}/${totalSlots || 0} worker bookings</span></div>
    <div class="card stat ${ep.unpaid > 0 ? "warn" : ""}">To pay / Total pay<b>₱${ep.unpaid} / ₱${ep.totalCompleted}</b></div>
    <div class="card stat">Confirmed paid<b>₱${ep.confirmed}</b></div>
    <div class="card stat">Rating<b style="font-size:1.5rem">${rt ? "⭐ " + rt : "New"}</b></div>
  </div>
  <div class="card analytics-card">
    <div class="analytics-head">
      <div>
        <h3>📊 Completed Gigs &amp; Wage Expenditure</h3>
        <p class="note" style="margin:2px 0 0">Completed shifts vs. total wage outlay over time (${esc(EMP_ANALYTICS_RANGE === "day" ? "Daily" : EMP_ANALYTICS_RANGE === "month" ? "Monthly" : "Weekly")} view)</p>
      </div>
      <div class="analytics-range" role="group" aria-label="Analytics time range">
        ${[["day", "Day"], ["week", "Week"], ["month", "Month"]].map(([k, lbl]) => `<button type="button" class="${EMP_ANALYTICS_RANGE === k ? "on" : ""}" onclick="setEmpAnalyticsRange('${k}')">${lbl}</button>`).join("")}
      </div>
    </div>
    <div id="emp-analytics-chart"><p class="note">Loading chart…</p></div>
  </div>
  <div class="grid">
    <div class="card"><h3>Applicants per gig (${S.apps.length} total)</h3>${hbars(mg.map((g) => [g.t, S.apps.filter((a) => a.gig_id === g.id).length]).filter((x) => x[1]).slice(0, 6))}${S.apps.length ? "" : '<p class="note">No applicants yet.</p>'}</div>
    <div class="card"><h3>✅ Getting started</h3><div class="bar"><i style="width:${(chk.filter((c) => c[1]).length / chk.length) * 100}%"></i></div>${chk.map((c) => `<div class="row"><span>${c[1] ? "✔" : "○"} ${c[0]}</span>${c[1] ? "" : `<button class="btn sm sun" onclick="${c[2]}">${c[3]}</button>`}</div>`).join("")}</div>
  </div>
  ${
    pastStudents.length
      ? `<div class="card" style="margin-top:16px"><h3>🔁 Re-hire past Giglers</h3><p class="note">Invite reliable Giglers who already completed shifts for your business:</p>${pastStudents
          .slice(0, 5)
          .map((s) => `<div class="row"><span><b>${esc(s.full_name)}</b> · ${s.done || 1} completed${s.avg_rating ? ` · ⭐ ${Number(s.avg_rating).toFixed(1)}/5` : ""}</span><span style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm sun" onclick="invitePastStudent('${escJsAttr(s.id)}','${escJsAttr(s.full_name || "Gigler")}')">🔁 Invite</button><button class="btn sm alt" onclick="viewS('${escJsAttr(s.id)}')">View profile</button></span></div>`)
          .join("")}</div>`
      : ""
  }`;
}

function arow(a, g) {
  const s = S.stu[a.student_id] || {};
  const rw = computePondRewards({ best: s.game_best || 0, coins: s.game_coins || 0, xp: s.game_xp || 0 });
  const code = EMP_PINS[String(a.id)] || EMP_PINS[a.id] || a.check_in_code || "";
  const sl = getShortlist().includes(a.student_id);
  const win = parseAppTimeWindow(a, g);
  const wPay = appPay(a, g);
  const gigApps = S.apps.filter((x) => x.gig_id === g.id);
  const fit = ["Pending", "Waitlisted"].includes(a.status) ? evaluateApplicantCoverageFit(a, g, gigApps, [], {}) : null;
  const modReq = a.schedule_change_status === "pending" && a.schedule_change_request ? a.schedule_change_request : null;
  const ageTag = s.age != null
    ? s.age < 18
      ? `<span class="chip sun">🛡️ Minor (${s.age} · Daytime 6AM–8PM only)</span>`
      : `<span class="chip v">✔ Adult (${s.age} · 18+)</span>`
    : "";
  const fitTag = fit
    ? fit.isComplementary
      ? `<span class="chip v">✨ Covers ${fit.fillsGapHours}h open shift</span>`
      : !fit.canAccept
        ? `<span class="chip warn" title="${esc(fit.blockReason)}">${fit.exceedsWorkerLimit ? `⚠️ Worker limit ${fit.uniqueAcceptedCount}/${fit.totalWorkerLimit}` : "⚠️ Overlaps filled shift"}</span>`
        : ""
    : "";
  const escSt = String(a.escrow_status || "none").toLowerCase();
  const escCheck = canFundEscrow(a, g);
  const escTotal = (Number(a.escrow_amount_php || 0) || wPay) + Number(a.escrow_fee_php || 0);
  return `<div class="row">
    <div>
      <b>${esc(s.full_name || "Gigler")}</b> ${trChip(a.student_id)} ${ageTag}${fitTag}${rw.scamSpotterReady ? ' <span class="chip v">🛡️ Scam-Spotter</span>' : ""}${escSt === "held" ? ` <span class="escrow-badge">🔒 Escrow Held ₱${escTotal}</span>` : escSt === "released" ? ` <span class="escrow-badge released">✔ Escrow Released</span>` : ""}
      <div>${(s.skills || []).map((x) => `<span class="sk">${esc(x)}</span>`).join("")}</div>
      <div class="note"><b>${esc(formatClockLabel(win.startTime))} – ${esc(formatClockLabel(win.endTime))}</b> (${win.hours}h · ₱${wPay}) · ${esc(a.availability)}${a.message ? " · “" + esc(a.message) + "”" : ""}${a.checked_in ? " · ⏱ In " + tm(a.checked_in) : ""}${a.checked_out ? " · Out " + tm(a.checked_out) : ""}</div>
      ${a.status === "Accepted" ? `<div class="note">Check-in code for this Gigler: ${code ? `<span class="chip sun">${esc(code)}</span>` : '<span class="chip">Syncing PIN…</span>'}${a.escrow_ref ? ` · Escrow Ref: <code>${esc(a.escrow_ref)}</code>` : ""}</div>` : ""}
      ${modReq ? `<div class="sched-req-box"><b>🕒 Schedule Change Requested:</b> ${esc(formatClockLabel(modReq.start || modReq.new_start))} – ${esc(formatClockLabel(modReq.end || modReq.new_end))}${modReq.reason ? ` · “${esc(modReq.reason)}”` : ""}<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn sm sun" onclick="respondScheduleMod(${a.id},true)">✔ Approve Change</button><button type="button" class="btn sm bad" onclick="respondScheduleMod(${a.id},false)">✖ Decline</button></div></div>` : ""}
      ${(() => {
        const ec = getEarlyCheckoutInfo(a, g);
        if (!ec) return "";
        return `<div class="sched-req-box" style="margin-top:6px">
          <b>⏰ Early Check-Out (${ec.earlyMinutes}m early · ${ec.actualWorkedHours}h of ${ec.scheduledHours}h · Prorated: ₱${ec.proratedPayPhp})</b>
          ${ec.decision === "approved"
            ? `<div class="note txt-ok" style="font-weight:700;margin-top:3px">✅ Early check-out approved (${ec.actualWorkedHours}h · ₱${ec.proratedPayPhp}).</div>`
            : ec.decision === "declined"
              ? `<div class="note txt-err" style="font-weight:700;margin-top:3px">⚠️ Marked unexcused early departure.</div>`
              : `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn sm sun" onclick="respondEarlyCheckOut(${a.id},true)">✔ Approve Prorated (${ec.actualWorkedHours}h · ₱${ec.proratedPayPhp})</button><button type="button" class="btn sm bad" onclick="respondEarlyCheckOut(${a.id},false)">✖ Decline (Unexcused)</button></div>`}
        </div>`;
      })()}
    </div>
    <div>
      <span class="st ${a.status}">${a.status}</span>${a.status === "Completed" ? " " + payChip(a) : ""}<br>
      <button class="btn sm alt ${sl ? "shortlist-on" : ""}" onclick="togShortlist('${a.student_id}')" title="Shortlist applicant">${sl ? "⭐ Shortlisted" : "☆ Shortlist"}</button>
      <button class="btn sm alt" onclick="chat('${g.id}|${a.student_id}')" aria-label="Chat">💬</button>
      <button class="btn sm alt" onclick="viewS('${a.student_id}')" aria-label="View Gigler profile">👤</button>
      ${["Accepted", "Completed"].includes(a.status) ? ` <button class="btn sm alt" onclick="emerg('${a.student_id}')">🚑 Emergency</button>` : ""}
      ${a.status === "Pending" ? ` <button class="btn sm ${fit && !fit.canAccept ? "alt" : ""}" onclick="setApp(${a.id},'Accepted')">Accept</button> <button class="btn sm bad" onclick="openReasonActionModal('reject',${a.id})">Reject</button>` : ""}
      ${a.status === "Waitlisted" ? ` <button class="btn sm sun" onclick="promoteWaitlisted(${a.id})">Promote to Accepted</button> <button class="btn sm bad" onclick="openReasonActionModal('reject',${a.id})">Reject</button>` : ""}
      ${a.status === "Accepted" ? ` <button class="btn sm sun" onclick="rateStu(${a.id})">Confirm &amp; rate</button>${escCheck.allowed ? ` <button class="btn sm alt" onclick="openEscrowFundModal(${a.id})">🔒 Hold Escrow (₱${escCheck.quote.totalPhp})</button>` : ""}${getGigSchedulingMode(g) === "flexible" ? ` <button class="btn sm alt" onclick="openAdjustScheduleModal(${a.id})">🕒 Adjust Hours</button>` : ""} <button class="btn sm alt" onclick="openReplaceWorkerModal(${a.id})">🔁 Replace</button> <button class="btn sm bad" onclick="openReasonActionModal('noshow',${a.id})">No-show</button>` : ""}
      ${a.status === "Completed" && pst(a) === "unpaid" ? ` <button class="btn sm sun" onclick="payModal(${a.id})">💳 Pay ₱${wPay}</button>` : ""}
    </div>
  </div>`;
}

function compareApps(gigId) {
  const g = gg(gigId);
  const apps = S.apps.filter((a) => a.gig_id === gigId);
  if (!g || !apps.length) return;
  const sl = getShortlist();
  const sorted = [...apps].sort(
    (a, b) =>
      (sl.includes(b.student_id) ? 1 : 0) - (sl.includes(a.student_id) ? 1 : 0) ||
      (trust(S.stu[b.student_id]) || 0) - (trust(S.stu[a.student_id]) || 0)
  );
  modal(`<h2>⚖️ Compare applicants · ${esc(g.t)}</h2>
    <p class="note">Shortlisted &amp; highest-trust Giglers appear first, alongside their selected shift hours.</p>
    <div class="tw"><table class="cmp">
      <tr><th>Gigler</th><th>Age Status</th><th>Shift &amp; Fit</th><th>Trust</th><th>Gigs done</th><th>Skills</th><th>Status</th><th>Action</th></tr>
      ${sorted.map((a) => {
        const s = S.stu[a.student_id] || {};
        const trDisp = formatTrustDisplay(s);
        const rw = computePondRewards({ best: s.game_best || 0, coins: s.game_coins || 0, xp: s.game_xp || 0 });
        const win = parseAppTimeWindow(a, g);
        const fit = ["Pending", "Waitlisted"].includes(a.status) ? evaluateApplicantCoverageFit(a, g, apps, [], {}) : null;
        const ageCell = s.age != null ? (s.age < 18 ? `<span class="chip sun">🛡️ Minor (${s.age})</span>` : `<span class="chip v">✔ Adult (${s.age})</span>`) : "—";
        return `<tr>
          <td>${sl.includes(a.student_id) ? "⭐ " : ""}<b>${esc(s.full_name || "Gigler")}</b>${rw.scamSpotterReady ? ' <span class="chip v">🛡️</span>' : ""}<br><span class="note">${esc(s.municipality || "")}</span></td>
          <td>${ageCell}</td>
          <td><b>${esc(formatClockLabel(win.startTime))}–${esc(formatClockLabel(win.endTime))}</b><br><span class="note">${win.hours}h · ₱${appPay(a, g)}${fit ? (fit.isComplementary ? ` · ✨ Covers ${fit.fillsGapHours}h` : !fit.canAccept ? " · ⚠️ Full slot" : "") : ""}</span></td>
          <td>${trDisp.isNewcomer ? "Newcomer" : `<b>${trDisp.score}/100</b>`}</td>
          <td>${s.done || 0}${s.avg_rating ? ` · ⭐ ${Number(s.avg_rating).toFixed(1)}` : ""}</td>
          <td>${(s.skills || []).slice(0, 3).map((x) => `<span class="sk">${esc(x)}</span>`).join("") || "—"}</td>
          <td><span class="st ${a.status}">${a.status}</span></td>
          <td>${a.status === "Pending" ? `<button class="btn sm" onclick="closeM();setApp(${a.id},'Accepted')">Accept</button>` : `<button class="btn sm alt" onclick="closeM();chat('${g.id}|${a.student_id}')">Chat</button>`}</td>
        </tr>`;
      }).join("")}
    </table></div>
    <p style="margin-top:12px"><button class="btn alt" onclick="closeM()">Close</button></p>`);
}

const g2 = (id, s) => (s === "filled" ? markGigFilled(id) : act(sb.from("gigs").update({ status: s }).eq("id", id)));

function toggleArchiveGig(id, archive = true) {
  archiveGigLocal(id, archive);
  render();
  toast(archive ? "Previous gig archived & hidden from your main list. 📦" : "Gig restored from archive. ↩️");
}
function toggleEmpArchivedView() {
  EMP_SHOW_ARCHIVED = !EMP_SHOW_ARCHIVED;
  render();
}
function hideStudentApp(appId, hide = true) {
  hideAppLocal(appId, hide);
  render();
  toast(hide ? "Previous application hidden from list. 📦" : "Application unhidden. ↩️");
}
function toggleStuHiddenAppsView() {
  STU_SHOW_HIDDEN_APPS = !STU_SHOW_HIDDEN_APPS;
  render();
}

function canDeleteStudentApp(a, g) {
  if (!a) return false;
  if (["Pending", "Waitlisted", "Rejected", "Withdrawn", "Cancelled", "No-Show", "Expired"].includes(a.status)) return true;
  if (a.status !== "Completed" && g && isApplicationExpired(a, g, tdy())) return true;
  return false;
}

function deleteStudentApp(appId) {
  const a = S.apps.find((x) => x.id === appId);
  if (!a) return;
  const g = gg(a.gig_id);
  if (!canDeleteStudentApp(a, g)) {
    return toast(
      a.status === "Accepted"
        ? "Use Withdraw first before deleting an Accepted shift."
        : "Completed gig records stay in your Passport history — use Hide instead."
    );
  }
  confirmBox(
    "Delete this application permanently?",
    `Remove your ${a.status} application${g ? ` for "${g.t}"` : ""} from your history.`,
    "🗑️ Delete Application",
    async () => {
      if (BUSY) return;
      BUSY = true;
      try {
        let deleted = false;
        const delRes = await sb.from("applications").delete().eq("id", appId).select("id");
        if (!delRes.error && Array.isArray(delRes.data) && delRes.data.length > 0) {
          deleted = true;
        } else {
          if (["Pending", "Waitlisted"].includes(a.status)) {
            await sb
              .from("applications")
              .update({ status: "Withdrawn", withdrawal_reason: "Removed by student" })
              .eq("id", appId);
          }
          hideAppLocal(appId, true);
        }
        if (deleted) await recalculateGigFillStatus(a.gig_id);
        await load();
        render();
        toast(deleted ? "Application permanently deleted. 🗑️" : "Application removed from your list (sync the latest SQL file to enable hard DB delete).");
      } finally {
        BUSY = false;
      }
    },
    true
  );
}

async function performRemoveGig(id) {
  if (BUSY) return false;
  const gig = gg(id);
  const gigApps = S.apps.filter((a) => a.gig_id === id);
  const verdict = evaluateGigRemovalAction(gig, gigApps, role());
  if (!verdict.canDelete) {
    toast(verdict.blockedReason || "This gig cannot be deleted right now.");
    return false;
  }
  BUSY = true;
  try {
    let r = await sb.rpc("remove_gig", { p_gig_id: id });
    if (r.error && /function|schema cache|does not exist/i.test(r.error.message || "")) {
      const activeApps = gigApps.filter((a) => ["Pending", "Waitlisted", "Accepted"].includes(a.status));
      for (const a of activeApps) {
        await sb.from("notifications").insert({
          user_id: a.student_id,
          body: `🗑️ Gig Deleted: "${gig?.t || "Shift"}" was deleted by the employer.`,
          link: "gigs",
        }).catch(() => {});
      }
      r = await sb.from("gigs").delete().eq("id", id).select("id");
      if (!r.error && (!Array.isArray(r.data) || !r.data.length)) {
        toast("Could not delete this gig directly (check permissions or Archive it instead).");
        await load();
        render();
        return false;
      }
    }
    if (r.error) {
      toast(String(r.error.message || "") || "Could not delete gig.");
      return false;
    }
    if (DUP?.id === id) DUP = null;
    archiveGigLocal(id, false);
    if (S.gigCounts) delete S.gigCounts[id];
    if (S.gigCoverage) delete S.gigCoverage[id];
    S.gigs = S.gigs.filter((g) => g.id !== id);
    S.apps = S.apps.filter((a) => a.gig_id !== id);
    S.notes = S.notes.filter((n) => n.link !== `gig:${id}`);
    await load();
    render();
    toast("Gig permanently deleted! 🗑️");
    return true;
  } finally {
    BUSY = false;
  }
}

function rm(id) {
  const gig = gg(id);
  const gigApps = S.apps.filter((a) => a.gig_id === id);
  const verdict = evaluateGigRemovalAction(gig, gigApps, role());
  if (!verdict.canDelete) {
    return toast(verdict.blockedReason || "This gig cannot be deleted right now.");
  }
  const activeCount = gigApps.filter((a) => ["Pending", "Waitlisted", "Accepted"].includes(a.status)).length;
  const parts = [];
  if (activeCount) {
    parts.push(`Permanently delete "${gig?.t || "this gig"}"? All ${activeCount} pending or accepted applicant(s) will be notified and all slots/chats will be removed.`);
  } else {
    parts.push(`Permanently delete "${gig?.t || "this gig"}"? This removes the listing and its shift data from your dashboard.`);
  }
  if (verdict.confirmWarning) parts.push(verdict.confirmWarning);
  return confirmBox("🗑️ Delete this gig?", parts.join(" "), "Delete Gig", () => performRemoveGig(id), true);
}

function ed(id) {
  const g = gg(id);
  if (!g) return;
  const gs = getGigStaffingSettings(g);
  const sm = getGigSchedulingMode(g);
  const lock = canEditGigCommercialTerms(g, S.apps);
  const curPerks = g.p && g.p !== "—" ? g.p : "";
  modal(`<h2>${lock.locked ? "🔒 Edit Perks &amp; Staffing" : "Edit pay, limits &amp; perks"}</h2>
    <p class="note">${esc(g.t)} · ${fmt(g.d)}</p>
    ${lock.locked ? `<div class="warnbox" style="margin-bottom:10px">${esc(lock.reason)}</div>` : ""}
    <form onsubmit="saveEd(event,${id})">
      ${
        lock.locked
          ? `<p class="note"><b>Locked agreed rate:</b> ₱${g.r}/hr · <b>Total Students Needed:</b> ${gs.totalWorkerLimit}</p>
             <p style="margin:6px 0 10px"><button type="button" class="btn sm sun" onclick="openIncreaseLimitModal(${id})">➕ Approve Worker Limit Increase</button></p>
             <label>Optional added perks</label>
             ${buildPerksPickerHtml("ed", curPerks, "perks")}`
          : `<label>Hourly rate (₱/hr, min ₱${MIN_RATE})</label>
             <input type="number" name="rate" min="${MIN_RATE}" required value="${g.r}">
             <label>Total Students Needed (1–50)</label>
             <input type="number" name="twl" min="1" max="50" required value="${gs.totalWorkerLimit}">
             ${
               sm === "flexible"
                 ? `<label>Workers on duty at once (1–50)</label><input type="number" name="slots" min="1" max="50" required value="${gs.simultaneousStaff}">`
                 : `<input type="hidden" name="slots" value="${gs.totalWorkerLimit}">`
             }
             <label style="margin-top:8px">Perks (check all that apply or type your own)</label>
             ${buildPerksPickerHtml("ed", curPerks, "perks")}`
      }
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button class="btn sun">Save changes</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
}
async function saveEd(e, id) {
  e.preventDefault();
  const g = gg(id);
  const f = Object.fromEntries(new FormData(e.target));
  const lock = canEditGigCommercialTerms(g, S.apps);
  const b = e.target.querySelector("button.sun");
  if (b) b.disabled = true;
  try {
    if (lock.locked) {
      const ok = await act(sb.from("gigs").update({ perks: (f.perks || "").trim() || null }).eq("id", id), "Perks updated (agreed wage & limits preserved)");
      if (ok) closeM();
      return;
    }
    const rate = +f.rate;
    const twl = Math.round(+f.twl || 0);
    const sm = getGigSchedulingMode(g);
    const sim = sm === "full" ? twl : Math.round(+f.slots || 1);
    if (!(rate >= MIN_RATE)) return toast(`Minimum rate is ₱${MIN_RATE}/hr.`);
    if (!Number.isInteger(twl) || twl < 1 || twl > 50) return toast("Total Students Needed must be between 1 and 50.");
    if (!Number.isInteger(sim) || sim < 1 || sim > 50) return toast("Workers on duty at once must be between 1 and 50.");
    if (twl < sim) return toast("Total Students Needed cannot be lower than workers on duty at once.");
    const gs = getGigStaffingSettings(g);
    if (twl > gs.totalWorkerLimit) {
      closeM();
      openIncreaseLimitModal(id, twl);
      return;
    }
    let ok = await act(
      sb.from("gigs").update({ rate, slots: sim, simultaneous_staff: sim, total_worker_limit: twl, perks: (f.perks || "").trim() || null }).eq("id", id),
      "Gig updated"
    );
    if (!ok) {
      const cleanReq = String(g.q || "").replace(/\s*\[TWL:\d+\|SIM:\d+(?:\|PCA)?\]\s*/gi, " ").trim();
      const splitTag = getGigSchedulingMode(g) === "flexible" ? " [SPLIT_SHIFT]" : "";
      ok = await act(
        sb.from("gigs").update({
          rate,
          slots: sim,
          perks: (f.perks || "").trim() || null,
          requirements: `${cleanReq} [TWL:${twl}|SIM:${sim}]${splitTag}`.trim(),
        }).eq("id", id),
        "Gig updated"
      );
    }
    if (ok) {
      await recalculateGigFillStatus(id);
      closeM();
    }
  } finally {
    if (b) b.disabled = false;
  }
}
const rpc = (n, a) => act(sb.rpc(n, a), "Done");
async function setApp(id, s) {
  const a = S.apps.find((x) => x.id === id);
  const g = a ? gg(a.gig_id) : null;
  if (s === "Accepted") {
    if (g && a) {
      const stuProf = S.stu[a.student_id];
      const gigApps = S.apps.filter((x) => x.gig_id === g.id);
      const fit = evaluateApplicantCoverageFit(a, g, gigApps, [], {});
      if (!fit.canAccept) {
        toast(fit.blockReason || "Cannot accept: overlaps fully staffed intervals or an existing confirmed shift.");
        return false;
      }
      const ap = getGigAgePolicy(g);
      if (stuProf?.age != null && Number(stuProf.age) < 18) {
        if (ap === "adults_18_plus") {
          toast("Cannot accept: this shift is restricted to 18+ verified adults only.");
          return false;
        }
        const bWin = parseAppTimeWindow(a, g);
        if (bWin.startMin < 6 * 60 || bWin.endMin > 20 * 60 || bWin.spansMidnight) {
          toast("Cannot accept a minor (15–17) for hours outside 6:00 AM – 8:00 PM.");
          return false;
        }
      }
      try {
        const { data } = await sb.auth.getSession();
        const token = data?.session?.access_token;
        if (token) {
          const vr = await fetch(apiUrl("/api/shift-validate"), {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({
              action: "accept",
              gigId: g.id,
              appId: id,
              startTime: fit.window.startTime,
              endTime: fit.window.endTime,
            }),
          });
          if (!vr.ok && vr.status < 500) {
            const vj = await vr.json().catch(() => ({}));
            toast(vj.error || "Cannot accept: interval capacity or overlap rule failed.");
            await load();
            render();
            return false;
          }
        }
      } catch {}

      if (BUSY) return false;
      BUSY = true;
      try {
        let r = await sb.rpc("accept_application_with_coverage", {
          p_app_id: id,
          p_start: fit.window.startTime,
          p_end: fit.window.endTime,
        });
        if (r.error && /function|schema cache|does not exist/i.test(r.error.message || "")) {
          r = await sb
            .from("applications")
            .update({ status: "Accepted", assigned_start: fit.window.startTime, assigned_end: fit.window.endTime })
            .eq("id", id);
          if (r.error && /column|assigned_start|assigned_end/i.test(r.error.message || "")) {
            r = await sb.from("applications").update({ status: "Accepted" }).eq("id", id);
          }
        }
        if (r.error) {
          toast(r.error.message);
          return false;
        }
        await recalculateGigFillStatus(g.id);
        await load();
        fireTransactionalEmail({ kind: "app_status", applicationId: id });
        toast(`Confirmed for ${formatClockLabel(fit.window.startTime)} – ${formatClockLabel(fit.window.endTime)}! Shift coverage updated.`);
        render();
        return true;
      } finally {
        BUSY = false;
      }
    }
  }
  const ok = await act(sb.from("applications").update({ status: s }).eq("id", id), "Status: " + s);
  if (ok) {
    if (g) await recalculateGigFillStatus(g.id);
    fireTransactionalEmail({ kind: "app_status", applicationId: id });
  }
  return ok;
}
const withdrawApp = (id) => openReasonActionModal("withdraw", id);
const admReject = (id) =>
  confirmBox("Reject this gig?", "The employer will be notified that this listing was rejected.", "Reject", () => gset(id, "rejected", "Rejected by admin"), true);
const admRevoke = (uid) =>
  confirmBox("Revoke parental consent?", "This minor will not be able to apply until new consent is approved.", "Revoke consent", () => rpc("admin_revoke_consent", { u: uid }), true);
const admMarkPaid = (eid, dd) =>
  confirmBox("Mark fees as paid?", `Record ${dd} completed gig fee(s) (₱${dd * FEE}) as settled?`, "Mark paid", () => rpc("admin_mark_fees", { e: eid }));
const chk = (id, k) =>
  act(
    sb.from("applications").update({ [k]: new Date().toISOString() }).eq("id", id),
    k === "checked_in" ? "Checked in. Have a great gig! 🐸" : "Checked out. Wait for employer confirmation."
  );
function noShow(id) {
  openReasonActionModal("noshow", id);
}

/* ---------- Messenger-Style Chat (Fixed Bug #1 & #11) ---------- */
const cvName = (k) => {
  const [g, w] = k.split("|");
  const G = gg(g);
  return role() === "student" ? (G ? en(G) : "Employer") : S.stu[w]?.full_name || "Gigler";
};

function cvList() {
  const t = thr();
  const keys = Object.keys(t);
  if (SEL && !t[SEL]) keys.unshift(SEL);
  return keys
    .map((k) => ({ k, m: t[k] || [] }))
    .filter((c) => !QS || (cvName(c.k) + (gg(c.k.split("|")[0])?.t || "")).toLowerCase().includes(QS.toLowerCase()))
    .sort((a, b) => (b.m.length ? new Date(b.m[b.m.length - 1].created_at) : 1e15) - (a.m.length ? new Date(a.m[a.m.length - 1].created_at) : 1e15));
}

function openThread(k) {
  SEL = k;
  THF = "";
  if (route() === "inbox") {
    const msgr = $("#msgr");
    if (msgr) msgr.classList.add("open");
    renderConvs();
    renderThread();
  } else {
    go("inbox");
  }
}
const chat = (k) => openThread(k);

function getMsgReactions(m) {
  const fromDb = m?.reactions && typeof m.reactions === "object" && !Array.isArray(m.reactions) ? m.reactions : {};
  const uid = S.user?.id;
  if (!uid) return fromDb;
  const localMap = readStore("msg_react_" + uid, {});
  const ov = localMap?.[String(m.id)];
  return ov && typeof ov === "object" ? ov : fromDb;
}

function localHideMsg(msgId) {
  const uid = S.user?.id;
  if (!uid) return;
  const cur = readStore("msg_hide_" + uid, []);
  if (!cur.includes(Number(msgId))) writeStore("msg_hide_" + uid, [...cur, Number(msgId)]);
}

function closeMsgMenu() {
  $("#msg-ctx")?.remove();
}

function renderConvs() {
  const el = $("#convs");
  if (!el) return;
  const L = cvList();
  el.innerHTML =
    L.map((c) => {
      const vis = c.m.filter((x) => !msgHiddenForMe(x));
      const l = vis[vis.length - 1];
      const n = nw(c.k, c.m);
      const previewTxt = !l
        ? "New conversation"
        : l.deleted_for_all || l.body === "__UNSENT__"
          ? "🚫 Message unsent"
          : (l.sender_id === S.user?.id ? "You: " : "") + esc(l.body);
      return `<button class="conv ${c.k === SEL ? "on" : ""}" onclick="openThread('${escJsAttr(c.k)}')">
        <span class="av">${esc((cvName(c.k)[0] || "?").toUpperCase())}</span>
        <span class="tx">
          <b>${esc(cvName(c.k))}</b>
          <span class="note">${esc(gg(c.k.split("|")[0])?.t || "")}</span>
          <span>${previewTxt}</span>
        </span>
        <span style="text-align:right">
          ${l ? `<span class="note">${new Date(l.created_at).toDateString() === new Date().toDateString() ? hm(l.created_at) : dstr(l.created_at)}</span>` : ""}
          ${n ? `<br><span class="cnt">${n}</span>` : ""}
        </span>
      </button>`;
    }).join("") || `<div style="padding:20px;text-align:center">${gigi("sad", "", 70)}<p class="note">${esc(T().chat.noConvs)}</p></div>`;
}

const QR = () =>
  role() === "student"
    ? ["Is this gig still open?", "What should I bring?", "I'll be there. Thank you!"]
    : ["Thanks for applying!", "Please arrive 10 minutes early.", "Can you confirm your availability?"];

function isMinorInThread(sid) {
  if (!sid) return false;
  if (S.stu[sid]?.age != null) return S.stu[sid].age < 18;
  if (S.user?.id === sid) return classifyAccountAge(S.p).isMinor;
  return false;
}

function renderThread() {
  const el = $("#thr");
  if (!el) return;
  const msgr = $("#msgr");
  if (!SEL) {
    THF = "";
    closeMsgMenu();
    if (msgr) msgr.classList.remove("open");
    el.innerHTML = `<div style="margin:auto;text-align:center;padding:20px">${gigi("happy", "", 90)}<p class="note">${esc(T().chat.selectConv)}</p></div>`;
    return;
  }
  if (msgr) msgr.classList.add("open");
  const [g, sid] = SEL.split("|");
  const G = gg(g);
  const allMsgs = thr()[SEL] || [];
  const a = allMsgs.filter((x) => !msgHiddenForMe(x));
  const minorChat = isMinorInThread(sid);
  if (THF !== SEL) {
    THF = SEL;
    closeMsgMenu();
    el.innerHTML = `
      <div class="thh">
        <button class="btn sm alt bk" onclick="SEL='';THF='';closeMsgMenu();renderConvs();renderThread()" aria-label="Back to conversations">←</button>
        <span class="av sm">${esc((cvName(SEL)[0] || "?").toUpperCase())}</span>
        <div style="flex:1;min-width:0">
          <b>${esc(cvName(SEL))}</b> ${minorChat ? '<span class="chip sun" style="margin:0 0 0 4px">🛡️ Minor Chat</span>' : ""}<br>
          <button style="background:none;border:0;padding:0;cursor:pointer;color:var(--forest-deep);text-decoration:underline;font-size:.85rem;font-weight:700" onclick="detail(${g})">${esc(G?.t || "View gig")}</button>
        </div>
        <button class="btn sm alt" onclick="rep(${g})" aria-label="Report this chat">🚩</button>
      </div>
      ${minorChat ? `<div class="minor-chat-shield">🛡️ <b>AI Minor Safety Monitor Active:</b> Messages are protected against fees, night shifts, grooming, and off-platform contact.</div>` : ""}
      <div class="chat-trust-bar">🔒 Edit &amp; Unsend for Everyone lock after 15 mins to keep gig commitments reliable · Reactions &amp; Remove for You work anytime.</div>
      <div class="thm" id="thm"></div>
      <div class="chips" style="padding:6px 10px 0">${QR().map((x) => `<button type="button" onclick="qsend(this.textContent)">${esc(x)}</button>`).join("")}</div>
      <form class="thf" onsubmit="sendInline(event)">
        <input id="tin" placeholder="Type a message" maxlength="1000" autocomplete="off" aria-label="Message">
        <button class="btn sun" id="tsend">Send</button>
      </form>`;
  }

  const box = $("#thm");
  if (!box) return;
  const near = box.scrollHeight - box.scrollTop - box.clientHeight < 100 || !box.innerHTML;
  let last = "";
  let h = "";
  a.forEach((x) => {
    const d = new Date(x.created_at).toDateString();
    if (d !== last) {
      last = d;
      h += `<span class="day">${d === new Date().toDateString() ? "Today" : dstr(x.created_at)}</span>`;
    }
    const isMe = x.sender_id === S.user?.id;
    const isUnsent = !!(x.deleted_for_all || x.body === "__UNSENT__");
    const rMap = isUnsent ? {} : getMsgReactions(x);
    const reactPills = Object.entries(rMap)
      .filter(([, users]) => Array.isArray(users) && users.length > 0)
      .map(([em, users]) => {
        const mine = S.user && users.map(String).includes(String(S.user.id));
        return `<button type="button" class="msg-react-pill ${mine ? "mine" : ""}" onclick="reactMsg(${x.id},'${escJsAttr(em)}')" title="Toggle reaction">${esc(em)} <span>${users.length}</span></button>`;
      })
      .join("");
    const bubBody = isUnsent
      ? `🚫 ${isMe ? "You unsent a message" : `${esc(cvName(SEL))} unsent a message`}`
      : esc(x.body);
    h += `<div class="bub-wrap ${isMe ? "me" : ""}" data-mid="${x.id}">
      <div class="bub-line">
        <div class="bub ${isMe ? "me" : ""} ${isUnsent ? "unsent" : ""}">
          ${bubBody}
          <small>${hm(x.created_at)}${!isUnsent && x.edited_at ? ' <span class="msg-edited">· edited</span>' : ""}</small>
        </div>
        <button type="button" class="bub-act-btn" onclick="openMsgMenu(${x.id}, event)" aria-label="Message options" title="React, edit, or unsend">⋯</button>
      </div>
      ${reactPills ? `<div class="msg-reacts">${reactPills}</div>` : ""}
    </div>`;
  });
  box.innerHTML = h || `<span class="day">${esc(T().chat.sayHi)}</span>`;
  if (near) box.scrollTop = box.scrollHeight;

  const m = rdm();
  m[SEL] = allMsgs.length;
  ss("rd_" + S.user.id, JSON.stringify(m));
  chrome();
}

function openMsgMenu(msgId, ev) {
  if (ev) ev.stopPropagation();
  closeMsgMenu();
  const msg = S.msgs.find((x) => Number(x.id) === Number(msgId));
  if (!msg || !S.user) return;
  const mod = canModifyChatMessage(msg, S.user.id);
  const isMe = msg.sender_id === S.user.id;
  const isUnsent = !!(msg.deleted_for_all || msg.body === "__UNSENT__");
  const rMap = isUnsent ? {} : getMsgReactions(msg);

  const pop = document.createElement("div");
  pop.id = "msg-ctx";
  pop.className = "msg-pop";
  pop.setAttribute("role", "menu");
  pop.innerHTML = `
    ${
      isUnsent
        ? ""
        : `<div class="msg-pop-reacts">
            ${CHAT_REACTION_EMOJIS.map((em) => {
              const mine = Array.isArray(rMap[em]) && rMap[em].map(String).includes(String(S.user.id));
              return `<button type="button" class="msg-pop-emo ${mine ? "mine" : ""}" data-em="${esc(em)}" aria-label="React ${esc(em)}">${esc(em)}</button>`;
            }).join("")}
          </div>`
    }
    ${
      isMe && !isUnsent
        ? `<button type="button" class="msg-pop-item" id="mp-edit" ${mod.canEdit ? "" : "disabled"}>
            <span>✏️ Edit</span>
            <span class="note">${mod.canEdit ? `${mod.remainingMins}m left` : "Locked (15m+)"}</span>
          </button>
          <button type="button" class="msg-pop-item danger" id="mp-unsend">
            <span>🗑️ Unsend</span>
            <span class="note">${mod.canUnsendAll ? "Everyone / You" : "You only"}</span>
          </button>`
        : `<button type="button" class="msg-pop-item danger" id="mp-hide">
            <span>👁️‍🗨️ Remove for You</span>
          </button>`
    }`;

  document.body.append(pop);
  const triggerRect = ev?.currentTarget?.getBoundingClientRect?.() || { left: window.innerWidth / 2, top: window.innerHeight / 2, bottom: window.innerHeight / 2 + 24, right: window.innerWidth / 2 };
  const pw = pop.offsetWidth || 215;
  const ph = pop.offsetHeight || 130;
  let left = isMe ? triggerRect.right - pw : triggerRect.left;
  left = Math.max(10, Math.min(window.innerWidth - pw - 10, left));
  let top = triggerRect.top - ph - 8;
  if (top < 12) top = Math.min(window.innerHeight - ph - 12, triggerRect.bottom + 8);
  pop.style.left = `${Math.round(left)}px`;
  pop.style.top = `${Math.round(top)}px`;

  pop.querySelectorAll(".msg-pop-emo").forEach((b) => {
    b.onclick = () => {
      const em = b.dataset.em;
      closeMsgMenu();
      reactMsg(msgId, em);
    };
  });
  if ($("#mp-edit")) {
    $("#mp-edit").onclick = () => { closeMsgMenu(); editMsg(msgId); };
  }
  if ($("#mp-unsend")) {
    $("#mp-unsend").onclick = () => { closeMsgMenu(); unsendMsgModal(msgId); };
  }
  if ($("#mp-hide")) {
    $("#mp-hide").onclick = () => { closeMsgMenu(); doHideForMe(msgId); };
  }

  setTimeout(() => {
    const dismiss = (e2) => {
      if (!pop.contains(e2.target)) {
        closeMsgMenu();
        document.removeEventListener("click", dismiss);
      }
    };
    document.addEventListener("click", dismiss);
  }, 0);
}

async function reactMsg(msgId, emoji) {
  if (!S.user || !emoji) return;
  const msg = S.msgs.find((x) => Number(x.id) === Number(msgId));
  if (!msg || msg.deleted_for_all || msg.body === "__UNSENT__") return;
  const nextMap = toggleReactionMap(getMsgReactions(msg), emoji, S.user.id);
  msg.reactions = nextMap;
  const loc = readStore("msg_react_" + S.user.id, {});
  loc[String(msgId)] = nextMap;
  writeStore("msg_react_" + S.user.id, loc);
  renderThread();

  try {
    const r = await sb.rpc("react_message", { p_id: Number(msgId), p_emoji: emoji });
    if (!r.error && r.data && typeof r.data === "object") {
      msg.reactions = r.data;
      const loc2 = readStore("msg_react_" + S.user.id, {});
      delete loc2[String(msgId)];
      writeStore("msg_react_" + S.user.id, loc2);
      renderThread();
    }
  } catch {}
}

function editMsg(msgId) {
  const msg = S.msgs.find((x) => Number(x.id) === Number(msgId));
  if (!msg || !S.user) return;
  const mod = canModifyChatMessage(msg, S.user.id);
  if (!mod.canEdit) {
    return toast(mod.reason || "Messages lock 15 minutes after sending.");
  }
  modal(`<h2>✏️ Edit message</h2>
    <p class="note">Edits stay labeled <i>"edited"</i> and re-run safety checks (${mod.remainingMins} min left in 15-min window).</p>
    <form onsubmit="saveEditMsg(event,${msg.id})">
      <textarea id="edit-msg-in" rows="3" maxlength="1000" required>${esc(msg.body)}</textarea>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button type="submit" class="btn sun">Save edit</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
}

async function saveEditMsg(e, msgId) {
  e.preventDefault();
  const msg = S.msgs.find((x) => Number(x.id) === Number(msgId));
  if (!msg || !S.user) return closeM();
  const mod = canModifyChatMessage(msg, S.user.id);
  if (!mod.canEdit) {
    closeM();
    return toast(mod.reason || "Edit window expired.");
  }
  const nextBody = ($("#edit-msg-in")?.value || "").trim();
  if (!nextBody) return toast("Message cannot be empty.");
  if (nextBody === msg.body) return closeM();

  const [, sid] = SEL.split("|");
  if (isMinorInThread(sid)) {
    const verdict = await runSafetyMonitorCheck(nextBody, { gigId: msg.gig_id, studentId: sid, isMinor: true });
    if (verdict.risk === "block") {
      return toast(verdict.reason || "Blocked by Minor Safety Protocol.");
    }
    if (verdict.risk === "caution") {
      toast("🛡️ Minor Safety Tip: " + (verdict.reason || "Keep details inside Giglet."));
    }
  }

  let r = await sb
    .from("messages")
    .update({ body: nextBody, edited_at: new Date().toISOString() })
    .eq("id", msg.id);
  if (r.error && /edited_at|column/i.test(r.error.message || "")) {
    r = await sb.from("messages").update({ body: nextBody }).eq("id", msg.id);
  }
  if (r.error) return toast(r.error.message);
  closeM();
  await refreshLive();
  renderThread();
  renderConvs();
  toast("Message updated!");
}

function unsendMsgModal(msgId) {
  const msg = S.msgs.find((x) => Number(x.id) === Number(msgId));
  if (!msg || !S.user) return;
  const mod = canModifyChatMessage(msg, S.user.id);
  modal(`<h2>🗑️ Unsend message?</h2>
    <p class="note">Giglet lets senders unsend for everyone within <b>15 minutes</b> so gig schedules &amp; pay agreements stay trustworthy.</p>
    <button type="button" class="unsend-opt" ${mod.canUnsendAll ? `onclick="doUnsendAll(${msg.id})"` : "disabled"}>
      <span style="font-size:1.3rem">🌐</span>
      <div>
        <b>Unsend for Everyone ${mod.canUnsendAll ? `<span class="chip sun" style="margin:0 0 0 4px">${mod.remainingMins}m left</span>` : '<span class="chip">🔒 Locked</span>'}</b><br>
        <span class="note">${mod.canUnsendAll ? "Replaces the message with an unsent notice for both you and the other person." : "Locked after 15 minutes so past work/payout agreements stay reliable."}</span>
      </div>
    </button>
    <button type="button" class="unsend-opt" onclick="doHideForMe(${msg.id})">
      <span style="font-size:1.3rem">👁️‍🗨️</span>
      <div>
        <b>Remove for You</b><br>
        <span class="note">Hides this message from your inbox screen only. The other person still keeps their record.</span>
      </div>
    </button>
    <p style="margin-top:10px"><button type="button" class="btn alt" onclick="closeM()">Cancel</button></p>`);
}

async function doUnsendAll(msgId) {
  const msg = S.msgs.find((x) => Number(x.id) === Number(msgId));
  if (!msg || !S.user) return closeM();
  const mod = canModifyChatMessage(msg, S.user.id);
  if (!mod.canUnsendAll) {
    closeM();
    return toast(mod.reason || "15-minute unsend window has passed.");
  }
  let r = await sb
    .from("messages")
    .update({ body: "", deleted_for_all: true, edited_at: new Date().toISOString() })
    .eq("id", msg.id);
  if (r.error && /deleted_for_all|edited_at|column/i.test(r.error.message || "")) {
    r = await sb.from("messages").update({ body: "__UNSENT__" }).eq("id", msg.id);
  }
  if (r.error) return toast(r.error.message);
  closeM();
  await refreshLive();
  renderThread();
  renderConvs();
  toast("Message unsent for everyone.");
}

async function doHideForMe(msgId) {
  localHideMsg(msgId);
  const msg = S.msgs.find((x) => Number(x.id) === Number(msgId));
  if (msg && S.user) {
    msg.hidden_by = [...new Set([...(Array.isArray(msg.hidden_by) ? msg.hidden_by : []), S.user.id])];
  }
  closeM();
  renderThread();
  renderConvs();
  try {
    await sb.rpc("hide_message_for_me", { p_id: Number(msgId) });
  } catch {}
  toast("Removed from your view.");
}

async function runSafetyMonitorCheck(text, { gigId = null, studentId = null, isMinor = true } = {}) {
  const localVerdict = analyzeMinorSafetyText(text);
  let verdict = { ...localVerdict, monitoredBy: "rules" };
  try {
    const { data } = await sb.auth.getSession();
    const token = data?.session?.access_token;
    if (token) {
      const r = await fetch(apiUrl("/api/safety-monitor"), {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-giglet": "1",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ text, gigId, studentId, isMinor, context: "chat" }),
      });
      if (r.ok) {
        const j = await r.json();
        if (j?.risk) verdict = j;
      }
    }
  } catch {}
  return verdict;
}

async function sendInline(e) {
  e.preventDefault();
  const inp = $("#tin");
  const btn = $("#tsend");
  const v = (inp?.value || "").trim();
  if (!v || !SEL) return;
  const [gid, sid] = SEL.split("|");
  const minorChat = isMinorInThread(sid);

  if (btn) btn.disabled = true;
  if (minorChat) {
    const verdict = await runSafetyMonitorCheck(v, { gigId: +gid, studentId: sid, isMinor: true });
    if (verdict.risk === "block") {
      if (btn) btn.disabled = false;
      try {
        await sb.rpc("log_minor_safety_alert", {
          p_student_id: sid,
          p_kind: verdict.categories?.[0] || "minor_safety_block",
          p_severity: "block",
          p_detail: `${verdict.reason || "Blocked by AI Minor Safety Monitor."} Excerpt: ${v.slice(0, 120)}`,
          p_gig_id: +gid,
        });
      } catch {}
      modal(`<h2>🛡️ Blocked by Minor Safety Protocol</h2>
        <p>${esc(verdict.reason || "This message violates Giglet's protection policy for minors under 18.")}</p>
        <p class="note">For safety (${lawLink("9231", "RA 9231")} &amp; ${lawLink("11930", "RA 11930")}), keep gigs daytime, public, and fee-free inside Giglet.</p>
        <button class="btn sun" onclick="closeM()">Understood</button>`);
      return;
    }
    if (verdict.risk === "caution") {
      toast("🛡️ Minor Safety Tip: " + (verdict.reason || "Keep chats & details inside Giglet."));
      sb.rpc("log_minor_safety_alert", {
        p_student_id: sid,
        p_kind: verdict.categories?.[0] || "off_platform_contact",
        p_severity: "caution",
        p_detail: `${verdict.reason || "Caution flagged in minor chat."} Excerpt: ${v.slice(0, 120)}`,
        p_gig_id: +gid,
      }).then(() => {});
    }
  }

  inp.value = "";
  const r = await sb.from("messages").insert({ gig_id: +gid, student_id: sid, sender_id: S.user.id, body: v });
  if (btn) btn.disabled = false;
  if (r.error) return toast(r.error.message);
  await refreshLive();
  renderThread();
  renderConvs();
}

function qsend(txt) {
  if ($("#tin")) {
    $("#tin").value = txt;
    sendInline({ preventDefault() {} });
  }
}

function pollInbox() {
  if (!$("#convs") || $("#msg-ctx")) return;
  renderConvs();
  renderThread();
}

setInterval(async () => {
  if (!S.user || document.hidden) return;
  const r = route();
  const watchApps = r === "student" || r === "employer";
  const appsChanged = await refreshLive(watchApps);
  chrome();
  if (r === "inbox" && !$("#mod")) pollInbox();
  if (appsChanged && watchApps && !$("#mod") && !dirty()) render();
}, 10000);

/* ---------- Notifications (Fixed Bug #10!) ---------- */
function notes() {
  closeM();
  go("notifications");
}
async function markRead2() {
  await sb.from("notifications").update({ read: true }).eq("user_id", S.user.id).eq("read", false);
  S.notes.forEach((n) => { n.read = true; });
  render();
}

async function deleteNotification(id) {
  const nid = Number(id);
  if (!nid || !S.user) return;
  const res = await sb.from("notifications").delete().eq("id", nid).eq("user_id", S.user.id).select("id");
  const deletedInDb = !res.error && Array.isArray(res.data) && res.data.length > 0;
  if (!deletedInDb) {
    markNoteDeletedLocal([nid]);
  }
  S.notes = S.notes.filter((n) => Number(n.id) !== nid);
  chrome();
  render();
  toast("Notification deleted.");
}

function clearAllNotifications(onlyRead = false) {
  if (!S.user) return;
  const targets = onlyRead ? S.notes.filter((n) => n.read) : [...S.notes];
  if (!targets.length) return toast(onlyRead ? "No read notifications to clear." : "No notifications to clear.");
  const runClear = async () => {
    const ids = targets.map((n) => Number(n.id)).filter(Boolean);
    const res = await sb.from("notifications").delete().in("id", ids).eq("user_id", S.user.id).select("id");
    const deletedIds = new Set((res.data || []).map((r) => Number(r.id)));
    const fallbackIds = ids.filter((id) => !deletedIds.has(id));
    if (res.error || fallbackIds.length) {
      markNoteDeletedLocal(res.error ? ids : fallbackIds);
    }
    const idSet = new Set(ids);
    S.notes = S.notes.filter((n) => !idSet.has(Number(n.id)));
    chrome();
    render();
    toast(onlyRead ? `Cleared ${ids.length} read notification(s).` : "All notifications cleared.");
  };
  if (onlyRead) {
    runClear();
  } else {
    confirmBox("Clear all notifications?", `Remove all ${targets.length} notifications from your list?`, "🗑️ Clear all", runClear, true);
  }
}

async function openN(id) {
  const n = S.notes.find((x) => x.id === id);
  if (!n) return;
  if (!n.read) {
    n.read = true;
    sb.from("notifications").update({ read: true }).eq("id", id).then(() => {});
    chrome();
  }
  const tgt = inferNotificationTarget(n, { gigs: S.gigs, apps: S.apps, msgs: S.msgs, role: role() });
  if (tgt.type === "gig" && gg(tgt.id)) {
    detail(tgt.id);
  } else if (tgt.type === "gigs") {
    go("gigs");
  } else if (tgt.type === "verify") {
    if (role() === "employer") { TB.e = "verify"; go("employer"); }
    else if (role() === "student") { TB.s = "verify"; go("student"); }
    else go(dash());
  } else if (tgt.type === "alerts") {
    go("notifications");
  } else if (tgt.type === "chat") {
    openThread(tgt.thread);
  } else if (tgt.type === "inbox") {
    go("inbox");
  } else if (tgt.type === "app" || tgt.type === "pay") {
    if (role() === "employer") {
      TB.e = tgt.type === "pay" ? "y" : "a";
      go("employer");
    } else {
      TB.s = tgt.type === "pay" ? "e" : "a";
      go("student");
    }
  } else if (tgt.type === "queue") {
    TB.a = "q";
    go("admin");
  } else {
    go(dash());
  }
}

/* ---------- Gigi Smart Chatbox (AI On Badge, Expandable Drawer, Live Moods & Reactions) ---------- */
function inferGigiMood(txt = "") {
  const t = String(txt).toLowerCase();
  if (/sorry|stress|tough|breather|careful|under 15|cannot register|nervous|scam|never pay/.test(t)) return "sad";
  if (/congrat|unlocked|xp|stamp|100%|take-home|verified|got this|cheering|great/.test(t)) return "wink";
  if (/₱|\!|alert|important|tip|note:/.test(t)) return "wow";
  return "happy";
}

function setGigiHeadMood(mood = "happy", pop = false) {
  const el = $("#gigi-head-ava");
  if (!el) return;
  el.innerHTML = mood === "happy"
    ? '<img src="/assets/gigi-logo.png?v=37" alt="Gigi" class="logo-img" width="28" height="28">'
    : gigi(mood, "", 26);
  if (pop) {
    el.classList.remove("pop");
    void el.offsetWidth;
    el.classList.add("pop");
    setTimeout(() => el.classList.remove("pop"), 320);
  }
}

function say(x, me = false, matchedGigs = [], actions = [], mood = "") {
  const gm = $("#gm");
  if (!gm) return;
  const wrap = document.createElement("div");
  wrap.className = "b" + (me ? " me" : "");
  const p = document.createElement("div");
  p.textContent = x;
  wrap.append(p);

  if (me) {
    gm.append(wrap);
    gm.scrollTop = gm.scrollHeight;
    return;
  }

  LAST_AI_ANSWER = String(x || "");

  const botMood = mood || inferGigiMood(x);
  setGigiHeadMood(botMood, true);
  const cbBtn = $("#cb");
  if (cbBtn) {
    cbBtn.classList.remove("pop");
    void cbBtn.offsetWidth;
    cbBtn.classList.add("pop");
    setTimeout(() => cbBtn.classList.remove("pop"), 450);
  }

  if (matchedGigs.length) {
    matchedGigs.forEach((g) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mini-gig-card";
      btn.innerHTML = `<b>${esc(g.t)}</b><br><span class="note">📍 ${esc(g.m)} · ₱${g.r}/hr · ${fmt(g.d)} · Tap to view →</span>`;
      btn.onclick = () => {
        $("#chat")?.classList.remove("open");
        detail(g.id);
      };
      wrap.append(btn);
    });
  }

  if (actions.length) {
    const row = document.createElement("div");
    actions.forEach((actItem) => {
      const nb = document.createElement("button");
      nb.type = "button";
      nb.className = "gigi-nav-btn";
      nb.textContent = actItem.label;
      nb.onclick = () => {
        $("#chat")?.classList.remove("open");
        go(actItem.route);
      };
      row.append(nb);
    });
    wrap.append(row);
  }

  const rowOuter = document.createElement("div");
  rowOuter.className = "b-row";
  const ava = document.createElement("span");
  ava.className = "gigi-react-ava bounce";
  ava.setAttribute("aria-hidden", "true");
  ava.innerHTML = gigi(botMood, "", 28);

  const reactBar = document.createElement("div");
  reactBar.className = "gigi-reactions";
  const reactNote = document.createElement("div");
  reactNote.className = "gigi-react-note";
  reactNote.style.display = "none";

  [
    ["❤️", "Helpful", "Gigi is glad that helped! 💚", "wink"],
    ["🐸", "Ribbit!", "Ribbit back at you! 🐸✨", "wink"],
    ["⚡", "Got it!", "Ready when you are! ⚡", "happy"],
    ["🙌", "Thanks", "Cheering for your next gig! 🎉", "wow"],
  ].forEach(([emo, lbl, replyMsg, nextMood]) => {
    const rb = document.createElement("button");
    rb.type = "button";
    rb.className = "gigi-react-btn";
    rb.innerHTML = `<span>${emo}</span><span>${lbl}</span>`;
    rb.onclick = () => {
      const wasOn = rb.classList.contains("on");
      reactBar.querySelectorAll(".gigi-react-btn").forEach((b) => b.classList.remove("on"));
      if (wasOn) {
        reactNote.style.display = "none";
        ava.innerHTML = gigi(botMood, "", 28);
        setGigiHeadMood(botMood, false);
        return;
      }
      rb.classList.add("on");
      ava.innerHTML = gigi(nextMood, "", 28);
      ava.classList.remove("bounce");
      void ava.offsetWidth;
      ava.classList.add("bounce");
      setGigiHeadMood(nextMood, true);
      reactNote.textContent = replyMsg;
      reactNote.style.display = "block";
      if (lbl === "Ribbit!" || lbl === "Thanks") confetti(18);
    };
    reactBar.append(rb);
  });

  wrap.append(reactBar, reactNote);
  rowOuter.append(ava, wrap);
  gm.append(rowOuter);
  gm.scrollTop = gm.scrollHeight;
}

const KB = [
  [/log\s?out|sign\s?out|exit\s?account|switch\s?account/, "To log out: tap your name/initial button in the top-right bar (or 'Me' on the bottom bar) to open the Menu drawer, scroll down, and tap the red 'Log out' button! 🐸", []],
  [/resume|cv\b|print|pdf\b|passport\s?photo|profile\s?photo|avatar|picture/, "Open Student Dashboard → Passport → '🖨️ Print / Save PDF' for your cute frog-themed Resume PDF! You can upload an optional real photo OR customize your built-in Frog Avatar in Passport or Menu → My profile.", [{ label: "Open Passport →", route: "student" }]],
  [/cash\s?out|withdraw|payout|gcash|maya|maribank|pay|bayad|sahod|sweldo/, "Open Dashboard → Earnings and tap '💸 Request Cash Out' to send your GCash, Maya, MariBank, or Cash details to your employer (100% pay, ₱0 fees!). Once sent, tap '✔ Confirm Cash Out' to update your receipt!", [{ label: "Open Earnings →", route: "student" }]],
  [/consent|parental|guardian|upload.*file|attach/, "Ages 15–17: open Dashboard → 🛡️ Minor Safety (or Passport), tap 'Create parent consent link', then tap '✍️ Fill Out & Attach Files Now' (or send the link to your guardian) to upload Guardian Valid ID, Picture & Signature.", [{ label: "Open Minor Safety →", route: "student" }]],
  [/apply|application|paano.*apply|mag.?apply/, "Open any Verified gig, ask the employer a question if needed, choose your availability, accept the work agreement, and tap Apply! 🐸", [{ label: "Find Gigs →", route: "gigs" }]],
  [/accept|status|got the job|natanggap/, "You'll receive a clickable notification when the employer decides. Check Applications in your Gigler dashboard!", [{ label: "Dashboard →", route: "student" }]],
  [/post|employer|mag.?post|negosyo/, "Employers: sign up, upload a permit or ID for the ✔ Verified badge, then open Dashboard > Post a gig.", [{ label: "For Employers →", route: "hire" }]],
  [/safe|scam|report|trust|ligtas/, "Look for ✔ Verified, never pay to get a gig, keep chats in Giglet, and tap 🚩 Report if anything feels off.", [{ label: "Safety Center →", route: "safety" }]],
  [/age|minor|edad|magulang|15|17/, "Ages 15–17 need verified parent/guardian consent and do daytime light work (max 8 hrs). Under 15 cannot register. 18+ follow adult rules.", [{ label: "For Parents →", route: "parents" }]],
  [/badge|point|reward|passport|level|cert|learn|quiz/, "Completed gigs and 3-minute Learning Corner quizzes earn XP, micro-certificates, and Passport badges (Tadpole → Tree Frog → Pond Champion)!", [{ label: "Learning Corner →", route: "learn" }]],
  [/plan|subscri|tier|vip|partner|theme|weekly|monthly|yearly|plus/, "Giglet has NO subscriptions! Custom Website Theme Studio, Monthly Pay Insights, Resume PDFs, and all tools are 100% FREE for everyone.", [{ label: "Fees & Free Tools →", route: "fees" }]],
  [/fee|service|kaltas|bawas/, `Giglet charges employers ₱${FEE} flat only per completed worker-gig (cancelled or no-show = ₱0). Giglers always pay ₱0!`, [{ label: "Fees & Free Tools →", route: "fees" }]],
];

async function aiAsk(q) {
  HIST.push({ role: "user", content: q });
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 12000) : null;
  try {
    const r = await fetch(apiUrl("/api/gigi"), {
      method: "POST",
      headers: { "content-type": "application/json" },
      signal: ctrl?.signal,
      body: JSON.stringify({
        messages: HIST.slice(-8),
        lang: S.lang,
        role: role() || "visitor",
        town: S.p?.municipality || "",
        skills: S.p?.skills || [],
        done: dn().length,
        gigs: live().slice(0, 8).map((g) => `${g.t} in ${g.m}, P${g.r}/hr, ${g.d}`),
      }),
    });
    if (!r.ok) return false;
    const j = await r.json();
    if (!j.text) return false;
    const matches = matchGigiGigs(q, live(), S.emp);
    const acts = matches.length ? [] : /learn|course|cert|tip|study/.test(q.toLowerCase()) ? [{ label: "Learning Corner →", route: "learn" }] : [];
    say(j.text, false, matches, acts);
    HIST.push({ role: "assistant", content: j.text });
    return true;
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function smartGigi(q) {
  const raw = String(q || "").trim();
  const t = raw.toLowerCase();
  const L = live();
  const name = S.p ? myName().split(" ")[0] : "Gigler";

  // Pay math helper e.g. "4 hrs at 90" or "90/hr for 5 hours"
  const m1 = t.match(/(\d+(?:\.\d+)?)\s*(?:hrs?|hours?|oras)\s*(?:at|@|x|for|sa|ng)?\s*(?:₱|php|p)?\s*(\d{2,4})/);
  const m2 = t.match(/(?:₱|php|p)?\s*(\d{2,4})\s*(?:\/hr|per\s*h(?:ou)?r|an\s*hour|pesos?)\s*(?:for|x|at|sa|ng)?\s*(\d+(?:\.\d+)?)\s*(?:hrs?|hours?|oras)/);
  if (m1 || m2) {
    const hrs = m1 ? Number(m1[1]) : Number(m2[2]);
    const rate = m1 ? Number(m1[2]) : Number(m2[1]);
    if (hrs > 0 && hrs <= 16 && rate >= 10) {
      const total = Math.round(hrs * rate);
      return {
        text: `${hrs} hr${hrs === 1 ? "" : "s"} at ₱${rate}/hr = ₱${total} take-home pay! You keep 100% (no fees deducted).${rate < MIN_RATE ? ` Note: Giglet requires at least ₱${MIN_RATE}/hr.` : ""}`,
        gigs: L.filter((g) => g.r >= rate).slice(0, 2),
        actions: [{ label: "Find Gigs →", route: "gigs" }],
      };
    }
  }

  if (/thank|salamat|ty\b|thanks/.test(t)) {
    return { text: `Always cheering for you, ${name}! 💚 Ping me anytime you want gig suggestions or study-balance tips.`, gigs: [], actions: [] };
  }
  if (/stress|tired|exhaust|pagod|kapoy|overwhelm|burnout|busy|exam|schoolwork|homework|thesis|sleepy|antok|hirap/.test(t)) {
    const light = L.filter((g) => effHrs(g) <= 4).slice(0, 2);
    return {
      text: `I hear you, ${name} — juggling classes and life is tough. Take a breather! When you feel ready, stick to short 2–4 hour weekend shifts so school always stays first. 🌿`,
      gigs: light,
      actions: [{ label: "Learning Corner →", route: "learn" }],
    };
  }
  if (/nervous|scared|kabado|kulbaan|first time|first gig|shy|nahihiya/.test(t)) {
    return {
      text: `It's totally normal to feel nervous before your first gig, ${name}! Check out our 3-minute First Gig Readiness course in Learning Corner, and stick with Verified employers + the safe check-in ping. You got this! ✨`,
      gigs: [],
      actions: [{ label: "Learning Corner →", route: "learn" }],
    };
  }
  if (/log\s?out|sign\s?out|exit\s?account|how.*out/.test(t)) {
    return {
      text: `To log out, tap your name/initial pill in the top-right corner (or "Me" at the bottom on mobile) to open the Menu drawer, then tap the red "Log out" button at the bottom! 🐸`,
      gigs: [],
      actions: S.user ? [{ label: "Open Account Menu", route: dash() }] : [],
    };
  }
  if (/resume|cv\b|print|pdf\b|passport\s?photo|profile\s?photo|avatar|picture/.test(t)) {
    return {
      text: `To export your cute frog-themed Resume PDF, go to Dashboard → Passport → "🖨️ Print / Save PDF". You can upload a real photo OR design a custom built-in Frog Avatar under Passport or Menu → My profile! 🐸`,
      gigs: [],
      actions: [S.user ? { label: "Open Dashboard →", route: dash() } : { label: "Log in →", route: "login" }],
    };
  }
  if (/cash\s?out|withdraw|payout|gcash|maya|maribank/.test(t)) {
    return {
      text: `To Cash Out your completed gig earnings with ₱0 deducted, open Dashboard → Earnings and tap "💸 Request Cash Out"! Confirm your GCash, Maya, MariBank, or Cash details to notify your employer, then tap "✔ Confirm Cash Out" when it arrives.`,
      gigs: [],
      actions: [role() === "student" ? { label: "Open Earnings →", route: "student" } : { label: "Safety & Pay →", route: "safety" }],
    };
  }
  if (/forgot|reset|password|google|facebook|login|account|profile|verify/.test(t)) {
    return {
      text: `For password resets, tap "Forgot password?" on Log in. Logged in with Google or Facebook? Open the top-right Menu pill → My profile to finish your birthdate, town, and photo or custom frog avatar!`,
      gigs: [],
      actions: [S.user ? { label: "Go to Dashboard →", route: dash() } : { label: "Log in →", route: "login" }],
    };
  }
  if (/broke|baon|allowance|money|extra|tuition|need cash|need work|income|magkano|pila|kwarta|trabaho/.test(t)) {
    return {
      text: `Got you, ${name}! Look for verified one-day shifts starting at ₱65+/hr where 100% of the pay goes straight to you via Cash or GCash.`,
      gigs: L.slice(0, 3),
      actions: [{ label: "Find Gigs →", route: "gigs" }],
    };
  }
  if (/weekend|saturday|sunday|sabado|linggo|free time|match gigs/.test(t)) {
    return {
      text: `Here are flexible one-day gigs you can check out on your free days, ${name}:`,
      gigs: L.slice(0, 3),
      actions: [{ label: "Browse All Gigs →", route: "gigs" }],
    };
  }
  if (/i\s*miss(?:ed)?\s*(?:u|you)|miss\s*me|love\s*(?:u|you)|how\s*(?:are|r)\s*(?:u|you)|what'?s\s*up|wyd\b/.test(t)) {
    return {
      text: `Aww, I missed you too, ${name}! 🐸💚 Hope your classes and week are going smoothly. Tell me if you want gig matches, pay math, or just a quick breather!`,
      gigs: [],
      actions: [],
    };
  }
  if (/(^|\s)(hi+|he+ll+o+|he+y+|kumusta|kamusta|musta|uy+|yo+|good morning|good afternoon|good evening|ribbit+)(\s|$|[!?.,])/.test(t)) {
    return {
      text: `Hi ${name}! 🐸 So happy to see you back in the pond! How's your week going? Tell me your town, free days, or anything you need help with.`,
      gigs: [],
      actions: L.length ? [{ label: "Browse Open Gigs →", route: "gigs" }] : [{ label: "Explore Learning Corner →", route: "learn" }],
    };
  }
  if (/who are you|what are you|your name|sino ka/.test(t)) {
    return {
      text: "I'm Gigi 🐸 — your Giglet buddy! I connect South Cotabato students with verified local one-day gigs and help you prep safely.",
      gigs: [],
      actions: [{ label: "Find Gigs →", route: "gigs" }],
    };
  }
  if (/map|near|malapit|saan|asa\b|location|town/.test(t)) {
    const mHits = matchGigiGigs(raw, L, S.emp);
    return {
      text: mHits.length ? `Here are gigs near that area:` : `Check out the South Cotabato Pond Map to spot gigs by town and distance!`,
      gigs: mHits,
      actions: [{ label: "Open Pond Map →", route: "map" }],
    };
  }

  const matches = matchGigiGigs(raw, L, S.emp);
  if (matches.length) {
    return {
      text: `Here ${matches.length === 1 ? "is a gig" : `are ${matches.length} gigs`} matching "${raw}":`,
      gigs: matches,
      actions: [{ label: "See All Gigs →", route: "gigs" }],
    };
  }

  if (/how many|ilan|pila|available|open/.test(t)) {
    return {
      text: `There are ${L.length} upcoming open gig(s) across South Cotabato right now!`,
      gigs: L.slice(0, 2),
      actions: [{ label: "Find Gigs →", route: "gigs" }],
    };
  }
  if (/earn|income|kita|sweldo/.test(t)) {
    return {
      text: role() === "student" ? `You have ₱${dn().filter((a) => pst(a) === "confirmed").reduce((x, a) => x + amt(a), 0)} in confirmed earnings so far.` : "Log in as a Gigler to track all your earnings and Passport history.",
      gigs: [],
      actions: [role() === "student" ? { label: "My Earnings →", route: "student" } : { label: "Find Gigs →", route: "gigs" }],
    };
  }
  if (/plan|subscri|tier|vip|partner|theme|fee|weekly|monthly|yearly|plus/.test(t)) {
    return {
      text: `Everything on Giglet — including Website Theme Studio and Pay Insights — is 100% FREE with zero subscriptions! Employers pay only ₱${FEE} flat per completed worker-gig (Giglers pay ₱0).`,
      gigs: [],
      actions: [{ label: "Fees & Free Features →", route: "fees" }],
    };
  }
  const k = KB.find((x) => x[0].test(t));
  if (k) return { text: k[1], gigs: [], actions: k[2] || [] };

  return {
    text: `Thanks for sharing "${raw.slice(0, 50)}${raw.length > 50 ? "…" : ""}", ${name}! 🌱 I'm here to help you balance studies with safe one-day gigs in South Cotabato. Try asking for pay math (e.g. "4 hrs at 90"), weekend shifts, or tap a shortcut below:`,
    gigs: L.slice(0, 2),
    actions: [
      { label: "Find Gigs →", route: "gigs" },
      { label: "Learning Corner →", route: "learn" },
    ],
  };
}

async function checkGigiAI(force = false) {
  const now = Date.now();
  if (!force && AIST === true) return true;
  if (!force && AIST === false && now - AIST_AT < 10000) return false;
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 4500) : null;
  try {
    const r = await fetch(apiUrl("/api/gigi"), { signal: ctrl?.signal });
    const j = r.ok ? await r.json().catch(() => ({})) : {};
    AIST = !!j.hasAI;
  } catch {
    AIST = false;
  } finally {
    if (timer) clearTimeout(timer);
    AIST_AT = Date.now();
  }
  const statusEl = $("#gigi-status");
  if (statusEl) {
    statusEl.textContent = AIST ? "AI On" : "Smart Guide";
    statusEl.className = AIST ? "ai-on-badge" : "ai-on-badge smart";
  }
  return AIST;
}

async function gask(q) {
  if (!q) return;
  const now = Date.now();
  GIGI_REQ_TIMESTAMPS = GIGI_REQ_TIMESTAMPS.filter((t) => now - t < 60000);
  if (GIGI_REQ_TIMESTAMPS.length >= 12) {
    say("You're sending questions very quickly — wait a minute or ask in Support (/contact)!", false, [], [{ label: "Contact Support →", route: "contact" }]);
    return;
  }
  GIGI_REQ_TIMESTAMPS.push(now);
  say(q, true);
  setGigiHeadMood("wow", true);
  const hasAI = await checkGigiAI();
  if (hasAI) {
    const ty = document.createElement("div");
    ty.className = "b gigi-typing";
    ty.setAttribute("aria-label", "Gigi is thinking");
    ty.innerHTML = "<i></i><i></i><i></i>";
    $("#gm")?.append(ty);
    if ($("#gm")) $("#gm").scrollTop = $("#gm").scrollHeight;
    const ok = await aiAsk(q);
    ty.remove();
    if (ok) return;
  }
  const res = smartGigi(q);
  say(res.text, false, res.gigs, res.actions || []);
}

function initGigiWidget() {
  const cb = $("#cb");
  const cbWrap = $("#cb-wrap");
  const chatBox = $("#chat");
  const closeBtn = $("#chat-close");
  const expandBtn = $("#chat-expand");
  const clearBtn = $("#chat-clear");
  const gf = $("#gf");
  if (!cb || !chatBox || !gf) return;

  setGigiHeadMood("happy", false);
  if (ls("gigi_nudge_seen", "") === "1" && cbWrap) cbWrap.classList.add("nudge-hidden");

  const seedChat = () => {
    if ($("#gm")) $("#gm").innerHTML = "";
    HIST = [];
    say(T().chat.gigiHi, false, [], [], "happy");
    $("#gc").innerHTML = ["Match gigs for me", "4 hrs at 90", "Stressed with school", "How do I get paid?"]
      .map((x) => `<button type="button">${x}</button>`)
      .join("");
    $("#gc").onclick = (e) => {
      if (e.target.tagName === "BUTTON") gask(e.target.textContent);
    };
  };

  cb.onclick = async () => {
    const isOpen = chatBox.classList.toggle("open");
    cb.classList.toggle("is-open", isOpen);
    cb.setAttribute("aria-expanded", String(isOpen));
    if (cbWrap) cbWrap.classList.add("nudge-hidden");
    ss("gigi_nudge_seen", "1");
    if (isOpen) {
      if (!$("#gm").children.length) {
        seedChat();
        await checkGigiAI();
      }
      $("#gi")?.focus();
    }
  };

  if (expandBtn) {
    expandBtn.onclick = () => {
      const exp = chatBox.classList.toggle("expanded");
      expandBtn.textContent = exp ? "⤡" : "⤢";
      expandBtn.title = exp ? "Shrink chat" : "Expand chat";
      expandBtn.setAttribute("aria-label", exp ? "Shrink Gigi chat" : "Expand Gigi chat");
      expandBtn.setAttribute("aria-expanded", String(exp));
      if ($("#gm")) $("#gm").scrollTop = $("#gm").scrollHeight;
      $("#gi")?.focus();
    };
  }

  if (clearBtn) {
    clearBtn.onclick = () => {
      seedChat();
      $("#gi")?.focus();
    };
  }

  const repAiBtn = $("#chat-report-btn");
  if (repAiBtn) {
    repAiBtn.onclick = () => reportAiAnswer();
  }

  if (closeBtn) {
    closeBtn.onclick = () => {
      chatBox.classList.remove("open");
      chatBox.classList.remove("expanded");
      cb.classList.remove("is-open");
      cb.setAttribute("aria-expanded", "false");
      if (expandBtn) {
        expandBtn.textContent = "⤢";
        expandBtn.title = "Expand chat";
        expandBtn.setAttribute("aria-expanded", "false");
      }
    };
  }

  gf.onsubmit = (e) => {
    e.preventDefault();
    const inp = $("#gi");
    const v = (inp?.value || "").trim();
    if (v) {
      inp.value = "";
      gask(v);
    }
  };
}

/* ---------- Map 2.0 (2-Column Split + Distance + Mode Filter) ---------- */
const TL = {
  s: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png", "© OpenStreetMap"],
  a: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", "Imagery © Esri"],
  t: ["https://tile.opentopomap.org/{z}/{x}/{y}.png", "© OpenTopoMap"],
};

function setHowTab(tab) {
  HT = tab === "e" ? "e" : "s";
  const tgl = $("#how-tgl");
  const steps = $("#how-steps");
  if (!tgl || !steps) {
    render();
    return;
  }
  const btns = tgl.querySelectorAll("button");
  if (btns[0]) {
    btns[0].classList.toggle("on", HT === "s");
    btns[0].setAttribute("aria-selected", HT === "s" ? "true" : "false");
  }
  if (btns[1]) {
    btns[1].classList.toggle("on", HT === "e");
    btns[1].setAttribute("aria-selected", HT === "e" ? "true" : "false");
  }
  steps.innerHTML = HOW[HT].map(
    ([i, a, b], k) =>
      `<div class="card step interactive-card"><span class="n">${k + 1}</span><span class="ibox ${ICOL[k % 4]}">${ic(i)}</span><h3>${a}</h3><p class="note">${b}</p></div>`
  ).join("");
}

function setNotifFilter(f) {
  NF = f === "unread" ? "unread" : "all";
  render();
}

let MAP_GIG_MARKERS = {};

function gigPinCoords(g, townCounts) {
  if (g.lat != null && g.lng != null) {
    return { coords: [g.lat, g.lng], exact: true };
  }
  const base = MU[g.m] || MU["Koronadal City"];
  const idx = townCounts[g.m] || 0;
  townCounts[g.m] = idx + 1;
  // Spread unpinned gigs on a clean spiral ring around town center so multiple gigs don't overlap on one spot
  const angle = idx * 2.39996 + (g.id % 7) * 0.4;
  const radius = 0.0042 + Math.floor(idx / 5) * 0.0032;
  return {
    coords: [base[0] + Math.sin(angle) * radius * 0.8, base[1] + Math.cos(angle) * radius],
    exact: false,
  };
}

function pl() {
  if (!$("#mh") || !$("#ml")) return;
  document.querySelectorAll("#map-modes button").forEach((b) => {
    const on = (b.dataset.mode || "") === MAP_MODE_F;
    b.classList.toggle("sun", on);
    b.classList.toggle("alt", !on);
  });
  const allBtn = $("#map-all-towns");
  if (allBtn) allBtn.style.display = MS ? "inline-flex" : "none";
  const origin = USER_GEO || MS || S.p?.municipality || "Koronadal City";
  let list = live().filter((g) => (!MS || g.m === MS) && (!MAP_MODE_F || g.mode === MAP_MODE_F));
  list = list
    .map((g) => ({ g, dist: distanceToGig(origin, g) }))
    .sort((a, b) => (a.dist ?? 999) - (b.dist ?? 999) || b.g.r - a.g.r);

  $("#mh").textContent = MS ? `${MS} (${list.length})` : `Nearby gigs (${list.length})`;
  $("#ml").innerHTML =
    list
      .map(
        ({ g, dist }) => {
          const vp = parseVenuePrivacy(g.loc);
          const unlocked = g.eid === S.user?.id || (role() === "student" && S.apps.some((a) => a.gig_id === g.id && a.student_id === S.user?.id && ["Accepted", "Completed"].includes(a.status)));
          return `<div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px">
            ${dist != null ? `<span class="chip">📍 ~${dist} km${USER_GEO ? " from you" : ` from ${esc(typeof origin === "string" ? origin : "you")}`}</span>` : ""}
            ${g.mode === "online" ? '<span class="chip v">💻 Remote Online</span>' : vp.isPrivate && !unlocked ? '<span class="chip sun">🔒 Private Area Zone</span>' : g.lat != null && g.lng != null ? `<button type="button" class="chip v" style="cursor:pointer" onclick="focusGigOnMap(${g.id})">📌 Exact pin</button>` : ""}
          </div>
          ${card(g)}
        </div>`;
        }
      )
      .join("") || `<div style="text-align:center;padding:18px">${gigi("happy", "", 68)}<p class="note">No open gigs match this filter. Try picking All towns or Physical + Online.</p></div>`;
}

function renderMapTiles() {
  if (!LM || !window.L) return;
  if (!MAP_TILE_GRP) MAP_TILE_GRP = L.layerGroup().addTo(LM);
  MAP_TILE_GRP.clearLayers();
  tl = 0;
  tf = 0;
  if ($("#mn")) $("#mn").textContent = "";
  const [u, at] = TL[MODE] || TL.s;
  L.tileLayer(u, { maxZoom: 17, attribution: at })
    .addTo(MAP_TILE_GRP)
    .on("tileload", () => { tl++; })
    .on("tileerror", () => {
      tf++;
      if (!tl && tf > 3 && $("#mn")) $("#mn").textContent = "⚠️ Map tiles could not load. Check your internet connection.";
    });
  if (MODE === "a") {
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", { maxZoom: 17 }).addTo(MAP_TILE_GRP);
  }
}

function renderMapPins() {
  if (!LM || !window.L) return;
  if (!MAP_PIN_GRP) MAP_PIN_GRP = L.layerGroup().addTo(LM);
  MAP_PIN_GRP.clearLayers();
  MAP_GIG_MARKERS = {};

  const filteredGigs = live().filter((g) => !MAP_MODE_F || g.mode === MAP_MODE_F);

  // Town hubs (0-gig towns or subtle town summary hubs)
  Object.entries(MU).forEach(([n, c]) => {
    const k = filteredGigs.filter((g) => g.m === n).length;
    if (k === 0 && !SHOW_EMPTY_PINS) return;
    const cls = k > 0 ? "mk" : "mk muted";
    const size = k > 0 ? [28, 28] : [22, 22];
    const anchor = k > 0 ? [14, 28] : [11, 22];
    L.marker(c, {
      icon: L.divIcon({ className: "", html: `<div class="${cls}" title="${esc(n)} (${k})"><b>${k}</b></div>`, iconSize: size, iconAnchor: anchor }),
      zIndexOffset: k > 0 ? 50 : 0,
    })
      .addTo(MAP_PIN_GRP)
      .on("click", () => {
        MS = n;
        LM.flyTo(c, 13);
        pl();
      });
  });

  // Individual clickable gig pins (public booths show exact lat/lng; private homes show masked ~420m zone until accepted)
  const townCounts = {};
  filteredGigs.forEach((g) => {
    const vp = parseVenuePrivacy(g.loc);
    const unlocked = g.eid === S.user?.id || (role() === "student" && S.apps.some((a) => a.gig_id === g.id && a.student_id === S.user?.id && ["Accepted", "Completed"].includes(a.status)));
    let coords, exact;
    if (vp.isPrivate && !unlocked && g.mode !== "online") {
      const base = g.lat != null && g.lng != null ? [g.lat, g.lng] : (MU[g.m] || MU["Koronadal City"]);
      const ang = ((g.id || 1) * 1.9) % (Math.PI * 2);
      coords = [base[0] + Math.sin(ang) * 0.0024, base[1] + Math.cos(ang) * 0.0028];
      exact = false;
      L.circle(coords, { radius: 420, color: "#2E6F40", weight: 1.5, dashArray: "5,5", fillColor: "#4F8F54", fillOpacity: 0.09 }).addTo(MAP_PIN_GRP);
    } else {
      const res = gigPinCoords(g, townCounts);
      coords = res.coords;
      exact = res.exact;
    }
    const whereTxt = g.mode === "online" ? "💻 Online (Remote)" : esc(formatPublicLocation(g, unlocked));
    const popupHtml = `<div style="min-width:190px;font-family:inherit">
      <div style="font-weight:800;font-size:.95rem;margin-bottom:2px">${esc(g.t)}</div>
      <div style="font-size:.78rem;opacity:.8;margin-bottom:4px">${esc(en(g))} · ₱${g.r}/hr</div>
      <div style="font-size:.78rem;margin-bottom:8px">📍 ${whereTxt}${vp.isPrivate && !unlocked ? " · <b>Approximate area</b>" : exact ? " · <b>Exact pin</b>" : ""}</div>
      <button type="button" class="btn sm sun" onclick="detail(${g.id})">View gig →</button>
    </div>`;
    const m = L.marker(coords, {
      icon: L.divIcon({
        className: "",
        html: `<div class="mk-gig ${exact ? "exact" : ""}">${vp.isPrivate && !unlocked ? "🔒" : CI[g.c] || "🐸"} ₱${g.r}</div>`,
        iconSize: [74, 24],
        iconAnchor: [37, 24],
      }),
      zIndexOffset: exact ? 250 : 150,
    })
      .bindPopup(popupHtml)
      .addTo(MAP_PIN_GRP);
    MAP_GIG_MARKERS[g.id] = m;
  });

  if (USER_GEO) {
    const uPin = L.marker(USER_GEO, {
      draggable: true,
      icon: L.divIcon({
        className: "",
        html: '<div class="mk-user-pin" title="Your pinned location (drag to move)">📍</div>',
        iconSize: [30, 30],
        iconAnchor: [15, 28],
      }),
      zIndexOffset: 500,
    })
      .bindPopup("<b>Your pinned spot</b><br><span style='font-size:.78rem'>Drag this pin to re-center nearby gig distances.</span>")
      .addTo(MAP_PIN_GRP);
    uPin.on("dragend", () => {
      const pos = uPin.getLatLng();
      USER_GEO = [pos.lat, pos.lng];
      const banner = document.querySelector(".pin-banner.ok");
      if (banner) {
        banner.innerHTML = `📍 <b>Location Pinned (${USER_GEO[0].toFixed(4)}, ${USER_GEO[1].toFixed(4)})</b> — Drag your pin anytime to re-center distances.`;
      }
      pl();
      toast("📍 Pin moved! Nearby gigs re-sorted by distance.");
    });
  }
}

function focusGigOnMap(gigId) {
  closeM();
  FOCUS_GIG_ID = gigId;
  MS = "";
  MAP_MODE_F = "";
  go("map");
}

function setMapMode(mode) {
  MODE = TL[mode] ? mode : "s";
  document.querySelectorAll("#map-ctrl-tabs .map-mode-btn").forEach((b) => {
    const on = b.dataset.mapmode === MODE;
    b.classList.toggle("sun", on);
    b.classList.toggle("alt", !on);
  });
  if (LM) {
    renderMapTiles();
  } else {
    initMap();
  }
}

function mapZoom(delta) {
  if (!LM) return toast("Map is still loading…");
  if (delta > 0) LM.zoomIn();
  else LM.zoomOut();
}

function toggleEmptyPins() {
  SHOW_EMPTY_PINS = !SHOW_EMPTY_PINS;
  const b = $("#map-empty-btn");
  if (b) {
    b.classList.toggle("sun", SHOW_EMPTY_PINS);
    b.classList.toggle("alt", !SHOW_EMPTY_PINS);
  }
  renderMapPins();
}

function setMapFilter(mode) {
  MAP_MODE_F = mode || "";
  renderMapPins();
  pl();
}

function clearMapTown() {
  MS = "";
  LM?.flyTo([6.38, 124.85], 9);
  pl();
}

function setMapTown(town) {
  MS = town || "";
  if (MS && MU[MS] && LM) LM.flyTo(MU[MS], 13);
  else if (!MS && LM) LM.flyTo([6.38, 124.85], 9);
  pl();
}

function toggleMapViewMode() {
  MAP_VIEW_MODE = MAP_VIEW_MODE === "list" ? "split" : "list";
  render();
}

function togglePinMySpot() {
  PIN_SPOT_MODE = !PIN_SPOT_MODE;
  if (PIN_SPOT_MODE) toast("🎯 Tap anywhere on the map to drop your location pin.");
  render();
}

function clearMyPin() {
  USER_GEO = null;
  PIN_SPOT_MODE = false;
  toast("Cleared your custom location pin.");
  render();
}

function initMap() {
  if (!window.L) {
    if ($("#lm")) $("#lm").innerHTML = '<p style="padding:20px">The map library could not load.</p>';
    return;
  }
  if (LM) {
    try { LM.remove(); } catch {}
    LM = null;
    MAP_TILE_GRP = null;
    MAP_PIN_GRP = null;
  }
  if (!$("#lm")) return;
  const initCenter = MS && MU[MS] ? MU[MS] : USER_GEO || [6.38, 124.85];
  const initZoom = MS || USER_GEO ? 12 : 10;
  LM = L.map("lm", { zoomControl: false }).setView(initCenter, initZoom);
  MAP_TILE_GRP = L.layerGroup().addTo(LM);
  MAP_PIN_GRP = L.layerGroup().addTo(LM);
  renderMapTiles();
  renderMapPins();
  pl();
  LM.on("click", (ev) => {
    if (!PIN_SPOT_MODE || !ev?.latlng) return;
    USER_GEO = [ev.latlng.lat, ev.latlng.lng];
    PIN_SPOT_MODE = false;
    MS = "";
    toast("📍 Spot pinned! Gigs sorted nearest to your pin.");
    render();
  });
  if (FOCUS_GIG_ID && MAP_GIG_MARKERS[FOCUS_GIG_ID]) {
    const target = MAP_GIG_MARKERS[FOCUS_GIG_ID];
    FOCUS_GIG_ID = null;
    setTimeout(() => {
      LM?.flyTo(target.getLatLng(), 15);
      target.openPopup();
    }, 150);
  }
}

function loc() {
  const btn = $("#map-near-btn");
  if (!navigator.geolocation) {
    const fallbackTown = S.p?.municipality && MU[S.p.municipality] ? S.p.municipality : "Koronadal City";
    MS = "";
    LM?.flyTo(MU[fallbackTown], 11);
    pl();
    return toast(`GPS unavailable — showing gigs near ${fallbackTown}`);
  }
  if (btn) { btn.disabled = true; btn.textContent = "Locating…"; }
  navigator.geolocation.getCurrentPosition(
    (p) => {
      if (btn) { btn.disabled = false; btn.textContent = T().map.nearMe; }
      USER_GEO = [p.coords.latitude, p.coords.longitude];
      MS = "";
      LM?.flyTo(USER_GEO, 12);
      renderMapPins();
      pl();
      toast("Sorted gigs nearest to your location!");
    },
    () => {
      if (btn) { btn.disabled = false; btn.textContent = T().map.nearMe; }
      const fallbackTown = S.p?.municipality && MU[S.p.municipality] ? S.p.municipality : "Koronadal City";
      MS = "";
      LM?.flyTo(MU[fallbackTown], 11);
      pl();
      toast(`Location blocked — showing gigs near ${fallbackTown}.`);
    },
    { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
  );
}

/* ---------- Profile, Consent, Rating, Payments, Calendar, Admin Helpers ---------- */
function ageInfo() {
  modal(`<h2>Age rules on Giglet (Students &amp; 15+/24+ Earners)</h2>
    <div class="g4">
      <div class="card"><h3>Under 15</h3><p class="note">Not allowed to register or work on Giglet (${lawLink("9231", "RA 9231")}).</p></div>
      <div class="card"><h3>Ages 15–17</h3><p class="note">Verified guardian consent required. Safe daytime physical &amp; online gigs only (6 AM – 8 PM, max 8 hrs).</p></div>
      <div class="card"><h3>18+ &amp; 24+</h3><p class="note">Full access to physical &amp; remote online gigs with flexible scheduling. Non-students welcome!</p></div>
    </div>
    <p><button class="btn alt" onclick="closeM()">Close</button></p>`);
}

const LAW_DOCS = {
  "10173": {
    badge: "🇵🇭 Republic Act No. 10173",
    title: "Data Privacy Act of 2012",
    summary: "Protects every Gigler's, parent/guardian's, and employer's personal information against unauthorized access, misuse, or public exposure.",
    points: [
      "Data Minimization: Giglet collects only what is needed for matching, safety compliance, and emergency contact.",
      "Private Guardian Vault: Parent/guardian IDs, selfies, signatures, and emergency notes are stored privately and never shown on public profiles or resumes.",
      "Need-to-Know Emergency Sharing: Emergency contacts unlock ONLY for verified employers with an Accepted gig.",
      "Your Rights: Access, correct, hide (town/school/photo toggles), revoke parental consent, or request full deletion anytime via Contact.",
    ],
    officialUrl: "https://privacy.gov.ph/data-privacy-act/",
    officialLabel: "National Privacy Commission · RA 10173 ↗",
  },
  "9231": {
    badge: "🇵🇭 Republic Act No. 9231",
    title: "Special Protection of Children Against Child Abuse, Exploitation & Discrimination",
    summary: "Sets strict Philippine labor standards for working youth so student gigs never harm schooling, health, safety, or development.",
    points: [
      "Under 15 Years Old: Not permitted to register or apply for work on Giglet.",
      "Ages 15–17 (Minors): Restricted strictly to light, non-hazardous, supervised physical gigs — no dangerous machinery, alcohol/bars, or late-night shifts.",
      "Daytime & Hour Limits: Shifts for minors are capped at daytime hours (6:00 AM – 8:00 PM) and maximum 8 hours per day.",
      "Mandatory Guardian Approval: A parent or legal guardian must submit their Valid ID, Selfie/Photo, and Signature before a minor account is approved.",
    ],
    officialUrl: "https://www.officialgazette.gov.ph/2003/12/19/republic-act-no-9231/",
    officialLabel: "Official Gazette · RA 9231 ↗",
  },
  "11930": {
    badge: "🇵🇭 Republic Act No. 11930",
    title: "Anti-OSAEC & Anti-CSAEM Act of 2022",
    summary: "Protects minors from online sexual abuse, grooming, trafficking, and exploitation across digital messaging and job listings.",
    points: [
      "Protected In-App Chat: Keeps personal phone numbers and private social handles off public listings.",
      "Live AI + Rules Screening: Automatically blocks or flags messages asking minors for upfront fees, secrecy, off-platform DMs, or private photos.",
      "1-Tap Reporting & Suspension: Any suspicious message or gig is logged for immediate moderator action and account suspension.",
    ],
    officialUrl: "https://www.officialgazette.gov.ph/2022/07/30/republic-act-no-11930/",
    officialLabel: "Official Gazette · RA 11930 ↗",
  },
};

function lawLink(code, label = "") {
  const doc = LAW_DOCS[String(code)] || LAW_DOCS["10173"];
  const text = label || `RA ${code}`;
  return `<a href="#law-${esc(code)}" class="law-link" title="${esc(doc.title)}" onclick="event.preventDefault();event.stopPropagation();openLawInfo('${escJsAttr(code)}');return false">${esc(text)}</a>`;
}

function openLawInfo(code = "10173") {
  const key = LAW_DOCS[String(code)] ? String(code) : "10173";
  const d = LAW_DOCS[key];
  modal(`<div class="law-modal">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <span class="chip sun" style="margin:0">${esc(d.badge)}</span>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${Object.keys(LAW_DOCS).map((k) => `<button type="button" class="btn sm ${k === key ? "sun" : "alt"}" onclick="openLawInfo('${k}')">RA ${k}</button>`).join("")}
      </div>
    </div>
    <h2 style="margin:4px 0 6px">${esc(d.title)}</h2>
    <p class="note" style="margin:0 0 12px">${esc(d.summary)}</p>
    <div class="consent-section" style="margin-top:0">
      <div class="consent-section-title">How Giglet Enforces RA ${esc(key)}</div>
      <ul style="margin:6px 0 0;padding-left:18px;font-size:.9rem;line-height:1.55">
        ${d.points.map((pt) => `<li style="margin:5px 0">${esc(pt)}</li>`).join("")}
      </ul>
    </div>
    <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;align-items:center">
      <a class="btn sm alt" href="${esc(d.officialUrl)}" target="_blank" rel="noopener noreferrer">${esc(d.officialLabel)}</a>
      <button type="button" class="btn sm sun" onclick="closeM()">Got it</button>
    </p>
  </div>`);
}

const isUnder15Locked = () => Number(ls("u15_lock", "0")) > Date.now();
function lockUnder15() {
  ss("u15_lock", String(Date.now() + 24 * 60 * 60 * 1000));
  S.band = "u15";
  ss("band", "u15");
}
function ageMsg(strictLock = false) {
  const locked = strictLock || isUnder15Locked();
  modal(`<h2>🚫 Not Eligible Yet (${lawLink("9231", "RA 9231")})</h2>
    <p>Giglet is strictly for Giglers aged <b>15 and older</b>. Anyone under 15 is blocked from registering or applying for work under Philippine child labor laws.</p>
    ${locked ? `<p class="note"><b>Anti-Spoofing Cooldown Active:</b> Under-15 registration attempts are locked for 24 hours on this browser so minors cannot simply re-enter an older birth year. If you truly entered a typo, a parent/guardian may reach out via Contact Admin.</p>` : ""}
    <p style="display:flex;gap:8px;flex-wrap:wrap">
      ${!locked ? `<button class="btn sun" onclick="S.band='';ss('band','');closeM()">I entered my age by mistake</button>` : `<button class="btn sun" onclick="closeM();go('contact')">Contact Admin</button>`}
      <button class="btn alt" onclick="closeM()">Okay</button>
    </p>`);
}

function calc() {
  modal(`<h2>🧮 Gigler pay calculator</h2>
    <label>Rate per hour (₱)</label><input id="c1" type="number" value="100" min="${MIN_RATE}">
    <label>Hours</label><input id="c2" type="number" value="4" min="1" max="8">
    <label>Gigs per week</label><input id="c3" type="number" value="2" min="1" max="7">
    <div class="g4" style="margin-top:14px">
      <div class="card stat">Per gig<b id="o1"></b></div>
      <div class="card stat">Per week<b id="o2"></b></div>
      <div class="card stat">Per month<b id="o3"></b></div>
    </div>
    <p class="note">The ₱${FEE} service fee is paid by the employer—you keep 100% of this pay.</p>
    <button class="btn alt" onclick="closeM()">Close</button>`);
  const u = () => {
    const p = (+$("#c1").value || 0) * (+$("#c2").value || 0);
    $("#o1").textContent = "₱" + Math.round(p);
    $("#o2").textContent = "₱" + Math.round(p * (+$("#c3").value || 0));
    $("#o3").textContent = "₱" + Math.round(p * (+$("#c3").value || 0) * 4);
  };
  ["c1", "c2", "c3"].forEach((i) => { $("#" + i).oninput = u; });
  u();
}

function bizCalc() {
  if (!$("#b1")) return;
  const gigsMo = Math.max(0, +$("#b1").value || 0);
  const fee = Math.max(0, +$("#b2").value || 0);
  const fixedCost = Math.max(0, +($("#b3")?.value ?? 1500) || 0);
  const econ = computePlatformUnitEconomics({ completedGigsMonth: gigsMo, feePerGig: fee, fixedMonthlyCostPhp: fixedCost });
  const m = econ.grossRevenue;
  const y = m * 12;
  const f = (n) => "₱" + Math.round(n).toLocaleString();
  $("#bo1").textContent = f(m);
  $("#bo2").textContent = f(y);
  $("#bo3").textContent = y > 3e6 ? "VAT applies" : f(Math.max(0, y - 250000) * 0.08);
  $("#bo4").textContent = y > 3e6 ? "VAT applies" : f(y * 0.03);
  if ($("#bo5")) $("#bo5").textContent = (econ.netProfit >= 0 ? "" : "−") + f(Math.abs(econ.netProfit)) + ` (${econ.profitMarginPct}%)`;
  if ($("#bo6")) $("#bo6").textContent = `${econ.breakEvenGigs} gigs`;
}

function updateFeesCalc() {
  const wEl = $("#fc-w");
  const hEl = $("#fc-h");
  const rEl = $("#fc-r");
  const out = $("#fc-out");
  if (!wEl || !hEl || !rEl || !out) return;
  const workers = Math.max(0, Math.min(50, Math.round(+wEl.value || 0)));
  const hours = Math.max(1, Math.min(12, +hEl.value || 1));
  const rate = Math.max(0, +rEl.value || 0);
  const wages = Math.round(rate * hours * workers);
  const fee = workers * FEE;
  const total = wages + fee;
  out.textContent = `Estimated direct wages: ₱${wages.toLocaleString()} + Giglet fee: ₱${fee.toLocaleString()} (₱${FEE} × ${workers} completed worker${workers === 1 ? "" : "s"}) = Total ₱${total.toLocaleString()}`;
}

function terms() {
  modal(`<h2>Terms of Use</h2>
    <ul>
      <li>Giglet connects Giglers (students aged 15+) with verified local employers for short, one-day gigs.</li>
      <li>Ages 15–17 require verified parent/guardian consent under ${lawLink("9231", "RA 9231")} and may only take light, daytime, non-hazardous work.</li>
      <li>Employers pay Giglers directly and must pay at least ₱${MIN_RATE}/hr. Giglet charges employers ₱${FEE} per completed gig.</li>
      <li>No fees may ever be charged to Giglers. Report anything suspicious immediately (${lawLink("11930", "RA 11930")}).</li>
      <li>Accounts breaking safety rules may be suspended.</li>
    </ul>
    <button class="btn alt" onclick="closeM()">Close</button>`);
}

function priv() {
  modal(`<h2>Privacy Notice (${lawLink("10173", "RA 10173")})</h2>
    <ul>
      <li><b>What we collect:</b> name, email, mobile number, birthdate, school, city/municipality, emergency contact, and for minors, guardian details and verification documents.</li>
      <li><b>Why:</b> account operation, gig matching, minor safety compliance (${lawLink("9231", "RA 9231")}), emergency response, and fraud prevention.</li>
      <li><b>Visibility:</b> employers see your name, skills, school, and track record—never your birthdate or guardian IDs. Emergency contacts unlock only for accepted gigs.</li>
      <li><b>Security &amp; Breach SLA:</b> Any security incident involving personal data is reported to affected users and the National Privacy Commission within 72 hours under RA 10173.</li>
      <li><b>Your rights:</b> access, correct, revoke consent, or permanently delete your account anytime.</li>
    </ul>
    <p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm sun" onclick="openLawInfo('10173')">Read RA 10173 Details</button>${S.user ? ` <button class="btn sm bad" onclick="requestAccountDeletion()">🗑️ Request Account Deletion</button>` : ""} <button class="btn sm alt" onclick="closeM()">Close</button></p>`);
}

const stars = (k) =>
  `<div id="${k}" data-v="5">${[1, 2, 3, 4, 5].map((i) => `<button type="button" class="star" aria-label="${i} stars" onclick="$('#${k}').dataset.v=${i};[...$('#${k}').children].forEach((b,j)=>b.textContent=j<${i}?'★':'☆')">★</button>`).join("")}</div>`;

function rateStu(id) {
  const a = S.apps.find((x) => x.id === id);
  if (!a) return;
  const g = gg(a.gig_id);
  const chk = canEmployerMarkCompleted(a, g, new Date());
  if (!chk.allowed) {
    if ((!a.checked_in || chk.earlyCompletion) && a.status === "Accepted" && !a.no_show) {
      modal(`<h2>📲 Attendance Verification Required</h2>
        <p class="note">${esc(chk.reason)}</p>
        <form onsubmit="submitCheckInOverride(event,${id})">
          <label>Written attendance confirmation note (if phone PIN was unavailable, min 8 characters)</label>
          <textarea name="override_note" required minlength="8" placeholder="e.g. Arrived 8:55 AM at Booth #4 and finished shift with supervisor Ana."></textarea>
          <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
            <button type="submit" class="btn sun">✔ Save Attendance Note &amp; Rate</button>
            <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
          </p>
        </form>`);
      return;
    }
    return toast(chk.reason);
  }
  if (!a.checked_out) {
    confirmBox("Gigler hasn't checked out", "This Gigler hasn't checked out in Giglet yet. Confirm and rate anyway?", "Continue", () => openRateStuModal(id));
    return;
  }
  openRateStuModal(id);
}

async function submitCheckInOverride(e, id) {
  e.preventDefault();
  const note = String(new FormData(e.target).get("override_note") || "").trim();
  if (note.length < 8) return toast("Please enter at least 8 characters explaining attendance.");
  const a = S.apps.find((x) => x.id === id);
  if (a) a.check_in_override_note = note;
  try {
    const r = await sb.from("applications").update({ check_in_override_note: note }).eq("id", id);
    if (r.error && S.user) {
      await submitStructuredTicketRpc("ATTENDANCE_OVERRIDE", "Attendance Verification Override", `app:${id} | note:${note}`, id);
    }
  } catch {}
  openRateStuModal(id);
}

function previewFinPay(id, hrs) {
  const el = $("#fin-pay-prev");
  const a = S.apps.find((x) => x.id === id);
  const g = a ? gg(a.gig_id) : null;
  if (el && g) {
    el.textContent = calculateApplicationPay(a, g, Math.max(0.5, Number(hrs) || computeApplicationHours(a, g)));
  }
}

function getEarlyCheckoutInfo(a, g) {
  if (!a || !g || !a.checked_out || a.no_show) return null;
  const timing = evaluateCheckOutTiming(a, g, new Date(a.checked_out));
  const relMsgs = S.msgs.filter((m) => Number(m.gig_id) === Number(g.id) && m.student_id === a.student_id);
  const reqMsg = [...relMsgs].reverse().find((m) => String(m.body || "").includes(`[EARLY_CHECKOUT_REQUEST] app:${a.id}`));
  if (!timing.isEarlyExit && !reqMsg) return null;
  const decMsg = [...relMsgs].reverse().find((m) => String(m.body || "").includes(`[EARLY_CHECKOUT_DECISION] app:${a.id}`));
  let decision = "pending";
  if (decMsg) {
    if (/decision:approved/i.test(decMsg.body || "")) decision = "approved";
    else if (/decision:declined/i.test(decMsg.body || "")) decision = "declined";
  }
  return {
    isEarly: true,
    earlyMinutes: timing.earlyMinutes,
    actualWorkedHours: timing.actualWorkedHours,
    scheduledHours: timing.scheduledHours,
    proratedPayPhp: timing.proratedPayPhp,
    decision,
    requestBody: reqMsg?.body || "",
  };
}

async function respondEarlyCheckOut(appId, approve) {
  const a = S.apps.find((x) => x.id === appId);
  const g = a ? gg(a.gig_id) : null;
  if (!a || !g || !S.user) return;
  const ec = getEarlyCheckoutInfo(a, g);
  const hrs = ec ? ec.actualWorkedHours : computeApplicationHours(a, g);
  const pay = ec ? ec.proratedPayPhp : appPay(a, g);
  const tag = `[EARLY_CHECKOUT_DECISION] app:${appId} | decision:${approve ? "approved" : "declined"} | hrs:${hrs} | pay:${pay}`;
  const body = approve
    ? `${tag} — Employer approved early check-out & prorated shift (${hrs}h · ₱${pay}).`
    : `${tag} — Employer marked early check-out as unexcused.`;
  await sb.from("messages").insert({ gig_id: g.id, student_id: a.student_id, sender_id: S.user.id, body }).catch(() => {});
  await sb.from("notifications").insert({
    user_id: a.student_id,
    body: approve
      ? `Your early check-out for "${g.t}" was approved for ${hrs}h prorated pay (₱${pay}).`
      : `Your early check-out for "${g.t}" was flagged as unexcused by the employer.`,
    link: "app",
  }).catch(() => {});
  await load();
  render();
  if (approve) {
    toast(`Early check-out approved (${hrs}h · ₱${pay}). Confirm rating to finalize.`);
    openRateStuModal(appId);
  } else {
    toast("Early check-out marked unexcused.");
  }
}

function openRateStuModal(id) {
  const a = S.apps.find((x) => x.id === id);
  const g = a ? gg(a.gig_id) : null;
  const fullHrs = g ? computeApplicationHours(a, g) : 4;
  const win = g ? parseAppTimeWindow(a, g) : null;
  const ec = g ? getEarlyCheckoutInfo(a, g) : null;
  const stuAge = ageOf(S.stu[a?.student_id]?.birthdate);
  const maxHrs = stuAge != null && stuAge < 18 ? 8 : 12;
  const prefillHrs = Math.min(maxHrs, ec && ec.decision !== "declined" ? ec.actualWorkedHours : fullHrs);
  const estPay = g ? calculateApplicationPay(a, g, prefillHrs) : 0;
  const hasEscrow = a?.escrow_status === "held";
  const quote = calculateEscrowQuote(estPay, !a?.fee_paid && !a?.fee_waived, FEE);
  modal(`<h2>Confirm completed work</h2>
    <p class="note">Rate the Gigler. This stamps their Giglet Passport${hasEscrow ? " and automatically releases their held Digital Escrow wage + settles the ₱" + FEE + " fee." : ` and records the ₱${FEE} per-worker service fee.`}</p>
    ${hasEscrow ? `<div class="escrow-box" style="margin:8px 0"><b>🔒 Digital Escrow Held (₱${Number(a.escrow_amount_php || estPay) + Number(a.escrow_fee_php || 0)})</b><br><span class="note">Confirming completion releases ₱${Number(a.escrow_amount_php || estPay)} to the Gigler and marks the ₱${FEE} service fee settled.</span></div>` : ""}
    ${ec ? `<div class="warnbox" style="margin:8px 0"><b>⏰ Early Check-Out Proration Detected</b><br>Clocked out ${ec.earlyMinutes}m early (${ec.actualWorkedHours}h worked of ${ec.scheduledHours}h scheduled). Hours pre-filled to <b>${prefillHrs}h</b> (<b>₱${estPay}</b>). Adjust below if mutually agreed.</div>` : ""}
    <b>Quality of work</b>${stars("rs")}
    <b>Punctuality</b>${stars("rp")}
    <b>Attitude</b>${stars("ra")}
    <label>Endorse skills</label>
    <div>${SK.map((s) => `<label style="display:inline;font-weight:600;margin-right:8px"><input type="checkbox" class="en" value="${s}"> ${s}</label>`).join("")}</div>
    <label>Actual hours worked <span class="note">(assigned: ${fullHrs}h · max ${maxHrs}h${win ? ` · ${esc(formatClockLabel(win.startTime))}–${esc(formatClockLabel(win.endTime))}` : ""} · Worker pay: <b>₱<span id="fin-pay-prev">${estPay}</span></b>)</span></label>
    <input id="fin-hrs" type="number" min="0.5" max="${maxHrs}" step="0.5" value="${prefillHrs}" oninput="previewFinPay(${id},this.value)">
    <label>Feedback</label><textarea id="fb" placeholder="What did they do well?"></textarea>
    <div id="fin-pm-escrow-wrap" style="margin:8px 0"></div>
    <p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sun" onclick="fin(${id})">${hasEscrow ? "✔ Confirm, Stamp & Release Escrow" : "Confirm & stamp"}</button> <button class="btn alt" onclick="closeM()">Cancel</button></p>`);
  if (!hasEscrow && quote.totalPhp >= 20) {
    checkPayMongoStatus().then((hasOnline) => {
      const w = $("#fin-pm-escrow-wrap");
      if (!w || !hasOnline) return;
      w.innerHTML = `<button type="button" id="escrow-checkout-btn" class="btn alt" style="width:100%" onclick="startEscrowCheckout(${id},'escrow_complete')">⚡ Or Pre-Fund Wage + ₱${quote.feePhp} Fee via PayMongo (₱${quote.totalPhp})</button>`;
    });
  }
}

async function fin(id) {
  const a = S.apps.find((x) => x.id === id);
  const g = a ? gg(a.gig_id) : null;
  const stuAge = ageOf(S.stu[a?.student_id]?.birthdate);
  const maxHrs = stuAge != null && stuAge < 18 ? 8 : 12;
  const scheduledHrs = g ? computeApplicationHours(a, g) : 4;
  const actualHrs = Math.min(maxHrs, Math.max(0.5, Number($("#fin-hrs")?.value || scheduledHrs) || scheduledHrs));
  let fbText = ($("#fb")?.value || "").trim() || "Great job!";
  if (Number.isFinite(actualHrs) && actualHrs > 0 && Math.abs(actualHrs - scheduledHrs) >= 0.25) {
    fbText += ` (Recorded actual shift: ${actualHrs}h of ${scheduledHrs}h scheduled)`;
  }
  const rq = +$("#rs").dataset.v;
  const rp = +$("#rp").dataset.v;
  const ra = +$("#ra").dataset.v;
  const endorsed = [...document.querySelectorAll(".en:checked")].map((x) => x.value);
  const o = {
    status: "Completed",
    actual_hours: actualHrs,
    rating_quality: rq,
    rating_punctuality: rp,
    rating_attitude: ra,
    feedback: fbText,
    endorsed,
  };
  closeM();
  let r = await sb.rpc("complete_application_with_escrow", {
    p_app_id: id,
    p_actual_hours: actualHrs,
    p_rq: rq,
    p_rp: rp,
    p_ra: ra,
    p_feedback: fbText,
    p_endorsed: endorsed,
    p_override_note: a?.check_in_override_note || null,
    p_pay_method: null,
    p_pay_ref: null,
  });
  const missingRpc = r.error && /Could not find the function|complete_application_with_escrow|42883|PGRST202/i.test(r.error.message || "");
  if (missingRpc) {
    if (a?.escrow_status === "held") {
      toast("Database escrow release RPC is missing — run the latest SQL migration before releasing held escrow.");
      return;
    }
    r = await sb.from("applications").update(o).eq("id", id);
    if (r.error && /actual_hours|column/i.test(r.error.message || "")) {
      const legacy = { ...o };
      delete legacy.actual_hours;
      r = await sb.from("applications").update(legacy).eq("id", id);
    }
  }
  if (r.error) return toast(r.error.message);
  await load();
  if (r.data?.escrow_released) {
    fireTransactionalEmail({ kind: "escrow_notice", applicationId: id });
  } else {
    fireTransactionalEmail({ kind: "app_status", applicationId: id });
  }
  confetti();
  toast(r.data?.escrow_released ? "Passport stamped & Digital Escrow released! 🐸🔒" : "Passport stamped! Another milestone unlocked! 🐸");
  render();
}

function rateEmp(id) {
  modal(`<h2>Review the employer</h2>${stars("re")}
    <label>Your review (optional)</label><textarea id="rv" placeholder="Was the employer clear, fair, and on time with pay?"></textarea>
    <p><button class="btn sun" onclick="saveEmpRating(${id})">Submit</button></p>`);
}

async function saveEmpRating(id) {
  const v = +($("#re")?.dataset?.v || 5);
  const t = ($("#rv")?.value || "").trim() || null;
  closeM();
  await act(sb.from("applications").update({ employer_rating: v, employer_review: t }).eq("id", id), "Thanks for your review!");
}

let HAS_PAYMONGO = null;
async function checkPayMongoStatus() {
  if (HAS_PAYMONGO !== null) return HAS_PAYMONGO;
  try {
    const r = await fetch(apiUrl("/api/payout-checkout"));
    const j = r.ok ? await r.json().catch(() => ({})) : {};
    HAS_PAYMONGO = !!j.hasPayMongo;
  } catch {
    HAS_PAYMONGO = false;
  }
  return HAS_PAYMONGO;
}

async function loadGatewayConfig() {
  if (!sb) return null;
  try {
    const r = await sb.rpc("get_payout_gateway_config");
    if (!r.error && r.data) {
      PAYOUT_GW_CFG = r.data;
    } else if (PAYOUT_GW_CFG === undefined) {
      PAYOUT_GW_CFG = { configured: false };
    }
  } catch {
    if (PAYOUT_GW_CFG === undefined) PAYOUT_GW_CFG = { configured: false };
  }
  return PAYOUT_GW_CFG;
}

function openEscrowFundModal(appId) {
  const a = S.apps.find((x) => x.id === appId);
  const g = a ? gg(a.gig_id) : null;
  if (!a || !g) return toast("Shift record not found.");
  const check = canFundEscrow(a, g, FEE);
  if (!check.allowed) return toast(check.reason || "Cannot lock Digital Escrow right now.");
  const stuName = S.stu[a.student_id]?.full_name || "Gigler";
  const q = check.quote;
  const autoRef = `ESC-${appId}-${Math.floor(1000 + Math.random() * 9000)}`;
  modal(`<h2>🔒 Digital Escrow Protection</h2>
    <p class="note">Hold <b>${esc(stuName)}</b>'s shift wage in Digital Escrow before completion. Confirming completion releases 100% of wages to the Gigler and settles the ₱${FEE} platform fee automatically.</p>
    <div class="escrow-box" style="margin-bottom:12px">
      <div style="display:flex;justify-content:space-between"><span>Shift Wage (${esc(g.t)})</span><b>₱${q.wagePhp.toLocaleString()}</b></div>
      <div style="display:flex;justify-content:space-between;margin-top:4px"><span>Platform Fee (per completed worker)</span><b>₱${q.feePhp.toLocaleString()}</b></div>
      <div style="display:flex;justify-content:space-between;margin-top:8px;padding-top:8px;border-top:1px solid var(--bd)"><b>Total Escrow Hold</b><b>₱${q.totalPhp.toLocaleString()}</b></div>
    </div>
    <div id="escrow-online-wrap" style="margin-bottom:12px"></div>
    <div id="escrow-gw-card">${renderGatewayQrCard(q.totalPhp, `Escrow Hold #${appId} (${stuName})`, autoRef)}</div>
    <form onsubmit="submitManualEscrowHold(event,${appId})">
      <label>Channel used</label>
      <select name="channel" required>
        <option value="GCash">💙 GCash</option>
        <option value="Maya">💚 Maya</option>
        <option value="MariBank">🧡 MariBank / InstaPay</option>
        <option value="QR Ph">🇵🇭 QR Ph</option>
      </select>
      <label>Payment Reference No. / Transaction ID</label>
      <input name="ref" required minlength="6" maxlength="60" placeholder="Enter exact GCash / Maya / QR Ph Ref #" value="">
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button type="submit" class="btn sun">🔒 Lock ₱${q.totalPhp} in Digital Escrow</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
  checkPayMongoStatus().then((hasOnline) => {
    const gwCard = $("#escrow-gw-card");
    if (gwCard) gwCard.innerHTML = renderGatewayQrCard(q.totalPhp, `Escrow Hold #${appId} (${stuName})`, autoRef, null, { hasOnline });
    const wrap = $("#escrow-online-wrap");
    if (!wrap) return;
    const gwReady = !!(PAYOUT_GW_CFG && PAYOUT_GW_CFG.configured && PAYOUT_GW_CFG.account_number);
    if (hasOnline && q.totalPhp >= 20) {
      wrap.innerHTML = `<button type="button" id="escrow-checkout-btn" class="btn sun" style="width:100%" onclick="startEscrowCheckout(${appId},'escrow_fund')">⚡ Lock ₱${q.totalPhp} via PayMongo (GCash · Maya · QR Ph)</button>`;
    } else if (gwReady) {
      wrap.innerHTML = `<p class="note" style="margin:0">💡 Copy the official e-wallet account below in GCash / Maya / MariBank, then enter your Reference No. to lock escrow for Admin review.</p>`;
    } else {
      wrap.innerHTML = `<p class="note" style="margin:0">💡 Settle via the Admin Counter or coordinate an approved transfer via <a href="/contact" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();closeM();go('contact');}">Support</a>, then submit your Reference No. below for Admin verification.</p>`;
    }
  });
}

async function startEscrowCheckout(appId, kind = "escrow_fund") {
  const btn = $("#escrow-checkout-btn");
  if (btn) { btn.disabled = true; btn.textContent = "Opening PayMongo Escrow…"; }
  try {
    const { data } = await sb.auth.getSession();
    const token = data?.session?.access_token;
    if (!token) {
      toast("Please log in first.");
      return;
    }
    const r = await fetch(apiUrl("/api/payout-checkout"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ kind, applicationId: appId, includeFee: true }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.checkoutUrl) {
      toast(j.error || "Could not start PayMongo escrow checkout.");
      return;
    }
    location.href = j.checkoutUrl;
  } catch {
    toast("Network error starting PayMongo escrow checkout.");
  } finally {
    if (btn && btn.isConnected) {
      btn.disabled = false;
      btn.textContent = "⚡ Retry PayMongo Escrow Checkout";
    }
  }
}

async function submitManualEscrowHold(e, appId) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const channel = String(fd.get("channel") || "GCash").trim();
  const ref = String(fd.get("ref") || "").trim();
  if (ref.length < 6) return toast("Enter a valid payment reference number (min 6 characters).");
  const a = S.apps.find((x) => x.id === appId);
  const g = a ? gg(a.gig_id) : null;
  const wageAmt = a && g ? appPay(a, g) : 0;
  const btn = e.target.querySelector('button[type="submit"]');
  if (btn) btn.disabled = true;
  try {
    const r = await sb.rpc("fund_application_escrow", {
      p_app_id: appId,
      p_channel: channel,
      p_ref: ref,
      p_session_id: null,
      p_amount: wageAmt,
      p_include_fee: true,
    });
    if (r.error) return toast(r.error.message);
    closeM();
    await load();
    fireTransactionalEmail({ kind: "escrow_notice", applicationId: appId });
    confetti(45);
    toast(`🔒 Digital Escrow locked for ₱${r.data?.total_php || wageAmt + FEE} via ${channel}!`);
    render();
  } finally {
    if (btn && btn.isConnected) btn.disabled = false;
  }
}

function onPayMethodUi(val, scope = "earn") {
  const norm = normalizePayoutMethod(val);
  const meta = getPayoutMethodMeta(norm);
  const hintEl = $(`#${scope}-pm-hint`);
  const fieldsEl = $(`#${scope}-pm-fields`);
  const numEl = $(`#${scope}-pm-num`);
  if (hintEl) hintEl.textContent = meta ? meta.hint : "Choose how you want to transact.";
  if (fieldsEl) {
    fieldsEl.style.display = norm === "Cash" ? "none" : "block";
    if (scope === "co") {
      fieldsEl.querySelectorAll("input").forEach((inp) => {
        inp.required = norm !== "Cash";
      });
    }
  }
  if (numEl && meta) numEl.placeholder = meta.placeholder || "Account number";
  if (scope === "modal") {
    const guideEl = $("#pm-guide");
    const cashBtn = $("#pm-cash-btn");
    const otherEl = $("#po");
    if (otherEl) otherEl.style.display = val === "Other" ? "block" : "none";
    if (guideEl) {
      guideEl.textContent = meta ? `${meta.icon} ${meta.steps}` : "Send directly using the agreed payment app, then save your reference below.";
    }
    if (cashBtn) cashBtn.style.display = norm === "Cash" ? "inline-flex" : "none";
  }
}

function genCashRef() {
  const el = $("#pr");
  if (el) {
    el.value = `CASH-${Math.floor(1000 + Math.random() * 9000)}`;
    toast("Cash receipt code generated");
  }
}

async function startPayMongoCheckout(appId) {
  const btn = $("#pm-online-btn");
  if (btn) { btn.disabled = true; btn.textContent = "Opening checkout…"; }
  try {
    const { data } = await sb.auth.getSession();
    const token = data?.session?.access_token;
    if (!token) {
      toast("Please log in again first.");
      return;
    }
    const r = await fetch(apiUrl("/api/payout-checkout"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ applicationId: appId }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.checkoutUrl) {
      toast(j.error || "Could not start online checkout.");
      return;
    }
    location.href = j.checkoutUrl;
  } catch {
    toast("Network error starting checkout.");
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "⚡ Pay Online (GCash · Maya · QR Ph / MariBank)"; }
  }
}

async function svEarnPayout(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const method = normalizePayoutMethod(fd.get("payout_method"));
  const name = String(fd.get("payout_name") || "").trim();
  const num = String(fd.get("payout_number") || "").trim();
  if (!method) return toast("Choose a payout channel first.");
  if (method !== "Cash" && num.length < 8) {
    return toast(`Enter a valid ${method} mobile or account number.`);
  }
  const payload = {
    payout_method: method,
    payout_name: name || myName(),
    payout_number: method === "Cash" ? null : num,
  };
  const r = await sb.from("profiles").update(payload).eq("id", S.user.id);
  if (r.error) return toast(r.error.message);
  Object.assign(S.p, payload);
  toast(`Payout account saved (${method})`);
  render();
}

function openCashOutModal(onlyAppId = null) {
  if (!S.user || role() !== "student") return toast("Log in as a Gigler to cash out.");
  const d = dn();
  const unpaid = d.filter((a) => pst(a) === "unpaid");
  const curPM = normalizePayoutMethod(S.p?.payout_method) || "GCash";
  const pmMeta = getPayoutMethodMeta(curPM);
  const totalUnpaid = unpaid.reduce((sum, a) => {
    const g = gg(a.gig_id);
    return sum + (g ? appPay(a, g) : 0);
  }, 0);

  modal(`<h2>💸 Request Cash Out</h2>
    <p class="note">Send an instant Cash Out request to your employer(s). Giglet deducts <b>₱0</b> — you receive 100% directly.</p>
    <form onsubmit="submitCashOutRequest(event)">
      <label>Cash out channel</label>
      <select name="method" id="co-pm" onchange="onPayMethodUi(this.value,'co')" required>
        ${PAYOUT_METHODS.map((m) => `<option value="${m.id}" ${curPM === m.id ? "selected" : ""}>${m.icon} ${m.label}</option>`).join("")}
      </select>
      <p class="note" id="co-pm-hint" style="margin:6px 0">${pmMeta ? pmMeta.hint : ""}</p>
      <div id="co-pm-fields" style="display:${curPM === "Cash" ? "none" : "block"}">
        <label>Account name (must match your e-wallet)</label>
        <input name="account_name" ${curPM === "Cash" ? "" : "required"} value="${esc(S.p?.payout_name || myName())}" placeholder="e.g. Maria Santos">
        <label>Mobile / Account number</label>
        <input name="account_num" id="co-pm-num" ${curPM === "Cash" ? "" : "required"} value="${esc(S.p?.payout_number || "")}" inputmode="numeric" maxlength="20" placeholder="${esc(pmMeta?.placeholder || "09XXXXXXXXX")}" oninput="this.value=this.value.replace(/\\D/g,'')">
      </div>
      ${
        unpaid.length
          ? `<div style="margin-top:12px">
              <label>Completed gigs to cash out (Total unpaid: ₱${totalUnpaid})</label>
              <div class="co-gig-list">
                ${unpaid
                  .map((a) => {
                    const g = gg(a.gig_id);
                    if (!g) return "";
                    const checked = !onlyAppId || Number(onlyAppId) === Number(a.id);
                    return `<label class="co-gig-item">
                      <input type="checkbox" name="app_ids" value="${a.id}" ${checked ? "checked" : ""}>
                      <span><b>${esc(g.t)}</b> · ${esc(en(g))} (${fmt(g.d)} · ${computeApplicationHours(a, g)}h)</span>
                      <b>₱${appPay(a, g)}</b>
                    </label>`;
                  })
                  .join("")}
              </div>
            </div>`
          : `<div class="card" style="box-shadow:none;background:var(--pale);margin-top:10px"><p class="note" style="margin:0">No unpaid completed gigs right now. Saving here updates your Cash Out destination for future gigs!</p></div>`
      }
      <label style="margin-top:10px">Note to employer (optional)</label>
      <input name="note" maxlength="160" placeholder="e.g. Thank you! Ready to receive via GCash.">
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
        <button type="submit" class="btn sun">${unpaid.length ? "💸 Send Cash Out Request" : "💾 Save Cash Out Channel"}</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
  onPayMethodUi(curPM, "co");
}

async function submitCashOutRequest(e) {
  e.preventDefault();
  const form = e.target;
  const fd = new FormData(form);
  const method = normalizePayoutMethod(fd.get("method"));
  const accountName = String(fd.get("account_name") || myName()).trim();
  const accountNum = String(fd.get("account_num") || "").trim();
  const note = String(fd.get("note") || "").trim();
  const selectedIds = fd.getAll("app_ids").map((x) => Number(x)).filter(Boolean);

  if (!method) return toast("Choose a Cash Out channel.");
  if (method !== "Cash" && accountNum.length < 8) {
    return toast(`Enter a valid ${method} mobile or account number.`);
  }

  const b = form.querySelector('button[type="submit"]');
  if (b) b.disabled = true;
  try {
    const d = dn();
    const allUnpaid = d.filter((a) => pst(a) === "unpaid");
    const chosenApps = allUnpaid.filter((a) => selectedIds.includes(Number(a.id)));
    if (allUnpaid.length > 0 && !chosenApps.length) {
      return toast("Select at least one completed gig to cash out.");
    }

    const payload = {
      payout_method: method,
      payout_name: method === "Cash" ? null : (accountName || myName()),
      payout_number: method === "Cash" ? null : accountNum,
    };

    if (!chosenApps.length) {
      const pr = await sb.from("profiles").update(payload).eq("id", S.user.id);
      if (pr.error) return toast(pr.error.message);
      Object.assign(S.p, payload);
      closeM();
      toast(`Cash Out channel saved (${method})!`);
      render();
      return;
    }

    const ref = formatCashOutRef(Date.now());
    const chosenIds = chosenApps.map((a) => a.id);
    let rpcRes = await sb.rpc("request_student_cashout", {
      p_app_ids: chosenIds,
      p_method: method,
      p_account_name: method === "Cash" ? null : (accountName || myName()),
      p_account_num: method === "Cash" ? null : accountNum,
      p_ref: ref,
      p_note: note || null,
    });
    const missingRpc = rpcRes.error && /Could not find the function|request_student_cashout|42883|PGRST202/i.test(rpcRes.error.message || "");
    if (rpcRes.error && !missingRpc) {
      return toast(rpcRes.error.message);
    }
    if (missingRpc) {
      const pr = await sb.from("profiles").update(payload).eq("id", S.user.id);
      if (pr.error) return toast(pr.error.message);
    }
    Object.assign(S.p, payload);

    let totalAmount = 0;
    const gigTitles = [];
    let msgWarn = "";
    for (const a of chosenApps) {
      const g = gg(a.gig_id);
      if (!g) continue;
      const amtDue = appPay(a, g);
      totalAmount += amtDue;
      gigTitles.push(g.t);
      const maskedAcc = maskPayoutAccount(method, accountNum);
      const destLabel = method === "Cash" ? "Cash (in-person)" : `${method} (${accountName} · ${maskedAcc})`;
      const body = `Cash Out Request [${ref}]: Please send ₱${amtDue} via ${destLabel} for "${g.t}". View full account details via Payments → Pay.${note ? " Note: " + note : ""}`;
      const mr = await sb.from("messages").insert({
        gig_id: g.id,
        student_id: S.user.id,
        sender_id: S.user.id,
        body,
      });
      if (mr.error && !msgWarn) msgWarn = mr.error.message;
    }

    const cur = getCashOuts();
    saveCashOuts([
      {
        ref,
        appIds: chosenIds,
        gigTitles,
        amount: totalAmount,
        method,
        accountName,
        accountNum: method === "Cash" ? "" : accountNum,
        createdAt: new Date().toISOString(),
      },
      ...cur,
    ]);

    closeM();
    await load();
    confetti(45);
    toast(
      msgWarn
        ? `Cash Out ${ref} recorded, but chat notice failed (${msgWarn}).`
        : `Cash Out Request ${ref} (₱${totalAmount}) recorded & sent to employer(s)! 💸`
    );
    render();
  } finally {
    if (b && b.isConnected) b.disabled = false;
  }
}

async function confirmAllPays() {
  const waiting = dn().filter((a) => pst(a) === "paid");
  if (!waiting.length) return toast("No payouts waiting for confirmation.");
  const ids = waiting.map((a) => a.id);
  const res = await sb.from("applications").update({ pay_status: "confirmed" }).in("id", ids);
  if (res.error) return toast(res.error.message);
  if (S.user) {
    for (const a of waiting) {
      const g = gg(a.gig_id);
      const amt = g ? appPay(a, g) : 0;
      await sb.from("messages").insert({
        gig_id: a.gig_id,
        student_id: S.user.id,
        sender_id: S.user.id,
        body: `💚 Payment confirmed received: ₱${amt}${a.pay_method ? ` via ${a.pay_method}` : ""}${a.pay_ref ? ` (Ref: ${a.pay_ref})` : ""}.`,
      }).catch(() => {});
    }
  }
  await load();
  confetti(60);
  toast(`Confirmed ${waiting.length} payout(s)! Earnings counter updated 💚`);
  render();
}

function printEarningsReceipt() {
  if (!S.user || role() !== "student") return;
  const d = dn();
  const pSum = computePayoutSummary(mine(), gg);
  const curPM = normalizePayoutMethod(S.p?.payout_method) || "Not set";
  const stamp = `GIG-PAY-${new Date().getFullYear()}-${String(S.user.id || "").slice(0, 6).toUpperCase()}`;
  modal(`<div class="resume-toolbar">
      <div><b>🧾 Official Giglet Payout Statement</b><br><span class="note">Use Save as PDF or Print for proof of student earnings (₱0 fees).</span></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn sm sun" onclick="window.print()">🖨️ Print / Save PDF</button>
        <button type="button" class="btn sm alt" onclick="closeM()">Close</button>
      </div>
    </div>
    <div class="resume-sheet" style="padding:22px">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;border-bottom:2px solid var(--bd);padding-bottom:14px;margin-bottom:14px">
        <div>
          <span class="chip sun" style="margin:0 0 6px">🐸 Giglet · Official Payout Receipt</span>
          <h2 style="margin:0">${esc(myName())}</h2>
          <p class="note" style="margin:4px 0 0">${esc(S.p?.municipality || "South Cotabato")} · ${esc(S.p?.school || "Student Gigler")} · Preferred Payout: <b>${esc(curPM)}</b>${S.p?.payout_number ? ` (${esc(S.p.payout_number)})` : ""}</p>
        </div>
        <div style="text-align:right">
          <div class="note">Statement ID: <b>${esc(stamp)}</b></div>
          <div class="note">Issued: ${new Date().toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" })}</div>
        </div>
      </div>
      <div class="g4" style="margin-bottom:14px">
        <div class="card stat" style="box-shadow:none">Cashed Out<b>₱${pSum.confirmed}</b></div>
        <div class="card stat" style="box-shadow:none">Sent · Confirm<b>₱${pSum.awaitingConfirm}</b></div>
        <div class="card stat" style="box-shadow:none">Pending<b>₱${pSum.unpaid}</b></div>
        <div class="card stat" style="box-shadow:none">Total Earned<b>₱${pSum.totalCompleted}</b></div>
      </div>
      <h3 style="margin:0 0 8px">Completed Gig Breakdown (${d.length})</h3>
      ${d.length
        ? `<div class="tw"><table class="cmp">
            <tr><th>Date</th><th>Gig &amp; Employer</th><th>Channel &amp; Ref</th><th>Amount</th><th>Status</th></tr>
            ${d
              .map((a) => {
                const g = gg(a.gig_id);
                if (!g) return "";
                const win = parseAppTimeWindow(a, g);
                const hrs = computeApplicationHours(a, g);
                return `<tr>
                  <td>${fmt(g.d)}</td>
                  <td><b>${esc(g.t)}</b><br><span class="note">${esc(en(g))} · ${esc(formatClockLabel(win.startTime))}–${esc(formatClockLabel(win.endTime))} (${hrs}h)</span></td>
                  <td>${esc(normalizePayoutMethod(a.pay_method || curPM) || "—")}${a.pay_ref ? `<br><span class="note">${esc(a.pay_ref)}</span>` : ""}</td>
                  <td><b>₱${appPay(a, g)}</b></td>
                  <td>${pst(a) === "confirmed" ? "✔ Cashed Out" : pst(a) === "paid" ? "⏳ Sent" : "Requested / Due"}</td>
                </tr>`;
              })
              .join("")}
          </table></div>`
        : '<p class="note">No completed gigs on record yet.</p>'}
      <p class="note" style="margin-top:14px">Platform deduction: <b>₱0.00</b> · Giglers keep 100% of wages under Giglet South Cotabato Student Earnings Policy.</p>
    </div>`);
}

function renderGatewayQrCard(amountPhp, label, ref, customWallet = null, opts = {}) {
  const hasCustom = !!(customWallet && customWallet.number);
  const gwConfigured = !hasCustom && !!(PAYOUT_GW_CFG && PAYOUT_GW_CFG.configured && PAYOUT_GW_CFG.account_number);
  const onlineCheckoutOn = !!(opts && "hasOnline" in opts ? opts.hasOnline : HAS_PAYMONGO);
  if (!hasCustom && !gwConfigured) {
    return `<div class="qr-gw-card">
      <div class="qr-gw-meta" style="width:100%">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
          <span class="chip sun" style="margin:0">${onlineCheckoutOn ? "🇵🇭 Online Checkout &amp; Admin Counter" : "🛡️ Manual Verification &amp; Admin Counter"}</span>
          <b>₱${Number(amountPhp || 0).toLocaleString()}</b>
        </div>
        <p class="note" style="margin:6px 0 0">${esc(label)} · Ref: <code>${esc(ref)}</code><br>${
      onlineCheckoutOn
        ? "Pay instantly via PayMongo Checkout above (GCash · Maya · QR Ph), or submit your official GCash / Maya / MariBank / Admin Counter reference below."
        : "Online gateway checkout is not enabled right now. Settle at the Admin Counter (or coordinate an approved transfer via Support), then submit your official receipt or transaction Ref # below for Admin review."
    }</p>
      </div>
    </div>`;
  }
  const walletLabel = hasCustom
    ? (customWallet.method || "e-Wallet")
    : (PAYOUT_GW_CFG.channel || "Giglet Official Gateway");
  const accNumber = hasCustom ? customWallet.number : PAYOUT_GW_CFG.account_number;
  const accName = hasCustom ? (customWallet.name || "Gigler") : (PAYOUT_GW_CFG.account_name || "Giglet Platform");
  const qrPayload = hasCustom
    ? `GIGLET-PAYOUT|${walletLabel}|${accName}|${accNumber}|PHP:${Number(amountPhp || 0)}|REF:${ref}`
    : `GIGLET-GATEWAY|${walletLabel}|${accName}|${accNumber}|PHP:${Number(amountPhp || 0)}|REF:${ref}|${label}`;
  const qrSvg = renderQrSvg(qrPayload, { size: 108, quiet: 2, dark: "#152C14", light: "#FFFFFF" });
  return `<div class="qr-gw-card">
    <div aria-label="${esc(walletLabel)} Giglet summary QR code">${qrSvg}</div>
    <div class="qr-gw-meta">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
        <span class="chip sun" style="margin:0">🇵🇭 ${esc(walletLabel)}</span>
        <b>₱${Number(amountPhp || 0).toLocaleString()}</b>
      </div>
      <div class="note" style="margin:4px 0">${esc(label)} · Ref: <code>${esc(ref)}</code></div>
      <div class="gw-method-chips">
        <span class="gw-method-chip">👤 ${esc(accName)}</span>
        <span class="gw-method-chip">📱 ${esc(accNumber)}</span>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
        <button type="button" class="btn sm sun" onclick="copyTxt('${escJsAttr(accNumber)}','Account number copied!')">📋 Copy Account Number</button>
        <button type="button" class="btn sm alt" onclick="copyTxt('${Number(amountPhp || 0)}','Amount ₱${Number(amountPhp || 0)} copied!')">📋 Copy ₱${Number(amountPhp || 0)}</button>
      </div>
      <p class="note" style="margin:6px 0 0;font-size:.76rem">Paste the copied account number in GCash, Maya, or MariBank (the QR above stores a Giglet summary receipt code, not a bank EMVCo QR Ph payload).</p>
    </div>
  </div>`;
}

function invitePastStudent(studentId, studentName) {
  const myOpen = S.gigs.filter((g) => g.eid === S.user?.id && g.st === "open" && g.d >= tdy());
  if (!myOpen.length) {
    toast(`Post an active gig first, then you can invite ${studentName} in 1 tap!`);
    TB.e = "p";
    render();
    return;
  }
  modal(`<h2>🔁 Invite ${esc(studentName)} Back</h2>
    <p class="note">Pick an open gig to message &amp; invite this reliable Gigler back:</p>
    ${myOpen
      .map((g) => `<div class="row">
        <span><b>${esc(g.t)}</b><br><span class="note">${fmt(g.d)} · ${esc(g.h)} · ₱${g.r}/hr</span></span>
        <button type="button" class="btn sm sun" onclick="closeM();chat('${g.id}|${escJsAttr(studentId)}')">💬 Invite to This Gig</button>
      </div>`)
      .join("")}
    <p style="margin-top:12px"><button type="button" class="btn alt" onclick="closeM()">Cancel</button></p>`);
}

async function startGatewayFeeSettlement(dueCount, amountPhp) {
  const btn = $("#fee-online-btn");
  if (btn) { btn.disabled = true; btn.textContent = "Opening PayMongo Gateway…"; }
  try {
    const { data } = await sb.auth.getSession();
    const token = data?.session?.access_token;
    if (!token) {
      toast("Please log in first.");
      return;
    }
    const r = await fetch(apiUrl("/api/payout-checkout"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ kind: "fee_settlement", dueCount, amountPhp }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.checkoutUrl) {
      toast(j.error || "Online checkout unavailable — use the QR Ph / e-Wallet card below.");
      return;
    }
    location.href = j.checkoutUrl;
  } catch {
    toast("Network error reaching gateway — use the QR Ph / e-Wallet card below.");
  } finally {
    if (btn && btn.isConnected) {
      btn.disabled = false;
      btn.textContent = `⚡ Pay ₱${Number(amountPhp || 0)} Instantly via PayMongo`;
    }
  }
}

function getUnsettledEmployerAppIds() {
  if (!S.user) return [];
  const myGigs = S.gigs.filter((g) => g.eid === S.user.id);
  const pendingIds = getFeeSettlements().flatMap((x) => (Array.isArray(x.appIds) ? x.appIds : []));
  const inv = computeInvoiceBillingSummary(S.apps, myGigs, S.user.id, FEE, {
    todayIso: tdy(),
    pendingSettlementAppIds: pendingIds,
  });
  return inv.lineItems.filter((li) => !li.alreadyCoveredBySettlement).map((li) => li.appId);
}

function openFeeSettleModal(dueCount = 0, amountPhp = 0) {
  if (!S.user || role() !== "employer") return;
  const unpaidIds = getUnsettledEmployerAppIds();
  const due = unpaidIds.length || Number(dueCount) || 0;
  const total = due * FEE || Number(amountPhp) || 0;
  if (!due || total <= 0) return toast("You have no unsettled platform fees right now!");
  const summary = buildGatewayPaymentSummary("fee_settlement", { gigsCount: due, feePerGig: FEE });
  const autoRef = `GIGFEE-${Math.floor(1000 + Math.random() * 9000)}`;
  modal(`<h2>💳 Settle Platform Fee (₱${total})</h2>
    <p class="note">Settling <b>${due} completed worker-gig(s)</b> × ₱${FEE} platform service fee. Giglers always receive 100% of their wages.</p>
    <div id="fee-gw-online" style="margin-bottom:10px"></div>
    <div id="fee-gw-card">${renderGatewayQrCard(total, summary.label, autoRef)}</div>
    <form onsubmit="submitFeeSettle(event,${due},${total})">
      <label>Mode of Payment used</label>
      <select name="channel" required>
        <option value="GCash">💙 GCash</option>
        <option value="Maya (PayMaya)">💚 Maya (PayMaya)</option>
        <option value="MariBank / InstaPay">🧡 MariBank / InstaPay</option>
        <option value="QR Ph (GCash / Maya / MariBank)">🇵🇭 QR Ph (GCash / Maya / MariBank)</option>
        <option value="Cash (Verified Meetup)">💵 Cash (Admin Counter)</option>
      </select>
      <label>Payment Reference No. / Transaction ID</label>
      <input name="ref" id="fee-settle-ref" required minlength="4" maxlength="60" value="" placeholder="Enter exact receipt or transfer Ref #">
      <label>Notes for Admin (optional)</label>
      <input name="note" maxlength="160" placeholder="e.g. Settled for ${esc(myName())} (${due} worker-gigs)">
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
        <button type="submit" class="btn sun">✔ Submit Fee Settlement (₱${total})</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
  checkPayMongoStatus().then((hasOnline) => {
    const gwCard = $("#fee-gw-card");
    if (gwCard) gwCard.innerHTML = renderGatewayQrCard(total, summary.label, autoRef, null, { hasOnline });
    const wrap = $("#fee-gw-online");
    if (!wrap) return;
    const gwReady = !!(PAYOUT_GW_CFG && PAYOUT_GW_CFG.configured && PAYOUT_GW_CFG.account_number);
    if (hasOnline && total >= 20) {
      wrap.innerHTML = `<button type="button" id="fee-online-btn" class="btn sun" style="width:100%" onclick="startGatewayFeeSettlement(${due},${total})">⚡ Pay ₱${total} Instantly via PayMongo</button>`;
    } else if (gwReady) {
      wrap.innerHTML = `<p class="note" style="margin:0">💡 Tap <b>Copy Account Number</b> below to send via GCash / Maya / MariBank, then enter your real transfer Ref #.</p>`;
    } else {
      wrap.innerHTML = `<p class="note" style="margin:0">💡 Settle via the <b>Admin Counter</b> (Cash / approved direct channel) and enter your official receipt or transaction Ref # below for Admin verification.</p>`;
    }
  });
}

async function submitFeeSettle(e, dueCount, amountPhp) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const channel = String(fd.get("channel") || "GCash").trim();
  const ref = String(fd.get("ref") || "").trim();
  const note = String(fd.get("note") || "").trim();
  if (!ref) return toast("Please enter a payment reference number.");
  const unpaidIds = getUnsettledEmployerAppIds();
  const b = e.target.querySelector('button[type="submit"]');
  if (b) b.disabled = true;
  try {
    if (unpaidIds.length) {
      const rpcRes = await sb.rpc("settle_employer_fees_atomic", {
        p_app_ids: unpaidIds,
        p_channel: channel,
        p_ref: ref,
        p_session_id: null,
        p_verified_online: false,
      });
      const missingRpc = rpcRes.error && /Could not find the function|settle_employer_fees_atomic|42883|PGRST202/i.test(rpcRes.error.message || "");
      if (rpcRes.error && !missingRpc) {
        return toast("Could not submit fee settlement: " + rpcRes.error.message);
      }
    }
    const appsTag = unpaidIds.length ? ` | apps:${unpaidIds.join(",")}` : "";
    const structured = `emp:${S.user.id} | gigs:${dueCount} | amount:${amountPhp} | channel:${channel} | ref:${ref}${appsTag}${note ? " | note:" + note : ""}`;
    const r = await submitStructuredTicketRpc("FEE_SETTLEMENT", "Platform Fee Settlement", structured, unpaidIds[0] || null);
    if (r.error) return toast("Could not submit fee settlement: " + r.error.message);

    saveFeeSettlements([
      { ref, channel, amount: amountPhp, gigs: dueCount, appIds: unpaidIds, createdAt: new Date().toISOString() },
      ...getFeeSettlements(),
    ]);

    closeM();
    confetti(45);
    toast(`Fee settlement ₱${amountPhp} submitted! Admin can confirm it in Revenue 💳`);
    render();
  } finally {
    if (b && b.isConnected) b.disabled = false;
  }
}

async function confirmFeeSettlement(fbId, empId, dueCount) {
  if (role() !== "admin") return toast("Admin only.");
  if (empId) {
    const r1 = await sb.rpc("admin_mark_fees", { e: empId });
    if (r1.error) return toast(r1.error.message);
  }
  const r2 = await sb.from("feedback").update({ status: "Done" }).eq("id", fbId);
  if (r2.error) return toast(r2.error.message);
  await load();
  confetti(50);
  toast(`Revenue collected: ₱${(Number(dueCount) || 1) * FEE} verified & added to Admin Revenue! 💰`);
  render();
}

function previewPayProof(input) {
  const wrap = $("#pf-prev");
  if (!wrap) return;
  const f = input?.files?.[0];
  if (!f) {
    wrap.innerHTML = "";
    return;
  }
  const url = URL.createObjectURL(f);
  wrap.innerHTML = `<div style="margin-top:8px;display:flex;align-items:center;gap:10px"><img src="${url}" alt="Receipt preview" style="width:64px;height:64px;object-fit:cover;border-radius:10px;border:1.5px solid var(--bd)"><span class="note">✔ ${esc(f.name)} ready to attach</span></div>`;
}

async function payModal(id, opts = {}) {
  const a = S.apps.find((x) => x.id === id);
  const g = a ? gg(a.gig_id) : null;
  const stuName = a ? (S.stu[a.student_id]?.full_name || "Gigler") : "Gigler";
  const amountPhp = g ? appPay(a, g) : 0;
  const workerHrs = g ? computeApplicationHours(a, g) : 0;
  const win = g ? parseAppTimeWindow(a, g) : null;
  const verifiedRef = String(opts?.verifiedRef || "").trim();

  modal(`<h2>💳 Pay ${esc(stuName)}</h2>
    ${g ? `<p class="note">${esc(g.t)} · ${fmt(g.d)}${win ? ` · ${esc(formatClockLabel(win.startTime))}–${esc(formatClockLabel(win.endTime))} (${workerHrs}h)` : ""}</p>` : ""}
    ${verifiedRef ? `<div class="chip v" style="margin-bottom:10px">✔ PayMongo Checkout Verified (${esc(verifiedRef)}) — confirm details below!</div>` : ""}
    <div class="dispatch-pipeline" style="margin-bottom:10px">
      <div class="pipe-step done"><span>✔</span> Shift Verified</div>
      <div class="pipe-step curr"><span>2</span> Pay Direct / QR</div>
      <div class="pipe-step"><span>3</span> Chat Receipt</div>
      <div class="pipe-step"><span>4</span> Gigler Confirms</div>
    </div>
    <div class="payout-amount-box">
      <div><span class="note" style="display:block">Exact amount due (100% goes to Gigler)</span><b>₱${amountPhp}</b></div>
      ${amountPhp ? `<button type="button" class="btn sm alt" onclick="copyTxt('${amountPhp}','Amount copied!')">📋 Copy ₱${amountPhp}</button>` : ""}
    </div>
    <div id="pm-stu-wallet" class="card" style="box-shadow:none;background:var(--pale);margin-bottom:12px"><p class="note">Loading Gigler's saved wallet…</p></div>
    <div id="pm-online-wrap" style="margin-bottom:12px"></div>
    <div id="pm-guide" class="payout-guide">Select the channel you used to pay, enter the reference code, and record it so the Gigler can confirm.</div>
    <label>Channel used</label>
    <select id="pm" onchange="onPayMethodUi(this.value,'modal')">
      ${[...PAYM, "Other"].map((m) => `<option value="${m}">${m}</option>`).join("")}
    </select>
    <input id="po" placeholder="Describe the method" style="display:none;margin-top:6px">
    <label>Reference no. / Transaction ID</label>
    <div style="display:flex;gap:8px;align-items:center">
      <input id="pr" value="${esc(verifiedRef)}" placeholder="e.g. GCash/Maya/MariBank Ref # or CASH-1234" style="flex:1">
      <button type="button" id="pm-cash-btn" class="btn sm alt" style="display:none;flex:none" onclick="genCashRef()">💵 Cash code</button>
    </div>
    <label>Photo of receipt or screenshot (optional)</label>
    <input type="file" id="pf" accept="image/*" onchange="previewPayProof(this)">
    <div id="pf-prev"></div>
    <p style="margin-top:12px"><button class="btn sun" onclick="savePay(${id})">✔ Record Payment & Notify Gigler</button> <button class="btn alt" onclick="closeM()">Cancel</button></p>`);

  onPayMethodUi($("#pm")?.value || "GCash", "modal");

  if (a?.student_id) {
    const [walletRes, onlineOk] = await Promise.all([
      sb.rpc("payout_info", { s: a.student_id }),
      checkPayMongoStatus(),
    ]);
    const d = walletRes?.data;
    const hasOnline = onlineOk;
    const wEl = $("#pm-stu-wallet");
    if (wEl) {
      const mNorm = normalizePayoutMethod(d?.method);
      const mMeta = getPayoutMethodMeta(mNorm);
      if (d && mNorm === "Cash") {
        wEl.innerHTML = `<p style="margin:0"><b>${mMeta?.icon || "💵"} Preferred: Cash (In-person)</b><br><span class="note">Hand ₱${amountPhp} directly, tap <b>Cash code</b> below, and record it so both sides confirm.</span></p>`;
      } else if (d && d.number) {
        wEl.innerHTML = renderGatewayQrCard(amountPhp, `${g?.t || "Shift"} direct payout`, `PAY-${id}`, {
          method: mNorm || d.method || "Wallet",
          name: d.name || stuName,
          number: d.number,
        });
      } else {
        wEl.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><span class="note" style="margin:0">This Gigler hasn't saved a GCash/Maya/MariBank number yet. Ask them in chat or pay in Cash.</span><button type="button" class="btn sm alt" onclick="closeM();chat('${a.gig_id}|${escJsAttr(a.student_id)}')">💬 Ask in Chat</button></div>`;
      }
      if (!verifiedRef && mNorm && $("#pm") && PAYM.includes(mNorm)) {
        $("#pm").value = mNorm;
        onPayMethodUi(mNorm, "modal");
      }
    }
    const oWrap = $("#pm-online-wrap");
    if (oWrap) {
      oWrap.innerHTML = hasOnline
        ? `<button type="button" id="pm-online-btn" class="btn sun" style="width:100%" onclick="startPayMongoCheckout(${id})">⚡ Pay Online Now (GCash · Maya · QR Ph / MariBank)</button>`
        : d?.number
          ? `<p class="note" style="margin:0">💡 <b>Direct Transfer = ₱0 fees</b>. Tap <b>Copy Account Number</b> above to send via GCash, Maya, or MariBank, then click <b>Record Payment</b> below.</p>`
          : `<p class="note" style="margin:0">💡 <b>Direct Payment = ₱0 fees</b>. Pay the Gigler in Cash or via their e-wallet in chat, then record the Ref # below.</p>`;
    }
  }
}

async function savePay(id) {
  let m = $("#pm").value;
  if (m === "Other") m = $("#po").value.trim() || "Other";
  m = normalizePayoutMethod(m) || m;
  let ref = ($("#pr").value || "").trim();
  const f = $("#pf").files[0];
  if (m === "Cash") {
    if (!ref) ref = `CASH-${Date.now().toString().slice(-5)}`;
  } else if (ref.length < 4 && !f) {
    return toast(`Enter the ${m} transaction reference number (at least 4 characters) or attach a receipt screenshot.`);
  }
  let path = null;
  if (f) {
    try {
      const b = await shrink(f);
      path = `${S.user.id}/proof-${Date.now()}.jpg`;
      const u = await sb.storage.from("consent-docs").upload(path, b, { contentType: "image/jpeg" });
      if (u.error) return toast(u.error.message);
    } catch (e) {
      return toast(e.message);
    }
  }
  const a = S.apps.find((x) => x.id === id);
  const g = a ? gg(a.gig_id) : null;
  const wPay = a && g ? appPay(a, g) : 0;
  closeM();
  const ok = await act(sb.from("applications").update({ pay_status: "paid", pay_method: m, pay_ref: ref || null, paid_at: new Date().toISOString(), pay_proof_path: path }).eq("id", id), "Payment recorded! Gigler notified to confirm.");
  if (ok && a && S.user) {
    fireTransactionalEmail({ kind: "payout_notice", applicationId: id, method: m, ref });
    await sb.from("messages").insert({
      gig_id: a.gig_id,
      student_id: a.student_id,
      sender_id: S.user.id,
      body: `💳 Payment sent: ₱${wPay} via ${m}${ref ? ` (Ref: ${ref})` : ""} — please tap Confirm Received in your Earnings tab!`,
    }).catch(() => {});
  }
}

async function confPay(id) {
  const a = S.apps.find((x) => x.id === id);
  const g = a ? gg(a.gig_id) : null;
  const wPay = a && g ? appPay(a, g) : 0;
  const ok = await act(sb.from("applications").update({ pay_status: "confirmed" }).eq("id", id), "Payout confirmed! Counter updated 💚");
  if (ok && a && S.user) {
    fireTransactionalEmail({ kind: "payout_notice", applicationId: id });
    await sb.from("messages").insert({
      gig_id: a.gig_id,
      student_id: S.user.id,
      sender_id: S.user.id,
      body: `💚 Payment confirmed received: ₱${wPay}${a.pay_method ? ` via ${a.pay_method}` : ""}${a.pay_ref ? ` (Ref: ${a.pay_ref})` : ""}.`,
    }).catch(() => {});
  }
  return ok;
}
const payChip = (a) =>
  `<span class="st ${pst(a) === "confirmed" ? "Completed" : ""}">${pst(a) === "unpaid" ? "Unpaid" : pst(a) === "paid" ? "Paid · tap confirm" : "Pay confirmed"}</span>${a.pay_proof_path && role() === "student" ? ` <button class="btn sm alt" onclick="viewC('${escJsAttr(a.pay_proof_path)}')">🧾 Proof</button>` : ""}`;

async function fillPD(id, ok) {
  if (!ok) return;
  const r = await sb.from("gig_private").select("*").eq("gig_id", id).maybeSingle();
  const d = r.data;
  if (!d || !$("#pd")) return;
  const whereAddr = d.exact_address || d.address || "—";
  $("#pd").innerHTML = `<div class="card" style="box-shadow:none;background:var(--pale);margin-bottom:10px"><b>📍 Meeting details (private)</b><br>Where: ${esc(whereAddr)}<br>Contact person: ${esc(d.contact_person || "—")} ${esc(d.contact_number || "")}<br>Instructions: ${esc(d.instructions || "—")}</div>`;
}
async function pdet(id) {
  modal(`<h2>📍 Meeting details</h2><div id="pd"><p class="note">Loading…</p></div><button class="btn alt" onclick="closeM()">Close</button>`);
  const r = await sb.from("gig_private").select("*").eq("gig_id", id).maybeSingle();
  const d = r.data;
  $("#pd").innerHTML = d ? `<p>Where: <b>${esc(d.exact_address || d.address || "—")}</b></p><p>Contact person: <b>${esc(d.contact_person || "—")}</b> ${esc(d.contact_number || "")}</p><p>Instructions: ${esc(d.instructions || "—")}</p>` : '<p class="note">The employer has not added details yet. Ask in chat.</p>';
}
async function editPD(id) {
  const r = await sb.from("gig_private").select("*").eq("gig_id", id).maybeSingle();
  const d = r.data || {};
  modal(`<h2>Private meeting details</h2><p class="note">Only accepted Giglers can see this.</p>
    <form onsubmit="svPD(event,${id})"><label>Exact address / meeting point</label><input name="address" value="${esc(d.exact_address || d.address || "")}"><label>Contact person</label><input name="contact_person" value="${esc(d.contact_person || "")}"><label>Contact number</label><input name="contact_number" value="${esc(d.contact_number || "")}" ${PHA}><label>Instructions</label><textarea name="instructions">${esc(d.instructions || "")}</textarea><p><button class="btn sun">Save</button></p></form>`);
}
async function svPD(e, id) {
  e.preventDefault();
  const b = e.target.querySelector('button[type="submit"], button.sun');
  const orig = b ? b.textContent : "Save";
  const f = Object.fromEntries(new FormData(e.target));
  if (b) { b.disabled = true; b.textContent = "Saving…"; }
  try {
    let r = await sb.from("gig_private").upsert({ gig_id: id, ...f, exact_address: f.address || null }, { onConflict: "gig_id" });
    if (r.error && /exact_address|column/i.test(r.error.message || "")) {
      r = await sb.from("gig_private").upsert({ gig_id: id, ...f }, { onConflict: "gig_id" });
    }
    if (r.error) return toast(r.error.message);
    closeM();
    toast("✔ Meeting details saved!");
  } finally {
    if (b && b.isConnected) { b.disabled = false; b.textContent = orig; }
  }
}

function profile() {
  const p = S.p;
  if (!p) return;
  const rNow = role();
  const emailVerified = !!S.user?.email_confirmed_at;
  const phoneVerifiedAt = p.app_state?.phone_verified_at || S.user?.phone_confirmed_at || "";
  const canSwitchProfileRole = rNow !== "admin" && !S.apps.some((a) => a.student_id === S.user?.id) && !S.gigs.some((g) => g.eid === S.user?.id);
  const securityRow = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:10px 0">
    <span class="chip ${emailVerified ? "v" : "sun"}" style="margin:0">${emailVerified ? "✉️ Email Verified" : "⚠ Email Unverified"}</span>
    <span class="chip ${phoneVerifiedAt ? "v" : ""}" style="margin:0">${phoneVerifiedAt ? "📱 Mobile Verified" : "📱 Mobile Unverified"}</span>
    ${canSwitchProfileRole ? `<button type="button" class="btn sm sun" onclick="setupModal()">🔄 Switch Role (Student ↔ Employer)</button>` : ""}
    <button type="button" class="btn sm alt" onclick="verifyPhoneModal()">📱 ${phoneVerifiedAt ? "Update Mobile Verification" : "Verify Mobile"}</button>
    <button type="button" class="btn sm alt" onclick="openCodesOfConduct()">📜 Codes of Conduct</button>
    <button type="button" class="btn sm alt" onclick="logoutAllDevices()">🔒 Log Out All Devices</button>
    <button type="button" class="btn sm bad" onclick="requestAccountDeletion()">🗑️ Delete Account</button>
    ${p.suspended ? `<button type="button" class="btn sm sun" onclick="openAppealModal()">🛡️ Appeal Suspension</button>` : ""}
  </div>`;

  if (rNow !== "student") {
    const isEmp = rNow === "employer";
    const isAdm = rNow === "admin";
    const empGigs = S.gigs.filter((g) => g.eid === S.user?.id).length;
    const empDone = S.apps.filter((a) => a.status === "Completed").length;
    modal(`<div class="prof-hero">
      <div class="prof-hero-top">
        <div class="prof-ava-frame" style="background:var(--sun);color:#152C14;font-weight:900;font-size:1.55rem">${isAdm ? "🛡️" : esc((myName()[0] || "E").toUpperCase())}</div>
        <div style="flex:1;min-width:200px">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:4px">
            <span class="chip ${isAdm ? "sun" : p.verified ? "v" : "sun"}" style="margin:0">${isAdm ? "🛡️ Platform Moderator" : p.verified ? "✔ Verified Employer" : "⏳ Verification Pending"}</span>
          </div>
          <h2 style="margin:0">${esc(myName())}</h2>
          <p class="note" style="margin:2px 0 0">${esc(p.municipality || "South Cotabato")} · ${isAdm ? "Trust & Safety Command" : "Verified Local Business Hub"}</p>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="btn sm sun" onclick="openThemeCustomizer()">🎨 Website Theme Studio (Free)</button>
        </div>
      </div>
      ${isEmp ? `<div class="prof-stats-row">
        <div><b>${empGigs}</b><span>Gigs Posted</span></div>
        <div><b>${empDone}</b><span>Completed Shifts</span></div>
        <div><b>${p.verified ? "Verified" : "Pending"}</b><span>ID / Permit</span></div>
      </div>` : ""}
    </div>
    ${securityRow}
    <form onsubmit="svE(event)">
      <label>${isEmp ? "Business name" : "Moderator display name"}</label>
      <input name="${isEmp ? "business_name" : "full_name"}" value="${esc(isEmp ? (p.business_name || "") : myName())}" required>
      <label>Mobile number (optional)</label><input name="phone" value="${esc(p.phone || "")}" ${PHA}>
      <label>City / Municipality</label><select name="municipality">${muOpts(p.municipality)}</select>
      <label style="font-weight:600;display:flex;gap:8px;align-items:center"><input type="checkbox" name="email_notifs" ${p.email_notifs === false ? "" : "checked"}> Email me about messages, applications, and platform alerts</label>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn sun">Save</button> <button type="button" class="btn alt" onclick="closeM()">Close</button> <button type="button" class="btn" onclick="closeM();go('${isAdm ? "admin" : "employer"}')">Open ${isAdm ? "Admin Console" : "Dashboard"}</button></p>
    </form>`);
    return;
  }
  const d = dn();
  const h = d.reduce((t, a) => t + (gg(a.gig_id) ? effHrs(gg(a.gig_id)) : 0), 0);
  const trExp = explainTrustScore(S.stu[p.id]);
  const trDisp = formatTrustDisplay(S.stu[p.id]);
  const stuAge = ageOf(p.birthdate);
  const port = getPortfolio();
  const profAva = safeAvatarUrl(port.avatar);
  const frogSvg = buildCustomAvatarSvg(defaultAvatarCfg());
  modal(`<div class="prof-hero">
      <div class="prof-hero-top">
        <div class="prof-ava-frame">${profAva ? `<img src="${esc(profAva)}" alt="${esc(p.full_name)}">` : frogSvg}</div>
        <div style="flex:1;min-width:200px">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:4px">
            <span class="chip v" style="margin:0">🐸 Gigler (15+)</span>
            ${stuAge != null ? `<span class="chip sun" style="margin:0">Age ${stuAge}</span>` : `<button type="button" class="btn sm sun" onclick="setupModal()">Add birthdate</button>`}
          </div>
          <h2 style="margin:0">${esc(p.full_name)}</h2>
          <p class="note" style="margin:2px 0 0">${[p.school || (stuAge >= 24 ? "Independent Earner" : ""), p.municipality || "South Cotabato"].filter(Boolean).map(esc).join(" · ")}</p>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="btn sm alt" onclick="openAvatarStudio('profile')">🐸 Frog Avatar</button>
          <button type="button" class="btn sm sun" onclick="openThemeCustomizer()">🎨 Website Theme Studio (Free)</button>
        </div>
      </div>
      <div class="prof-stats-row">
        <div><b>${d.length}</b><span>Completed Gigs</span></div>
        <div><b>${h}h</b><span>Verified Hours</span></div>
        <div><b>₱${d.filter((a) => pst(a) === "confirmed").reduce((x, a) => x + amt(a), 0).toLocaleString()}</b><span>Confirmed Pay</span></div>
        <div><b>${trDisp.isNewcomer ? "Newcomer" : trDisp.score}</b><span>Trust Score</span></div>
      </div>
    </div>
    ${securityRow}
    ${photoUploadWidget("profile")}
    <p class="note" style="margin-top:10px">${esc(trExp.summary)}<br>${esc(trDisp.disclaimer)}</p>
    ${ageVerificationCard(true)}
    ${consentCard()}
    <h3 style="margin-top:14px">Skills employers can see</h3><p class="note">Tap to add or remove.</p>
    <div id="prof-skills">${SK.map((s) => `<button type="button" class="sk ${(p.skills || []).includes(s) ? "" : "off"}" onclick="tsk('${escJsAttr(s)}')">${esc(s)}</button>`).join("")}</div>
    <h3 style="margin-top:14px">My information</h3>
    <form onsubmit="svP(event)">
      <label>Full name (shown on your Resume &amp; Passport)</label><input name="full_name" value="${esc(p.full_name || "")}" required maxlength="100">
      <label>School / Organization <span class="note">(optional if 24+ / non-student)</span></label><input name="school" value="${esc(p.school || "")}" placeholder="e.g. KNCHS, Notre Dame, or leave blank">
      <label>My mobile number</label><input name="phone" value="${esc(p.phone || "")}" ${PHA}>
      <label>City / Municipality</label><select name="municipality">${muOpts(p.municipality)}</select>
      <h3 style="margin-top:14px">Emergency contact</h3>
      <label>Contact name</label><input name="emergency_contact" value="${esc(p.emergency_contact || "")}" required>
      <label>Contact mobile number</label><input name="emergency_phone" value="${esc(p.emergency_phone || "")}" required ${PHA}>
      <h3 style="margin-top:14px">Payout account (GCash · Maya · MariBank · Cash)</h3>
      <label>Method</label><select name="payout_method" onchange="onPayMethodUi(this.value,'prof')">${["", ...PAYM].map((o) => `<option value="${o}" ${normalizePayoutMethod(p.payout_method) === o ? "selected" : ""}>${o || "Choose…"}</option>`).join("")}</select>
      <p class="note" id="prof-pm-hint" style="margin:4px 0">${getPayoutMethodMeta(p.payout_method)?.hint || "Save your e-wallet number or choose Cash."}</p>
      <div id="prof-pm-fields" style="display:${normalizePayoutMethod(p.payout_method) === "Cash" ? "none" : "block"}">
        <label>Account name</label><input name="payout_name" value="${esc(p.payout_name || "")}">
        <label>Account / mobile number</label><input name="payout_number" id="prof-pm-num" value="${esc(p.payout_number || "")}" inputmode="numeric" maxlength="20" oninput="this.value=this.value.replace(/\\D/g,'')">
      </div>
      <h3 style="margin-top:14px">Notifications</h3>
      <label style="font-weight:600;display:flex;gap:8px;align-items:center"><input type="checkbox" name="email_notifs" ${p.email_notifs === false ? "" : "checked"}> Email me about messages and application updates</label>
      <label style="font-weight:600;display:flex;gap:8px;align-items:center"><input type="checkbox" name="gig_alerts" ${p.gig_alerts ? "checked" : ""}> Email me when new gigs are posted in my town</label>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button type="submit" class="btn sun">Save</button> <button type="button" class="btn alt" onclick="closeM()">Close</button> <button type="button" class="btn" onclick="closeM();go('student')">Dashboard</button></p>
    </form>`);
}

async function tsk(s) {
  const k = S.p.skills || [];
  const n = k.includes(s) ? k.filter((x) => x !== s) : [...k, s];
  const r = await sb.from("profiles").update({ skills: n }).eq("id", S.user.id);
  if (r.error) return toast(r.error.message);
  S.p.skills = n;
  const host = $("#prof-skills");
  if (host) {
    host.innerHTML = SK.map((x) => `<button type="button" class="sk ${n.includes(x) ? "" : "off"}" onclick="tsk('${escJsAttr(x)}')">${esc(x)}</button>`).join("");
  } else {
    profile();
  }
}
async function svP(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payoutMethod = normalizePayoutMethod(fd.get("payout_method"));
  const fullName = String(fd.get("full_name") || "").trim();
  if (!fullName) return toast("Please enter your full name.");
  const f = {
    full_name: fullName,
    school: String(fd.get("school") || "").trim() || null,
    phone: String(fd.get("phone") || "").trim() || null,
    municipality: String(fd.get("municipality") || "").trim(),
    emergency_contact: String(fd.get("emergency_contact") || "").trim(),
    emergency_phone: String(fd.get("emergency_phone") || "").trim(),
    payout_method: payoutMethod || null,
    payout_name: String(fd.get("payout_name") || "").trim() || null,
    payout_number: payoutMethod === "Cash" ? null : (String(fd.get("payout_number") || "").trim() || null),
    email_notifs: fd.has("email_notifs"),
    gig_alerts: fd.has("gig_alerts"),
  };
  if (f.phone && !isPH(f.phone)) return toast("Your mobile number must be 11 digits starting with 09.");
  if (!isPH(f.emergency_phone)) return toast("Emergency contact number must be 11 digits starting with 09.");
  if (!f.municipality) return toast("Choose your city or municipality.");
  const b = e.target.querySelector('button[type="submit"], button.sun');
  const orig = b ? b.textContent : "Save";
  if (b) { b.disabled = true; b.textContent = "Saving…"; }
  try {
    const r = await sb.from("profiles").update(f).eq("id", S.user.id);
    if (r.error) return toast(r.error.message);
    Object.assign(S.p, f);
    closeM();
    render();
    chrome();
    toast("✔ Profile saved & updated!");
  } finally {
    if (b && b.isConnected) { b.disabled = false; b.textContent = orig; }
  }
}
function setupModal() {
  const p = S.p || {};
  const tx = T().auth;
  let intentRole = null;
  try { intentRole = JSON.parse(localStorage.getItem("g_oauth_intent") || "{}")?.role; } catch {}
  const r = (!p.municipality && (intentRole === "employer" || intentRole === "student"))
    ? intentRole
    : (role() === "employer" ? "employer" : "student");
  const currentYear = new Date().getFullYear();
  const years = [];
  for (let y = currentYear - 10; y >= 1960; y--) years.push(y);
  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const [by, bm, bd] = (p.birthdate || "").split("-");
  const canSwitch = !S.apps.some((a) => a.student_id === S.user?.id) && !S.gigs.some((g) => g.eid === S.user?.id);
  modal(`<h2>Complete your Giglet profile</h2>
    <p class="note">Finish these quick details so you can ${r === "employer" ? "post gigs" : "apply to gigs"} safely.</p>
    <form onsubmit="saveSetup(event)">
      <label>${esc(tx.iAmA)}</label>
      <select name="role" id="su_role" onchange="setupRoleSw(this.value)" ${canSwitch ? "" : "disabled"}>
        <option value="student" ${r === "student" ? "selected" : ""}>${esc(tx.studentRole)}</option>
        <option value="employer" ${r === "employer" ? "selected" : ""}>${esc(tx.employerRole)}</option>
      </select>
      ${canSwitch ? "" : `<input type="hidden" name="role" value="${r}">`}
      <label>${esc(tx.city)}</label>
      <select name="municipality" required>${muOpts(p.municipality || "")}</select>
      <div id="su_stu" style="display:${r === "student" ? "block" : "none"}">
        <label>${esc(tx.dob)}</label>
        <div class="dob-grid">
          <select id="su_m" aria-label="${esc(tx.month)}" onchange="syncSetupDob()" ${r === "student" ? "" : "disabled"}>
            <option value="">${esc(tx.month)}</option>
            ${MONTHS.map((m, idx) => `<option value="${idx + 1}" ${Number(bm) === idx + 1 ? "selected" : ""}>${m}</option>`).join("")}
          </select>
          <select id="su_d" aria-label="${esc(tx.day)}" onchange="syncSetupDob()" ${r === "student" ? "" : "disabled"}>
            <option value="">${esc(tx.day)}</option>
            ${days.map((d) => `<option value="${d}" ${Number(bd) === d ? "selected" : ""}>${d}</option>`).join("")}
          </select>
          <select id="su_y" aria-label="${esc(tx.year)}" onchange="syncSetupDob()" ${r === "student" ? "" : "disabled"}>
            <option value="">${esc(tx.year)}</option>
            ${years.map((y) => `<option value="${y}" ${Number(by) === y ? "selected" : ""}>${y}</option>`).join("")}
          </select>
        </div>
        <input type="hidden" name="birthdate" id="su_bd" value="${esc(p.birthdate || "")}" ${r === "student" ? "" : "disabled"}>
        <label>${esc(tx.school)}</label>
        <input name="school" value="${esc(p.school || "")}" ${r === "student" ? "" : "disabled"}>
        <label>${esc(tx.emergName)}</label>
        <input name="emergency_contact" value="${esc(p.emergency_contact || "")}" ${r === "student" ? "required" : "disabled"}>
        <label>${esc(tx.emergPhone)}</label>
        <input name="emergency_phone" value="${esc(p.emergency_phone || "")}" ${r === "student" ? "required" : "disabled"} ${PHA}>
      </div>
      <div id="su_emp" style="display:${r === "employer" ? "block" : "none"}">
        <label>${esc(tx.bizName)}</label>
        <input name="business_name" value="${esc(p.business_name || "")}" ${r === "employer" ? "required" : "disabled"}>
      </div>
      <label>${esc(tx.mobile)}</label>
      <input name="phone" value="${esc(p.phone || "")}" ${PHA}>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
        <button class="btn sun">Save setup</button>
        <button type="button" class="btn alt" onclick="closeM()">Later</button>
      </p>
    </form>`);
}
function setupRoleSw(v) {
  const stu = v === "student";
  if ($("#su_stu")) $("#su_stu").style.display = stu ? "block" : "none";
  if ($("#su_emp")) $("#su_emp").style.display = stu ? "none" : "block";
  document.querySelectorAll("#su_stu input, #su_stu select").forEach((el) => { el.disabled = !stu; });
  document.querySelectorAll("#su_emp input, #su_emp select").forEach((el) => { el.disabled = stu; });
  document.querySelectorAll('#su_stu input[name="emergency_contact"], #su_stu input[name="emergency_phone"]').forEach((el) => { el.required = stu; });
  const biz = document.querySelector('#su_emp input[name="business_name"]');
  if (biz) biz.required = !stu;
}
function syncSetupDob() {
  const val = assembleBirthdate($("#su_y")?.value, $("#su_m")?.value, $("#su_d")?.value);
  if ($("#su_bd")) $("#su_bd").value = val;
}
async function saveSetup(e) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const r = f.role || role() || "student";
  const b = e.target.querySelector("button.sun");
  if (!f.municipality) return toast("Choose your city or municipality.");
  if (f.phone && !isPH(f.phone)) return toast("Mobile number must be 11 digits starting with 09.");
  let dob = f.birthdate || assembleBirthdate($("#su_y")?.value, $("#su_m")?.value, $("#su_d")?.value);
  if (r === "student") {
    if (isUnder15Locked()) {
      ageMsg(true);
      return;
    }
    const a = ageOf(dob);
    if (a == null || Number.isNaN(a)) return toast("Select your complete birth month, day, and year.");
    if (a < 15) {
      lockUnder15();
      ageMsg(true);
      return;
    }
    if (!isPH(f.emergency_phone)) return toast("Emergency contact number must be 11 digits starting with 09.");
  } else {
    dob = null;
    if (!(f.business_name || "").trim()) return toast("Please enter your business name.");
  }
  if (b) b.disabled = true;
  try {
    const res = await sb.rpc("complete_oauth_profile", {
      p_role: r,
      p_municipality: f.municipality,
      p_birthdate: dob || null,
      p_school: f.school || null,
      p_phone: f.phone || null,
      p_emergency_contact: f.emergency_contact || null,
      p_emergency_phone: f.emergency_phone || null,
      p_business_name: f.business_name || null,
    });
    if (res.error) {
      return toast(
        /complete_oauth_profile/i.test(res.error.message)
          ? "Run the updated giglet-supabase-complete.sql in Supabase SQL Editor first."
          : res.error.message
      );
    }
    try { localStorage.removeItem("g_oauth_intent"); } catch {}
    closeM();
    await load();
    toast("Profile setup complete! 🐸");
    go(r === "employer" ? "employer" : "student");
    render();
  } finally {
    if (b) b.disabled = false;
  }
}
async function svE(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const isEmp = role() === "employer";
  const nameVal = String(fd.get(isEmp ? "business_name" : "full_name") || "").trim();
  const f = {
    ...(isEmp ? { business_name: nameVal } : { full_name: nameVal }),
    phone: String(fd.get("phone") || "").trim() || null,
    municipality: String(fd.get("municipality") || "").trim() || null,
    email_notifs: fd.has("email_notifs"),
  };
  if (f.phone && !isPH(f.phone)) return toast("Mobile number must be 11 digits starting with 09.");
  const b = e.target.querySelector('button[type="submit"], button.sun');
  const orig = b ? b.textContent : "Save";
  if (b) { b.disabled = true; b.textContent = "Saving…"; }
  try {
    const r = await sb.from("profiles").update(f).eq("id", S.user.id);
    if (r.error) return toast(r.error.message);
    Object.assign(S.p, f);
    closeM();
    render();
    chrome();
    toast("✔ Profile saved & updated!");
  } finally {
    if (b && b.isConnected) { b.disabled = false; b.textContent = orig; }
  }
}
async function togEmail() {
  const v = S.p.email_notifs === false;
  const r = await sb.from("profiles").update({ email_notifs: v }).eq("id", S.user.id);
  if (r.error) return toast(r.error.message);
  S.p.email_notifs = v;
  closeM();
  toast(v ? "Email alerts on" : "Email alerts off");
}

/* ---------- Age Verification UI, Gig Rewards & Student Minor Safety ---------- */
function ageVerificationCard(compact = false) {
  const p = S.p;
  if (!p || role() !== "student") return "";
  const ageSt = classifyAccountAge(p);
  const consentOk = isMinorConsentVerified(p, approvedConsentReq(), true);

  if (ageSt.kind === "unverified") {
    return `<div class="age-verify-banner is-unverified">
      <div class="age-verify-head">
        <div>
          <span class="age-status-chip warn">⚠ AGE UNVERIFIED</span>
          <h3>Verify Your Age (Minor vs 18+ Adult Status)</h3>
          <p class="note">Giglet must confirm whether your account is a <b>Minor (&lt; 18 · Strict Protection Mode)</b> or an <b>Adult (18+ · Not a Minor)</b> before you can apply to gigs.</p>
        </div>
        <button type="button" class="btn sm sun" onclick="setupModal()">Verify Birthdate Now</button>
      </div>
    </div>`;
  }

  if (ageSt.kind === "underage") {
    return `<div class="age-verify-banner is-underage">
      <div class="age-verify-head">
        <div>
          <span class="age-status-chip minor">🚫 UNDER 15 (${ageSt.age} YRS) · LOCKED</span>
          <h3>Account Restricted Under ${lawLink("9231", "RA 9231")}</h3>
          <p class="note">Only Giglers aged 15 and above can apply for gigs on Giglet.</p>
        </div>
        <button type="button" class="btn sm alt" onclick="ageInfo()">Age Rules</button>
      </div>
    </div>`;
  }

  if (ageSt.kind === "minor") {
    return `<div class="age-verify-banner is-minor">
      <div class="age-verify-head">
        <div>
          <span class="age-status-chip minor">🛡️ MINOR ACCOUNT · AGE ${ageSt.age} (UNDER 18)</span>
          <h3>Verified Minor · Protected Mode Active</h3>
          <p class="note">Website status: <b>Confirmed Minor (&lt; 18)</b> · ${consentOk ? "✔ 3-doc guardian consent approved" : "❗ Upload guardian Valid ID, Picture & Signature before applying"}.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${!consentOk ? `<button type="button" class="btn sm sun" onclick="openConsentNow()">📎 Attach Guardian Docs</button>` : ""}
          <button type="button" class="btn sm alt" onclick="TB.s='safety';go('student');render()">🛡️ Safety Protocol</button>
        </div>
      </div>
      ${
        !compact
          ? `<div class="age-verify-pills">
              <span class="chip">🕒 6:00 AM – 8:00 PM curfew</span>
              <span class="chip">💻 Safe daytime online &amp; physical gigs</span>
              <span class="chip">⏱ Max 8 hrs/day</span>
              <span class="chip v">🤖 AI Safety Monitor ON</span>
            </div>`
          : ""
      }
    </div>`;
  }

  return `<div class="age-verify-banner is-adult">
    <div class="age-verify-head">
      <div>
        <span class="age-status-chip adult">✔ ADULT (18+) · NOT A MINOR</span>
        <h3>Verified Adult Account · Age ${ageSt.age}</h3>
        <p class="note">Website status: <b>Confirmed Adult (18+ / 24+ welcome)</b> — No parental consent required; physical and remote online gigs unlocked across all hours.</p>
      </div>
      ${!compact ? `<button type="button" class="btn sm alt" onclick="go('gigs')">Browse All Gigs →</button>` : ""}
    </div>
  </div>`;
}

function gigRewardsCard(completedApps = [], certsCount = 0) {
  const rw = computeGigRewards(completedApps, certsCount);
  const allItems = [...rw.unlocked, ...rw.locked];
  return `<div class="card" style="margin-top:16px">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
      <h3 style="margin:0">🎁 Gig Rewards &amp; Milestones (${rw.unlocked.length}/${GIG_REWARDS.length})</h3>
      <span class="chip v">⚡ +${rw.totalBonusXp} Bonus Passport XP</span>
    </div>
    <p class="note" style="margin:6px 0 10px">Complete real verified gigs and Learning courses to unlock ranked Passport perks, Trust highlights, and Bonus XP.</p>
    ${
      rw.next
        ? `<div class="pond-rw-next">
            <div class="xp-head"><span>Next Reward: <b>${rw.next.icon} ${esc(rw.next.title)}</b></span><span>${rw.next.current}/${rw.next.target} · +${rw.next.bonusXp} XP</span></div>
            <div class="xp-bar"><span class="xp-fill" style="width:${rw.next.pct}%"></span></div>
          </div>`
        : `<p class="note"><b>🎉 All ${GIG_REWARDS.length} Gig Rewards unlocked!</b> Every employer sees your standout achievements.</p>`
    }
    <div class="gig-rewards-grid">
      ${allItems
        .map(
          (item) => `<div class="gig-rw-item ${item.done ? "unlocked" : "locked"}">
            <div class="pond-rw-top">
              <b>${item.icon} ${esc(item.title)}</b>
              <span class="chip ${item.done ? "v" : ""}" style="margin:0">${item.done ? "✔ Unlocked" : `${item.current}/${item.target}`}</span>
            </div>
            <div class="note" style="font-size:.82rem">${esc(item.reqLabel)} · <b>+${item.bonusXp} XP</b></div>
            <div class="note" style="font-size:.78rem;margin-top:4px">${esc(item.perk)}</div>
          </div>`
        )
        .join("")}
    </div>
    <p style="margin:12px 0 0"><button type="button" class="btn sm sun" onclick="go('gigs')">Find Gigs to Unlock Rewards →</button></p>
  </div>`;
}

function studentIdVerifyCard() {
  const p = S.p || {};
  if (role() !== "student") return "";
  const idVerified = !!p.verified;
  const hasDoc = !!p.verification_path;
  return `<div class="card" style="margin-top:16px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <h3 style="margin:0">🪪 School ID / Age Proof (Anti-Spoofing Check)</h3>
      <span class="chip ${idVerified ? "v" : hasDoc ? "sun" : ""}">${idVerified ? "✔ ID & Age Verified" : hasDoc ? "⏳ Pending Admin Check" : "Optional / Recommended"}</span>
    </div>
    <p class="note" style="margin:6px 0 10px">Upload a photo or PDF of your <b>School ID, PhilSys National ID, or PSA Birth Certificate</b> to prove you are truly 15+ and earn your ✔ ID Verified badge. Stored privately for <b>Admin moderators only</b> under ${lawLink("10173", "RA 10173 (Data Privacy Act)")} — employers never see your ID file.</p>
    ${hasDoc ? `<p style="margin:0 0 10px"><button type="button" class="btn sm alt" onclick="viewC('${escJsAttr(p.verification_path)}')">👁️ View My Submitted ID</button></p>` : ""}
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      <input type="file" class="stu-id-file" accept="image/*,.pdf" aria-label="Upload School ID or Proof of Age">
      <button type="button" class="btn sm sun" onclick="upStuId()">${hasDoc ? "Replace ID Doc" : "📤 Submit ID for Age Check"}</button>
    </div>
  </div>`;
}

function renderClassScheduleCard() {
  const sc = getClassSchedule();
  const dayOpts = [
    [1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"],
  ];
  return `<div class="card" style="margin-top:16px">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
      <div>
        <span class="chip v" style="margin:0 0 6px">🏫 Academic-First Class Hours Guard</span>
        <h3 style="margin:0">Protect Your School &amp; Class Schedule</h3>
        <p class="note" style="margin:4px 0 0">Giglet warns/blocks gigs that overlap your declared class hours so you only accept shifts <b>before class, after dismissal, during vacant periods, or on weekends</b>.</p>
      </div>
      <button type="button" class="btn sm alt" onclick="openSchoolCompliancePacket()">📜 Printable Registrar &amp; Principal Packet</button>
    </div>
    <form onsubmit="saveClassSchedule(event)" style="margin-top:12px">
      <div class="g4">
        <div>
          <label>School / Campus Name</label>
          <input name="schoolName" value="${esc(sc.schoolName || S.p?.school || "")}" placeholder="e.g. KNCHS / Notre Dame of Marbel">
        </div>
        <div>
          <label>Grade / Year Level</label>
          <select name="gradeLevel">
            ${["Grade 10", "Grade 11 (SHS)", "Grade 12 (SHS)", "College 1st Yr", "College 2nd Yr", "College 3rd+ Yr"]
              .map((lvl) => `<option ${sc.gradeLevel === lvl ? "selected" : ""}>${esc(lvl)}</option>`)
              .join("")}
          </select>
        </div>
        <div>
          <label>Classes Start</label>
          <input type="time" name="start" value="${esc(sc.start || "07:30")}">
        </div>
        <div>
          <label>Classes Dismissal</label>
          <input type="time" name="end" value="${esc(sc.end || "15:30")}">
        </div>
      </div>
      <label style="margin-top:8px">School Days</label>
      <div class="sched-days-row">
        ${dayOpts.map(([val, lbl]) => `<label><input type="checkbox" name="cday" value="${val}" ${(sc.days || []).includes(val) ? "checked" : ""}><span>${lbl}</span></label>`).join("")}
      </div>
      <label class="venue-privacy-check" style="margin-top:10px">
        <input type="checkbox" name="enabled" ${sc.enabled ? "checked" : ""}>
        <span><b>🛡️ Enable Class Hours Protection:</b> Warn me before applying to any shift during class hours (school &amp; guardian priority).</span>
      </label>
      <p style="margin-top:10px"><button type="submit" class="btn sm sun">💾 Save Class Schedule Guard</button></p>
    </form>
  </div>`;
}

function studentSafetyTab() {
  const p = S.p || {};
  const ageSt = classifyAccountAge(p);
  const appReq = approvedConsentReq();
  const consentOk = isMinorConsentVerified(p, appReq, true);
  const c = appReq || (S.crs_me || []).find((x) => x.status === "submitted" && !x.revoked) || S.cr;
  const hasAllDocs = hasAllConsentDocs(c);
  const todayIso = new Date().toISOString().slice(0, 10);
  const bookedToday = myBookedHoursOn(todayIso);
  const myAlerts = (S.safetyAlerts || []).filter((x) => !x.student_id || x.student_id === S.user?.id);

  return `
    ${ageVerificationCard(false)}
    ${studentIdVerifyCard()}
    ${renderClassScheduleCard()}
    <div class="minor-safety-grid" style="margin-top:16px">
      <div class="card">
        <h3>📋 Minor Protection Rules</h3>
        <div class="row"><span><b>Account Age Status</b></span><span class="chip ${ageSt.isAdult ? "v" : ageSt.isMinor ? "sun" : ""}">${esc(ageSt.shortBadge)}</span></div>
        <div class="row"><span><b>Identity / School ID</b></span><span class="chip ${p.verified ? "v" : p.verification_path ? "sun" : ""}">${p.verified ? "✔ Admin Verified" : p.verification_path ? "⏳ Pending Review" : "Not submitted"}</span></div>
        <div class="row"><span><b>Shift Hours Allowed</b></span><span>${ageSt.isMinor ? "6:00 AM – 8:00 PM only" : ageSt.isAdult ? "Any legal hours (18+ / 24+)" : "Pending DOB"}</span></div>
        <div class="row"><span><b>Daily Hours Used Today</b></span><span><b>${bookedToday}h</b> / ${ageSt.isMinor ? "8h max" : "No minor cap"}</span></div>
        <div class="row"><span><b>Work Format</b></span><span>${ageSt.isMinor ? "Physical &amp; Safe Online (6 AM – 8 PM)" : ageSt.isAdult ? "Physical &amp; Online (All Hours)" : "Pending DOB"}</span></div>
      </div>
      <div class="card">
        <h3>👪 Guardian Consent &amp; Documents</h3>
        <p class="note">${ageSt.isAdult ? "Adult (18+) accounts do not need parental consent." : consentOk ? "✔ Your 3 guardian verification documents are approved." : "Minors (15–17) must attach Guardian Valid ID, Guardian Picture, and Guardian Signature."}</p>
        <div class="consent-doc-pills" style="margin-bottom:12px">
          <span class="consent-doc-pill ${c?.id_path ? "ok" : "miss"}">${c?.id_path ? "✔" : "○"} Valid ID</span>
          <span class="consent-doc-pill ${c?.photo_path ? "ok" : "miss"}">${c?.photo_path ? "✔" : "○"} Picture</span>
          <span class="consent-doc-pill ${c?.signature_path ? "ok" : "miss"}">${c?.signature_path ? "✔" : "○"} Signature</span>
        </div>
        ${
          ageSt.isMinor
            ? `<button type="button" class="btn sm sun" onclick="openConsentNow()">${hasAllDocs ? "Update / View Consent Upload" : "📎 Attach / Upload Guardian Docs Now"}</button>`
            : `<button type="button" class="btn sm alt" onclick="profile()">Update Emergency Contact</button>`
        }
      </div>
      <div class="card">
        <h3>🤖 Active AI Safety Monitor</h3>
        <p class="note">Every gig application and employer chat involving a minor is screened in real time for:</p>
        <ul class="note" style="padding-left:18px;margin:8px 0">
          <li>Upfront fees, deposits, or GCash/Maya payment demands</li>
          <li>After-curfew shifts (past 8:00 PM) or hazardous venues</li>
          <li>Private photo requests, secrecy, or off-platform personal info</li>
        </ul>
        <button type="button" class="btn sm alt" onclick="go('contact')">🚨 Report a Safety Concern</button>
      </div>
    </div>
    ${consentCard()}
    ${schoolRegistrarComplianceCard()}
    <div class="card" style="margin-top:16px">
      <h3>🛡️ Safety Monitor Activity (${myAlerts.length})</h3>
      ${
        myAlerts.length
          ? myAlerts
              .map(
                (a) => {
                  const sev = a.severity || a.risk_level || "alert";
                  const knd = a.kind || a.category || "safety_check";
                  const det = a.detail || a.reason || "";
                  return `<div class="row">
                    <div>
                      <span class="chip ${sev === "block" || sev === "critical" ? "sun" : ""}">${esc(sev.toUpperCase())}</span>
                      <b>${esc(knd)}</b>
                      <div class="note">${esc(det)}</div>
                    </div>
                    <span class="chip">${esc(a.status || "Open")}</span>
                  </div>`;
                }
              )
              .join("")
          : '<p class="note">🎉 No safety alerts triggered on your account. Stay safe and keep chats inside Giglet!</p>'
      }
    </div>`;
}

/* ---------- Guardian Consent & Documents ---------- */
const consentLink = (t) => location.origin + "/#consent-" + t;
function consentCard() {
  const p = S.p;
  const a = ageOf(p.birthdate);
  const appReq = approvedConsentReq();
  const c = appReq || (S.crs_me || []).find((x) => x.status === "submitted" && !x.revoked) || S.cr;
  const pendingReq = (S.crs_me || []).find((x) => x.status === "pending") || (S.cr?.status === "pending" ? S.cr : null);
  const ok = isMinorConsentVerified(p, appReq, true);
  const needsDocsFlag = !ok && p.consent_status === "verified";
  const hasId = !!(c?.id_path);
  const hasPhoto = !!(c?.photo_path);
  const hasSig = !!(c?.signature_path);
  const hasAnyDoc = hasId || hasPhoto || hasSig;
  const hasAllDocs = hasAllConsentDocs(c);
  const sub = !ok && !c?.revoked && hasAllDocs && (c?.status === "submitted" || p.consent_status === "submitted");
  const gName = (hasAllDocs ? (c?.guardian_name || p.guardian_name) : c?.guardian_name) || "";
  const gPhone = (hasAllDocs ? (c?.guardian_phone || p.guardian_phone) : c?.guardian_phone) || "";
  const gRel = c?.relationship || "";

  const emBlock = `<div class="consent-section">
    <div class="consent-section-title">🚑 Emergency Contact</div>
    <div class="consent-kv-grid">
      <div class="consent-kv-row"><span class="consent-kv-label">Name:</span><span class="consent-kv-val">${esc(p.emergency_contact || "Not added yet")}</span></div>
      <div class="consent-kv-row"><span class="consent-kv-label">Contact #:</span><span class="consent-kv-val">${esc(p.emergency_phone || "Not added yet")}</span></div>
      ${c?.emergency_notes ? `<div class="consent-kv-row"><span class="consent-kv-label">Notes:</span><span class="consent-kv-val">${esc(c.emergency_notes)}</span></div>` : ""}
    </div>
  </div>`;

  if (a == null) {
    return `<div class="card consent-card-organized">
      <h3 style="margin:0">📅 Birthdate & Emergency Info</h3>
      <p class="note" style="margin:0">Add your birthdate in Profile Setup so we can check 15+ eligibility and guardian consent rules.</p>
      ${emBlock}
    </div>`;
  }
  if (a >= 18) {
    return `<div class="card consent-card-organized">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <h3 style="margin:0">🚑 Emergency Contact Info</h3>
        <span class="chip v" style="margin:0">✔ Adult (18+) · No consent needed</span>
      </div>
      ${emBlock}
    </div>`;
  }

  const statusChip = ok
    ? '<span class="chip v" style="margin:0">✔ Parental consent approved</span>'
    : needsDocsFlag
      ? '<span class="chip sun" style="margin:0">⚠ Consent incomplete · docs required</span>'
      : sub
        ? '<span class="chip sun" style="margin:0">⏳ Submitted · awaiting admin review</span>'
        : c?.revoked
          ? '<span class="chip sun" style="margin:0">✖ Consent revoked · resubmit docs</span>'
          : '<span class="chip sun" style="margin:0">❗ Consent & docs required before applying</span>';

  const docBadge = (label, present) =>
    `<span class="consent-doc-pill ${present ? "ok" : "miss"}">${present ? "✔" : "○"} ${label}</span>`;

  return `<div class="card consent-card-organized">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
      <h3 style="margin:0">👪 Parental Consent & Emergency Info</h3>
      ${statusChip}
    </div>

    <div class="consent-section">
      <div class="consent-section-title">Guardian Details & Verification Docs</div>
      <div class="consent-kv-grid">
        <div class="consent-kv-row"><span class="consent-kv-label">Guardian Name:</span><span class="consent-kv-val">${esc(gName || "Not submitted yet")}</span></div>
        ${gRel ? `<div class="consent-kv-row"><span class="consent-kv-label">Relationship:</span><span class="consent-kv-val">${esc(gRel)}</span></div>` : ""}
        <div class="consent-kv-row"><span class="consent-kv-label">Contact #:</span><span class="consent-kv-val">${esc(gPhone || "Not submitted yet")}</span></div>
      </div>
      <div class="consent-doc-pills">
        ${docBadge("🪪 Guardian Valid ID", hasId)}
        ${docBadge("🤳 Guardian Picture", hasPhoto)}
        ${docBadge("✍️ Guardian Signature", hasSig)}
      </div>
      ${hasAnyDoc && c?.id ? `<p style="margin:10px 0 0"><button type="button" class="btn sm alt" onclick="viewDocs(${c.id})">👁️ View Submitted Docs</button></p>` : ""}
    </div>

    ${emBlock}

    ${
      !ok
        ? `<div class="consent-section">
            <div class="consent-section-title">Attach Files or Send Link to Parent / Guardian</div>
            <p class="note" style="margin:0 0 8px">${needsDocsFlag ? "<b>Action needed:</b> Required guardian files are missing, so consent cannot stay approved. Attach or ask your parent/guardian to submit their <b>Valid ID</b>, <b>Picture</b>, and <b>Signature</b> (Image or PDF):" : "Before your minor account is approved, attach or ask your parent/guardian to submit their <b>Valid ID</b>, <b>Picture</b>, and <b>Signature</b> (Image or PDF):"}</p>
            <p style="margin:0 0 10px;display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn sm sun" onclick="openConsentNow()">📎 Fill Out &amp; Attach Parental Consent Files</button>
            </p>
            ${
              pendingReq
                ? `<input readonly value="${consentLink(pendingReq.token)}" onclick="this.select()"><p style="margin:8px 0 0;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn sm alt" onclick="copyC('${pendingReq.token}')">Copy link</button> <button type="button" class="btn sm" onclick="shareC('${pendingReq.token}')">Share</button> <button type="button" class="btn sm alt" onclick="newC()">New link</button></p>`
                : `<button type="button" class="btn sm alt" onclick="newC()">${sub ? "Create updated consent link" : "🔗 Create parent consent link"}</button>`
            }
          </div>`
        : ""
    }
  </div>`;
}
function handleConsentRpcError(err) {
  const msg = String(err?.message || err || "Could not create consent request.");
  toast(msg);
}

async function newC() {
  const r = await sb.rpc("create_consent_request");
  if (r.error) return handleConsentRpcError(r.error);
  await load();
  $("#mod") ? profile() : render();
}
async function openConsentNow() {
  if (!S.user) return go("login");
  if (!S.p?.birthdate) {
    toast("Add your birthdate first so we can verify 15+ eligibility.");
    return setupModal();
  }
  if (ageOf(S.p.birthdate) >= 18) {
    return toast("Adult (18+) accounts do not need parental consent.");
  }
  let pendingReq = (S.crs_me || []).find((x) => x.status === "pending" && !x.revoked) || (S.cr?.status === "pending" && !S.cr?.revoked ? S.cr : null);
  if (!pendingReq) {
    toast("Opening guardian document uploader…");
    const r = await sb.rpc("create_consent_request");
    if (r.error) return handleConsentRpcError(r.error);
    await load();
    pendingReq = (S.crs_me || []).find((x) => x.status === "pending" && !x.revoked) || (S.cr?.status === "pending" && !S.cr?.revoked ? S.cr : null);
    if (!pendingReq && typeof r.data === "string" && r.data) {
      pendingReq = { token: r.data, status: "pending" };
    }
  }
  if (!pendingReq?.token) return toast("Could not open consent upload form. Try creating a consent link.");
  closeM();
  go("consent-" + pendingReq.token);
}
const copyC = (t) => { navigator.clipboard?.writeText(consentLink(t)); toast("Link copied."); };
const shareC = (t) => (navigator.share ? navigator.share({ title: "Giglet parent consent", url: consentLink(t) }).catch(() => {}) : copyC(t));

function shrink(f) {
  return new Promise((res, rej) => {
    const img = new Image();
    const u = URL.createObjectURL(f);
    img.onload = () => {
      const k = Math.min(1, 1400 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = img.width * k;
      c.height = img.height * k;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      c.toBlob((b) => (b ? res(b) : rej(Error("Image error"))), "image/jpeg", 0.82);
    };
    img.onerror = () => {
      URL.revokeObjectURL(u);
      rej(Error("Could not read image."));
    };
    img.src = u;
  });
}

async function uploadConsentFile(file, prefixPath) {
  if (!file) throw Error("Please choose a file.");
  if (file.size > 5e6) throw Error(`"${file.name}" is too large (max 5 MB).`);
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  const isImg = String(file.type || "").startsWith("image/") || /\.(png|jpe?g|webp|gif|heic|heif)$/i.test(file.name);
  if (!isPdf && !isImg) throw Error(`"${file.name}" must be an image (JPG/PNG) or PDF file.`);
  let body = file;
  let ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  let contentType = file.type || (isPdf ? "application/pdf" : "image/jpeg");

  if (!isPdf && String(file.type || "").startsWith("image/")) {
    try {
      body = await shrink(file);
      ext = "jpg";
      contentType = "image/jpeg";
    } catch {
      body = file;
    }
  } else if (isPdf) {
    ext = "pdf";
    contentType = "application/pdf";
  }

  const path = `${prefixPath}-${Date.now()}.${ext}`;
  const r = await sb.storage.from("consent-docs").upload(path, body, { contentType });
  if (r.error) throw r.error;
  return path;
}

function sigInit() {
  const c = $("#sig");
  if (!c) return;
  SIGN = false;
  const x = c.getContext("2d");
  x.fillStyle = "#fff";
  x.fillRect(0, 0, c.width, c.height);
  x.lineWidth = 3;
  x.lineCap = "round";
  x.strokeStyle = "#111";
  let d = false;
  const p = (e) => {
    const r = c.getBoundingClientRect();
    return [((e.clientX - r.left) * c.width) / r.width, ((e.clientY - r.top) * c.height) / r.height];
  };
  c.style.touchAction = "none";
  c.onpointerdown = (e) => { d = true; SIGN = true; const [a, b] = p(e); x.beginPath(); x.moveTo(a, b); c.setPointerCapture(e.pointerId); };
  c.onpointermove = (e) => { if (!d) return; const [a, b] = p(e); x.lineTo(a, b); x.stroke(); };
  c.onpointerup = () => { d = false; };
}
function sigClear() {
  const c = $("#sig");
  if (!c) return;
  const x = c.getContext("2d");
  x.fillStyle = "#fff";
  x.fillRect(0, 0, c.width, c.height);
  SIGN = false;
}

function blobToDataUrl(blob) {
  return new Promise((res, rej) => {
    const rd = new FileReader();
    rd.onload = () => res(String(rd.result || ""));
    rd.onerror = () => rej(Error("Could not read file."));
    rd.readAsDataURL(blob);
  });
}

async function prepareConsentFilePayload(file) {
  if (!file) throw Error("Please choose a file.");
  if (file.size > 5e6) throw Error(`"${file.name}" is too large (max 5 MB).`);
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  const isImg = String(file.type || "").startsWith("image/") || /\.(png|jpe?g|webp|gif|heic|heif)$/i.test(file.name);
  if (!isPdf && !isImg) throw Error(`"${file.name}" must be an image (JPG/PNG) or PDF file.`);
  let body = file;
  let contentType = file.type || (isPdf ? "application/pdf" : "image/jpeg");
  if (!isPdf && String(file.type || "").startsWith("image/")) {
    try {
      body = await shrink(file);
      contentType = "image/jpeg";
    } catch {
      body = file;
    }
  } else if (isPdf) {
    contentType = "application/pdf";
  }
  const dataUrl = await blobToDataUrl(body);
  return { dataUrl, contentType, fileName: file.name };
}

async function lookupGuardianPortal(e, explicitTok = "") {
  if (e?.preventDefault) e.preventDefault();
  const fd = e?.target instanceof HTMLFormElement ? new FormData(e.target) : null;
  const tok = String(explicitTok || $("#guardian-portal-tok")?.value || fd?.get("token") || "").trim();
  if (!/^[a-fA-Z0-9_-]{12,64}$/.test(tok)) {
    return toast("Enter a valid 32-character guardian consent token.");
  }
  GUARDIAN_PORTAL_BUSY = true;
  if (route() === "parents") render();
  try {
    let data = null;
    try {
      const res = await fetch(apiUrl(`/api/guardian-consent?token=${encodeURIComponent(tok)}`));
      if (res.ok) {
        const j = await res.json().catch(() => null);
        if (j?.ok) data = j;
      }
    } catch {}
    if (!data && sb) {
      const rpcRes = await sb.rpc("guardian_portal_overview", { p_token: tok });
      if (!rpcRes.error && rpcRes.data) data = rpcRes.data;
    }
    if (!data) {
      GUARDIAN_PORTAL_DATA = null;
      toast("Consent token not found or invalid.");
      return;
    }
    GUARDIAN_PORTAL_DATA = { ...data, token: data.token || tok };
    try { history.replaceState(null, "", `/parents?token=${encodeURIComponent(tok)}`); } catch {}
  } finally {
    GUARDIAN_PORTAL_BUSY = false;
    render();
  }
}

function revokeGuardianPortal(token) {
  const px = T().parents;
  confirmBox(
    px.revokeBtn,
    px.revokeConfirm,
    px.revokeBtn,
    async () => {
      let revokedOk = false;
      try {
        const res = await fetch(apiUrl("/api/guardian-consent"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "portal_revoke", token }),
        });
        const j = await res.json().catch(() => ({}));
        if (res.ok && j.ok) revokedOk = true;
        else if (j.error && res.status !== 404 && res.status !== 502) return toast(j.error);
      } catch {}
      if (!revokedOk && sb) {
        const r = await sb.rpc("guardian_revoke_consent", { p_token: token, p_reason: "Guardian withdrew consent via Parents Portal" });
        if (r.error) return toast(r.error.message);
        revokedOk = true;
      }
      if (revokedOk) {
        toast("🛡️ Consent revoked. Pending & upcoming shifts paused.");
        await lookupGuardianPortal(null, token);
      }
    },
    true
  );
}

async function sendGuardianConsentOtp(token) {
  const gphone = String($("#g-phone-in")?.value || "").trim();
  const norm = normalizePhMobileE164(gphone);
  if (!norm.ok) return toast(norm.error);
  const btn = $("#g-otp-btn");
  if (btn) btn.disabled = true;
  try {
    const res = await fetch(apiUrl("/api/guardian-consent"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "send_otp", token, phone: norm.local }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.ok || !j.challengeToken) {
      return toast(j.error || "Could not send guardian verification SMS.");
    }
    GUARDIAN_SMS_CHALLENGE = {
      phone: j.phone || norm.local,
      challengeToken: j.challengeToken,
    };
    const hint = $("#g-otp-hint");
    if (hint) hint.innerHTML = `SMS code sent to <b>${esc(j.maskedPhone || norm.masked)}</b> (valid 10 min).`;
    toast("📲 Verification SMS sent to guardian's mobile!");
    $("#g-otp-code")?.focus();
  } catch (err) {
    toast(err?.message || "Network error sending guardian SMS.");
  } finally {
    if (btn && btn.isConnected) btn.disabled = false;
  }
}

async function guardianPage(t) {
  chrome();
  $("#app").innerHTML = '<section class="card"><p>Loading…</p></section>';
  GUARDIAN_SMS_CHALLENGE = null;
  GUARDIAN_CONSENT_META = null;
  const [r, metaRes] = await Promise.all([
    sb.rpc("consent_info", { t }),
    fetch(apiUrl(`/api/guardian-consent?token=${encodeURIComponent(t)}`))
      .then(async (res) => {
        const j = await res.json().catch(() => null);
        return j && typeof j === "object" ? { ...j, _httpOk: res.ok, _status: res.status } : null;
      })
      .catch(() => null),
  ]);
  GUARDIAN_CONSENT_META = metaRes || null;
  const i = r.data;
  if (r.error || !i) {
    $("#app").innerHTML = '<section class="card"><h2>Link not found</h2><p>This consent link is invalid. Ask the Gigler to create a new one.</p></section>';
    return;
  }
  if (i.status !== "pending") {
    $("#app").innerHTML = `<section class="card"><h2>${i.status === "approved" ? "✔ Already completed" : "Link expired"}</h2><p><a class="btn sm sun" href="/parents?token=${encodeURIComponent(t)}" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();go('parents');lookupGuardianPortal(null,'${escJsAttr(t)}');}">Open Parent Portal</a> <button type="button" class="btn sm alt" onclick="go(S.user?dash():'home')">Back to Giglet</button></p></section>`;
    return;
  }
  if (!GUARDIAN_CONSENT_META) {
    $("#app").innerHTML = `<section class="card" style="max-width:580px;margin:auto"><h2>⚠️ Consent Verification Server Unreachable</h2><p class="note">We could not verify guardian security requirements with Giglet right now. Please disable blockers for this page and try again.</p><p><button type="button" class="btn sun" onclick="guardianPage('${escJsAttr(t)}')">Retry Verification</button></p></section>`;
    return;
  }
  const smsRequired = !!GUARDIAN_CONSENT_META.smsConfigured;
  $("#app").innerHTML = `<section style="max-width:580px;margin:auto"><div class="card"><h2>👪 Parental Consent &amp; Document Upload</h2>
    <p>Approving <b>${esc(i.student)}</b> for light, non-hazardous, daytime gigs (6:00 AM – 8:00 PM, max 8 hrs/day).</p>
    <p class="note">Attach clear photos or PDFs (max 5 MB each) for: <b>Guardian Valid ID</b>, <b>Guardian Picture</b>, and <b>Guardian Signature</b>.</p>
    <form id="gform" onsubmit="subG(event,'${escJsAttr(t)}')">
      <label>Guardian full name</label><input name="gname" required minlength="3" maxlength="100">
      <label>Relationship</label><select name="rel"><option>Mother</option><option>Father</option><option>Legal guardian</option><option>Other</option></select>
      <label>Guardian mobile number</label><input id="g-phone-in" name="gphone" required ${PHA}>
      ${smsRequired ? `<div class="consent-section" style="margin:8px 0">
        <div class="consent-section-title">📱 Guardian SMS Verification (Required)</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <input id="g-otp-code" name="otpCode" inputmode="numeric" maxlength="6" required placeholder="6-digit SMS code" style="flex:1;min-width:150px;margin:0">
          <button type="button" id="g-otp-btn" class="btn sm sun" onclick="sendGuardianConsentOtp('${escJsAttr(t)}')">Send Verification SMS</button>
        </div>
        <p class="note" id="g-otp-hint" style="margin:6px 0 0">Tap <b>Send Verification SMS</b> to confirm this mobile number belongs to the parent/guardian.</p>
      </div>` : ""}
      <label>Email (optional)</label><input name="gemail" type="email">
      <label>Home address</label><input name="gaddr" required maxlength="200">
      <label>Emergency notes</label><textarea name="notes" maxlength="500"></textarea>
      <label>🪪 Guardian's Valid ID — Photo or PDF (required)</label><input type="file" id="gid" accept="image/*,.pdf" required>
      <label>🤳 Guardian's Picture / Selfie — Photo or PDF (required)</label><input type="file" id="gphoto" accept="image/*,.pdf" required>
      <label>✍️ Guardian signature — draw below OR attach file (required)</label>
      <canvas id="sig" width="500" height="180" style="width:100%;border:1.5px solid #b3c3ac;border-radius:14px;background:#fff"></canvas>
      <p style="margin:6px 0"><button type="button" class="btn sm alt" onclick="sigClear()">Clear drawn signature</button></p>
      <label class="note" style="display:block;margin:6px 0 4px">Or upload a signature photo / PDF instead of drawing:</label>
      <input type="file" id="gsigfile" accept="image/*,.pdf">
      <label style="font-weight:600;margin-top:10px;display:flex;gap:8px;align-items:flex-start"><input type="checkbox" required> <span>I confirm I am the parent/legal guardian and approve under ${lawLink("10173", "RA 10173")} &amp; ${lawLink("9231", "RA 9231")}.</span></label>
      <p><button class="btn sun">Submit consent &amp; docs for review</button> ${S.user ? `<button type="button" class="btn alt" onclick="go('student')">Back</button>` : ""}</p>
    </form></div></section>`;
  associateFormLabels($("#app"));
  sigInit();
}

async function subG(e, t) {
  e.preventDefault();
  if (!GUARDIAN_CONSENT_META) {
    toast("Verification service unreachable — reload and try again.");
    return;
  }
  const f = Object.fromEntries(new FormData(e.target));
  const b = e.target.querySelector("button.sun");
  const idf = $("#gid")?.files[0];
  const phf = $("#gphoto")?.files[0];
  const sigf = $("#gsigfile")?.files[0];
  if (!idf) return toast("Please attach the guardian's valid ID (image or PDF).");
  if (!phf) return toast("Please attach a picture/selfie of the guardian.");
  if (!isPH(f.gphone)) return toast("Mobile number must be 11 digits starting with 09.");
  if (!SIGN && !sigf) return toast("Please draw the guardian signature or attach a signature file.");
  const smsRequired = !!GUARDIAN_CONSENT_META.smsConfigured;
  if (smsRequired && (!GUARDIAN_SMS_CHALLENGE?.challengeToken || String(f.otpCode || "").replace(/\D/g, "").length !== 6)) {
    return toast("Tap Send Verification SMS and enter the 6-digit code sent to the guardian's phone.");
  }
  b.disabled = true;
  toast("Verifying and uploading documents securely… please wait");
  try {
    const idPayload = await prepareConsentFilePayload(idf);
    const photoPayload = await prepareConsentFilePayload(phf);
    const sigPayload = sigf
      ? await prepareConsentFilePayload(sigf)
      : { dataUrl: $("#sig").toDataURL("image/png"), contentType: "image/png", fileName: "signature.png" };

    let submitted = false;
    let fallbackToDirect = false;
    const apiRes = await fetch(apiUrl("/api/guardian-consent"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "submit_consent",
        token: t,
        gname: f.gname,
        rel: f.rel,
        gphone: f.gphone,
        gemail: f.gemail || null,
        gaddr: f.gaddr,
        notes: f.notes || null,
        otpCode: f.otpCode || "",
        otpChallengeToken: GUARDIAN_SMS_CHALLENGE?.challengeToken || "",
        idFile: idPayload,
        photoFile: photoPayload,
        sigFile: sigPayload,
      }),
    });
    const j = await apiRes.json().catch(() => ({}));
    if (apiRes.ok && j.ok) {
      submitted = true;
    } else if (apiRes.status === 503 && j.configured === false && !j.smsConfigured && !smsRequired) {
      fallbackToDirect = true;
    } else {
      throw Error(j.error || "Could not submit guardian consent.");
    }

    if (!submitted && fallbackToDirect) {
      const idp = await uploadConsentFile(idf, `guardian/${t}/id`);
      const php = await uploadConsentFile(phf, `guardian/${t}/photo`);
      let sigp = "";
      if (sigf) {
        sigp = await uploadConsentFile(sigf, `guardian/${t}/sig`);
      } else {
        const sg = await new Promise((res) => $("#sig").toBlob(res, "image/png"));
        const sigPath = `guardian/${t}/sig-${Date.now()}.png`;
        const sr = await sb.storage.from("consent-docs").upload(sigPath, sg, { contentType: "image/png" });
        if (sr.error) throw sr.error;
        sigp = sigPath;
      }
      const r = await sb.rpc("submit_guardian_consent", { t, gname: f.gname, rel: f.rel, gphone: f.gphone, gemail: f.gemail || null, gaddr: f.gaddr, notes: f.notes || null, idp, php, sigp });
      if (r.error) throw r.error;
      submitted = true;
    }

    if (S.user) await load();
    $("#app").innerHTML = `<section class="card" style="max-width:580px;margin:auto"><h2>✔ Consent Documents Submitted!</h2><p>Thank you! The guardian valid ID, picture, and signature were attached and sent for admin verification before the minor account is approved.</p><p class="note">Save your portal link to check status or revoke consent anytime in 1 tap:</p><p style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn sun" href="/parents?token=${encodeURIComponent(t)}" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();go('parents');lookupGuardianPortal(null,'${escJsAttr(t)}');}">Open Parent Portal</a>${S.user ? `<button type="button" class="btn alt" onclick="go('student')">Back to Dashboard →</button>` : ""}</p></section>`;
  } catch (er) {
    toast(er.message || "Upload failed");
    b.disabled = false;
  }
}

async function upV() {
  const f = [...document.querySelectorAll(".vfile")].pop()?.files[0];
  if (!f) return toast("Choose an image or PDF of your business permit or valid ID.");
  if (f.size > 5e6) return toast("File too large (max 5 MB).");
  const isAllowed = f.type === "application/pdf" || String(f.type || "").startsWith("image/") || /\.(png|jpe?g|webp|gif|pdf)$/i.test(f.name);
  if (!isAllowed) return toast("Please attach an image (JPG/PNG) or PDF document.");
  const ext = (f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${S.user.id}/verify-${Date.now()}.${ext}`;
  const u = await sb.storage.from("consent-docs").upload(path, f, { contentType: f.type || (ext === "pdf" ? "application/pdf" : "image/jpeg") });
  if (u.error) return toast(u.error.message);
  const r = await sb.rpc("submit_verification", { p: path });
  if (r.error) {
    return toast(
      /verify_level|submit_verification|does not exist/i.test(r.error.message)
        ? "Run the updated giglet-supabase-complete.sql in Supabase SQL Editor first."
        : r.error.message
    );
  }
  await load();
  toast("Document submitted for verification.");
  render();
}

async function upStuId() {
  const f = [...document.querySelectorAll(".stu-id-file")].pop()?.files[0];
  if (!f) return toast("Choose a School ID, National ID, or Birth Certificate photo/PDF.");
  if (f.size > 5e6) return toast("File too large (max 5 MB).");
  const isAllowed = f.type === "application/pdf" || String(f.type || "").startsWith("image/") || /\.(png|jpe?g|webp|gif|pdf)$/i.test(f.name);
  if (!isAllowed) return toast("Please attach an image (JPG/PNG) or PDF document.");
  const ext = (f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${S.user.id}/student-id-${Date.now()}.${ext}`;
  const u = await sb.storage.from("consent-docs").upload(path, f, { contentType: f.type || (ext === "pdf" ? "application/pdf" : "image/jpeg") });
  if (u.error) return toast(u.error.message);
  const r = await sb.rpc("submit_verification", { p: path });
  if (r.error) {
    return toast(
      /verify_level|submit_verification|does not exist/i.test(r.error.message)
        ? "Run the updated giglet-supabase-complete.sql in Supabase SQL Editor first."
        : r.error.message
    );
  }
  await load();
  toast("✔ School ID / Age proof submitted securely for Admin check!");
  render();
}

function docPreviewHtml(path, signedUrl, label, maxH = "220px") {
  const isPdf = /\.pdf$/i.test(String(path || "").split("?")[0]);
  if (isPdf) {
    return `<div style="margin-top:6px"><a class="btn sm sun" href="${esc(signedUrl)}" target="_blank" rel="noopener">📄 Open Attached PDF</a><iframe src="${esc(signedUrl)}" title="${esc(label)}" style="width:100%;height:${maxH};border:1px solid var(--bd);border-radius:10px;margin-top:8px;background:#fff"></iframe></div>`;
  }
  return `<img src="${esc(signedUrl)}" alt="${esc(label)}" style="max-height:${maxH};border-radius:10px;border:1px solid var(--bd);margin-top:6px">`;
}

async function viewC(path) {
  const r = await sb.storage.from("consent-docs").createSignedUrl(path, 120);
  if (r.error) return toast(r.error.message);
  modal(`<h2>Uploaded Document</h2><div>${docPreviewHtml(path, r.data.signedUrl, "Uploaded document", "62vh")}</div><p style="margin-top:12px"><button class="btn alt" onclick="closeM()">Close</button></p>`);
}

async function viewDocs(id) {
  const c = S.crs.find((x) => x.id === id) || (S.cr?.id === id ? S.cr : null);
  if (!c) return toast("Consent documents not found.");
  modal(`<h2>👪 Guardian Consent Documents</h2><div id="dl"><p class="note">Loading…</p></div><button class="btn alt" onclick="closeM()">Close</button>`);
  const L = [["🪪 Guardian Valid ID", c.id_path], ["🤳 Guardian Picture", c.photo_path], ["✍️ Guardian Signature", c.signature_path]];
  let h = `<div class="consent-section" style="margin-bottom:12px">
    <div class="consent-kv-grid">
      <div class="consent-kv-row"><span class="consent-kv-label">Guardian Name:</span><span class="consent-kv-val">${esc(c.guardian_name || "—")}</span></div>
      <div class="consent-kv-row"><span class="consent-kv-label">Relationship:</span><span class="consent-kv-val">${esc(c.relationship || "—")}</span></div>
      <div class="consent-kv-row"><span class="consent-kv-label">Contact #:</span><span class="consent-kv-val">${esc(c.guardian_phone || "—")}</span></div>
      <div class="consent-kv-row"><span class="consent-kv-label">Address:</span><span class="consent-kv-val">${esc(c.guardian_address || "—")}</span></div>
      <div class="consent-kv-row"><span class="consent-kv-label">Notes:</span><span class="consent-kv-val">${esc(c.emergency_notes || "—")}</span></div>
    </div>
  </div>`;
  for (const [n, p] of L) {
    if (!p) {
      h += `<p class="note"><b>${n}:</b> <span class="txt-warn">Missing / not uploaded</span></p>`;
      continue;
    }
    const r = await sb.storage.from("consent-docs").createSignedUrl(p, 120);
    h += r.data ? `<p><b>${n}</b><br>${docPreviewHtml(p, r.data.signedUrl, n, "220px")}</p>` : `<p class="note">${n}: unavailable</p>`;
  }
  $("#dl").innerHTML = h;
}

async function emerg(sid) {
  modal(`<h2>🚑 Emergency information</h2><div id="em"><p class="note">Loading…</p></div><button class="btn alt" onclick="closeM()">Close</button>`);
  const r = await sb.rpc("emergency_info", { s: sid });
  const d = r.data;
  $("#em").innerHTML = d ? `<p><b>${esc(d.student)}</b>, age ${d.age}</p><p>Guardian: <b>${esc(d.guardian_name || "—")}</b><br>Phone: <b>${esc(d.guardian_phone || "—")}</b></p><p>Emergency contact: <b>${esc(d.emergency_contact || "—")}</b> ${esc(d.emergency_phone || "")}</p><p>Medical notes: ${esc(d.notes || "None provided")}</p>` : '<p class="note">Not available.</p>';
}

async function payTo(sid) {
  modal(`<h2>💳 Pay this Gigler</h2><div id="pt"><p class="note">Loading…</p></div><button class="btn alt" onclick="closeM()">Close</button>`);
  const r = await sb.rpc("payout_info", { s: sid });
  const d = r.data;
  const mNorm = normalizePayoutMethod(d?.method);
  const mMeta = getPayoutMethodMeta(mNorm);
  $("#pt").innerHTML = d && mNorm === "Cash"
    ? `<p><b>${mMeta?.icon || "💵"} Cash (In-person)</b><br><span class="note">Pay directly at the end of the gig, then record it under Payments.</span></p>`
    : d && d.number
      ? `<p>Method: <b>${mMeta?.icon || ""} ${esc(mNorm || d.method || "")}</b><br>Account name: <b>${esc(d.name || "")}</b><br>Number: <b>${esc(d.number)}</b></p><button class="btn sm sun" onclick="copyTxt('${escJsAttr(d.number)}','Account number copied!')">📋 Copy number</button>`
      : '<p class="note">No payout details saved yet. Ask in chat or pay in cash.</p>';
}

/* ---------- Reviews, Public Passport & Profile Modals ---------- */
function revTab() {
  const st = role() === "student";
  const c = S.apps.filter((a) => a.status === "Completed");
  const got = st ? c.filter((a) => a.rating_quality) : c.filter((a) => a.employer_rating);
  const r3 = (a) => Math.round(((a.rating_quality || 0) + (a.rating_punctuality || 0) + (a.rating_attitude || 0)) / 3);
  const todo = st ? c.filter((a) => !a.employer_rating) : [];
  return `<div class="card"><h3>⭐ Reviews about ${st ? "you" : "your business"}</h3>${got.map((a) => {
    const g = gg(a.gig_id) || {};
    const r = st ? r3(a) : a.employer_rating;
    return `<div class="row"><div><b>${"⭐".repeat(r)}</b> ${esc(g.t || "")}<br><span class="note">${st ? esc(en(g)) : esc(S.stu[a.student_id]?.full_name || "Gigler")}: “${esc((st ? a.feedback : a.employer_review) || "No comment")}”</span></div><button type="button" class="btn sm alt" onclick="openReviewDisputeModal(${a.id})">⚖️ Dispute Review</button></div>`;
  }).join("") || '<p class="note">No reviews yet.</p>'}</div>${todo.length ? `<div class="card" style="margin-top:16px"><h3>Write a review</h3>${todo.map((a) => `<div class="row"><span>${esc(gg(a.gig_id)?.t || "")}</span><button class="btn sm sun" onclick="rateEmp(${a.id})">Review employer</button></div>`).join("")}</div>` : ""}`;
}

async function ecard(id) {
  const e = S.emp[id] || {};
  const rVal = formatRating(e.rating);
  const n = S.gigs.filter((g) => g.eid === id && g.st === "open").length;
  modal(`<h2>${esc(e.name || "Employer")}</h2>
    <p>${e.verified ? '<span class="chip v">✔ Verified employer</span>' : '<span class="chip">Pending verification</span>'}${rVal ? `<span class="chip sun">⭐ ${rVal}</span>` : ""}<span class="chip">${esc(e.municipality || "")}</span></p>
    <p class="note">${n} open gig(s) right now.</p>
    <h3>Reviews from Giglers</h3><div id="er"><p class="note">Loading…</p></div>
    <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
      ${S.user && role() === "student" ? `<button type="button" class="btn sm bad" onclick="reportEmployer('${escJsAttr(id)}','${escJsAttr(e.name || "Employer")}')">🚩 Report Suspicious Employer</button>` : ""}
      <button class="btn alt" onclick="closeM()">Close</button>
    </p>`);
  const r = await sb.from("employer_reviews").select("*").eq("employer_id", id).order("created_at", { ascending: false }).limit(8);
  $("#er").innerHTML = (r.data || []).map((x) => `<div class="row"><span><b>${"⭐".repeat(x.rating)}</b> ${esc(x.student)}<br><span class="note">${esc(x.title)}: “${esc(x.review || "No comment")}”</span></span></div>`).join("") || '<p class="note">No reviews yet.</p>';
}

async function viewS(id) {
  const s = S.stu[id] || {};
  const en2 = Object.entries(s.endorsements || {});
  const trExp = explainTrustScore(s);
  const trDisp = formatTrustDisplay(s);
  modal(`<h2>${esc(s.full_name || "Gigler")}</h2>
    <p>${trChip(id)}<span class="chip">${esc(s.municipality || "")}</span>${s.id_verified ? '<span class="chip v">🪪 ID &amp; Age Verified</span>' : ""}${s.age < 18 ? `<span class="chip sun">Minor · consent ${s.consent_status === "verified" ? "✔ verified" : "⏳ pending"}</span>` : '<span class="chip v">Adult</span>'}</p>
    <p class="note">${esc(s.school || "")}</p>
    <h3>Skills</h3><p>${(s.skills || []).map((x) => `<span class="sk">${esc(x)}${s.endorsements?.[x] ? " · " + s.endorsements[x] + "✓" : ""}</span>`).join("") || '<span class="note">No skills listed yet.</span>'}</p>
    ${en2.length ? `<h3>Endorsed by employers</h3><p>${en2.map(([k, c]) => `<span class="sk">${esc(k)} · ${c}</span>`).join("")}</p>` : ""}
    <h3>Track record &amp; Trust Breakdown</h3><p><b>${esc(trDisp.label)}</b>${s.avg_rating ? " · average ⭐ " + Number(s.avg_rating).toFixed(1) + "/5" : ""}${s.no_shows ? " · " + s.no_shows + " no-show(s)" : ""}<br><span class="note">${esc(trExp.summary)}<br>${esc(trDisp.disclaimer)}</span></p>
    <h3>Reviews from employers</h3><div id="sr"><p class="note">Loading…</p></div>
    <p><button class="btn alt" onclick="closeM()">Close</button></p>`);
  const r = await sb.from("student_reviews").select("*").eq("student_id", id).order("work_date", { ascending: false }).limit(8);
  $("#sr").innerHTML = (r.data || []).map((x) => `<div class="row"><span><b>${"⭐".repeat(x.rating || 0)}</b> ${esc(x.employer)} · ${esc(x.title)}<br><span class="note">“${esc(x.feedback || "No comment")}”</span></span></div>`).join("") || '<p class="note">No reviews yet.</p>';
}

function safeAvatarUrl(u) {
  const s = String(u || "").trim();
  if (/^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(s) && s.length <= 220000) return s;
  if (isSafeSvgBase64Payload(s)) return s;
  return safeUrl(s);
}

const FROG_SPECIES = {
  tree_frog: {
    label: "Tree Frog",
    bio: "Green Tree Frog · Emerald skin, amber eyes & climbing toe pads",
    bodyTop: "#9BE855", bodyMid: "#5FB832", bodyShadow: "#2E701C",
    belly: "#ECF9C8", flank: "#6FCE42", toePad: "#B4F06E",
    iris: "#D97706", spot: "#265C16", outline: "#1B3B17",
  },
  red_eyed: {
    label: "Red-Eyed Tree",
    bio: "Red-Eyed Tree Frog · Vivid ruby eyes, cobalt flanks & tangerine toes",
    bodyTop: "#7AE042", bodyMid: "#47A828", bodyShadow: "#226616",
    belly: "#E6F7C8", flank: "#2563EB", toePad: "#FB923C",
    iris: "#EF4444", spot: "#1D4ED8", outline: "#173616",
  },
  blue_dart: {
    label: "Blue Dart",
    bio: "Blue Poison Dart Frog (Azureus) · Electric sapphire with ink spots",
    bodyTop: "#60A5FA", bodyMid: "#2563EB", bodyShadow: "#1E3A8A",
    belly: "#BAE6FD", flank: "#1E40AF", toePad: "#93C5FD",
    iris: "#F59E0B", spot: "#0F172A", outline: "#0F1E4A",
  },
  strawberry_dart: {
    label: "Strawberry Dart",
    bio: "Strawberry Dart Frog (Blue Jeans) · Coral-red body & denim-blue legs",
    bodyTop: "#FB7185", bodyMid: "#E11D48", bodyShadow: "#9F1239",
    belly: "#FFE4E6", flank: "#2563EB", toePad: "#60A5FA",
    iris: "#92400E", spot: "#4C0519", outline: "#4C0519",
  },
  bumblebee: {
    label: "Bumblebee Dart",
    bio: "Bumblebee Poison Frog · Sunny golden-yellow with glossy black bands",
    bodyTop: "#FEF08A", bodyMid: "#EAB308", bodyShadow: "#A16207",
    belly: "#FEF9C3", flank: "#FACC15", toePad: "#FDE047",
    iris: "#78350F", spot: "#18181B", outline: "#1C1917",
  },
  dumpy: {
    label: "Dumpy Tree",
    bio: "White's Dumpy Tree Frog · Chubby sage-jade green with sleepy charm",
    bodyTop: "#92E8C4", bodyMid: "#4EB58C", bodyShadow: "#287559",
    belly: "#E4FDF3", flank: "#62CAA0", toePad: "#A7F3D0",
    iris: "#C27803", spot: "#1F5E47", outline: "#173A2D",
  },
  golden_frog: {
    label: "Golden Poison",
    bio: "Golden Poison Frog · Luminous honey-amber sheen & cream throat",
    bodyTop: "#FDE68A", bodyMid: "#F59E0B", bodyShadow: "#B45309",
    belly: "#FFFBEB", flank: "#FBBF24", toePad: "#FDE68A",
    iris: "#78350F", spot: "#92400E", outline: "#451A03",
  },
  rain_frog: {
    label: "Rain Frog",
    bio: "Desert Rain Frog · Round caramel-mocha friend with sandy speckles",
    bodyTop: "#E2BA91", bodyMid: "#B57F52", bodyShadow: "#784C2B",
    belly: "#F7EBDD", flank: "#9E6A41", toePad: "#EAC8A6",
    iris: "#451A03", spot: "#5C361A", outline: "#3E2310",
  },
  sakura_glass: {
    label: "Sakura Morph",
    bio: "Sakura Pastel Frog · Blossom-rose tint with pearlescent sheen",
    bodyTop: "#FBCFE8", bodyMid: "#F472B6", bodyShadow: "#BE185D",
    belly: "#FFF1F7", flank: "#EC4899", toePad: "#FCE7F3",
    iris: "#9D174D", spot: "#831843", outline: "#500724",
  },
  tarot_moss: {
    label: "Violet Moss",
    bio: "Amethyst Moss Frog · Twilight lavender tones with golden eyes",
    bodyTop: "#DDD6FE", bodyMid: "#8B5CF6", bodyShadow: "#5B21B6",
    belly: "#F5F3FF", flank: "#A78BFA", toePad: "#EDE9FE",
    iris: "#F59E0B", spot: "#4C1D95", outline: "#2E1065",
  },
};

const AVATAR_OPTS = {
  species: Object.entries(FROG_SPECIES).map(([id, m]) => [id, m.label, m.bodyMid, m.flank, m.spot]),
  pattern: [
    ["natural", "🌿 Species Natural"],
    ["spots", "🫧 Dart Spots"],
    ["marbled", "🪨 Moss Marbled"],
    ["stripe", "⚡ Pond Stripe"],
    ["smooth", "✨ Velvet Smooth"],
  ],
  bg: [
    ["night", "Starry Pond", "#1A3D2F", "#0B1D15"],
    ["pond", "Mint Lagoon", "#BDE9CA", "#58B37F"],
    ["canopy", "Rainforest Mist", "#2C634A", "#153627"],
    ["sun", "Golden Dawn", "#FEF08A", "#F59E0B"],
    ["sky", "Sky Stream", "#DBEAFE", "#60A5FA"],
    ["peach", "Lotus Sunset", "#FED7AA", "#FB7185"],
  ],
  eyes: [
    ["happy", "🐸 Bright Glossy"],
    ["wink", "😉 Playful Wink"],
    ["star", "🤩 Starry-Eyed"],
    ["glasses", "🤓 Round Glasses"],
    ["spark", "🔥 Determined"],
    ["chill", "😌 Cozy Sleepy"],
  ],
  hat: [
    ["crown", "👑 Lily Crown"],
    ["leaf", "🌱 Sprout Leaf"],
    ["lotus", "🪷 Lotus Bloom"],
    ["cap", "🎓 Grad Cap"],
    ["hat", "👒 Sun Hat"],
    ["headphones", "🎧 Headphones"],
    ["beret", "🎨 Artist Beret"],
    ["bow", "🎀 Coral Bow"],
    ["none", "🚫 None"],
  ],
  outfit: [
    ["cape", "🍃 Leaf Cloak"],
    ["collar", "👔 Polo & Tie"],
    ["hoodie", "🧥 Cozy Hoodie"],
    ["overalls", "👖 Overalls"],
    ["scarf", "🧣 Study Scarf"],
    ["boba", "🧋 Holding Boba"],
    ["bag", "🎒 Satchel Bag"],
    ["none", "🌿 Classic"],
  ],
  cheeks: [
    ["blush", "🌸 Rosy Blush"],
    ["freckles", "✨ Cute Freckles"],
    ["star", "⭐ Star Sticker"],
    ["none", "Plain"],
  ],
};

const LEGACY_SKIN_TO_SPECIES = {
  sprout: "tree_frog",
  mint: "dumpy",
  gold: "golden_frog",
  sakura: "sakura_glass",
  lavender: "tarot_moss",
  mocha: "rain_frog",
};

let AVA_DRAFT = null;
let AVA_CTX = "profile";
let AVA_UID = 0;

function normalizeAvatarCfg(raw) {
  const base = { bg: "night", species: "tree_frog", pattern: "natural", eyes: "happy", cheeks: "blush", hat: "crown", outfit: "cape" };
  if (!raw || typeof raw !== "object") return base;
  const merged = { ...base, ...raw };
  if (!raw.species && raw.skin && LEGACY_SKIN_TO_SPECIES[raw.skin]) {
    merged.species = LEGACY_SKIN_TO_SPECIES[raw.skin];
  }
  if (!FROG_SPECIES[merged.species]) merged.species = "tree_frog";
  return merged;
}

function defaultAvatarCfg() {
  return normalizeAvatarCfg(getPortfolio().avatarCustom);
}

function buildCustomAvatarSvg(cfg = defaultAvatarCfg()) {
  const c = normalizeAvatarCfg(cfg);
  const bgMeta = AVATAR_OPTS.bg.find((x) => x[0] === c.bg) || AVATAR_OPTS.bg[0];
  const sp = FROG_SPECIES[c.species] || FROG_SPECIES.tree_frog;
  const [, , bg1, bg2] = bgMeta;
  const uid = `f${++AVA_UID}`;
  const isDarkBg = c.bg === "night" || c.bg === "canopy";
  const ol = sp.outline;

  const ambientSvg = isDarkBg
    ? `<ellipse cx="120" cy="40" rx="95" ry="56" fill="#A7F3D0" opacity="0.08"/>
       <circle cx="34" cy="44" r="2.2" fill="#FDE68A" opacity="0.9"/><circle cx="204" cy="46" r="2.8" fill="#FDE68A" opacity="0.85"/>
       <circle cx="52" cy="86" r="1.8" fill="#FEF3C7" opacity="0.75"/><circle cx="192" cy="108" r="2.1" fill="#FDE68A" opacity="0.8"/>
       <path d="M188 42l2.4 5.6 5.6 2.4-5.6 2.4-2.4 5.6-2.4-5.6-5.6-2.4 5.6-2.4z" fill="#FEF08A" opacity="0.92"/>
       <path d="M40 120l1.8 4.2 4.2 1.8-4.2 1.8-1.8 4.2-1.8-4.2-4.2-1.8 4.2-1.8z" fill="#FDE68A" opacity="0.78"/>
       <circle cx="212" cy="142" r="5" fill="#FDE68A" opacity="0.18"/><circle cx="212" cy="142" r="2.2" fill="#FEF08A" opacity="0.85"/>`
    : `<ellipse cx="120" cy="36" rx="96" ry="54" fill="#FFFFFF" opacity="0.32"/>
       <circle cx="36" cy="40" r="10" fill="#FFFFFF" opacity="0.28"/><circle cx="204" cy="48" r="7" fill="#FFFFFF" opacity="0.26"/>
       <path d="M186 44l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2z" fill="#FFFFFF" opacity="0.75"/>`;

  const pondSideSvg = `
    <g opacity="0.95">
      <ellipse cx="26" cy="176" rx="22" ry="8" fill="#4E9641" stroke="${ol}" stroke-width="1.6"/>
      <path d="M16 172q4-10 10-12q6 2 10 12z" fill="#F9A8D4" stroke="${ol}" stroke-width="1.3"/>
      <path d="M21 172q5-13 5-15q0 2 5 15z" fill="#FCE7F3" opacity="0.85"/>
      <ellipse cx="214" cy="171" rx="22" ry="8" fill="#468D3A" stroke="${ol}" stroke-width="1.6"/>
      <path d="M198 168q5-12 16-14q11 2 16 14z" fill="#F472B6" stroke="${ol}" stroke-width="1.4"/>
      <path d="M204 169q4-15 10-18q6 3 10 18z" fill="#FBCFE8" stroke="${ol}" stroke-width="1.2"/>
      <path d="M210 169q4-13 4-16q0 3 4 16z" fill="#FFF1F7"/>
      <path d="M6 126q18-16 14-42q-16 14-14 42z" fill="#2D6A4F" opacity="0.65"/>
      <path d="M234 118q-16-18-10-44q14 14 10 44z" fill="#2D6A4F" opacity="0.6"/>
    </g>
    <path d="M18 214q24 6 48 0M176 218q24 5 46-1M84 228q36 5 72 0" fill="none" stroke="${isDarkBg ? "#6EE7B7" : "#FFFFFF"}" stroke-width="1.8" stroke-linecap="round" opacity="0.35"/>`;

  const lilyPadSvg = `
    <g>
      <ellipse cx="120" cy="202" rx="94" ry="26" fill="#0B1F14" opacity="0.26"/>
      <path d="M120 171 C166 171 208 182 210 198 C210 214 170 226 120 226 C70 226 30 214 30 198 C30 183 68 172 110 171 L120 188 L131 171 Z" fill="url(#${uid}_pad)" stroke="${ol}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M120 189 L64 184 M120 189 L52 200 M120 189 L76 214 M120 189 L120 220 M120 189 L166 214 M120 189 L188 198 M120 189 L174 182" stroke="#B7F07A" stroke-width="1.6" stroke-linecap="round" opacity="0.45"/>
      <ellipse cx="120" cy="193" rx="48" ry="11" fill="#0D2912" opacity="0.22"/>
      <g>
        <ellipse cx="64" cy="204" rx="8.5" ry="5.5" fill="url(#${uid}_dew)" stroke="#D9F99D" stroke-width="1" opacity="0.92"/>
        <circle cx="61.5" cy="202.2" r="2" fill="#FFFFFF" opacity="0.95"/>
        <ellipse cx="179" cy="197" rx="6" ry="4" fill="url(#${uid}_dew)" stroke="#D9F99D" stroke-width="0.9" opacity="0.88"/>
        <circle cx="177.2" cy="195.8" r="1.4" fill="#FFFFFF" opacity="0.95"/>
      </g>
    </g>`;

  const showRedEyedBars = c.pattern === "natural" && c.species === "red_eyed";
  const showBlueJeans = c.pattern === "natural" && c.species === "strawberry_dart";
  const showBeeBands = c.pattern === "natural" && c.species === "bumblebee";
  const showAzureus = (c.pattern === "natural" && (c.species === "blue_dart" || c.species === "strawberry_dart" || c.species === "rain_frog")) || c.pattern === "spots";
  const showMarbled = c.pattern === "marbled";
  const showStripe = c.pattern === "stripe";

  let patternSvg = "";
  if (showRedEyedBars) {
    patternSvg = `
      <g opacity="0.82">
        <path d="M74 146q8-6 14 2q-6 10-14 4zM72 162q10-4 14 4q-6 8-14 2z" fill="#FEF08A"/>
        <path d="M166 146q-8-6-14 2q6 10 14 4zM168 162q-10-4-14 4q6 8 14 2z" fill="#FEF08A"/>
        <path d="M78 134q14 4 12 22" fill="none" stroke="#1D4ED8" stroke-width="5" stroke-linecap="round" opacity="0.75"/>
        <path d="M162 134q-14 4-12 22" fill="none" stroke="#1D4ED8" stroke-width="5" stroke-linecap="round" opacity="0.75"/>
      </g>`;
  } else if (showBeeBands) {
    patternSvg = `
      <g fill="${sp.spot}" opacity="0.88">
        <path d="M98 76q22 8 44 0q-2 11-22 13q-20-2-22-13z"/>
        <path d="M68 106q12-2 18 8q-10 8-20 2zM172 106q-12-2-18 8q10 8 20 2z"/>
        <path d="M70 150q14-6 20 12q-12 10-22 2zM170 150q-14-6-20 12q12 10 22 2z"/>
      </g>`;
  } else if (showAzureus) {
    const rScale = c.species === "rain_frog" ? 0.65 : 1;
    patternSvg = `
      <g fill="${sp.spot}" opacity="${c.species === "rain_frog" ? "0.42" : "0.74"}">
        <circle cx="106" cy="76" r="${3.8 * rScale}"/><circle cx="132" cy="78" r="${3.4 * rScale}"/><circle cx="120" cy="70" r="${2.8 * rScale}"/>
        <circle cx="75" cy="108" r="${3.5 * rScale}"/><circle cx="165" cy="108" r="${3.5 * rScale}"/>
        <circle cx="78" cy="154" r="${4.2 * rScale}"/><circle cx="84" cy="168" r="${3.1 * rScale}"/>
        <circle cx="162" cy="154" r="${4.2 * rScale}"/><circle cx="156" cy="168" r="${3.1 * rScale}"/>
        <circle cx="94" cy="134" r="${3.2 * rScale}"/><circle cx="146" cy="134" r="${3.2 * rScale}"/>
      </g>`;
  } else if (showMarbled) {
    patternSvg = `
      <g fill="${sp.spot}" opacity="0.45">
        <path d="M102 72q18-6 36 2q-6 10-18 8q-12 2-18-10z"/>
        <path d="M72 146q12-8 18 6q-6 12-16 8zM168 146q-12-8-18 6q6 12 16 8z"/>
        <ellipse cx="92" cy="130" rx="7" ry="4" transform="rotate(-18 92 130)"/>
        <ellipse cx="148" cy="130" rx="7" ry="4" transform="rotate(18 148 130)"/>
      </g>`;
  } else if (showStripe) {
    patternSvg = `
      <g opacity="0.72">
        <path d="M120 68q-5 12-4 20q4 2 8 0q1-8-4-20z" fill="${sp.belly}"/>
        <path d="M74 148q12 6 16 20" fill="none" stroke="${sp.belly}" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M166 148q-12 6-16 20" fill="none" stroke="${sp.belly}" stroke-width="3.5" stroke-linecap="round"/>
      </g>`;
  }

  let outfitSvg = "";
  if (c.outfit === "cape") {
    outfitSvg = `
      <g>
        <path d="M84 126 Q120 137 156 126 Q173 148 168 178 Q144 164 120 170 Q96 164 72 178 Q67 148 84 126 Z" fill="url(#${uid}_cape)" stroke="${ol}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M88 134 Q102 152 84 170 M152 134 Q138 152 156 170 M120 138 L120 168" fill="none" stroke="#1E4620" stroke-width="1.4" opacity="0.45" stroke-linecap="round"/>
        <path d="M106 130 Q120 139 134 130" fill="none" stroke="#FDE68A" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="120" cy="136" r="6.5" fill="#FFF7ED" stroke="${ol}" stroke-width="1.5"/>
        <circle cx="120" cy="136" r="2.7" fill="#F59E0B"/>
      </g>`;
  } else if (c.outfit === "collar") {
    outfitSvg = `
      <g>
        <path d="M86 128 Q120 140 154 128 Q160 156 154 179 Q120 185 86 179 Q80 156 86 128 Z" fill="#FFFFFF" stroke="${ol}" stroke-width="2.1"/>
        <path d="M100 128 L120 144 L140 128" fill="none" stroke="${ol}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M115 142 H125 L129 178 L120 183 L111 178 Z" fill="#2F5D3A" stroke="${ol}" stroke-width="1.8"/>
      </g>`;
  } else if (c.outfit === "hoodie") {
    outfitSvg = `
      <g>
        <path d="M82 126 Q120 138 158 126 Q166 156 156 181 Q120 187 84 181 Q74 156 82 126 Z" fill="#3B6E4C" stroke="${ol}" stroke-width="2.2"/>
        <path d="M96 126 Q120 142 144 126" fill="none" stroke="#22452D" stroke-width="3" stroke-linecap="round"/>
        <line x1="111" y1="136" x2="110" y2="162" stroke="#F6C453" stroke-width="2.6" stroke-linecap="round"/>
        <line x1="129" y1="136" x2="130" y2="162" stroke="#F6C453" stroke-width="2.6" stroke-linecap="round"/>
      </g>`;
  } else if (c.outfit === "overalls") {
    outfitSvg = `
      <g>
        <path d="M86 129 Q120 139 154 129 Q160 154 154 179 Q120 184 86 179 Q80 154 86 129 Z" fill="#F8FAFC" stroke="${ol}" stroke-width="2"/>
        <path d="M95 130 L103 130 L103 146 L137 146 L137 130 L145 130 L147 180 Q120 186 93 180 Z" fill="#2563EB" stroke="${ol}" stroke-width="2"/>
        <rect x="108" y="153" width="24" height="16" rx="4" fill="#1D4ED8" stroke="${ol}" stroke-width="1.4"/>
        <circle cx="101" cy="147" r="2.6" fill="#FBBF24" stroke="${ol}" stroke-width="1"/>
        <circle cx="139" cy="147" r="2.6" fill="#FBBF24" stroke="${ol}" stroke-width="1"/>
      </g>`;
  } else if (c.outfit === "scarf") {
    outfitSvg = `
      <g>
        <path d="M84 124 Q120 138 156 124 Q161 136 149 144 Q120 154 91 144 Q79 136 84 124 Z" fill="#F59E0B" stroke="${ol}" stroke-width="2"/>
        <rect x="131" y="138" width="15" height="33" rx="6" fill="#F59E0B" stroke="${ol}" stroke-width="2"/>
        <line x1="134" y1="147" x2="143" y2="147" stroke="#FEF3C7" stroke-width="2" stroke-linecap="round"/>
        <line x1="134" y1="158" x2="143" y2="158" stroke="#FEF3C7" stroke-width="2" stroke-linecap="round"/>
      </g>`;
  } else if (c.outfit === "bag") {
    outfitSvg = `
      <g>
        <path d="M90 126 Q120 155 153 166" fill="none" stroke="#92400E" stroke-width="6.5" stroke-linecap="round"/>
        <path d="M90 126 Q120 155 153 166" fill="none" stroke="#D97706" stroke-width="3.5" stroke-linecap="round"/>
        <rect x="142" y="158" width="26" height="22" rx="5" fill="#B45309" stroke="${ol}" stroke-width="2"/>
        <path d="M142 164 Q155 170 168 164" fill="none" stroke="#FDE68A" stroke-width="2"/>
      </g>`;
  }

  const forelimbsSvg = c.outfit === "boba"
    ? `<g>
        <path d="M90 134 Q82 160 92 184 Q101 186 106 182 Q101 158 103 136 Z" fill="${sp.bodyMid}" stroke="${ol}" stroke-width="2.1" stroke-linejoin="round"/>
        <circle cx="91" cy="186" r="4" fill="${sp.toePad}" stroke="${ol}" stroke-width="1.5"/>
        <circle cx="98" cy="189" r="4.2" fill="${sp.toePad}" stroke="${ol}" stroke-width="1.5"/>
        <circle cx="105" cy="186" r="3.8" fill="${sp.toePad}" stroke="${ol}" stroke-width="1.5"/>
        <g transform="translate(154,132)">
          <rect x="0" y="12" width="26" height="36" rx="6" fill="#FDE68A" stroke="${ol}" stroke-width="2"/>
          <path d="M-2 12 H28 L25 6 H1 Z" fill="#FFFFFF" stroke="${ol}" stroke-width="1.8"/>
          <line x1="17" y1="-2" x2="14" y2="26" stroke="#2F5D3A" stroke-width="3.2" stroke-linecap="round"/>
          <circle cx="8" cy="40" r="2.6" fill="#451A03"/><circle cx="15" cy="42" r="2.6" fill="#451A03"/><circle cx="20" cy="36" r="2.5" fill="#451A03"/>
        </g>
        <path d="M147 136 Q155 152 158 162 Q151 168 143 160 Q141 146 138 136 Z" fill="${sp.bodyMid}" stroke="${ol}" stroke-width="2.1" stroke-linejoin="round"/>
      </g>`
    : `<g>
        <path d="M90 134 Q82 160 92 184 Q101 187 107 182 Q101 158 103 136 Z" fill="${sp.bodyMid}" stroke="${ol}" stroke-width="2.1" stroke-linejoin="round"/>
        <circle cx="90" cy="186" r="4" fill="${sp.toePad}" stroke="${ol}" stroke-width="1.5"/>
        <circle cx="98" cy="189" r="4.3" fill="${sp.toePad}" stroke="${ol}" stroke-width="1.5"/>
        <circle cx="105" cy="186" r="3.8" fill="${sp.toePad}" stroke="${ol}" stroke-width="1.5"/>
        <path d="M150 134 Q158 160 148 184 Q139 187 133 182 Q139 158 137 136 Z" fill="${sp.bodyMid}" stroke="${ol}" stroke-width="2.1" stroke-linejoin="round"/>
        <circle cx="135" cy="186" r="3.8" fill="${sp.toePad}" stroke="${ol}" stroke-width="1.5"/>
        <circle cx="142" cy="189" r="4.3" fill="${sp.toePad}" stroke="${ol}" stroke-width="1.5"/>
        <circle cx="150" cy="186" r="4" fill="${sp.toePad}" stroke="${ol}" stroke-width="1.5"/>
      </g>`;

  const renderGlossyEye = (cx, cy) => `
    <circle cx="${cx}" cy="${cy}" r="14.5" fill="${sp.iris}" stroke="${ol}" stroke-width="2"/>
    <circle cx="${cx}" cy="${cy}" r="11" fill="#131F15"/>
    <circle cx="${cx - 4}" cy="${cy - 4.5}" r="4.4" fill="#FFFFFF"/>
    <circle cx="${cx + 4.2}" cy="${cy + 4}" r="1.9" fill="#FFFFFF" opacity="0.9"/>
    <path d="M${cx - 9} ${cy + 9} Q${cx} ${cy + 13.5} ${cx + 9} ${cy + 9}" fill="none" stroke="#FDE68A" stroke-width="1.2" opacity="0.45"/>`;

  let eyesSvg = "";
  if (c.eyes === "wink") {
    eyesSvg = `${renderGlossyEye(87, 77)}
      <path d="M141 79 Q153 67 165 79" fill="none" stroke="${ol}" stroke-width="4.2" stroke-linecap="round"/>`;
  } else if (c.eyes === "star") {
    eyesSvg = `
      <circle cx="87" cy="77" r="14.5" fill="${sp.iris}" stroke="${ol}" stroke-width="2"/>
      <circle cx="87" cy="77" r="11.5" fill="#131F15"/>
      <path d="M87 67l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6-4.4-4.2 6-.8z" fill="#FDE047"/>
      <circle cx="153" cy="77" r="14.5" fill="${sp.iris}" stroke="${ol}" stroke-width="2"/>
      <circle cx="153" cy="77" r="11.5" fill="#131F15"/>
      <path d="M153 67l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6-4.4-4.2 6-.8z" fill="#FDE047"/>`;
  } else if (c.eyes === "glasses") {
    eyesSvg = `${renderGlossyEye(87, 77)}${renderGlossyEye(153, 77)}
      <circle cx="87" cy="77" r="18.5" fill="#FFFFFF" fill-opacity="0.16" stroke="#1E293B" stroke-width="3.2"/>
      <circle cx="153" cy="77" r="18.5" fill="#FFFFFF" fill-opacity="0.16" stroke="#1E293B" stroke-width="3.2"/>
      <path d="M105.5 76 Q120 71 134.5 76" fill="none" stroke="#1E293B" stroke-width="3.2"/>`;
  } else if (c.eyes === "spark") {
    eyesSvg = `${renderGlossyEye(87, 78)}${renderGlossyEye(153, 78)}
      <path d="M72 62 L98 69" stroke="${ol}" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M168 62 L142 69" stroke="${ol}" stroke-width="3.6" stroke-linecap="round"/>`;
  } else if (c.eyes === "chill") {
    eyesSvg = `
      <path d="M74 78 Q87 87 100 78" fill="none" stroke="${ol}" stroke-width="4" stroke-linecap="round"/>
      <path d="M140 78 Q153 87 166 78" fill="none" stroke="${ol}" stroke-width="4" stroke-linecap="round"/>`;
  } else {
    eyesSvg = `${renderGlossyEye(87, 77)}${renderGlossyEye(153, 77)}`;
  }

  let cheeksSvg = "";
  if (c.cheeks === "blush") {
    cheeksSvg = `<ellipse cx="75" cy="107" rx="11" ry="6.2" fill="#FB7185" opacity="0.58"/><ellipse cx="165" cy="107" rx="11" ry="6.2" fill="#FB7185" opacity="0.58"/>`;
  } else if (c.cheeks === "freckles") {
    cheeksSvg = `<g fill="#7C4A27" opacity="0.68"><circle cx="72" cy="105" r="1.7"/><circle cx="79" cy="109" r="1.7"/><circle cx="76" cy="102" r="1.5"/><circle cx="168" cy="105" r="1.7"/><circle cx="161" cy="109" r="1.7"/><circle cx="164" cy="102" r="1.5"/></g>`;
  } else if (c.cheeks === "star") {
    cheeksSvg = `<path d="M74 99l2.1 4.2 4.7.7-3.4 3.3.8 4.6-4.2-2.2-4.2 2.2.8-4.6-3.4-3.3 4.7-.7z" fill="#FACC15" stroke="${ol}" stroke-width="1.2"/><ellipse cx="165" cy="107" rx="10" ry="5.8" fill="#FB7185" opacity="0.55"/>`;
  }

  let hatSvg = "";
  if (c.hat === "crown") {
    hatSvg = `<g>
      <path d="M97 58 L102 36 L113 48 L120 31 L127 48 L138 36 L143 58 Z" fill="url(#${uid}_gold)" stroke="${ol}" stroke-width="2.1" stroke-linejoin="round"/>
      <circle cx="120" cy="49" r="3" fill="#EF4444" stroke="${ol}" stroke-width="1"/>
      <circle cx="102" cy="35" r="2.2" fill="#FEF08A"/><circle cx="120" cy="30" r="2.5" fill="#FEF08A"/><circle cx="138" cy="35" r="2.2" fill="#FEF08A"/>
    </g>`;
  } else if (c.hat === "leaf") {
    hatSvg = `<path d="M120 59 Q118 39 140 31 Q145 50 120 59 Z" fill="#8CD843" stroke="${ol}" stroke-width="2.2" stroke-linejoin="round"/><path d="M120 58 Q128 47 137 37" stroke="#2F5D3A" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
  } else if (c.hat === "lotus") {
    hatSvg = `<g>
      <path d="M98 58 Q106 38 120 54 Q134 38 142 58 Z" fill="#F472B6" stroke="${ol}" stroke-width="1.8"/>
      <path d="M107 58 Q120 33 133 58 Z" fill="#FBCFE8" stroke="${ol}" stroke-width="1.8"/>
      <ellipse cx="120" cy="58" rx="20" ry="4.5" fill="#4ADE80" stroke="${ol}" stroke-width="1.5"/>
    </g>`;
  } else if (c.hat === "cap") {
    hatSvg = `<g><polygon points="120,23 162,38 120,53 78,38" fill="#1E293B" stroke="#0F172A" stroke-width="2.2" stroke-linejoin="round"/><path d="M94 45 v12 q26 10 52 0 v-12" fill="#334155" stroke="#0F172A" stroke-width="2"/><line x1="154" y1="40" x2="160" y2="64" stroke="#FACC15" stroke-width="2.8" stroke-linecap="round"/><circle cx="160" cy="66" r="3.6" fill="#FACC15"/></g>`;
  } else if (c.hat === "hat") {
    hatSvg = `<g><ellipse cx="120" cy="54" rx="54" ry="12" fill="#FBBF24" stroke="${ol}" stroke-width="2.2"/><path d="M92 52 q4-25 28-25 q24 0 28 25 z" fill="#FDE68A" stroke="${ol}" stroke-width="2.2"/><path d="M93 48 q27 7 54 0" stroke="#EF4444" stroke-width="4.5" fill="none"/></g>`;
  } else if (c.hat === "headphones") {
    hatSvg = `<g><path d="M58 92 Q58 34 120 34 Q182 34 182 92" fill="none" stroke="#1F2937" stroke-width="7.5" stroke-linecap="round"/><rect x="46" y="79" width="17" height="30" rx="8.5" fill="#FBBF24" stroke="${ol}" stroke-width="2.2"/><rect x="177" y="79" width="17" height="30" rx="8.5" fill="#FBBF24" stroke="${ol}" stroke-width="2.2"/></g>`;
  } else if (c.hat === "beret") {
    hatSvg = `<g><path d="M84 56 Q78 34 118 30 Q158 26 160 49 Q124 62 84 56 Z" fill="#FB7185" stroke="${ol}" stroke-width="2.2"/><line x1="120" y1="30" x2="122" y2="23" stroke="${ol}" stroke-width="2.8" stroke-linecap="round"/></g>`;
  } else if (c.hat === "bow") {
    hatSvg = `<g><path d="M148 48 L130 39 V57 Z M148 48 L166 39 V57 Z" fill="#FB7185" stroke="${ol}" stroke-width="2" stroke-linejoin="round"/><circle cx="148" cy="48" r="5" fill="#E11D48" stroke="${ol}" stroke-width="1.8"/></g>`;
  }

  const legFill = showBlueJeans ? sp.flank : sp.bodyMid;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
    <defs>
      <linearGradient id="${uid}_bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
      <radialGradient id="${uid}_head" cx="46%" cy="34%" r="68%">
        <stop offset="0%" stop-color="${sp.bodyTop}"/>
        <stop offset="58%" stop-color="${sp.bodyMid}"/>
        <stop offset="100%" stop-color="${sp.bodyShadow}"/>
      </radialGradient>
      <radialGradient id="${uid}_belly" cx="50%" cy="38%" r="62%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.92"/>
        <stop offset="45%" stop-color="${sp.belly}"/>
        <stop offset="100%" stop-color="${sp.bodyMid}"/>
      </radialGradient>
      <radialGradient id="${uid}_pad" cx="48%" cy="42%" r="65%">
        <stop offset="0%" stop-color="#9BE35B"/>
        <stop offset="68%" stop-color="#58A836"/>
        <stop offset="100%" stop-color="#2E6B22"/>
      </radialGradient>
      <radialGradient id="${uid}_dew" cx="32%" cy="28%" r="72%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.95"/>
        <stop offset="55%" stop-color="#D9F99D" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#3F8F29" stop-opacity="0.72"/>
      </radialGradient>
      <linearGradient id="${uid}_cape" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#6ECB4E"/>
        <stop offset="65%" stop-color="#3E9134"/>
        <stop offset="100%" stop-color="#256224"/>
      </linearGradient>
      <linearGradient id="${uid}_gold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FEF08A"/>
        <stop offset="55%" stop-color="#F59E0B"/>
        <stop offset="100%" stop-color="#B45309"/>
      </linearGradient>
    </defs>
    <rect width="240" height="240" fill="url(#${uid}_bg)"/>
    ${ambientSvg}
    ${pondSideSvg}
    ${lilyPadSvg}

    <g>
      <path d="M88 142 C66 144 62 172 78 184 C88 190 96 183 96 172 Z" fill="${legFill}" stroke="${ol}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M152 142 C174 144 178 172 162 184 C152 190 144 183 144 172 Z" fill="${legFill}" stroke="${ol}" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="71" cy="186" r="3.4" fill="${sp.toePad}" stroke="${ol}" stroke-width="1.4"/>
      <circle cx="79" cy="189" r="3.6" fill="${sp.toePad}" stroke="${ol}" stroke-width="1.4"/>
      <circle cx="169" cy="186" r="3.4" fill="${sp.toePad}" stroke="${ol}" stroke-width="1.4"/>
      <circle cx="161" cy="189" r="3.6" fill="${sp.toePad}" stroke="${ol}" stroke-width="1.4"/>

      <path d="M82 128 C74 152 80 182 120 184 C160 182 166 152 158 128 Z" fill="url(#${uid}_head)" stroke="${ol}" stroke-width="2.3" stroke-linejoin="round"/>
      <ellipse cx="120" cy="158" rx="28" ry="24" fill="url(#${uid}_belly)" opacity="0.96"/>

      <path d="M62 104 C62 82 72 60 87 60 C98 60 105 66 108 70 Q120 67 132 70 C135 66 142 60 153 60 C168 60 178 82 178 104 C178 126 152 138 120 138 C88 138 62 126 62 104 Z" fill="url(#${uid}_head)" stroke="${ol}" stroke-width="2.4" stroke-linejoin="round"/>
      <ellipse cx="120" cy="126" rx="34" ry="12" fill="${sp.belly}" opacity="0.62"/>
      ${patternSvg}

      <ellipse cx="120" cy="79" rx="18" ry="6" fill="#FFFFFF" opacity="0.16"/>
      ${eyesSvg}
      ${cheeksSvg}
      <circle cx="111" cy="99" r="1.7" fill="${ol}" opacity="0.72"/>
      <circle cx="129" cy="99" r="1.7" fill="${ol}" opacity="0.72"/>
      <path d="M97 112 Q120 123 143 112" fill="none" stroke="${ol}" stroke-width="2.5" stroke-linecap="round"/>
      ${outfitSvg}
      ${forelimbsSvg}
      ${hatSvg}
    </g>
  </svg>`;
}

function renderAvatarToPng(cfg) {
  const svg = buildCustomAvatarSvg(cfg);
  const svgData = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = 240;
        c.height = 240;
        c.getContext("2d").drawImage(img, 0, 0, 240, 240);
        res(c.toDataURL("image/png"));
      } catch {
        res(svgData);
      }
    };
    img.onerror = () => res(svgData);
    img.src = svgData;
  });
}

function openAvatarStudio(ctx = "profile") {
  AVA_CTX = ctx;
  AVA_DRAFT = defaultAvatarCfg();
  const curSp = FROG_SPECIES[AVA_DRAFT.species] || FROG_SPECIES.tree_frog;

  const renderSwatches = (key, list, mode) =>
    list
      .map((item) => {
        const [id, label, c1, c2] = item;
        const active = AVA_DRAFT[key] === id;
        if (mode === "species") {
          return `<button type="button" class="ava-swatch ${active ? "on" : ""}" data-k="${key}" data-v="${id}" onclick="selAvaOpt('${key}','${id}')" title="${esc(label)}"><i style="background:linear-gradient(135deg,${c1} 55%,${c2 || c1} 55%)"></i><span>${esc(label)}</span></button>`;
        }
        if (mode === "bg") {
          return `<button type="button" class="ava-swatch ${active ? "on" : ""}" data-k="${key}" data-v="${id}" onclick="selAvaOpt('${key}','${id}')" title="${esc(label)}"><i style="background:linear-gradient(135deg,${c1},${c2 || c1})"></i><span>${esc(label)}</span></button>`;
        }
        return `<button type="button" class="ava-pill ${active ? "on" : ""}" data-k="${key}" data-v="${id}" onclick="selAvaOpt('${key}','${id}')">${esc(label)}</button>`;
      })
      .join("");

  modal(`
    <div class="ava-head">
      <div>
        <h2 style="margin:0">🐸 Botanical Frog Avatar Studio</h2>
        <span class="ava-sub">Inspired by real tree frogs &amp; dart frogs — 100% private student avatar</span>
      </div>
      <button type="button" class="ava-rand-btn" onclick="randAvatarCfg()">🎲 Randomize</button>
    </div>
    <div class="ava-studio">
      <div class="ava-stage">
        <div class="ava-portrait-card">
          <div id="ava-preview" class="ava-preview-box">${buildCustomAvatarSvg(AVA_DRAFT)}</div>
          <p class="ava-stage-note">Shown on your Profile, Passport &amp; Cute Resume PDF</p>
          <p class="ava-species-bio" id="ava-species-bio">${esc(curSp.bio)}</p>
        </div>
        <div class="ava-pond-flourish" aria-hidden="true">
          <svg viewBox="0 0 220 56" width="220" height="56">
            <ellipse cx="64" cy="40" rx="44" ry="11" fill="#3B7D34" opacity="0.85"/>
            <path d="M40 36q8-18 22-22q14 4 22 22z" fill="#F472B6" stroke="#173822" stroke-width="1.5"/>
            <path d="M50 36q6-20 12-24q6 4 12 24z" fill="#FCE7F3" stroke="#173822" stroke-width="1.2"/>
            <ellipse cx="144" cy="43" rx="26" ry="7" fill="#357230" opacity="0.78"/>
            <circle cx="176" cy="24" r="3" fill="#FDE68A" opacity="0.8"/>
            <circle cx="22" cy="18" r="2.2" fill="#FDE68A" opacity="0.75"/>
          </svg>
        </div>
      </div>
      <div class="ava-controls">
        <label><span class="ava-sec-leaf">🌱</span> Frog Species &amp; Morph</label>
        <div class="ava-grid">${renderSwatches("species", AVATAR_OPTS.species, "species")}</div>
        <label><span class="ava-sec-leaf">💧</span> Markings &amp; Pattern</label>
        <div class="ava-grid">${renderSwatches("pattern", AVATAR_OPTS.pattern, "pill")}</div>
        <label><span class="ava-sec-leaf">🌿</span> Pond Background</label>
        <div class="ava-grid">${renderSwatches("bg", AVATAR_OPTS.bg, "bg")}</div>
        <label><span class="ava-sec-leaf">👀</span> Expression</label>
        <div class="ava-grid">${renderSwatches("eyes", AVATAR_OPTS.eyes, "pill")}</div>
        <label><span class="ava-sec-leaf">👑</span> Headwear</label>
        <div class="ava-grid">${renderSwatches("hat", AVATAR_OPTS.hat, "pill")}</div>
        <label><span class="ava-sec-leaf">🎒</span> Outfit &amp; Prop</label>
        <div class="ava-grid">${renderSwatches("outfit", AVATAR_OPTS.outfit, "pill")}</div>
        <label><span class="ava-sec-leaf">🌸</span> Cheeks</label>
        <div class="ava-grid">${renderSwatches("cheeks", AVATAR_OPTS.cheeks, "pill")}</div>
      </div>
    </div>
    <div class="ava-footer">
      <label class="ava-sec-btn" style="margin:0;cursor:pointer">
        📷 Upload Real Photo Instead
        <input type="file" accept="image/jpeg,image/png,image/webp" style="display:none" onchange="uploadProfilePhoto(this,'${escJsAttr(ctx)}')">
      </label>
      <div class="ava-footer-actions">
        <button type="button" class="ava-sec-btn" onclick="${ctx === "profile" ? "profile()" : ctx === "resume" ? "printPassport()" : "closeM()"}">Cancel</button>
        <button type="button" class="btn sun" onclick="applyCustomAvatar('${escJsAttr(ctx)}')">🐸 Save Frog Avatar</button>
      </div>
    </div>
  `);
  $("#mod")?.classList.add("ava-modal");
}

function selAvaOpt(key, val) {
  if (!AVA_DRAFT) AVA_DRAFT = defaultAvatarCfg();
  AVA_DRAFT[key] = val;
  document.querySelectorAll(`[data-k="${key}"]`).forEach((b) => {
    b.classList.toggle("on", b.dataset.v === val);
  });
  const bio = $("#ava-species-bio");
  if (bio) bio.textContent = (FROG_SPECIES[AVA_DRAFT.species] || FROG_SPECIES.tree_frog).bio;
  const box = $("#ava-preview");
  if (box) box.innerHTML = buildCustomAvatarSvg(AVA_DRAFT);
}

function randAvatarCfg() {
  if (!AVA_DRAFT) AVA_DRAFT = defaultAvatarCfg();
  for (const [key, list] of Object.entries(AVATAR_OPTS)) {
    AVA_DRAFT[key] = list[Math.floor(Math.random() * list.length)][0];
    document.querySelectorAll(`[data-k="${key}"]`).forEach((b) => {
      b.classList.toggle("on", b.dataset.v === AVA_DRAFT[key]);
    });
  }
  const bio = $("#ava-species-bio");
  if (bio) bio.textContent = (FROG_SPECIES[AVA_DRAFT.species] || FROG_SPECIES.tree_frog).bio;
  const box = $("#ava-preview");
  if (box) box.innerHTML = buildCustomAvatarSvg(AVA_DRAFT);
}

async function applyCustomAvatar(ctx = "profile") {
  const btn = document.querySelector(".ava-footer .btn.sun");
  if (btn) { btn.disabled = true; btn.textContent = "Saving…"; }
  try {
    const cfg = AVA_DRAFT || defaultAvatarCfg();
    const dataUrl = await renderAvatarToPng(cfg);
    const cur = getPortfolio();
    savePortfolio({ ...cur, avatar: dataUrl, avatarCustom: cfg });
    toast("✔ Custom Frog Avatar saved!");
    if (ctx === "profile") profile();
    else if (ctx === "resume") printPassport();
    else {
      closeM();
      render();
    }
    chrome();
  } finally {
    if (btn && btn.isConnected) { btn.disabled = false; btn.textContent = "🐸 Save Frog Avatar"; }
  }
}

function shrinkAvatar(f) {
  return new Promise((res, rej) => {
    const img = new Image();
    const u = URL.createObjectURL(f);
    img.onload = () => {
      const size = 240;
      const side = Math.min(img.width, img.height);
      const sx = Math.max(0, Math.floor((img.width - side) / 2));
      const sy = Math.max(0, Math.floor((img.height - side) / 2));
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      c.getContext("2d").drawImage(img, sx, sy, side, side, 0, 0, size, size);
      URL.revokeObjectURL(u);
      const dataUrl = c.toDataURL("image/jpeg", 0.8);
      if (!dataUrl || dataUrl.length < 30) return rej(Error("Could not process photo."));
      res(dataUrl);
    };
    img.onerror = () => {
      URL.revokeObjectURL(u);
      rej(Error("Could not read image file."));
    };
    img.src = u;
  });
}

function photoUploadWidget(ctx = "profile") {
  const port = getPortfolio();
  const ava = safeAvatarUrl(port.avatar);
  return `<div class="profile-photo-box">
    <div class="profile-photo-thumb">
      ${ava ? `<img src="${esc(ava)}" alt="${esc(myName())}">` : `<span style="font-size:1.5rem">🐸</span>`}
    </div>
    <div style="flex:1;min-width:210px">
      <b style="display:block;font-size:0.92rem">${ava ? "Student Avatar / Resume Photo" : "Choose a Custom Frog Avatar or Real Photo"}</b>
      <span class="note" style="display:block;margin-bottom:8px">Optional under ${lawLink("10173", "RA 10173")}: customize a cute Knowunity-style frog avatar (100% private) or upload a real photo for your Resume PDF.</span>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <button type="button" class="btn sm sun" onclick="openAvatarStudio('${escJsAttr(ctx)}')">🎨 Customize Frog Avatar</button>
        <label class="btn sm alt" style="margin:0;cursor:pointer">
          ${ava ? "📷 Change Real Photo" : "📷 Upload Real Photo"}
          <input type="file" accept="image/jpeg,image/png,image/webp" style="display:none" onchange="uploadProfilePhoto(this,'${escJsAttr(ctx)}')">
        </label>
        ${ava ? `<button type="button" class="btn sm bad" onclick="removeProfilePhoto('${escJsAttr(ctx)}')">🗑️ Remove</button>` : ""}
      </div>
    </div>
  </div>`;
}

async function uploadProfilePhoto(input, ctx = "profile") {
  const file = input?.files?.[0];
  if (!file) return;
  if (!String(file.type || "").startsWith("image/") && !/\.(jpe?g|png|webp)$/i.test(file.name)) {
    return toast("Please choose a JPG, PNG, or WebP image.");
  }
  if (file.size > 6e6) return toast("Photo must be under 6 MB.");
  try {
    const dataUrl = await shrinkAvatar(file);
    const cur = getPortfolio();
    savePortfolio({ ...cur, avatar: dataUrl });
    toast("Resume & profile photo saved! 📸");
    if (ctx === "profile") profile();
    else if (ctx === "resume") printPassport();
    else render();
    chrome();
  } catch (er) {
    toast(er?.message || "Could not process photo.");
  }
}

function removeProfilePhoto(ctx = "profile") {
  const cur = getPortfolio();
  savePortfolio({ ...cur, avatar: "" });
  toast("Profile photo removed.");
  if (ctx === "profile") profile();
  else if (ctx === "resume") printPassport();
  else render();
  chrome();
}

function toggleResumeContact(show) {
  const el = $("#res-contact-line");
  if (el) el.style.display = show ? "flex" : "none";
}

function openThemeCustomizer() {
  const canSave = !!S.user;
  const isDarkNow = ls("theme", "light") === "dark";
  const saved = getSiteTheme() || {
    ...(SITE_THEME_PRESETS.find((x) => x.id === (isDarkNow ? "midnight" : "meadow")) || SITE_THEME_PRESETS[0]),
    presetId: isDarkNow ? "midnight" : "meadow",
    custom: false,
  };
  THEME_PREVIEW = { ...saved };

  const cur = THEME_PREVIEW;
  const { defaultThemes, customThemes } = getGroupedThemePresets();
  const colorFields = [
    ["bg", "Website Background", "Outer pond page backdrop"],
    ["card", "Card Surface", "Modals, listings & panels"],
    ["pale", "Soft Tint Surface", "Stat boxes & soft banners"],
    ["forest", "Primary Brand Accent", "Buttons, nav & headers"],
    ["sun", "Highlight Accent", "Primary CTA & badges"],
  ];
  const renderSwatch = (p) => `<button type="button" class="theme-swatch-card ${cur.presetId === p.id && !cur.custom ? "active" : ""}" data-preset="${p.id}" onclick="previewThemePreset('${p.id}')">
    <div class="theme-swatch-dots">
      <i style="background:${p.bg}"></i>
      <i style="background:${p.card}"></i>
      <i style="background:${p.pale}"></i>
      <i style="background:${p.forest}"></i>
      <i style="background:${p.sun}"></i>
    </div>
    <b>${esc(p.name)}</b>
    <small>${esc(p.tag)}</small>
  </button>`;

  modal(`<h2>🎨 Website Theme Studio <span class="chip v">100% Free</span></h2>
    <p class="note">${canSave ? "Switch between Giglet Default Light &amp; Dark or explore customized palettes and custom hex colors." : "Preview themes live right now! Sign in to save your customized theme across devices."}</p>
    <div class="theme-group-head">
      <h3>1. Default Themes (Light &amp; Dark)</h3>
      <span class="theme-group-sub">Standard Giglet modes</span>
    </div>
    <div class="theme-studio-grid">
      ${defaultThemes.map(renderSwatch).join("")}
    </div>
    <div class="theme-group-head">
      <h3>2. More · Customized Themes</h3>
      <span class="theme-group-sub">Curated palettes</span>
    </div>
    <div class="theme-studio-grid">
      ${customThemes.map(renderSwatch).join("")}
    </div>
    <div class="theme-group-head">
      <h3>3. Fine-Tune Custom Colors</h3>
      <span class="theme-group-sub">Auto-contrast protection</span>
    </div>
    <div class="theme-colors-list">
      ${colorFields.map(([k, lbl, hint]) => `<label class="theme-color-row">
        <div><b>${lbl}</b><span class="note" style="display:block;font-size:.76rem">${hint}</span></div>
        <div style="display:flex;align-items:center;gap:8px">
          <code id="tc-hex-${k}">${esc(cur[k] || "#FFFFFF")}</code>
          <input type="color" id="tc-inp-${k}" value="${esc(cur[k] || "#FFFFFF")}" oninput="updateThemeColorInput('${k}',this.value)">
        </div>
      </label>`).join("")}
    </div>
    <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
      ${canSave
        ? `<button type="button" class="btn sun" onclick="saveSiteThemeNow()">💾 Save Website Theme</button>`
        : `<button type="button" class="btn sun" onclick="closeM();go('login')">🔐 Sign in to Save Free Theme</button>`}
      <button type="button" class="btn alt" onclick="resetSiteThemeNow()">↺ Reset Default Light</button>
      <button type="button" class="btn alt" onclick="closeM()">Close</button>
    </p>`);
}

function syncThemeStudioInputs() {
  const cur = THEME_PREVIEW || SITE_THEME_PRESETS[0];
  ["bg", "card", "pale", "forest", "sun"].forEach((k) => {
    const inp = $(`#tc-inp-${k}`);
    const hex = $(`#tc-hex-${k}`);
    if (inp && cur[k]) inp.value = cur[k];
    if (hex && cur[k]) hex.textContent = cur[k];
  });
  document.querySelectorAll(".theme-swatch-card[data-preset]").forEach((el) => {
    el.classList.toggle("active", el.dataset.preset === cur.presetId && !cur.custom);
  });
}

function previewThemePreset(presetId) {
  const preset = SITE_THEME_PRESETS.find((x) => x.id === presetId) || SITE_THEME_PRESETS[0];
  THEME_PREVIEW = { presetId: preset.id, custom: false, bg: preset.bg, card: preset.card, pale: preset.pale, forest: preset.forest, sun: preset.sun };
  if (preset.id === "midnight") {
    ss("theme", "dark");
    applySiteTheme(null);
    document.documentElement.dataset.theme = "dark";
  } else {
    applySiteTheme(preset.id === "meadow" ? null : THEME_PREVIEW);
  }
  syncThemeStudioInputs();
}

function updateThemeColorInput(key, val) {
  if (!THEME_PREVIEW) THEME_PREVIEW = { ...SITE_THEME_PRESETS[0], presetId: "custom", custom: true };
  THEME_PREVIEW = { ...THEME_PREVIEW, custom: true, [key]: String(val || "").toUpperCase() };
  applySiteTheme(THEME_PREVIEW);
  syncThemeStudioInputs();
}

function saveSiteThemeNow() {
  if (!S.user) {
    toast("Log in first to save your custom website theme.");
    return;
  }
  if (THEME_PREVIEW?.presetId === "midnight" && !THEME_PREVIEW.custom) {
    ss("theme", "dark");
    saveSiteTheme({ presetId: "midnight", custom: false, bg: THEME_PREVIEW.bg, card: THEME_PREVIEW.card, pale: THEME_PREVIEW.pale, forest: THEME_PREVIEW.forest, sun: THEME_PREVIEW.sun });
    THEME_PREVIEW = null;
    applySiteTheme(null);
    document.documentElement.dataset.theme = "dark";
    closeM();
    toast("🌙 Saved Default Dark theme!");
    render();
    return;
  }
  const toSave = THEME_PREVIEW && (THEME_PREVIEW.presetId !== "meadow" || THEME_PREVIEW.custom) ? THEME_PREVIEW : null;
  if (!toSave) ss("theme", "light");
  else ss("theme", isThemeDark(toSave) ? "dark" : "light");
  saveSiteTheme(toSave);
  THEME_PREVIEW = null;
  applyTheme();
  closeM();
  confetti(35);
  toast(toSave ? "🎨 Customized website theme saved!" : "☀️ Saved Default Light theme!");
  render();
}

function resetSiteThemeNow() {
  THEME_PREVIEW = { ...SITE_THEME_PRESETS[0], presetId: "meadow", custom: false };
  ss("theme", "light");
  if (S.user) {
    saveSiteTheme(null);
  }
  applySiteTheme(null);
  syncThemeStudioInputs();
  toast("Reset to Default Light (Meadow Classic) theme.");
}

async function passPub(id) {
  chrome();
  $("#app").innerHTML = '<section class="card"><p>Loading Giglet Passport…</p></section>';
  const r = await sb.from("passport_public").select("*").eq("id", id).maybeSingle();
  const p = r.data;
  const isOwner = S.user?.id === id;
  const prv = isOwner ? getPrivacy() : { hideSchool: false, hideTown: false, hidePhoto: true };
  const certs = isOwner ? getCerts() : (Array.isArray(p?.certs) ? p.certs : []);
  const port = isOwner ? getPortfolio() : { bio: "", links: [], avatar: "" };
  const pubGame = isOwner ? getGameStats() : { best: p?.game_best || 0, coins: p?.game_coins || 0, xp: p?.game_xp || 0 };
  const metaParts = [prv.hideSchool ? "" : p?.school, prv.hideTown ? "" : p?.municipality].filter(Boolean).map(esc).join(" · ");
  const validLinks = (port.links || []).map(safeUrl).filter(Boolean);
  const pubAva = isOwner && !prv.hidePhoto ? safeAvatarUrl(port.avatar) : "";

  const pubInfo = p ? computePassportRank(p.done || 0, certs.length, pubGame) : null;
  const pubAcc = pubInfo?.rewards?.equippedHat || (p && p.done >= 1 ? "cap" : "");
  const validatedStamps = isOwner ? validatePassportStamps(S.apps, gg) : [];
  $("#app").innerHTML = p
    ? `<section>
        <div class="passport-hero">
          <div class="passport-top">
            <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
              ${pubAva ? `<div class="passport-ava-wrap"><img src="${esc(pubAva)}" alt="${esc(p.full_name)}" class="passport-ava-img"><span class="passport-ava-mini">${gigi(p.done >= 1 || pubInfo.rewards.unlocked.length ? "wink" : "happy", pubAcc, 34)}</span></div>` : gigi(p.done >= 1 || pubInfo.rewards.unlocked.length ? "wink" : "happy", pubAcc, 72)}
              <div>
                <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:4px">
                  <span class="passport-rank-pill">${pubInfo.rank}</span>
                  <span class="chip" style="margin:0;background:rgba(255,255,255,0.16);color:#FFF;border-color:rgba(255,255,255,0.3)">🛂 ${p.done} Verified Stamp${p.done === 1 ? "" : "s"}</span>
                  ${pubInfo.rewards.scamSpotterReady ? '<span class="chip" style="margin:0;background:#22C55E;color:#fff;border-color:#16A34A">🛡️ Scam-Spotter Ready</span>' : ""}
                  ${pubInfo.rewards.unlockedIds.includes("pond_star") ? '<span class="chip sun" style="margin:0">🌟 Pond Star</span>' : ""}
                </div>
                <h1 style="font-size:2.2rem;margin:0;color:#FFF">${esc(p.full_name)}</h1>
                ${metaParts ? `<p style="margin:2px 0 0;opacity:0.9">${metaParts}</p>` : ""}
              </div>
            </div>
          </div>
          ${port.bio ? `<p style="margin:10px 0 0;opacity:0.95">${esc(port.bio)}</p>` : ""}
          ${validLinks.length ? `<p style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">${validLinks.map((u, i) => `<a class="btn sm alt" href="${esc(u)}" target="_blank" rel="noopener noreferrer">🔗 Portfolio ${i + 1}</a>`).join("")}</p>` : ""}
        </div>
        <div class="card" style="margin-top:16px"><h3>🧰 Endorsed Skills</h3>${(p.skills || []).map((s) => `<span class="sk">${esc(s)}</span>`).join("") || "—"}</div>
        ${certs.length ? `<div class="card" style="margin-top:16px"><h3>🎓 Learning Micro-Certificates</h3><div style="display:flex;gap:8px;flex-wrap:wrap">${certs.map((cid) => { const c = COURSES.find((x) => x.id === cid); return c ? `<span class="cert-badge">${c.icon} ${esc(c.badge)}</span>` : ""; }).join("")}</div></div>` : ""}
        <div class="card" style="margin-top:16px">
          <h3>🛂 Verified Passport Stamps (${(p.stamps || []).length})</h3>
          <div class="stamp-grid">
            ${(p.stamps || [])
              .map(
                (s, idx) => {
                  const matchedApp = validatedStamps[idx]?.appId || Number(s.app_id) || 0;
                  return `<div class="stamp-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px">
                    <span class="stamp-seal">✔ Verified Stamp</span>
                    <span class="stamp-stars">${"⭐".repeat(Math.max(1, s.rating || 0))}</span>
                  </div>
                  <b style="font-size:1rem;display:block">${esc(s.title)}</b>
                  <div class="note" style="margin:3px 0 6px">${esc(s.employer)} · 📍 ${esc(s.town)}</div>
                  <div style="font-size:0.82rem;font-weight:800;color:var(--forest-deep)">${esc(s.date)} · ${s.hours} hrs</div>
                  ${s.feedback ? `<p class="note" style="margin:6px 0 0;font-style:italic">“${esc(s.feedback)}”</p>` : ""}
                  <div style="margin-top:8px"><button type="button" class="btn sm alt" onclick="reportPassportRecord(${matchedApp},'${escJsAttr(s.title || "")}')">🚩 Report Record Error</button></div>
                </div>`;
                }
              )
              .join("") || '<p class="note">No completed gigs yet.</p>'}
          </div>
        </div>
        <p class="note" style="margin-top:12px"><b>Verified by Giglet · Immutable Platform Record:</b> Work stamps come directly from completed employer records and cannot be edited or inflated by users.</p>
      </section>`
    : '<section class="card"><h2>Passport not found</h2><p>This link may be private or incorrect.</p></section>';
}

function printPassport() {
  const d = dn();
  const p = S.p || {};
  const certs = getCerts();
  const port = getPortfolio();
  const pStats = getGameStats();
  const pInfo = computePassportRank(d.length, certs.length, pStats);
  const trExp = explainTrustScore(S.stu[S.user?.id]);
  const ageInfoNow = classifyAccountAge(p);
  const validLinks = (port.links || []).map(safeUrl).filter(Boolean);
  const ava = safeAvatarUrl(port.avatar);
  const totalHrs = d.reduce((t, a) => t + (gg(a.gig_id) ? effHrs(gg(a.gig_id)) : 0), 0);
  const r3 = (a) => Math.round(((a.rating_quality || 0) + (a.rating_punctuality || 0) + (a.rating_attitude || 0)) / 3);
  const rated = d.filter((a) => r3(a) > 0);
  const avgStar = rated.length ? (rated.reduce((s, a) => s + r3(a), 0) / rated.length).toFixed(1) : null;
  const ageBadge = ageInfoNow.kind === "adult"
    ? "✔ Verified Adult (18+)"
    : ageInfoNow.kind === "minor"
      ? (isMinorConsentVerified(p, approvedConsentReq(), true) ? "🛡️ Parent-Verified Minor" : "🛡️ Minor (15–17)")
      : "🌱 South Cotabato Gigler";
  const email = S.user?.email || "";
  const phone = p.phone || "";
  const verifyLink = `${location.origin}/#passport-${S.user?.id || ""}`;
  const frogSvgFallback = buildCustomAvatarSvg(defaultAvatarCfg());

  modal(`
    <div class="resume-toolbar">
      <div>
        <h3 style="margin:0">🐸 Giglet Resume & Verified Passport PDF</h3>
        <span class="note">Clean & cute frog-themed A4/Letter resume. Customize your frog avatar or upload a real 2×2 photo before saving PDF.</span>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        ${(phone || email) ? `<label style="display:flex;gap:6px;align-items:center;margin:0;font-size:0.84rem;font-weight:700"><input type="checkbox" id="res-show-contact" onchange="toggleResumeContact(this.checked)"> Include phone/email</label>` : ""}
        <button type="button" class="btn sm alt" onclick="openAvatarStudio('resume')">🎨 Frog Avatar</button>
        <label class="btn sm alt" style="margin:0;cursor:pointer">
          ${ava ? "📷 Change Photo" : "📷 Upload Photo"}
          <input type="file" accept="image/jpeg,image/png,image/webp" style="display:none" onchange="uploadProfilePhoto(this,'resume')">
        </label>
        <button class="btn sm sun" onclick="window.print()">🖨️ Print / Save PDF</button>
        <button class="btn sm alt" onclick="closeM()">Close</button>
      </div>
    </div>

    <article class="resume-sheet">
      <div class="resume-pond-ribbon" aria-hidden="true"></div>
      <header class="resume-header">
        <div class="resume-photo-wrap">
          <div class="resume-photo">
            ${ava ? `<img src="${esc(ava)}" alt="${esc(p.full_name || "Student")}">` : frogSvgFallback}
          </div>
          <span class="resume-frog-badge" title="Giglet Verified">🐸</span>
        </div>
        <div class="resume-id">
          <div class="resume-kicker">🌱 ${esc(pInfo.rank)} · ${esc(ageBadge)}</div>
          <h1>${esc(p.full_name || myName())}</h1>
          <div class="resume-sub">${[p.school || "South Cotabato Student", p.municipality ? `${p.municipality}, South Cotabato` : "South Cotabato, PH"].filter(Boolean).map(esc).join(" · ")}</div>
          <div class="resume-contact" id="res-contact-line" style="display:none">
            ${phone ? `<span>📞 ${esc(phone)}</span>` : ""}
            ${email ? `<span>✉️ ${esc(email)}</span>` : ""}
          </div>
          ${validLinks.length ? `<div class="resume-links">${validLinks.map((u) => `<span>🔗 ${esc(u)}</span>`).join(" · ")}</div>` : ""}
        </div>
        <div class="resume-metrics">
          <div><b>${d.length}</b><span>Verified Gigs</span></div>
          <div><b>${totalHrs}</b><span>Hours</span></div>
          <div><b>${avgStar ? `${avgStar}★` : "—"}</b><span>Avg Rating</span></div>
          <div><b>${trExp.score != null ? `${trExp.score}` : "New"}</b><span>Trust Score</span></div>
        </div>
      </header>

      <section class="resume-sec resume-summary-box">
        <h2>🪷 Profile Summary</h2>
        <p>${esc(port.bio || `Dependable South Cotabato student (${p.school || "local scholar"}) building verified real-world work experience through Giglet one-day shifts with strong punctuality, teamwork, and enthusiasm.`)}</p>
      </section>

      <div class="resume-cols">
        <aside class="resume-aside">
          <section class="resume-sec">
            <h2>🧰 Core Skills</h2>
            ${(p.skills || []).length
              ? `<ul class="resume-skills">${p.skills.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`
              : `<p class="resume-muted">No skills listed yet — add skills in Menu → My profile.</p>`}
          </section>

          <section class="resume-sec">
            <h2>🎓 Certificates (${certs.length})</h2>
            ${certs.length
              ? `<ul class="resume-list">${certs.map((cid) => {
                  const c = COURSES.find((x) => x.id === cid);
                  return c ? `<li><b>✔ ${esc(c.badge)}</b><small>${esc(c.title)}</small></li>` : "";
                }).join("")}</ul>`
              : `<p class="resume-muted">Complete 3-minute Learning Corner quizzes to earn verified micro-certificates.</p>`}
          </section>

          <section class="resume-sec">
            <h2>🏫 Education & Badges</h2>
            <p style="margin:0;font-size:0.84rem"><b>${esc(p.school || "School not specified")}</b></p>
            <p class="resume-muted" style="margin:2px 0 6px">${esc(p.municipality || "South Cotabato")} · Trust ${trExp.score != null ? `${trExp.score}/100` : "Building"}</p>
            ${pInfo.rewards.scamSpotterReady ? `<span class="resume-mini-seal">🛡️ Scam-Spotter Ready</span>` : ""}
          </section>
        </aside>

        <div class="resume-main">
          <section class="resume-sec">
            <h2>🛂 Verified Gig Experience (${d.length})</h2>
            ${d.length
              ? d.map((a) => {
                  const g = gg(a.gig_id);
                  if (!g) return "";
                  const stars = r3(a);
                  return `<div class="resume-exp-item">
                    <div class="resume-exp-top">
                      <b>✔ ${esc(g.t)}</b>
                      <span>${fmt(g.d)} · ${effHrs(g)} hrs</span>
                    </div>
                    <div class="resume-exp-sub">${esc(en(g))} · 📍 ${esc(g.loc ? `${g.loc}, ${g.m}` : g.m)}${stars ? ` · ${"⭐".repeat(stars)}` : ""}</div>
                    ${a.feedback ? `<p class="resume-exp-quote">“${esc(a.feedback)}”</p>` : ""}
                  </div>`;
                }).join("")
              : `<p class="resume-muted">No completed verified shifts yet. Every finished gig is employer-signed and automatically stamped here.</p>`}
          </section>
        </div>
      </div>

      <footer class="resume-foot">
        <span style="display:inline-flex;align-items:center;gap:6px"><span style="font-size:1rem">🐸</span> <b>Giglet Verified Passport</b> · South Cotabato Student Work Record</span>
        <span>${S.p?.share_passport ? `Verify online: ${esc(verifyLink)}` : `Generated ${tdy()}`}</span>
      </footer>
    </article>
  `);
  document.body.classList.add("printing-resume");
  $("#mod")?.classList.add("resume-modal");
}

/* ---------- Calendar & Visual Widgets ---------- */
const ring = (p, l, t) => {
  const c = 2 * Math.PI * 32;
  const o = c * (1 - p / 100);
  return `<div class="ring" role="img" aria-label="${l}: ${p}%"><svg viewBox="0 0 80 80" width="92" height="92"><circle cx="40" cy="40" r="32" fill="none" stroke="var(--pale)" stroke-width="9"/><circle cx="40" cy="40" r="32" fill="none" stroke="var(--sun)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${o}" transform="rotate(-90 40 40)"/><text x="40" y="46" text-anchor="middle" font-size="16" font-weight="800" fill="currentColor">${t}</text></svg><div class="note" style="text-align:center;margin-top:-4px">${l}</div></div>`;
};
const spark = (v) => {
  const m = Math.max(...v, 1);
  const L = ["-5w", "-4w", "-3w", "-2w", "-1w", "Now"];
  return `<svg class="bars" viewBox="0 0 240 110" role="img" aria-label="Earnings for the last 6 weeks">${v.map((x, i) => {
    const h = Math.round((x / m) * 62);
    return `<rect x="${i * 40 + 8}" y="${78 - h}" width="26" height="${Math.max(h, 3)}" rx="6" style="fill:${i === 5 ? "var(--sun)" : "var(--sage)"};stroke:var(--bd);stroke-width:1.5"/><text x="${i * 40 + 21}" y="${70 - h}" text-anchor="middle" font-size="9" font-weight="800" fill="currentColor">${x ? "₱" + x : ""}</text><text x="${i * 40 + 21}" y="96" text-anchor="middle" font-size="9" fill="currentColor" opacity=".7">${L[i]}</text>`;
  }).join("")}</svg>`;
};
const hbars = (rows) => {
  const m = Math.max(...rows.map((r) => r[1]), 1);
  return rows.map((r) => `<div style="margin:6px 0"><div class="note">${esc(r[0])} · ${r[1]}</div><div class="bar"><i style="width:${Math.round((r[1] / m) * 100)}%"></i></div></div>`).join("");
};
const wkEarn = (d) => {
  const a = [0, 0, 0, 0, 0, 0];
  const now = Date.now();
  d.forEach((x) => {
    const g = gg(x.gig_id);
    if (!g) return;
    const k = Math.floor((now - new Date(g.d + "T00:00")) / 6048e5);
    if (k >= 0 && k < 6) a[5 - k] += appPay(x, g);
  });
  return a;
};

const lday = () => { const d = new Date(); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
function calNav(n) { CAL.m += n; if (CAL.m < 0) { CAL.m = 11; CAL.y--; } if (CAL.m > 11) { CAL.m = 0; CAL.y++; } CAL.sel = null; render(); }
function calToday() { const d = new Date(); CAL = { y: d.getFullYear(), m: d.getMonth(), sel: lday() }; render(); }
function calSel(d) { CAL.sel = CAL.sel === d ? null : d; render(); }

function togAvail(ds, st) {
  const av = getAvail();
  if (av[ds] === st) delete av[ds];
  else av[ds] = st;
  saveAvail(av);
  render();
}

function calGrid(ev, legend, allowAvail = false) {
  const { y, m } = CAL;
  const start = new Date(y, m, 1).getDay();
  const td = lday();
  const avail = allowAvail ? getAvail() : {};
  let cells = "";
  for (let i = 0; i < 42; i++) {
    const dt = new Date(y, m, i - start + 1);
    const ds = `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
    const out = dt.getMonth() !== m;
    const e = ev.filter((x) => x.d === ds);
    const avState = avail[ds];
    if (i >= 35 && i % 7 === 0 && out) break;
    cells += `<button class="cald ${out ? "out" : ""} ${ds === td ? "today" : ""} ${CAL.sel === ds ? "sel" : ""}" onclick="calSel('${ds}')"><b>${dt.getDate()}</b>${avState ? `<span class="ev ${avState === "busy" ? "done" : ""}">${avState === "free" ? "Available" : "Busy"}</span>` : ""}${e.slice(0, 2).map((x) => `<span class="ev ${x.cls}">${esc(x.tm ? t12(x.tm) + " " : "")}${esc(x.t)}</span>`).join("")}${e.length > 2 ? `<span class="note">+${e.length - 2} more</span>` : ""}<span class="dts">${e.map((x) => `<i class="dt ${x.cls}"></i>`).join("")}</span></button>`;
  }
  const sel = CAL.sel;
  const list = sel ? ev.filter((x) => x.d === sel) : ev.filter((x) => x.d >= td).sort((a, b) => (a.d > b.d ? 1 : -1)).slice(0, 6);
  const selAv = sel && allowAvail ? avail[sel] : null;
  return `<div class="card"><div class="calh"><h3>${MONTHS[m]} ${y}</h3><button class="btn sm alt" onclick="calNav(-1)" aria-label="Previous month">‹</button><button class="btn sm alt" onclick="calToday()">Today</button><button class="btn sm alt" onclick="calNav(1)" aria-label="Next month">›</button></div><div class="calg">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => `<div class="calw">${d}</div>`).join("")}${cells}</div><div class="legend">${legend}</div></div>
    <div class="card" style="margin-top:16px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <h3 style="margin:0">${sel ? "Schedule on " + fmt(sel) : "Coming up"}</h3>
        ${sel && allowAvail ? `<span><button class="btn sm ${selAv === "free" ? "sun" : "alt"}" onclick="togAvail('${sel}','free')">✔ Mark available</button> <button class="btn sm ${selAv === "busy" ? "bad" : "alt"}" onclick="togAvail('${sel}','busy')">Mark busy</button></span>` : ""}
      </div>
      ${list.map((x) => `<div class="row"><span><b>${fmt(x.d)}</b> ${esc(x.t)}<br><span class="note">${esc(x.sub || "")}</span></span><span><button class="btn sm alt" onclick="detail(${x.gid})">Open</button> <button class="btn sm sun" onclick="ics(${x.gid})">Add to phone</button></span></div>`).join("") || '<p class="note">Nothing scheduled. Tap any date above to mark yourself Available or Busy!</p>'}
    </div>`;
}

function calStudent() {
  const ev = S.apps.filter((a) => ["Pending", "Accepted", "Completed"].includes(a.status) && gg(a.gig_id)).map((a) => {
    const g = gg(a.gig_id);
    return { d: g.d, t: g.t, tm: g.stt, gid: g.id, cls: a.status === "Accepted" ? "" : a.status === "Pending" ? "pen" : "done", sub: `${a.status} · ${g.h} · ${g.m}` };
  });
  return calGrid(ev, '<span><i style="background:var(--sage)"></i>Accepted / Available</span><span><i style="background:#fff3c4;border:1px dashed #b8902a"></i>Pending</span><span><i style="background:#e3e3e3"></i>Completed / Busy</span>', true) + renderClassScheduleCard();
}

function calEmployer() {
  const ev = S.gigs.filter((g) => g.eid === S.user.id).map((g) => {
    const sum = summarizeGigStaffing(g, S.apps, gigTimeline(g));
    const full = sum.remainingPositions <= 0 || !!sum.timeline?.isFullyStaffed;
    return {
      d: g.d,
      t: g.t,
      tm: g.stt,
      gid: g.id,
      cls: full ? "" : "pen",
      sub: `${sum.acceptedCount}/${sum.positionsRequested} Giglers · ${g.h}`,
    };
  });
  return calGrid(ev, '<span><i style="background:var(--sage)"></i>Fully staffed</span><span><i style="background:#fff3c4;border:1px dashed #b8902a"></i>Needs Giglers</span>');
}

/* ---------- Admin Sub-views & Exports ---------- */
async function aiReview(id) {
  const g = gg(id);
  modal(`<h2>🤖 AI second opinion</h2><div id="ai"><p class="note">Checking…</p></div><p class="note">Automatic rules flagged: ${esc(g.rn || "")}</p><button class="btn alt" onclick="closeM()">Close</button>`);
  let t = "";
  try {
    const { data } = await sb.auth.getSession();
    const token = data?.session?.access_token;
    if (!token) {
      $("#ai").innerHTML = '<p class="note">Admin sign-in session required for AI review.</p>';
      return;
    }
    const r = await fetch(apiUrl("/api/review"), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-giglet": "1",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title: g.t, description: g.x, requirements: g.q, perks: g.p, rate: g.r, hours: effHrs(g), mode: g.mode }),
    });
    if (r.ok) t = (await r.json()).text;
  } catch {}
  $("#ai").innerHTML = t ? `<p>${esc(t)}</p>` : '<p class="note">AI review is not active right now. Use the automatic rule note below.</p>';
}
const gset = (g, s, n) => act(sb.rpc("admin_gig_review", { g, s, note: n }), s === "approved" ? "Gig approved" : "Gig rejected");

function setSafetyScanPreset(sample) {
  const ta = $("#ai-scan-txt");
  if (!ta) return;
  ta.value = sample;
  ta.focus();
}

async function runAdminSafetyScan(e) {
  e.preventDefault();
  const txt = ($("#ai-scan-txt")?.value || "").trim();
  const out = $("#ai-scan-out");
  if (!txt || !out) return;
  out.innerHTML = '<p class="note">🤖 Running AI + Rules Minor Safety analysis…</p>';
  const verdict = await runSafetyMonitorCheck(txt, { isMinor: true });
  const badgeCls = verdict.risk === "block" ? "minor" : verdict.risk === "caution" ? "warn" : "adult";
  const label = verdict.risk === "block" ? "🚫 BLOCKED" : verdict.risk === "caution" ? "⚠️ CAUTION" : "✔ SAFE";
  out.innerHTML = `<div class="ai-scan-result">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <span class="age-status-chip ${badgeCls}">${label}</span>
      <span class="note">Engine: <b>${esc(verdict.monitoredBy || "rules")}</b>${verdict.categories?.length ? ` · Categories: ${esc(verdict.categories.join(", "))}` : ""}</span>
    </div>
    <p style="margin:8px 0 0">${esc(verdict.reason || "No minor safety violations detected.")}</p>
  </div>`;
}

function admMinorsProtection() {
  const stus = S.profs.filter((p) => p.role === "student");
  const minors = stus.filter((s) => {
    const a = ageOf(s.birthdate);
    return a != null && a >= 15 && a < 18;
  });
  const under15 = stus.filter((s) => {
    const a = ageOf(s.birthdate);
    return a != null && a < 15;
  });
  const unverifiedDob = stus.filter((s) => !s.birthdate);
  const consentByStu = (uid) => (S.crs || []).find((c) => c.student_id === uid && c.status === "approved" && hasAllConsentDocs(c)) || (S.crs || []).find((c) => c.student_id === uid && !c.revoked);
  const verifiedMinors = minors.filter((s) => {
    const c = consentByStu(s.id);
    return isMinorConsentVerified(s, c, true);
  });
  const missingDocMinors = minors.filter((s) => !verifiedMinors.some((v) => v.id === s.id));
  const alerts = S.safetyAlerts || [];
  const openAlerts = alerts.filter((x) => x.status === "Open");
  const nameOf = (id) => S.profs.find((p) => p.id === id)?.full_name || "Account";

  return `<div class="card" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
      ${gigi(openAlerts.length ? "wow" : "happy", "shield", 76)}
      <div style="flex:1;min-width:220px">
        <h3 style="margin:0">🛡️ Minors Protection Command Center (Under 18)</h3>
        <p class="note" style="margin:4px 0 0">Enforces ${lawLink("9231", "RA 9231")} &amp; ${lawLink("11930", "RA 11930")}: strict 15–17 age gating, verified 3-doc guardian consent, 6:00 AM – 8:00 PM curfew, max 8h/day, and live AI + Rules safety screening.</p>
      </div>
    </div>

    <div class="g4" style="margin-top:16px">
      <div class="card stat">Minors (15–17)<b>${minors.length}</b><span class="note">${under15.length} under-15 blocked</span></div>
      <div class="card stat">3/3 Docs Verified<b>${verifiedMinors.length}</b><span class="note">Consent + ID/Photo/Sig</span></div>
      <div class="card stat ${missingDocMinors.length ? "warn" : ""}">Missing / Pending<b>${missingDocMinors.length}</b><span class="note">${unverifiedDob.length} missing DOB</span></div>
      <div class="card stat ${openAlerts.length ? "warn" : ""}">Open AI Alerts<b>${openAlerts.length}</b><span class="note">${alerts.length} total logged</span></div>
    </div>

    <div class="card" style="margin-top:16px">
      <h3>🤖 Live AI Minor Safety Scanner</h3>
      <p class="note">Test any gig post or employer-to-minor message against Giglet's Workers AI + rules minor protection engine.</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
        <button type="button" class="btn sm alt" onclick="setSafetyScanPreset('Looking for 2 students to help pack school supplies at Koronadal Mall, 9:00 AM to 4:00 PM, ₱80/hr.')">Test Safe Daytime</button>
        <button type="button" class="btn sm alt" onclick="setSafetyScanPreset('Please send ₱250 GCash registration fee first before we schedule your gig.')">Test Fee Scam</button>
        <button type="button" class="btn sm alt" onclick="setSafetyScanPreset('Overnight graveyard shift 11 PM to 5 AM tending bar and serving liquor.')">Test Curfew / Hazard</button>
        <button type="button" class="btn sm alt" onclick="setSafetyScanPreset('DM me on Telegram or send selfie to 09171234567 and keep it secret.')">Test Grooming / Off-Platform</button>
      </div>
      <form onsubmit="runAdminSafetyScan(event)">
        <textarea id="ai-scan-txt" rows="3" placeholder="Paste message or gig text to scan for minor safety risks…" required></textarea>
        <p style="margin:8px 0 0"><button class="btn sm sun">🤖 Run Safety Scan</button></p>
      </form>
      <div id="ai-scan-out"></div>
    </div>

    <div class="card" style="margin-top:16px">
      <h3>🚨 AI &amp; Rule Safety Alerts (${openAlerts.length} Open)</h3>
      ${
        alerts.length
          ? alerts
              .slice(0, 25)
              .map(
                (a) => {
                  const sev = a.severity || a.risk_level || "alert";
                  const knd = a.kind || a.category || "safety_alert";
                  const det = a.detail || a.reason || "";
                  const actor = a.actor_id || a.sender_id || "";
                  return `<div class="row">
                    <div>
                      <span class="age-status-chip ${sev === "block" || sev === "critical" ? "minor" : "warn"}">${esc(sev.toUpperCase())}</span>
                      <b>${esc(knd)}</b>
                      <div class="note">Minor: <b>${esc(nameOf(a.student_id))}</b> · Actor: <b>${esc(nameOf(actor))}</b>${a.gig_id ? ` · Gig #${a.gig_id}` : ""}</div>
                      ${a.excerpt ? `<div class="note" style="font-style:italic">“${esc(a.excerpt)}”</div>` : ""}
                      <div class="note">${esc(det)}</div>
                    </div>
                    <span style="display:flex;gap:6px;flex-wrap:wrap">
                      <span class="chip">${esc(a.status || "Open")}</span>
                      ${
                        a.status === "Open"
                          ? `<button type="button" class="btn sm" onclick="rpc('admin_resolve_safety_alert',{p_id:${a.id},p_status:'Resolved'})">Resolve</button>
                             <button type="button" class="btn sm alt" onclick="rpc('admin_resolve_safety_alert',{p_id:${a.id},p_status:'Dismissed'})">Dismiss</button>
                             ${actor ? `<button type="button" class="btn sm bad" onclick="rpc('admin_suspend',{u:'${actor}',s:true})">Suspend Sender</button>` : ""}`
                          : ""
                      }
                    </span>
                  </div>`;
                }
              )
              .join("")
          : '<p class="note">🎉 No minor safety alerts logged yet.</p>'
      }
    </div>

    <div class="card" style="margin-top:16px">
      <h3>👧👦 Verified &amp; Pending Minor Accounts (Ages 15–17 · ${minors.length})</h3>
      ${
        minors.length
          ? minors
              .map((s) => {
                const a = ageOf(s.birthdate);
                const c = consentByStu(s.id);
                const fullOk = isMinorConsentVerified(s, c, true);
                const docMismatch = s.consent_status === "verified" && !fullOk;
                return `<div class="row">
                  <div>
                    <span class="age-status-chip minor">🛡️ Minor (${a})</span>
                    <b>${esc(s.full_name || "Gigler")}</b> · ${esc(s.municipality || "South Cotabato")}
                    <div class="note">DOB: ${esc(s.birthdate || "—")} · ${c ? `${c.id_path ? "✔ ID" : "✖ ID"} · ${c.photo_path ? "✔ Pic" : "✖ Pic"} · ${c.signature_path ? "✔ Sig" : "✖ Sig"}` : "No consent docs uploaded"}</div>
                  </div>
                  <span style="display:flex;gap:6px;flex-wrap:wrap">
                    <span class="chip ${fullOk ? "v" : "sun"}">${fullOk ? "✔ Verified" : docMismatch ? "⚠ Missing Docs" : esc(s.consent_status || "none")}</span>
                    ${c?.id ? `<button type="button" class="btn sm alt" onclick="viewDocs(${c.id})">View Docs</button>` : ""}
                    ${c && !c.revoked && hasAllConsentDocs(c) && !fullOk ? `<button type="button" class="btn sm sun" onclick="rpc('admin_consent_ok',{i:${c.id}})">Approve</button>` : ""}
                    ${fullOk || docMismatch ? `<button type="button" class="btn sm bad" onclick="admRevoke('${s.id}')">Revoke</button>` : ""}
                  </span>
                </div>`;
              })
              .join("")
          : '<p class="note">No minor accounts (ages 15–17) registered yet.</p>'
      }
    </div>

    ${
      unverifiedDob.length || under15.length
        ? `<div class="card" style="margin-top:16px">
            <h3>⚠️ Age Unverified (${unverifiedDob.length}) &amp; 🚫 Under-15 Blocked (${under15.length})</h3>
            ${unverifiedDob.map((s) => `<div class="row"><span><span class="age-status-chip warn">⚠ No DOB</span> <b>${esc(s.full_name || "Gigler")}</b> · ${esc(s.municipality || "")}</span><span class="note">Blocked from applying until age is verified</span></div>`).join("")}
            ${under15.map((s) => `<div class="row"><span><span class="age-status-chip minor">🚫 Age ${ageOf(s.birthdate)}</span> <b>${esc(s.full_name || "Student")}</b></span><button type="button" class="btn sm bad" onclick="rpc('admin_suspend',{u:'${s.id}',s:${!s.suspended}})">${s.suspended ? "Restore" : "Suspend"}</button></div>`).join("")}
          </div>`
        : ""
    }`;
}

function admQueue() {
  const fg = S.gigs.filter((g) => g.rs === "flagged");
  const pe = S.profs.filter((p) => p.role === "employer" && !p.verified && p.verification_path && !p.suspended);
  const ps = S.profs.filter((p) => p.role === "student" && !p.verified && p.verification_path && !p.suspended);
  const au = S.profs.filter((p) => p.role === "employer" && p.verified && (p.verify_level === "auto" || !p.verification_path));
  const am = S.profs.filter((p) => p.role === "student" && ageOf(p.birthdate) != null && ageOf(p.birthdate) < 18 && p.consent_status === "verified" && !(S.crs || []).some((c) => c.student_id === p.id && c.status === "approved" && hasAllConsentDocs(c)));
  const cs = (S.crs || []).filter((c) => ["submitted", "approved"].includes(c.status) && !c.reviewed && !c.revoked);
  const sa = (S.safetyAlerts || []).filter((x) => x.status === "Open");
  const rp = S.reps.filter((r) => r.status === "Open");
  const sn = S.profs.filter((p) => p.role === "student" && !p.suspended && (S.stu[p.id]?.no_shows || 0) >= 2);
  const tot = fg.length + pe.length + ps.length + au.length + am.length + cs.length + sa.length + rp.length + sn.length;
  const sec = (t, n, body) => (n ? `<div class="card" style="margin-bottom:16px"><h3>${t} <span class="cnt">${n}</span></h3>${body}</div>` : "");
  return `<div class="card" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">${gigi(tot ? "wow" : "happy", "shield", 74)}<div style="flex:1;min-width:200px"><h3>Review queue</h3><p class="note">${tot ? `${tot} item(s) need review.` : "🎉 All clear! Nothing needs moderation right now."}</p></div><span class="chip ${AUTOV ? "v" : ""}">Auto-verify employers: ${AUTOV ? "On" : "Off"}</span> <button class="btn sm alt" onclick="rpc('admin_set_config',{k:'auto_verify',v:'${AUTOV ? "off" : "on"}'});AUTOV=!AUTOV">Turn ${AUTOV ? "off" : "on"}</button></div><div style="margin-top:16px"></div>
    ${sec("🛡️ AI Minor Safety Alerts", sa.length, sa.map((a) => `<div class="row"><div><span class="chip sun">${esc((a.severity || a.risk_level || "alert").toUpperCase())}</span> <b>${esc(a.kind || a.category || "safety_alert")}</b><br><span class="note">${esc(a.detail || a.reason || a.excerpt || "")}</span></div><span><button class="btn sm" onclick="rpc('admin_resolve_safety_alert',{p_id:${a.id},p_status:'Resolved'})">Resolve</button> <button class="btn sm alt" onclick="TB.a='mprot';render()">Open Minors Hub</button></span></div>`).join(""))}
    ${sec("🚩 Flagged gigs", fg.length, fg.map((g) => `<div class="row"><div><b>${esc(g.t)}</b> · ${esc(en(g))}<br><span class="note">Why: ${esc(g.rn || "flagged")}</span></div><div><button class="btn sm" onclick="gset(${g.id},'approved',null)">Approve</button> <button class="btn sm bad" onclick="admReject(${g.id})">Reject</button> <button class="btn sm alt" onclick="aiReview(${g.id})">🤖 AI opinion</button></div></div>`).join(""))}
    ${sec("🪪 Students awaiting Age / School ID verification", ps.length, ps.map((p) => `<div class="row"><span><b>${esc(p.full_name || "Gigler")}</b> · Age ${ageOf(p.birthdate) ?? "—"} · ${esc(p.school || p.municipality || "")}</span><span><button class="btn sm alt" onclick="viewC('${escJsAttr(p.verification_path)}')">View ID Doc</button> <button class="btn sm sun" onclick="rpc('admin_verify',{u:'${p.id}',v:true})">✔ Verify Age/ID</button> <button class="btn sm bad" onclick="rpc('admin_suspend',{u:'${p.id}',s:true})">Suspend Fake</button></span></div>`).join(""))}
    ${sec("🏢 Employers awaiting verification", pe.length, pe.map((p) => `<div class="row"><span><b>${esc(p.business_name || p.full_name)}</b> · ${esc(p.municipality || "")}</span><span><button class="btn sm alt" onclick="viewC('${escJsAttr(p.verification_path)}')">View doc</button> <button class="btn sm sun" onclick="rpc('admin_verify',{u:'${p.id}',v:true})">Approve</button> <button class="btn sm alt" onclick="requestBizReupload('${escJsAttr(p.id)}','${escJsAttr(p.business_name || p.full_name)}')">Request Re-upload</button> <button class="btn sm bad" onclick="rpc('admin_suspend',{u:'${p.id}',s:true})">Suspend</button></span></div>`).join(""))}
    ${sec("🏢 Employers to spot-check (no doc / auto-verified)", au.length, au.map((p) => `<div class="row"><span><b>${esc(p.business_name || p.full_name)}</b> · ${esc(p.municipality || "")}</span><span>${p.verification_path ? `<button class="btn sm alt" onclick="viewC('${escJsAttr(p.verification_path)}')">View doc</button> ` : '<span class="chip sun">No doc uploaded</span> '}<button class="btn sm" onclick="rpc('admin_verify',{u:'${p.id}',v:true})">Keep</button> <button class="btn sm bad" onclick="rpc('admin_verify',{u:'${p.id}',v:false})">Revoke</button></span></div>`).join(""))}
    ${sec("🚨 Minor consents missing docs", am.length, am.map((p) => `<div class="row"><span><b>${esc(p.full_name || "Gigler")}</b> · age ${ageOf(p.birthdate)}<br><span class="note">Marked verified without complete 3 guardian documents</span></span><span><button class="btn sm bad" onclick="admRevoke('${p.id}')">Revoke consent</button></span></div>`).join(""))}
    ${sec("👪 Parental consents", cs.length, cs.map((c) => { const p = S.profs.find((x) => x.id === c.student_id) || {}; const okDocs = hasAllConsentDocs(c); return `<div class="row"><span><b>${esc(p.full_name || "Gigler")}</b> · guardian ${esc(c.guardian_name || "—")}<br><span class="note">${c.id_path ? "✔ ID" : "✖ ID"} · ${c.photo_path ? "✔ Picture" : "✖ Picture"} · ${c.signature_path ? "✔ Signature" : "✖ Signature"}</span></span><span><button class="btn sm alt" onclick="viewDocs(${c.id})">View docs</button> ${okDocs ? `<button class="btn sm sun" onclick="rpc('admin_consent_ok',{i:${c.id}})">Approve</button> ` : '<span class="chip sun">Incomplete docs</span> '}<button class="btn sm bad" onclick="admRevoke('${c.student_id}')">Revoke</button></span></div>`; }).join(""))}
    ${sec("📣 Open reports", rp.length, rp.map((r) => `<div class="row"><span>🚩 <b>${esc(gg(r.gig_id)?.t || "Removed gig")}</b>: ${esc(r.reason)}</span><span><button class="btn sm" onclick="act(sb.from('reports').update({status:'Resolved'}).eq('id',${r.id}))">Resolve</button></span></div>`).join(""))}
    ${sec("⚠ Repeated no-shows", sn.length, sn.map((p) => `<div class="row"><span><b>${esc(p.full_name)}</b> · ${S.stu[p.id].no_shows} no-shows</span><button class="btn sm bad" onclick="rpc('admin_suspend',{u:'${p.id}',s:true})">Suspend</button></div>`).join(""))}`;
}

function admExport() {
  const k = ls("expkey", "");
  const apiBase = apiOrigin() || location.origin;
  const f = (x) => `=IMPORTDATA("${apiBase}/api/export?kind=${x}&key=${k || "YOUR_KEY"}")`;
  return `<div class="card"><h3>📊 Google Sheets (live link)</h3><label>Export key</label><input value="${esc(k)}" placeholder="Export key from Supabase" onchange="ss('expkey',this.value.trim());render()"><p style="margin-top:10px"><a class="btn sm sun" target="_blank" rel="noopener" href="https://sheets.new">Open Google Sheet</a></p>${["gigs", "applications", "fees", "users"].map((x) => `<div class="row"><span><b>${x}</b><br><code style="font-size:.75rem;word-break:break-all">${esc(f(x))}</code></span><button class="btn sm" data-f="${esc(f(x))}" onclick="navigator.clipboard?.writeText(this.dataset.f);toast('Copied')">Copy</button></div>`).join("")}</div>
    <div class="card" style="margin-top:16px">
      <h3>📧 Formal Giglet Email Branding &amp; Customizer Studio</h3>
      <p class="note">Fix generic Supabase Auth emails so users receive formal emails from <b>${esc(getEmailBranding().senderName)}</b> with your Gigi logo, custom colors, signature, and copy-ready HTML templates + live Brevo SMTP test.</p>
      <p style="margin:10px 0 0"><button type="button" class="btn sm sun" onclick="openEmailTemplatesModal()">🎨 Open Email Branding &amp; Customizer Studio</button></p>
    </div>
    <div class="card" style="margin-top:16px"><h3>☁️ Cloudflare Workers AI &amp; API Host</h3><p class="note">When Giglet is opened on Firebase Hosting (<code>gigletph.web.app</code>), AI &amp; Payment API calls route to your Cloudflare Pages worker. Make sure <code>giglet-2.pages.dev</code> is deployed with the latest <code>functions/</code> folder so CORS + Workers AI respond live.</p><label>API Backend Origin</label><input value="${esc(apiOrigin() || location.origin)}" placeholder="${esc(DEFAULT_CF_API_ORIGIN)}" onchange="const v=this.value.trim().replace(/\\/+\$/,'');if(!v||isAllowedApiOrigin(v)){ss('api_base',v);AIST=null;AIST_AT=0;HAS_PAYMONGO=null;toast('API host updated!');render();}else{toast('Use an official Giglet HTTPS API origin.');this.value=apiOrigin()||location.origin;}"><p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="btn sm sun" onclick="testCloudflareConnection()">🔍 Test AI &amp; Gateway Connection</button><button type="button" class="btn sm alt" onclick="ss('api_base','');AIST=null;AIST_AT=0;HAS_PAYMONGO=null;toast('Reset to default Cloudflare worker');render()">Reset Default</button></p><div id="cf-test-out"></div></div>
    <div class="card" style="margin-top:16px"><h3>⬇ Downloads</h3><button class="btn sm sun" onclick="docReport()">⬇ Word Report (.doc)</button> <button class="btn sm alt" onclick="expApps()">Applications CSV</button></div>`;
}
async function testCloudflareConnection() {
  const out = $("#cf-test-out");
  if (out) out.innerHTML = '<p class="note">Testing Gigi AI &amp; Payment Gateway endpoint…</p>';
  const aiOk = await checkGigiAI(true);
  HAS_PAYMONGO = null;
  const pmOk = await checkPayMongoStatus();
  if (out) {
    out.innerHTML = `<div class="card" style="box-shadow:none;background:var(--pale);margin-top:10px;padding:10px">
      <div>🤖 <b>Gigi Workers AI:</b> ${aiOk ? "🟢 Connected (AI On)" : "🟠 Blocked or offline — deploy the latest <code>functions/</code> folder to Cloudflare Pages (<code>giglet-2.pages.dev</code>) for CORS + AI binding."}</div>
      <div style="margin-top:4px">💳 <b>Payment Gateway:</b> ${pmOk ? "🟢 PayMongo Online + QR Ph Ready" : "🟡 Built-In QR Ph / e-Wallet Gateway Active"}</div>
    </div>`;
  }
}
function admMsgs() {
  return `<div class="card"><h3>📬 Messages, Disputes, Appeals &amp; Fee Notices</h3>${(S.fbs || []).map((m) => {
    const fs = parseFeeSettlementNote(m);
    const msgStr = String(m.message || "");
    const tagMatch = msgStr.match(/^\[(WAGE_DISPUTE|REVIEW_DISPUTE|PASSPORT_ERROR|AI_REPORT|SUSPENSION_APPEAL|DELETE_ACCOUNT|ATTENDANCE_OVERRIDE)\]/);
    const tagLabels = {
      WAGE_DISPUTE: "⚖️ Wage Dispute",
      REVIEW_DISPUTE: "⚖️ Review Dispute",
      PASSPORT_ERROR: "🛂 Passport Error",
      AI_REPORT: "🤖 AI Report",
      SUSPENSION_APPEAL: "🛡️ Suspension Appeal",
      DELETE_ACCOUNT: "🗑️ Deletion Request",
      ATTENDANCE_OVERRIDE: "📲 Attendance Override",
    };
    const bodyHtml = fs
      ? `<span class="chip sun">💳 Fee Settlement</span> <b>₱${fs.amount}</b> (${fs.gigsCount} gig(s)) via <b>${esc(fs.channel)}</b> · Ref <code>${esc(fs.ref)}</code>${fs.note ? ` · ${esc(fs.note)}` : ""}`
      : tagMatch
        ? `<span class="chip sun">${tagLabels[tagMatch[1]] || esc(tagMatch[1])}</span> ${esc(msgStr.replace(tagMatch[0], "").trim())}`
        : esc(msgStr);
    const actionBtn =
      fs && m.status === "New"
        ? `<button class="btn sm sun" onclick="TB.a='v';render()">Review in Revenue →</button>`
        : m.status === "New"
          ? `<button class="btn sm" onclick="act(sb.from('feedback').update({status:'Done'}).eq('id',${m.id}))">Mark done</button>`
          : "";
    return `<div class="row"><div><b>${esc(m.topic)}</b> · ${esc(m.name)} · <a href="mailto:${esc(m.email)}">${esc(m.email)}</a><br><span class="note">${new Date(m.created_at).toLocaleString("en-PH")}</span><br>${bodyHtml}</div><span style="display:flex;gap:6px;flex-wrap:wrap"><span class="st">${esc(m.status)}</span> ${actionBtn}</span></div>`;
  }).join("") || '<p class="note">No messages yet.</p>'}</div>`;
}
function admAnn() {
  return `<div class="card"><h3>📢 Announcement banner</h3><form onsubmit="postAnn(event)"><input name="body" maxlength="200" placeholder="e.g. Fiesta gigs are open this week!" required><p><button class="btn sun">Publish banner</button></p></form>${(S.anns || []).map((a) => `<div class="row"><span>${a.active ? "🟢" : "⚪"} ${esc(a.body)}</span><span><button class="btn sm alt" onclick="act(sb.from('announcements').update({active:${!a.active}}).eq('id',${a.id}))">${a.active ? "Hide" : "Show"}</button> <button class="btn sm bad" onclick="act(sb.from('announcements').delete().eq('id',${a.id}))">Delete</button></span></div>`).join("")}</div>
  <div class="card" style="margin-top:16px"><h3>🛠️ Maintenance &amp; System Status Banner</h3><p class="note">Show an amber scheduled-maintenance notice across all pages for users.</p><form onsubmit="adminSaveMaintBanner(event)"><input name="banner" value="${esc(S.maintBanner || "")}" maxlength="180" placeholder="e.g. Scheduled database backup Sunday 2:00 AM–2:15 AM PHT"><p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn sun">Save Maintenance Banner</button>${S.maintBanner ? `<button type="button" class="btn alt" onclick="rpc('admin_set_config',{k:'maintenance_banner',v:'off'})">Clear Banner</button>` : ""}</p></form></div>`;
}
async function postAnn(e) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  await act(sb.from("announcements").insert({ body: f.body }), "Banner published");
}
async function sendFB(e) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  if (f.website) return;
  const b = e.target.querySelector("button.sun");
  if (b) b.disabled = true;
  try {
    const r = await sb.from("feedback").insert({ name: f.name, email: f.email, topic: f.topic, message: sanitizePublicContactMessage(f.message) });
    if (r.error) return toast("Could not send. " + r.error.message);
    if (S.user) {
      fireTransactionalEmail({ kind: "support_ack", topic: f.topic });
    }
    e.target.reset();
    toast("Message sent. Salamat! 🐸");
    confetti(30);
  } finally {
    if (b) b.disabled = false;
  }
}
function faqF(v) {
  const q = v.toLowerCase();
  document.querySelectorAll("#app details").forEach((d) => { d.style.display = d.textContent.toLowerCase().includes(q) ? "" : "none"; });
}

function csv(name, rows) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(q).join(",")).join("\n")], { type: "text/csv" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function expEarnings() {
  const d = dn();
  csv("giglet-earnings.csv", [["Date", "Gig", "Employer", "Hours", "Amount", "Payment status", "Method", "Reference"], ...d.map((a) => { const g = gg(a.gig_id); return g ? [g.d, g.t, en(g), computeApplicationHours(a, g), appPay(a, g), pst(a), a.pay_method || "", a.pay_ref || ""] : []; })]);
}
function expFees() {
  const myGigs = S.gigs.filter((g) => g.eid === S.user?.id);
  const pendingIds = getFeeSettlements().flatMap((x) => (Array.isArray(x.appIds) ? x.appIds : []));
  const inv = computeInvoiceBillingSummary(S.apps, myGigs, S.user?.id, FEE, { todayIso: tdy(), pendingSettlementAppIds: pendingIds });
  csv("giglet-fee-statement.csv", [["Transaction ID", "Date", "Gig", "Gigler", "Fee (PHP)", "Status"], ...inv.lineItems.map((li) => [li.txnId, li.workDate, li.gigTitle, S.stu[li.studentId]?.full_name || "Gigler", li.feePhp, li.billingStatus])]);
}
function expAdminRevenue() {
  const emps = S.profs.filter((p) => p.role === "employer");
  const rev = computeAdminRevenueSummary(S.apps, S.gigs, emps, FEE);
  csv("giglet-admin-revenue.csv", [
    ["Source / Employer", "Municipality", "Completed Gigs", "Gig Pay GMV (PHP)", "Revenue Paid (PHP)", "Fees Pending (PHP)"],
    ...rev.perEmployer.map((r) => [r.name, r.municipality, r.completedCount, r.gmv, r.feesPaid, r.feesPending]),
    ["TOTAL COLLECTED", "South Cotabato", rev.completedCount, rev.totalGmv, rev.collectedFees, rev.pendingFees],
  ]);
}
function expApps() {
  const nm = Object.fromEntries(S.profs.map((p) => [p.id, p.full_name]));
  csv("giglet-applications.csv", [["App ID", "Gig", "Gigler", "Status", "Pay status", "Pay method", "Fee paid"], ...S.apps.map((a) => [a.id, gg(a.gig_id)?.t, nm[a.student_id], a.status, a.pay_status, a.pay_method, a.fee_paid ? "yes" : "no"])]);
}
function docReport() {
  const cd = S.apps.filter((a) => a.status === "Completed");
  const due = cd.filter((a) => !a.fee_paid).length;
  const tr = (a) => `<tr>${a.map((c) => `<td style="border:1px solid #999;padding:4px">${esc(c)}</td>`).join("")}</tr>`;
  const h = `<html><head><meta charset="utf-8"><title>Giglet report</title></head><body style="font-family:Arial"><h1>Giglet Summary Report</h1><p>Generated ${new Date().toLocaleString("en-PH")}</p><table>${[["Gigs posted", S.gigs.length], ["Completed gigs", cd.length], ["Fees collected (₱)", (cd.length - due) * FEE], ["Fees pending (₱)", due * FEE]].map(tr).join("")}</table></body></html>`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + h], { type: "application/msword" }));
  a.download = "giglet-report.doc";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function ics(id) {
  const g = gg(id);
  if (!g) return;
  const escIcs = (v) => String(v || "").replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
  const n = new Date(+g.d.slice(0, 4), +g.d.slice(5, 7) - 1, +g.d.slice(8, 10) + 1);
  const e = n.getFullYear() + pad2(n.getMonth() + 1) + pad2(n.getDate());
  const where = g.mode === "online" ? "Online (Remote)" : `${g.loc ? g.loc + ", " : ""}${g.m}, South Cotabato`;
  const t = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Giglet//EN",
    "BEGIN:VEVENT",
    "UID:g" + id + "@giglet",
    "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z",
    "DTSTART;VALUE=DATE:" + g.d.replace(/-/g, ""),
    "DTEND;VALUE=DATE:" + e,
    "SUMMARY:" + escIcs("Giglet: " + g.t),
    "DESCRIPTION:" + escIcs((g.h || "") + " with " + en(g)),
    "LOCATION:" + escIcs(where),
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([t], { type: "text/calendar" }));
  a.download = "giglet-" + id + ".ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------- Core Render & Boot (Fixes Refresh Logout + Inbox Blank Bug!) ---------- */
function svPrefs(e) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  savePrefs(f);
  toast("Smart Gig Match preferences saved!");
  render();
}

function svPort(e) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const cur = getPortfolio();
  savePortfolio({ ...cur, bio: (f.bio || "").trim(), links: [f.l1 || "", f.l2 || ""].filter(Boolean) });
  toast("Portfolio saved to your Giglet Passport!");
  render();
}

function subQuiz(e, cid) {
  e.preventDefault();
  const c = COURSES.find((x) => x.id === cid);
  if (!c) return;
  e.target.querySelectorAll(".quiz-opt").forEach((el) => el.classList.remove("quiz-wrong"));
  const f = Object.fromEntries(new FormData(e.target));
  const wrong = [];
  c.quiz.forEach((q, idx) => {
    if (Number(f["q" + idx]) !== q.ans) {
      wrong.push(idx + 1);
      const checked = e.target.querySelector(`input[name="q${idx}"]:checked`);
      checked?.closest(".quiz-opt")?.classList.add("quiz-wrong");
    }
  });
  if (wrong.length) {
    return toast(`Check question${wrong.length > 1 ? "s" : ""} ${wrong.join(" & ")} — re-read the 3 tips above!`);
  }
  addCert(cid);
  confetti(45);
  toast(`Unlocked "${c.badge}" (+50 XP) on your Passport! 🎓`);
  render();
}

function postTip(e) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  if (!f.body?.trim()) return;
  addTip({ id: "t" + Date.now(), author: f.author.trim(), tag: f.tag, body: f.body.trim(), date: "Just now" });
  toast("Tip shared with the Giglet community! 🌱");
  confetti(25);
  render();
}

function updateHeroTicker() {
  const el = $("#hero-live-ticker");
  if (!el) return;
  const L = live();
  if (!L.length) {
    el.innerHTML = `<button type="button" class="hero-live-btn" onclick="go('learn')"><span style="display:flex;align-items:center;gap:8px"><span class="hero-live-dot"></span><span><b>New gigs opening soon</b> · Explore Learning Corner</span></span><span class="chip sun">Learn →</span></button>`;
    return;
  }
  const g = L[HERO_IDX % L.length];
  HERO_IDX++;
  el.innerHTML = `<button type="button" class="hero-live-btn" onclick="detail(${g.id})">
    <span style="display:flex;align-items:center;gap:9px;min-width:0">
      <span class="hero-live-dot"></span>
      <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
        <b>${esc(g.t)}</b> <span class="note">· ${esc(g.m)}</span>
      </span>
    </span>
    <span class="chip sun" style="margin:0;flex:none">₱${g.r}/hr →</span>
  </button>`;
}

function setLearnTab(tab) {
  LEARN_TAB = tab || "courses";
  if (route() !== "learn" && route() !== "play") {
    go("learn");
  } else {
    render();
  }
}

function afterRender(r) {
  if (HERO_TICKER) {
    clearInterval(HERO_TICKER);
    HERO_TICKER = null;
  }
  if (r !== "learn" && r !== "play") {
    destroyPondGame();
  }
  if ((r === "learn" || r === "play") && LEARN_TAB === "game") {
    const host = $("#pond-game-root");
    if (host) {
      const stats = getGameStats();
      const xpMultiplier = 1;
      mountPondGame(host, {
        stats,
        xpMultiplier,
        onSaveStats: (next) => saveGameStats(next),
        onEquipHat: (hat) => equipGigiHat(hat),
        onOpenPassport: () => {
          TB.s = "p";
          go("student");
          render();
        },
        onDone: (res) => {
          const coinsGot = res?.coinsEarned ?? res?.coinsCaught ?? 0;
          if (res?.newlyUnlocked?.length) {
            confetti(65);
            toast(`Unlocked ${res.newlyUnlocked[0].icon} ${res.newlyUnlocked[0].title}! Check your Giglet Passport 🛂`);
          } else if (res?.isNewBest) {
            confetti(55);
            toast(`New Pond Hop record: ${res.score}! (+${res.xpEarned} XP, +${coinsGot} Coins) 🏆`);
          } else if (res?.xpEarned) {
            toast(`+${res.xpEarned} XP & +${coinsGot} Pond Coins banked to your Passport! 🐸`);
          }
          const xpHead = document.querySelector(".xp-head span");
          if (xpHead) {
            const rwNow = computePondRewards(getGameStats());
            const totalXp = getCerts().length * 50 + (rwNow.stats.xp || 0) + rwNow.bonusXp;
            xpHead.textContent = `⚡ ${totalXp} Passport XP · 🪙 ${rwNow.stats.coins} Pond Coins · ${rwNow.unlocked.length}/${POND_REWARDS.length} Rewards`;
          }
        },
      });
    }
  } else {
    destroyPondGame();
  }
  if (r === "inbox") {
    THF = "";
    renderConvs();
    renderThread();
  }
  if (r === "employer" && TB.e === "o") {
    renderEmployerAnalytics();
  } else {
    unmountEmployerAnalyticsChart($("#emp-analytics-chart"));
  }
  if (r === "employer" && TB.e === "p") {
    est();
    const f = document.querySelector("#app form[onsubmit^=postGig]");
    if (f) {
      empModeSw(f.elements.mode?.value);
      if (f.elements.mode?.value !== "online") {
        const lat = parseFloat($("#post-lat")?.value);
        const lng = parseFloat($("#post-lng")?.value);
        const town = $("#post-mu")?.value || S.p?.municipality || "Koronadal City";
        initPinPicker("post", Number.isFinite(lat) ? lat : null, Number.isFinite(lng) ? lng : null, town);
      }
    }
  } else if (!$("#edit-pin-map")) {
    destroyPinPicker();
  }
  if (r === "home") {
    updateHeroTicker();
    HERO_TICKER = setInterval(updateHeroTicker, 4200);
    const frogSvg = $("#hero-frog-svg");
    const tipEl = $("#hero-frog-tip");
    if (frogSvg) {
      const hop = () => triggerFrogHop(frogSvg, tipEl);
      frogSvg.onclick = hop;
      frogSvg.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          hop();
        }
      };
    }
  }
  if (r === "login" || r === "signup" || r === "reset") {
    mountTurnstileIfNeeded();
  }
  associateFormLabels($("#app"));
  runViewAnimations(r);
}

function syncSeoMeta(r) {
  const [title, desc] = ROUTE_SEO[r] || ROUTE_SEO.home;
  const canonicalUrl = ROUTE_SEO[r] && r !== "home" ? `https://giglet.site/${r}` : "https://giglet.site/";
  document.title = title;
  const setAttr = (sel, attr, val) => {
    const el = document.querySelector(sel);
    if (el) el.setAttribute(attr, val);
  };
  setAttr('meta[name="description"]', "content", desc);
  setAttr('link[rel="canonical"]', "href", canonicalUrl);
  setAttr('meta[property="og:url"]', "content", canonicalUrl);
  setAttr('meta[property="og:title"]', "content", title);
  setAttr('meta[property="og:description"]', "content", desc);
  setAttr('meta[name="twitter:title"]', "content", title);
  setAttr('meta[name="twitter:description"]', "content", desc);
}

function render() {
  try {
    chrome();
    const r = route();
    syncSeoMeta(r);
    if (r.startsWith("passport-")) {
      passPub(r.slice(9));
      return;
    }
    if (r.startsWith("consent-")) {
      if (!$("#gform")) guardianPage(r.slice(8));
      return;
    }
    $("#app").innerHTML = (views[r] || views.home)();
    if (r === "gigs") bindF();
    if (r === "map") initMap();
    if (r === "about") bizCalc();
    if (r === "fees" || r === "plans") updateFeesCalc();
    afterRender(r);
  } catch (e) {
    console.error("Render error:", e);
    $("#app").innerHTML = `<section class="card"><h2>Oops, Gigi tripped on a lilypad 🐸</h2><p class="note">${esc(e.message)}</p><button class="btn sun" onclick="location.reload()">Reload</button></section>`;
  }
}

function setAdmFilter(k, v) {
  ADM_F[k] = v;
  render();
}

function setAdmSearch(k, v, tab) {
  ADM_F[k] = v;
  const host = $("#adm-list-body");
  if (!host) return;
  if (tab === "e") host.innerHTML = admEmployersList();
  else if (tab === "c") host.innerHTML = admConsentsList();
  else if (tab === "g") host.innerHTML = admGigsList();
  else if (tab === "s") host.innerHTML = admStudentsList();
}

function admEmployersList() {
  const q = ADM_F.eQuery.trim().toLowerCase();
  const st = ADM_F.eStatus;
  const rows = S.profs
    .filter((p) => p.role === "employer")
    .filter((p) => {
      if (st === "pending_doc") return !p.verified && !!p.verification_path && !p.suspended;
      if (st === "verified") return !!p.verified && !p.suspended;
      if (st === "no_doc") return !p.verification_path;
      if (st === "suspended") return !!p.suspended;
      return true;
    })
    .filter((p) => !q || `${p.business_name || ""} ${p.full_name || ""} ${p.municipality || ""}`.toLowerCase().includes(q));
  return (
    rows
      .map(
        (p) => {
          const eGigs = S.gigs.filter((g) => g.eid === p.id);
          const rk = computeEmployerRiskProfile(p, eGigs, S.apps, S.reps, FEE);
          return `<div class="row">
          <span>
            <b>${esc(p.business_name || p.full_name)}</b> ${p.municipality ? `· ${esc(p.municipality)}` : ""}
            ${p.verified ? '<span class="chip v">Verified</span>' : '<span class="chip">Pending</span>'}
            ${p.suspended ? '<span class="chip warn">Suspended</span>' : ""}
            ${p.verification_path ? '<span class="chip sun">Doc uploaded</span>' : '<span class="chip">No doc</span>'}
            ${rk.flaggedGigsCount ? `<span class="chip warn">🚩 ${rk.flaggedGigsCount} Flagged</span>` : ""}
            ${rk.openReportsCount ? `<span class="chip warn">📣 ${rk.openReportsCount} Report</span>` : ""}
            ${rk.feeLocked ? `<span class="chip warn">⛔ ₱${rk.pendingFees} Overdue Lock</span>` : rk.pendingFees ? `<span class="chip">₱${rk.pendingFees} Due</span>` : ""}
          </span>
          <span style="display:flex;gap:6px;flex-wrap:wrap">
            ${p.verification_path ? `<button class="btn sm alt" onclick="viewC('${escJsAttr(p.verification_path)}')">View document</button>` : ""}
            <button class="btn sm" onclick="rpc('admin_verify',{u:'${p.id}',v:${!p.verified}})">${p.verified ? "Unverify" : "Verify"}</button>
            <button class="btn sm bad" onclick="rpc('admin_suspend',{u:'${p.id}',s:${!p.suspended}})">${p.suspended ? "Restore" : "Suspend"}</button>
          </span>
        </div>`;
        }
      )
      .join("") || '<p class="note">No matching employers.</p>'
  );
}

function admConsentsList() {
  const q = ADM_F.cQuery.trim().toLowerCase();
  const st = ADM_F.cStatus;
  const rows = (S.crs || [])
    .filter((c) => ["submitted", "approved"].includes(c.status))
    .filter((c) => {
      const p = S.profs.find((x) => x.id === c.student_id) || {};
      const completeDocs = hasAllConsentDocs(c);
      const verifiedNow = c.status === "approved" && completeDocs && p.consent_status === "verified" && !c.revoked;
      if (st === "submitted") return !c.revoked && !verifiedNow && completeDocs;
      if (st === "incomplete") return !c.revoked && !completeDocs;
      if (st === "approved") return verifiedNow;
      if (st === "revoked") return !!c.revoked;
      return true;
    })
    .filter((c) => {
      if (!q) return true;
      const p = S.profs.find((x) => x.id === c.student_id) || {};
      return `${p.full_name || ""} ${c.guardian_name || ""} ${c.guardian_phone || ""}`.toLowerCase().includes(q);
    });
  return (
    rows
      .map((c) => {
        const p = S.profs.find((x) => x.id === c.student_id) || {};
        const completeDocs = hasAllConsentDocs(c);
        const verifiedNow = c.status === "approved" && completeDocs && p.consent_status === "verified";
        const docSummary = `${c.id_path ? "✔ ID" : "✖ ID"} · ${c.photo_path ? "✔ Photo" : "✖ Photo"} · ${c.signature_path ? "✔ Sig" : "✖ Sig"}`;
        return `<div class="row">
          <span>
            <b>${esc(p.full_name || "Gigler")}</b> · age ${ageOf(p.birthdate) ?? "—"}
            <span class="chip ${verifiedNow ? "v" : "sun"}">${verifiedNow ? "Approved" : c.revoked ? "Revoked" : !completeDocs ? "Incomplete docs" : "Pending review"}</span>
            <br><span class="note">Guardian: ${esc(c.guardian_name || "—")} (${esc(c.relationship || "")}) ${esc(c.guardian_phone || "")} · ${docSummary} · ${c.submitted_at ? new Date(c.submitted_at).toLocaleDateString("en-PH") : ""}</span>
          </span>
          <span style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="btn sm alt" onclick="viewDocs(${c.id})">View docs</button>
            ${!c.revoked && !verifiedNow && completeDocs ? `<button class="btn sm sun" onclick="rpc('admin_consent_ok',{i:${c.id}})">Approve</button>` : ""}
            ${c.revoked ? "" : `<button class="btn sm bad" onclick="admRevoke('${c.student_id}')">Revoke</button>`}
          </span>
        </div>`;
      })
      .join("") || '<p class="note">No matching consents.</p>'
  );
}

function admGigsList() {
  const q = ADM_F.gQuery.trim().toLowerCase();
  const st = ADM_F.gStatus;
  const rows = S.gigs
    .filter((g) => {
      if (st === "open") return g.st === "open" && g.rs !== "flagged";
      if (st === "flagged") return g.rs === "flagged";
      if (st === "featured") return !!g.f;
      if (st === "closed") return g.st === "closed";
      return true;
    })
    .filter((g) => !q || `${g.t} ${en(g)} ${g.m} ${g.loc || ""}`.toLowerCase().includes(q));
  return (
    rows
      .map(
        (g) => `<div class="row">
          <span>${g.f ? "⭐ " : ""}<b>${esc(g.t)}</b> · ${esc(en(g))} · ${esc(g.m)} · <span class="chip">${esc(g.st)}</span> ${g.rs === "flagged" ? '<span class="chip warn">Flagged</span>' : ""}</span>
          <span style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="btn sm alt" onclick="detail(${g.id})">View</button>
            ${g.rs === "flagged" ? `<button class="btn sm" onclick="gset(${g.id},'approved',null)">Approve</button>` : ""}
            <button class="btn sm alt" onclick="rpc('admin_feature',{g:${g.id},f:${!g.f}})">${g.f ? "Unfeature" : "⭐ Feature"}</button>
            <button class="btn sm bad" onclick="rm(${g.id})">🗑️ Delete Gig</button>
          </span>
        </div>`
      )
      .join("") || '<p class="note">No matching gigs.</p>'
  );
}

function admStudentsList() {
  const q = ADM_F.sQuery.trim().toLowerCase();
  const st = ADM_F.sStatus;
  const verifiedIds = new Set((S.crs || []).filter((c) => c.status === "approved" && hasAllConsentDocs(c)).map((c) => c.student_id));
  const rows = S.profs
    .filter((p) => p.role === "student")
    .filter((p) => {
      const a = ageOf(p.birthdate);
      const isMinor = a != null && a < 18;
      const docMismatch = isMinor && p.consent_status === "verified" && !verifiedIds.has(p.id);
      if (st === "minor") return isMinor;
      if (st === "missing_consent") return isMinor && (docMismatch || p.consent_status !== "verified");
      if (st === "adult") return a != null && a >= 18;
      if (st === "suspended") return !!p.suspended;
      return true;
    })
    .filter((p) => !q || `${p.full_name || ""} ${p.municipality || ""}`.toLowerCase().includes(q));
  return (
    rows
      .map((p) => {
        const a = ageOf(p.birthdate);
        const isMinor = a != null && a < 18;
        const docMismatch = isMinor && p.consent_status === "verified" && !verifiedIds.has(p.id);
        return `<div class="row">
          <span>
            <b>${esc(p.full_name)}</b> ${p.municipality ? `· ${esc(p.municipality)}` : ""} · age ${a ?? "—"}
            ${isMinor ? `<span class="chip ${docMismatch ? "sun" : p.consent_status === "verified" ? "v" : "sun"}">${docMismatch ? "⚠ Unverified docs" : `consent ${esc(p.consent_status || "none")}`}</span>` : a != null ? '<span class="chip v">Adult 18+</span>' : '<span class="chip warn">No DOB</span>'}
            ${p.verified ? '<span class="chip v">🪪 ID Verified</span>' : p.verification_path ? '<span class="chip sun">🪪 ID Pending</span>' : ""}
            ${p.suspended ? '<span class="chip warn">Suspended</span>' : ""}
          </span>
          <span style="display:flex;gap:6px;flex-wrap:wrap">
            ${p.verification_path ? `<button class="btn sm alt" onclick="viewC('${escJsAttr(p.verification_path)}')">View ID</button> <button class="btn sm ${p.verified ? "alt" : "sun"}" onclick="rpc('admin_verify',{u:'${p.id}',v:${!p.verified}})">${p.verified ? "Unverify ID" : "Verify ID"}</button>` : ""}
            ${docMismatch ? `<button class="btn sm alt" onclick="admRevoke('${p.id}')">Revoke consent</button>` : ""}
            <button class="btn sm bad" onclick="rpc('admin_suspend',{u:'${p.id}',s:${!p.suspended}})">${p.suspended ? "Restore" : "Suspend"}</button>
          </span>
        </div>`;
      })
      .join("") || '<p class="note">No matching Giglers.</p>'
  );
}

/* ---------- 14-Category Governance, Email Branding Customizer Studio & Safety Modals ---------- */
function getStudioDraft() {
  if (!EMAIL_BRANDING_DRAFT) EMAIL_BRANDING_DRAFT = getEmailBranding();
  return EMAIL_BRANDING_DRAFT;
}

function getEmailSiteOrigin() {
  return /^https:\/\/giglet\.site$/i.test(location.origin) ? "https://giglet.site" : location.origin;
}

function copyAuthTemplate(key, part) {
  const all = buildAuthEmailTemplates(getEmailSiteOrigin(), getStudioDraft());
  const tpl = all[key];
  if (!tpl) return;
  const text = part === "subject" ? tpl.subject : tpl.html;
  copyTxt(text, `${part === "subject" ? "Email Subject" : "HTML Body"} copied for ${key}!`);
}

function selectEmailStudioTab(key) {
  EMAIL_STUDIO_TAB = key;
  openEmailTemplatesModal(false);
}

function refreshEmailStudioPreview() {
  const draft = getStudioDraft();
  const originUrl = getEmailSiteOrigin();
  const all = buildAuthEmailTemplates(originUrl, draft);
  const active = all[EMAIL_STUDIO_TAB] || all.confirmSignup;
  const frame = $("#email-studio-iframe");
  if (frame) frame.srcdoc = active.html;
  const subjOut = $("#email-studio-subj-code");
  if (subjOut) subjOut.textContent = active.subject;
}

function updateEmailBrandingField(field, value) {
  const d = getStudioDraft();
  EMAIL_BRANDING_DRAFT = normalizeEmailBranding({ ...d, [field]: value });
  refreshEmailStudioPreview();
}

function updateEmailTemplateField(tplKey, field, value) {
  const d = getStudioDraft();
  const nextTemplates = {
    ...(d.templates || {}),
    [tplKey]: { ...(d.templates?.[tplKey] || {}), [field]: value },
  };
  EMAIL_BRANDING_DRAFT = normalizeEmailBranding({ ...d, templates: nextTemplates });
  refreshEmailStudioPreview();
}

async function saveEmailBrandingCustom() {
  const clean = saveEmailBrandingLocal(getStudioDraft());
  EMAIL_BRANDING_DRAFT = clean;
  if (sb && S.user && role() === "admin") {
    try {
      const r = await sb.rpc("admin_set_config", { k: "email_branding", v: JSON.stringify(clean) });
      if (r.error) return toast("Saved locally; Supabase sync notice: " + r.error.message);
    } catch {}
  }
  toast("✔ Formal Giglet email branding saved! Copy the updated HTML into Supabase Auth Templates.");
}

function resetEmailBrandingCustom() {
  EMAIL_BRANDING_DRAFT = normalizeEmailBranding(DEFAULT_EMAIL_BRANDING);
  saveEmailBrandingLocal(EMAIL_BRANDING_DRAFT);
  openEmailTemplatesModal(false);
  toast("↺ Email branding reset to Giglet Official defaults.");
}

async function sendTestBrandedEmail() {
  const toEl = $("#email-test-to");
  const outEl = $("#email-test-out");
  const to = String(toEl?.value || S.user?.email || "").trim();
  if (!to || !to.includes("@")) return toast("Enter a valid test recipient email address.");
  const draft = getStudioDraft();
  const all = buildAuthEmailTemplates(getEmailSiteOrigin(), draft);
  const active = all[EMAIL_STUDIO_TAB] || all.confirmSignup;
  if (outEl) outEl.innerHTML = '<span class="note">Sending live branded test email…</span>';
  try {
    const ses = await sb.auth.getSession();
    const token = ses?.data?.session?.access_token;
    if (!token) return toast("Admin session required to send test email.");
    const res = await fetch(apiUrl("/api/notify"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        to,
        subject: `[TEST] ${active.subject}`,
        heading: draft.templates[EMAIL_STUDIO_TAB]?.title || "Giglet Official Test Dispatch",
        badge: draft.templates[EMAIL_STUDIO_TAB]?.badge || "Email Branding Test",
        body: `This live test verifies your customized Giglet Official email branding (${draft.senderName} <${draft.senderEmail}>). Signature: ${draft.signatureLine} ${draft.signatureTeam}.`,
        ctaText: draft.templates[EMAIL_STUDIO_TAB]?.ctaLabel || "Open Giglet",
        ctaUrl: "/",
        branding: draft,
      }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.ok && j.ok) {
      const provName = String(j.provider || "email").toUpperCase();
      if (outEl) outEl.innerHTML = `<span class="chip v">✔ Sent via ${esc(provName)} to ${esc(to)}!</span>`;
      toast(`📨 Test branded email sent via ${provName} to ${to}!`);
    } else if (j.skipped || res.status === 503) {
      if (outEl) outEl.innerHTML = `<span class="chip sun">ℹ️ ${esc(j.error || "Server email delivery is not configured on this host yet.")}</span>`;
      toast(j.error || "Server email delivery is not configured on this host yet.");
    } else {
      if (outEl) outEl.innerHTML = `<span class="chip warn">⚠ ${esc(j.error || "Send failed")}</span>`;
      toast(j.error || "Failed to send test email.");
    }
  } catch (er) {
    if (outEl) outEl.innerHTML = `<span class="chip warn">⚠ Network error</span>`;
    toast(er?.message || "Could not reach /api/notify.");
  }
}

function openEmailTemplatesModal(resetDraft = true) {
  if (resetDraft) EMAIL_BRANDING_DRAFT = getEmailBranding();
  const draft = getStudioDraft();
  const originUrl = getEmailSiteOrigin();
  const all = buildAuthEmailTemplates(originUrl, draft);
  const sbRef = SB_URL.replace(/^https?:\/\//i, "").split(".")[0] || "hqyasaqcvmziooegipap";
  const sbTemplatesUrl = `https://supabase.com/dashboard/project/${sbRef}/auth/templates`;
  const sbSmtpUrl = `https://supabase.com/dashboard/project/${sbRef}/auth/smtp`;
  const sbRateUrl = `https://supabase.com/dashboard/project/${sbRef}/auth/rate-limits`;
  const sbUsersUrl = `https://supabase.com/dashboard/project/${sbRef}/auth/users`;
  const items = [
    ["confirmSignup", "1. Confirm Signup"],
    ["resetPassword", "2. Reset Password"],
    ["magicLink", "3. Magic Link"],
    ["emailChange", "4. Email Change"],
    ["gigPostedAlert", "5. Instant Gig Alert"],
    ["employerAppAlert", "6. Two-Way Dispatch"],
  ];
  const curKey = all[EMAIL_STUDIO_TAB] ? EMAIL_STUDIO_TAB : "confirmSignup";
  const curTpl = draft.templates[curKey] || DEFAULT_EMAIL_BRANDING.templates.confirmSignup;
  const compiled = all[curKey];

  modal(`<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap">
      <div>
        <span class="chip sun" style="margin:0 0 6px">✉️ Formal Email Customizer Studio</span>
        <h2 style="margin:0">Customize Giglet Official Emails &amp; Logo</h2>
        <p class="note" style="margin:4px 0 0">Personalize the Giglet banner, Gigi mascot logo, colors, greeting, and wording below — then copy straight into <b>Supabase Auth → Email Templates</b> so signup emails show <b>${esc(draft.senderName)}</b> instead of Supabase.</p>
      </div>
    </div>

    <div class="card" style="box-shadow:none;background:#FDF8D8;border:2px solid #E3C96C;margin:12px 0">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
        <b>🚨 Fix “Supabase Auth” Sender &amp; “429: email rate limit exceeded”</b>
        <span class="chip sun" style="margin:0">Supabase Setup</span>
      </div>
      <p class="note" style="margin:0 0 8px;color:#27442A">Supabase's built-in mailer caps emails at ~<b>2/hour</b> (<code>429: email rate limit exceeded</code>). Apply these steps on project <code>${esc(sbRef)}</code>:</p>
      <ol class="note" style="margin:0;padding-left:18px;line-height:1.6;color:#1E3521">
        <li><b>Paste Branded Template:</b> Copy the Subject &amp; HTML below into <b>Authentication → Emails → Templates</b>.</li>
        <li><b>Enable Custom SMTP (lifts 2/hr limit &amp; fixes sender name):</b> In <b>SMTP Settings</b>, set <b>Sender Name</b> = <code>${esc(draft.senderName)}</code>, <b>Sender Email</b> = <code>${esc(draft.senderEmail)}</code> (via Brevo <code>smtp-relay.brevo.com:587</code>, or Gmail App Password <code>smtp.gmail.com:465</code>).</li>
        <li><b>Raise Rate Limits:</b> In <b>Authentication → Rate Limits</b>, increase <i>Rate limit for sending emails</i> from <code>2</code> to <code>30</code>–<code>100</code>/hour.</li>
      </ol>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
        <button type="button" class="btn sm sun" onclick="copyAuthTemplate('confirmSignup','html')">📋 1-Click Copy Confirm Signup HTML</button>
        <button type="button" class="btn sm alt" onclick="copyAuthTemplate('confirmSignup','subject')">📋 Copy Confirm Subject</button>
        <a class="btn sm alt" href="${esc(sbTemplatesUrl)}" target="_blank" rel="noopener">↗ Email Templates</a>
        <a class="btn sm alt" href="${esc(sbSmtpUrl)}" target="_blank" rel="noopener">↗ SMTP Settings</a>
        <a class="btn sm alt" href="${esc(sbRateUrl)}" target="_blank" rel="noopener">↗ Rate Limits (Fix 429)</a>
        <a class="btn sm alt" href="${esc(sbUsersUrl)}" target="_blank" rel="noopener">↗ Confirm Users</a>
      </div>
    </div>

    <div class="email-studio-grid">
      <div class="card" style="box-shadow:none;background:var(--pale);margin:0">
        <h3 style="margin-top:0">1. Brand Layout &amp; Logo</h3>
        <label>Email Design Style</label>
        <select onchange="updateEmailBrandingField('layoutStyle',this.value);openEmailTemplatesModal(false)">
          <option value="lilypad"${draft.layoutStyle !== "letterhead" ? " selected" : ""}>🐸 Giglet Lily Pad Card (Visual Brand)</option>
          <option value="letterhead"${draft.layoutStyle === "letterhead" ? " selected" : ""}>🏛️ Formal Official Letterhead</option>
        </select>
        <label>Sender Display Name</label>
        <input value="${esc(draft.senderName)}" maxlength="60" oninput="updateEmailBrandingField('senderName',this.value)">
        <label>Official Sender / Reply-To Email</label>
        <input value="${esc(draft.senderEmail)}" maxlength="90" oninput="updateEmailBrandingField('senderEmail',this.value)">
        <label>Header Tagline / Location Subtitle</label>
        <input value="${esc(draft.headerSubtitle)}" maxlength="120" oninput="updateEmailBrandingField('headerSubtitle',this.value)">
        <label>Official Logo URL (PNG / JPG)</label>
        <input value="${esc(draft.logoUrl)}" placeholder="https://giglet.site/assets/gigi-logo.png" oninput="updateEmailBrandingField('logoUrl',this.value)">
        <div class="g2" style="margin-top:8px">
          <div><label>Header Color</label><input type="color" value="${esc(draft.primaryColor)}" oninput="updateEmailBrandingField('primaryColor',this.value)"></div>
          <div><label>Button Accent</label><input type="color" value="${esc(draft.accentColor)}" oninput="updateEmailBrandingField('accentColor',this.value)"></div>
        </div>
        <label>Formal Greeting</label>
        <input value="${esc(draft.greeting)}" maxlength="80" oninput="updateEmailBrandingField('greeting',this.value)">
        <div class="g2">
          <div><label>Closing Salutation</label><input value="${esc(draft.signatureLine)}" maxlength="60" oninput="updateEmailBrandingField('signatureLine',this.value)"></div>
          <div><label>Team Signature</label><input value="${esc(draft.signatureTeam)}" maxlength="80" oninput="updateEmailBrandingField('signatureTeam',this.value)"></div>
        </div>
        <label>Legal Footer Notice</label>
        <textarea rows="2" maxlength="220" oninput="updateEmailBrandingField('footerNotice',this.value)">${esc(draft.footerNotice)}</textarea>
      </div>

      <div>
        <div class="tabs" style="margin-bottom:10px">
          ${items.map(([k, lbl]) => `<button type="button" class="btn sm ${curKey === k ? "sun" : "alt"}" onclick="selectEmailStudioTab('${k}')">${esc(lbl)}</button>`).join("")}
        </div>
        <div class="card" style="box-shadow:none;background:var(--pale);margin-bottom:10px">
          <label>Email Subject</label>
          <input value="${esc(curTpl.subject)}" maxlength="140" oninput="updateEmailTemplateField('${curKey}','subject',this.value)">
          <div class="g2">
            <div><label>Formal Badge</label><input value="${esc(curTpl.badge)}" maxlength="60" oninput="updateEmailTemplateField('${curKey}','badge',this.value)"></div>
            <div><label>Button Text</label><input value="${esc(curTpl.ctaLabel)}" maxlength="48" oninput="updateEmailTemplateField('${curKey}','ctaLabel',this.value)"></div>
          </div>
          <label>Headline</label>
          <input value="${esc(curTpl.title)}" maxlength="120" oninput="updateEmailTemplateField('${curKey}','title',this.value)">
          <label>Formal Message Body <span class="note">(keep <code>{{ .Email }}</code> / <code>{{ .NewEmail }}</code> if needed)</span></label>
          <textarea rows="3" maxlength="520" oninput="updateEmailTemplateField('${curKey}','intro',this.value)">${esc(curTpl.intro)}</textarea>
          <label>Security / Safety Note</label>
          <input value="${esc(curTpl.safetyNote)}" maxlength="280" oninput="updateEmailTemplateField('${curKey}','safetyNote',this.value)">
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">
            <button type="button" class="btn sm alt" onclick="copyAuthTemplate('${curKey}','subject')">📋 Copy Subject</button>
            <button type="button" class="btn sm sun" onclick="copyAuthTemplate('${curKey}','html')">📋 Copy Branded HTML</button>
          </div>
          <div class="note" style="margin-top:6px">Active Subject: <code id="email-studio-subj-code">${esc(compiled.subject)}</code></div>
        </div>
        <iframe id="email-studio-iframe" class="email-studio-preview" srcdoc="${esc(compiled.html)}" title="Live Giglet Official Email Preview"></iframe>
      </div>
    </div>

    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:12px">
      <button type="button" class="btn sun" onclick="saveEmailBrandingCustom()">💾 Save Branding</button>
      <button type="button" class="btn alt" onclick="resetEmailBrandingCustom()">↺ Reset Defaults</button>
      <input id="email-test-to" type="email" value="${esc(S.user?.email || "")}" placeholder="test@email.com" style="max-width:220px;margin:0">
      <button type="button" class="btn alt" onclick="sendTestBrandedEmail()">📨 Send Test Email</button>
      <button type="button" class="btn alt" onclick="closeM()">Close</button>
      <span id="email-test-out"></span>
    </div>`);
}

async function adminSaveMaintBanner(e) {
  e.preventDefault();
  const val = String(new FormData(e.target).get("banner") || "").trim() || "off";
  await rpc("admin_set_config", { k: "maintenance_banner", v: val });
}

function openFeeInvoiceModal() {
  if (!S.user || role() !== "employer") return;
  const myGigs = S.gigs.filter((g) => g.eid === S.user.id);
  const pendingIds = getFeeSettlements().flatMap((x) => (Array.isArray(x.appIds) ? x.appIds : []));
  const inv = computeInvoiceBillingSummary(S.apps, myGigs, S.user.id, FEE, {
    todayIso: tdy(),
    pendingSettlementAppIds: pendingIds,
  });
  const invNo = `INV-${new Date().getFullYear()}-${String(S.user.id || "").slice(0, 6).toUpperCase()}`;
  modal(`<div class="resume-toolbar">
      <div><b>🧾 Giglet Employer Fee Invoice</b><br><span class="note">Flat ₱${FEE} per completed worker-gig · ₱0 student cut · Cancelled/no-show = ₱0</span></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn sm sun" onclick="window.print()">🖨️ Print / Save PDF</button>
        <button type="button" class="btn sm alt" onclick="closeM()">Close</button>
      </div>
    </div>
    <div class="resume-sheet" style="padding:20px">
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;border-bottom:2px solid var(--bd);padding-bottom:12px;margin-bottom:12px">
        <div><h2 style="margin:0">${esc(myName())}</h2><p class="note" style="margin:2px 0 0">${esc(S.p?.municipality || "South Cotabato")}</p></div>
        <div style="text-align:right"><div class="note">Invoice: <b>${esc(invNo)}</b></div><div class="note">Date: ${tdy()}</div></div>
      </div>
      <div class="g4" style="margin-bottom:14px">
        <div class="card stat" style="box-shadow:none">Completed<b>${inv.completedWorkersCount}</b></div>
        <div class="card stat" style="box-shadow:none">Due Now<b>₱${inv.dueFeesPhp}</b></div>
        <div class="card stat" style="box-shadow:none">Paid<b>₱${inv.paidFeesPhp}</b></div>
        <div class="card stat" style="box-shadow:none">Worker Wages<b>₱${inv.studentWagesPhp.toLocaleString()}</b></div>
      </div>
      ${inv.lineItems.length
        ? `<div class="tw"><table class="cmp">
            <tr><th>Txn ID</th><th>Date</th><th>Gig &amp; Gigler</th><th>Wage</th><th>Fee</th><th>Status</th></tr>
            ${inv.lineItems.map((li) => `<tr>
              <td><code>${esc(li.txnId)}</code></td>
              <td>${fmt(li.workDate)}</td>
              <td><b>${esc(li.gigTitle)}</b><br><span class="note">${esc(S.stu[li.studentId]?.full_name || "Gigler")}${li.assignedSchedule ? ` · ${esc(li.assignedSchedule)} (${li.workerHours}h)` : ""}</span></td>
              <td>₱${li.wagesPhp}</td>
              <td>₱${li.feePhp}</td>
              <td>${esc(li.billingStatus)}</td>
            </tr>`).join("")}
          </table></div>`
        : '<p class="note">No completed worker-gigs billed yet.</p>'}
    </div>`);
}

function openWageDisputeModal(appId) {
  if (!S.user) return toast("Log in first.");
  const a = S.apps.find((x) => x.id === appId);
  const g = a ? gg(a.gig_id) : null;
  modal(`<h2>⚖️ File a Wage / Fee Dispute</h2>
    <p class="note">${g ? `${esc(g.t)} · ₱${appPay(a, g)} (${fmt(g.d)})` : "Completed shift"} — report underpayment, unauthorized deductions, or payment delay.</p>
    <form onsubmit="submitWageDispute(event,${appId})">
      <label>Issue type</label>
      <select name="kind" required>
        <option value="Unpaid after shift completion">Unpaid after shift completion</option>
        <option value="Employer refused to confirm completed shift">Employer refused to confirm completed shift</option>
        <option value="Wrongfully marked as no-show / early dismissal dispute">Wrongfully marked as no-show / early dismissal dispute</option>
        <option value="Paid less than agreed rate/hours">Paid less than agreed rate/hours</option>
        <option value="Unauthorized fee or deduction demanded">Unauthorized fee or deduction demanded</option>
        <option value="Disputed attendance or fee billing">Disputed attendance or fee billing</option>
      </select>
      <label>Details &amp; evidence (reference no., exact amount received, timestamps)</label>
      <textarea name="details" required minlength="12" placeholder="Describe what was agreed vs. what happened…"></textarea>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button type="submit" class="btn sun">Submit Wage Dispute</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
}

async function submitWageDispute(e, appId) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const kind = String(fd.get("kind") || "").trim();
  const details = String(fd.get("details") || "").trim();
  if (details.length < 12) return toast("Please write at least 12 characters of detail.");
  const a = S.apps.find((x) => x.id === appId);
  if (a) a.dispute_status = "open";
  const r = await submitStructuredTicketRpc(
    "WAGE_DISPUTE",
    `Wage Dispute: ${kind}`,
    `app:${appId} | kind:${kind} | details:${details}`,
    appId
  );
  if (r.error) return toast(r.error.message);
  try { await sb.from("applications").update({ dispute_status: "open" }).eq("id", appId); } catch {}
  closeM();
  toast("⚖️ Wage dispute logged for Admin review within 24 hours.");
  render();
}

function openReviewDisputeModal(appId) {
  if (!S.user) return toast("Log in first.");
  modal(`<h2>⚖️ Dispute a Rating or Review</h2>
    <p class="note">Explain why this review is inaccurate, retaliatory, or violates Giglet's respectful feedback rules.</p>
    <form onsubmit="submitReviewDispute(event,${appId})">
      <label>Reason for review dispute (min 12 characters)</label>
      <textarea name="reason" required minlength="12" placeholder="Provide facts, chat messages, or check-in timestamps…"></textarea>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button type="submit" class="btn sun">Submit Review Dispute</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
}

async function submitReviewDispute(e, appId) {
  e.preventDefault();
  const reason = String(new FormData(e.target).get("reason") || "").trim();
  if (reason.length < 12) return toast("Please add at least 12 characters of explanation.");
  const r = await submitStructuredTicketRpc(
    "REVIEW_DISPUTE",
    "Review Dispute",
    `app:${appId} | reason:${reason}`,
    appId
  );
  if (r.error) return toast(r.error.message);
  closeM();
  toast("⚖️ Review dispute submitted to Moderation.");
}

function reportPassportRecord(appId = 0, label = "") {
  if (!S.user) return toast("Log in first to flag an incorrect Passport record.");
  modal(`<h2>🚩 Report Incorrect Passport Stamp</h2>
    <p class="note">Passport records cannot be edited directly so trust stays genuine. Flag any incorrect hours, employer name, or completion record for Admin correction.</p>
    <form onsubmit="submitPassportReport(event,${Number(appId) || 0},'${escJsAttr(label || "")}')">
      <label>What needs correction? (min 10 characters)</label>
      <textarea name="note" required minlength="10" placeholder="e.g. Shift date or hours worked should be…"></textarea>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button type="submit" class="btn sun">Send Correction Request</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
}

async function submitPassportReport(e, appId, label) {
  e.preventDefault();
  const note = String(new FormData(e.target).get("note") || "").trim();
  if (note.length < 10) return toast("Please describe the error clearly (10+ characters).");
  const r = await submitStructuredTicketRpc(
    "PASSPORT_ERROR",
    "Passport Record Error",
    `app:${appId}${label ? ` (${label})` : ""} | note:${note}`,
    appId || null
  );
  if (r.error) return toast(r.error.message);
  closeM();
  toast("🚩 Passport error report sent to Giglet Admins.");
}

function reportAiAnswer() {
  modal(`<h2>🤖 Report Inaccurate AI Answer</h2>
    <p class="note">Notice Gigi gave outdated pay, safety, or policy advice? Flag it so our team can fix it immediately.</p>
    <form onsubmit="submitAiAnswerReport(event)">
      <label>Last AI reply captured</label>
      <textarea name="excerpt" rows="3" readonly>${esc(LAST_AI_ANSWER || "Recent Gigi assistant reply")}</textarea>
      <label>What was wrong or unsafe? (optional)</label>
      <textarea name="note" placeholder="Tell us what Gigi answered inaccurately…"></textarea>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button type="submit" class="btn sun">Submit AI Feedback</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
}

async function submitAiAnswerReport(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const excerpt = String(fd.get("excerpt") || "").slice(0, 300);
  const note = String(fd.get("note") || "").trim();
  const msgText = sanitizePublicContactMessage(`excerpt:${excerpt}${note ? " | note:" + note : ""}`);
  const r = S.user
    ? await submitStructuredTicketRpc("AI_REPORT", "AI Assistant Error Report", msgText, null)
    : await sb.from("feedback").insert({
        name: "Guest Visitor",
        email: "guest@giglet.site",
        topic: "AI Assistant Error Report",
        message: msgText,
      });
  if (r.error) return toast(r.error.message);
  closeM();
  toast("🤖 Thank you! Your AI accuracy report helps keep Gigi safe.");
}

let PHONE_OTP_CHALLENGE = null;
let PHONE_OTP_TIMER = null;

function stopPhoneOtpTimer() {
  if (PHONE_OTP_TIMER) {
    clearInterval(PHONE_OTP_TIMER);
    PHONE_OTP_TIMER = null;
  }
}

function updatePhoneCooldownUi() {
  const btn = $("#vp-resend");
  if (!btn || !PHONE_OTP_CHALLENGE) return;
  const rem = Math.max(0, Math.ceil((PHONE_OTP_CHALLENGE.cooldownUntil - Date.now()) / 1000));
  if (rem > 0) {
    btn.disabled = true;
    btn.textContent = `Resend SMS in ${rem}s`;
  } else {
    btn.disabled = false;
    btn.textContent = "↻ Resend SMS Code";
    stopPhoneOtpTimer();
  }
}

function verifyPhoneModal() {
  if (!S.user) return toast("Log in first.");
  stopPhoneOtpTimer();
  PHONE_OTP_CHALLENGE = null;
  modal(`<h2>📱 Real SMS Mobile Verification</h2>
    <p class="note">We send an actual 6-digit SMS code to your Philippine mobile number to confirm ownership and coordinate urgent shifts.</p>
    <p class="note" id="vp-gw-status"></p>
    <form onsubmit="submitPhoneVerify(event)">
      <label>Philippine Mobile Number (09XXXXXXXXX or +639XXXXXXXXX)</label>
      <input name="phone" id="vp-phone" value="${esc(S.p?.phone || "")}" required ${PHA}>
      <div id="vp-otp-step" style="display:none;margin-top:10px">
        <label>Enter 6-digit SMS Code</label>
        <input name="otp" id="vp-otp" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="6-digit SMS code">
        <p class="note" id="vp-otp-hint" style="margin:6px 0 0"></p>
      </div>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
        <button type="submit" id="vp-btn" class="btn sun">📲 Send Real SMS Code</button>
        <button type="button" id="vp-resend" class="btn alt" style="display:none" onclick="resendPhoneOtp()">↻ Resend SMS Code</button>
        <button type="button" class="btn alt" onclick="stopPhoneOtpTimer();closeM()">Cancel</button>
      </p>
    </form>`);
  fetch(apiUrl("/api/sms-verify"))
    .then((r) => (r.ok ? r.json() : null))
    .then((st) => {
      const el = $("#vp-gw-status");
      if (!el || !st) return;
      if (!st.configured) {
        el.innerHTML = `<span class="chip warn">⚠ Server SMS verification gateway is not configured on this host yet.</span>`;
      } else {
        el.innerHTML = `<span class="chip v">✔ Real SMS verification gateway ready</span>`;
      }
    })
    .catch(() => {});
}

async function sendPhoneOtpChallenge(phone) {
  const { data } = await sb.auth.getSession();
  const token = data?.session?.access_token;
  if (!token) return toast("Please log in again to verify your mobile number.");
  const btn = $("#vp-btn");
  const resendBtn = $("#vp-resend");
  if (btn) btn.disabled = true;
  if (resendBtn) resendBtn.disabled = true;
  try {
    const res = await fetch(apiUrl("/api/sms-verify"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action: "send", phone }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.ok || !j.challengeToken) {
      toast(j.error || "Could not send SMS verification code.");
      if ($("#vp-otp-hint")) $("#vp-otp-hint").textContent = j.error || "";
      return;
    }
    PHONE_OTP_CHALLENGE = {
      phone: j.phone || phone,
      challengeToken: j.challengeToken,
      expiresAt: Date.now() + (Number(j.expiresInSec) || 600) * 1000,
      cooldownUntil: Date.now() + (Number(j.cooldownSec) || 60) * 1000,
      provider: j.provider || "sms",
    };
    if ($("#vp-otp-step")) $("#vp-otp-step").style.display = "block";
    if ($("#vp-phone")) $("#vp-phone").readOnly = true;
    if ($("#vp-otp-hint")) {
      $("#vp-otp-hint").innerHTML = `SMS sent to <b>${esc(j.maskedPhone || phone)}</b> via <b>${esc(String(j.provider || "SMS").toUpperCase())}</b>. Check your text messages (expires in 10 min).`;
    }
    if (btn) btn.textContent = "✔ Verify SMS Code";
    if (resendBtn) resendBtn.style.display = "inline-flex";
    stopPhoneOtpTimer();
    PHONE_OTP_TIMER = setInterval(updatePhoneCooldownUi, 1000);
    updatePhoneCooldownUi();
    $("#vp-otp")?.focus();
    toast("📲 SMS verification code sent! Check your phone.");
  } catch (err) {
    toast(err?.message || "Network error sending SMS.");
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function resendPhoneOtp() {
  const norm = normalizePhMobileE164($("#vp-phone")?.value || "");
  if (!norm.ok) return toast(norm.error);
  await sendPhoneOtpChallenge(norm.local);
}

async function submitPhoneVerify(e) {
  e.preventDefault();
  const norm = normalizePhMobileE164($("#vp-phone")?.value || "");
  if (!norm.ok) return toast(norm.error);
  if (!PHONE_OTP_CHALLENGE || PHONE_OTP_CHALLENGE.phone !== norm.local) {
    await sendPhoneOtpChallenge(norm.local);
    return;
  }
  const entered = String($("#vp-otp")?.value || "").replace(/\D/g, "");
  if (entered.length !== 6) return toast("Enter the 6-digit SMS code sent to your mobile number.");
  const { data } = await sb.auth.getSession();
  const token = data?.session?.access_token;
  if (!token) return toast("Session expired. Please log in again.");
  const btn = $("#vp-btn");
  if (btn) btn.disabled = true;
  try {
    const res = await fetch(apiUrl("/api/sms-verify"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        action: "verify",
        phone: norm.local,
        code: entered,
        challengeToken: PHONE_OTP_CHALLENGE.challengeToken,
      }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.ok) {
      toast(j.error || "Invalid or expired SMS code.");
      return;
    }
    if (S.p) {
      S.p.phone = j.phone || norm.local;
      S.p.app_state = { ...(S.p.app_state || {}), phone_verified_at: j.verifiedAt || new Date().toISOString() };
    }
    stopPhoneOtpTimer();
    PHONE_OTP_CHALLENGE = null;
    closeM();
    toast("📱 Mobile number verified via SMS!");
    render();
  } catch (err) {
    toast(err?.message || "Network error verifying SMS code.");
  } finally {
    if (btn && btn.isConnected) btn.disabled = false;
  }
}

function openAppealModal() {
  if (!S.user) return toast("Log in first.");
  modal(`<h2>🛡️ Submit Suspension Appeal</h2>
    <p class="note">Explain the context behind any missed shift, flagged post, or report. An Admin will manually review your appeal within 48 hours.</p>
    <form onsubmit="submitSuspensionAppeal(event)">
      <label>Appeal explanation &amp; supporting proof (min 15 characters)</label>
      <textarea name="reason" required minlength="15" placeholder="Describe what happened and how we can resolve this…"></textarea>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button type="submit" class="btn sun">Submit Appeal to Admin</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
}

async function submitSuspensionAppeal(e) {
  e.preventDefault();
  const reason = String(new FormData(e.target).get("reason") || "").trim();
  if (reason.length < 15) return toast("Please provide at least 15 characters explaining your appeal.");
  const r = await submitStructuredTicketRpc(
    "SUSPENSION_APPEAL",
    "Account Suspension Appeal",
    `role:${role()} | reason:${reason}`,
    null
  );
  if (r.error) return toast(r.error.message);
  closeM();
  toast("🛡️ Suspension appeal submitted! Admin will review it in Messages.");
}

function requestAccountDeletion() {
  if (!S.user) return toast("Log in first.");
  modal(`<h2>🗑️ Request Permanent Account Deletion</h2>
    <p class="note">Under ${lawLink("10173", "RA 10173")} (Right to Erasure), you may request permanent deletion of your profile, uploaded documents, and personal details once unsettled platform fees or open wage disputes are closed.</p>
    <form onsubmit="submitAccountDeletion(event)">
      <label>Reason (optional)</label>
      <textarea name="reason" placeholder="Optional reason for deleting your account…"></textarea>
      <label style="font-weight:600;display:flex;gap:8px;align-items:flex-start;margin:10px 0"><input type="checkbox" name="confirm_del" required style="margin-top:4px"> <span>I understand my Giglet Passport and account data will be permanently queued for removal.</span></label>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button type="submit" class="btn bad">Confirm Deletion Request</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
}

async function submitAccountDeletion(e) {
  e.preventDefault();
  const reason = String(new FormData(e.target).get("reason") || "").trim();
  const r = await submitStructuredTicketRpc(
    "DELETE_ACCOUNT",
    "Account Deletion Request (RA 10173)",
    `role:${role()}${reason ? " | reason:" + reason : ""}`,
    null
  );
  if (r.error) return toast(r.error.message);
  closeM();
  toast("🗑️ Deletion request logged under RA 10173 (processed within 72 hours).");
}

function openCodesOfConduct() {
  modal(`<h2>📜 Giglet Community Codes of Conduct</h2>
    <div class="consent-section" style="margin-top:0">
      <div class="consent-section-title">🐸 Student Gigler Code of Conduct</div>
      <ul style="margin:6px 0 0;padding-left:18px;font-size:.9rem;line-height:1.55">
        <li>Provide accurate birthdate, real identity, and verified parent/guardian consent if aged 15–17.</li>
        <li>Apply only to shifts you can reliably attend, and give early notice if cancelling.</li>
        <li>Use your 4-digit check-in PIN truthfully upon arriving at the exact venue.</li>
        <li>Never share other members' private phone numbers or addresses outside the shift.</li>
      </ul>
    </div>
    <div class="consent-section" style="margin-top:12px">
      <div class="consent-section-title">🏢 Employer Code of Conduct</div>
      <ul style="margin:6px 0 0;padding-left:18px;font-size:.9rem;line-height:1.55">
        <li>Disclose exact duties, hours, venue, and prerequisites upfront (minimum ₱${MIN_RATE}/hr).</li>
        <li>Never reduce agreed hourly pay after accepting a student, and settle wages promptly in full (₱0 student deduction).</li>
        <li>Enforce RA 9231 minor safety: 6:00 AM–8:00 PM only, max 8 hours/day, and strictly zero hazardous or prohibited tasks.</li>
      </ul>
    </div>
    <p style="margin-top:14px"><button type="button" class="btn sun" onclick="closeM()">Got it</button></p>`);
}

async function logoutAllDevices() {
  closeM();
  try {
    await sb.auth.signOut({ scope: "global" });
  } catch {
    await sb.auth.signOut().catch(() => {});
  }
  clearTimeout(IDLE_TIMER);
  S.user = null;
  S.p = null;
  S.apps = [];
  S.escrowTxns = [];
  S.msgs = [];
  S.notes = [];
  S.profs = [];
  S.reps = [];
  S.cr = null;
  S.crs_me = [];
  S.crs = [];
  S.fbs = [];
  S.anns = [];
  S.safetyAlerts = [];
  S.adminDbSyncNeeded = false;
  THEME_PREVIEW = null;
  applySiteTheme(undefined);
  go("home");
  toast("🔒 Signed out across all devices.");
}

function openReasonActionModal(kind, appId) {
  const titles = {
    reject: ["Reject Application", "Reason shown in moderation audit log (min 5 chars)", "Confirm Rejection"],
    noshow: ["Mark Absent / No-Show", "Confirm attendance note (min 5 chars · no ₱20 fee billed)", "Mark No-Show"],
    withdraw: ["Withdraw Application", "Reason for cancelling your application (min 5 chars)", "Withdraw Application"],
  };
  const [title, label, btnLabel] = titles[kind] || titles.reject;
  const a = S.apps.find((x) => x.id === appId);
  const g = a ? gg(a.gig_id) : null;
  const wNotice = kind === "withdraw" && g ? evaluateWithdrawalNotice(g, new Date(), false) : null;
  const lateBox = wNotice && wNotice.isLateDrop
    ? `<div class="warnbox" style="margin:8px 0"><b>⚠️ Late Withdrawal (&lt;24h Notice)</b><br>${esc(wNotice.warning)} The employer will be notified immediately so they can promote a standby Gigler from their Backup List.</div>`
    : "";
  modal(`<h2>${esc(title)}</h2>
    <p class="note">Transparent explanations prevent silent disputes and protect both sides.</p>
    ${lateBox}
    <form onsubmit="submitReasonAction(event,'${escJsAttr(kind)}',${appId})">
      <label>${esc(label)}</label>
      <input name="reason" required minlength="5" maxlength="160" placeholder="e.g. Slot filled by earlier applicant / Emergency schedule conflict">
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button type="submit" class="btn bad">${esc(btnLabel)}</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
}

async function recalculateGigFillStatus(gigId) {
  if (!gigId) return;
  try {
    const [{ data: gRow }, { data: aRows }] = await Promise.all([
      sb.from("gigs").select("*").eq("id", gigId).maybeSingle(),
      sb.from("applications").select("*").eq("gig_id", gigId),
    ]);
    if (!gRow) return;
    const mappedGig = mapGigRow(gRow);
    if (mappedGig.pca || mappedGig.st === "closed") return;
    const tl = buildShiftCoverageTimeline(mappedGig, Array.isArray(aRows) ? aRows : []);
    if (mappedGig.st === "open" && tl.isFullyStaffed) {
      await sb.from("gigs").update({ status: "filled" }).eq("id", gigId);
    } else if (mappedGig.st === "filled" && !tl.isFullyStaffed) {
      await sb.from("gigs").update({ status: "open" }).eq("id", gigId);
    }
  } catch {}
}

function openIncreaseLimitModal(gigId, prefillLimit = null) {
  const g = gg(gigId);
  if (!g) return;
  const gigApps = S.apps.filter((a) => a.gig_id === gigId);
  const tl = buildShiftCoverageTimeline(g, gigApps);
  const currentLimit = tl.totalWorkerLimit;
  const suggested = Math.max(currentLimit + 1, Number(prefillLimit) || currentLimit + Math.max(1, tl.maxIntervalGapNeed || 1));
  const clamped = Math.min(50, suggested);
  modal(`<h2>➕ Increase Total Worker Limit</h2>
    <p class="note"><b>${esc(g.t)}</b> · Current limit: <b>${currentLimit} unique student${currentLimit === 1 ? "" : "s"}</b> (${tl.uniqueAcceptedCount} confirmed).</p>
    <div class="card" style="box-shadow:none;background:var(--pale);margin:10px 0">
      <b>💳 Service Fee Preview (₱${FEE} per completed worker-gig)</b><br>
      <span class="note">Current max fee: ₱${currentLimit * FEE} (${currentLimit} workers) → New max fee: <b>₱${clamped * FEE}</b> (<span id="inc-lim-fee">${clamped}</span> completed workers × ₱${FEE}). Cancelled/no-show workers cost ₱0.</span>
    </div>
    <form onsubmit="submitIncreaseLimit(event,${gigId})">
      <label>New Total Worker Limit (${Math.max(tl.uniqueAcceptedCount, tl.simultaneousStaff)}–50)</label>
      <input type="number" name="new_limit" min="${Math.max(tl.uniqueAcceptedCount, tl.simultaneousStaff)}" max="50" required value="${clamped}" oninput="const el=document.getElementById('inc-lim-fee');if(el)el.textContent=this.value||0">
      <label style="font-weight:700;display:flex;gap:8px;align-items:flex-start;margin-top:10px">
        <input type="checkbox" name="approved_explicitly" required style="margin-top:4px">
        <span>I explicitly approve increasing the Total Worker Limit and understand Giglet charges ₱${FEE} per completed unique worker-gig.</span>
      </label>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
        <button type="submit" class="btn sun">✔ Approve New Worker Limit</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
}

async function submitIncreaseLimit(e, gigId) {
  e.preventDefault();
  const g = gg(gigId);
  if (!g) return closeM();
  const fd = new FormData(e.target);
  const newLimit = Math.round(Number(fd.get("new_limit") || 0));
  const approvedExplicitly = fd.get("approved_explicitly") === "on";
  const gigApps = S.apps.filter((a) => a.gig_id === gigId);
  const check = validateTotalWorkerLimitIncrease(g, newLimit, gigApps, approvedExplicitly);
  if (!check.ok) return toast(check.reason);

  try {
    const { data } = await sb.auth.getSession();
    const token = data?.session?.access_token;
    if (token) {
      const vr = await fetch(apiUrl("/api/shift-validate"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: "increase_limit", gigId, newLimit, approvedExplicitly }),
      });
      if (!vr.ok && vr.status < 500) {
        const vj = await vr.json().catch(() => ({}));
        return toast(vj.error || "Could not validate worker limit increase.");
      }
    }
  } catch {}

  const b = e.target.querySelector('button[type="submit"]');
  if (b) b.disabled = true;
  try {
    let r = await sb.rpc("approve_worker_limit_increase", {
      p_gig_id: gigId,
      p_new_limit: newLimit,
      p_confirmed: true,
    });
    if (r.error && /function|schema cache|does not exist/i.test(r.error.message || "")) {
      r = await sb.from("gigs").update({ total_worker_limit: newLimit, partial_coverage_accepted: false }).eq("id", gigId);
      if (r.error && /total_worker_limit|column/i.test(r.error.message || "")) {
        const cleanReq = String(g.q || "").replace(/\s*\[TWL:\d+\|SIM:\d+(?:\|PCA)?\]\s*/gi, " ").trim();
        r = await sb.from("gigs").update({ requirements: `${cleanReq} [TWL:${newLimit}|SIM:${g.sim || g.n}]`.trim() }).eq("id", gigId);
      }
    }
    if (r.error) return toast(r.error.message);
    closeM();
    await load();
    toast(`Total Worker Limit updated to ${newLimit} unique students!`);
    render();
  } finally {
    if (b && b.isConnected) b.disabled = false;
  }
}

function openAcceptPartialModal(gigId) {
  const g = gg(gigId);
  if (!g) return;
  const gigApps = S.apps.filter((a) => a.gig_id === gigId);
  const check = canAcceptPartialCoverage(g, gigApps);
  if (!check.allowed) return toast(check.reason);
  const tl = check.timeline;
  modal(`<h2>✔ Accept Partial Shift Coverage</h2>
    <p class="note"><b>${esc(g.t)}</b> currently has <b>${tl.uniqueAcceptedCount}/${tl.totalWorkerLimit}</b> confirmed worker${tl.uniqueAcceptedCount === 1 ? "" : "s"}.</p>
    <div class="shift-warn-box" style="margin:10px 0">
      <b>Open shift windows that will remain unstaffed:</b>
      <div class="shift-gap-list">${tl.understaffedGaps.map((gp) => `<span class="chip warn" style="margin:0">${esc(gp.label)} (${gp.remainingPositions} open)</span>`).join("")}</div>
    </div>
    <p class="note">Closing with partial coverage stops new applications and bills Giglet's flat fee only for completed workers: <b>₱${FEE} × ${tl.uniqueAcceptedCount} worker${tl.uniqueAcceptedCount === 1 ? "" : "s"} = ₱${check.estimatedServiceFeePhp}</b>.</p>
    <form onsubmit="submitAcceptPartial(event,${gigId})">
      <label>Optional note for confirmed workers</label>
      <input name="note" maxlength="160" placeholder="e.g. Proceeding with current confirmed shift team">
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
        <button type="submit" class="btn sun">✔ Confirm Partial Coverage &amp; Close Hiring</button>
        <button type="button" class="btn alt" onclick="closeM()">Keep Hiring Open</button>
      </p>
    </form>`);
}

async function submitAcceptPartial(e, gigId) {
  e.preventDefault();
  const g = gg(gigId);
  if (!g) return closeM();
  const note = String(new FormData(e.target).get("note") || "").trim();
  const gigApps = S.apps.filter((a) => a.gig_id === gigId);
  const check = canAcceptPartialCoverage(g, gigApps);
  if (!check.allowed) return toast(check.reason);

  try {
    const { data } = await sb.auth.getSession();
    const token = data?.session?.access_token;
    if (token) {
      const vr = await fetch(apiUrl("/api/shift-validate"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: "accept_partial", gigId }),
      });
      if (!vr.ok && vr.status < 500) {
        const vj = await vr.json().catch(() => ({}));
        return toast(vj.error || check.reason);
      }
    }
  } catch {}

  const b = e.target.querySelector('button[type="submit"]');
  if (b) b.disabled = true;
  try {
    let r = await sb.rpc("accept_partial_shift_coverage", { p_gig_id: gigId, p_note: note || null });
    if (r.error && /function|schema cache|does not exist/i.test(r.error.message || "")) {
      r = await sb.from("gigs").update({ partial_coverage_accepted: true, status: "closed" }).eq("id", gigId);
      if (r.error && /partial_coverage_accepted|column/i.test(r.error.message || "")) {
        const cleanReq = String(g.q || "").replace(/\s*\[TWL:\d+\|SIM:\d+(?:\|PCA)?\]\s*/gi, " ").trim();
        r = await sb.from("gigs").update({ status: "closed", requirements: `${cleanReq} [TWL:${g.twl || g.n}|SIM:${g.sim || g.n}|PCA]`.trim() }).eq("id", gigId);
      }
    }
    if (r.error) return toast(r.error.message);
    closeM();
    await load();
    toast(`Partial coverage accepted (${check.timeline.uniqueAcceptedCount} worker(s) · Est. fee ₱${check.estimatedServiceFeePhp}).`);
    render();
  } finally {
    if (b && b.isConnected) b.disabled = false;
  }
}

function openAdjustScheduleModal(appId) {
  const a = S.apps.find((x) => x.id === appId);
  const g = a ? gg(a.gig_id) : null;
  if (!a || !g) return;
  const stuName = S.stu[a.student_id]?.full_name || "Gigler";
  const bounds = getGigBoundsMinutes(g);
  const cur = parseAppTimeWindow(a, g);
  modal(`<h2>🕒 Adjust Worker Schedule</h2>
    <p class="note">Adjusting <b>${esc(stuName)}</b> on <b>${esc(g.t)}</b> (bounds: ${esc(formatClockLabel(bounds.startTime))} – ${esc(formatClockLabel(bounds.endTime))}). The worker will be notified immediately.</p>
    <form onsubmit="submitAdjustSchedule(event,${appId})">
      <div class="g2">
        <div>
          <label>Assigned Start Time</label>
          <input type="hidden" name="new_start" id="adj-s" value="${esc(cur.startTime)}">
          <button type="button" class="dtp-trig" onclick="openClockPicker({title:'Assigned Start Time',value:$('#adj-s')?.value,targetId:'adj-s',labelId:'adj-s-lbl'})">
            <span class="dtp-val"><span class="dtp-ico">🕒</span><span id="adj-s-lbl">${esc(formatClockLabel(cur.startTime))}</span></span>
            <span class="dtp-sub">Dial</span>
          </button>
        </div>
        <div>
          <label>Assigned End Time</label>
          <input type="hidden" name="new_end" id="adj-e" value="${esc(cur.endTime)}">
          <button type="button" class="dtp-trig" onclick="openClockPicker({title:'Assigned End Time',value:$('#adj-e')?.value,targetId:'adj-e',labelId:'adj-e-lbl'})">
            <span class="dtp-val"><span class="dtp-ico">🕕</span><span id="adj-e-lbl">${esc(formatClockLabel(cur.endTime))}</span></span>
            <span class="dtp-sub">Dial</span>
          </button>
        </div>
      </div>
      <label style="margin-top:10px">Reason for adjustment (optional)</label>
      <input name="reason" id="adj-reason" maxlength="160" placeholder="e.g. Shifting coverage to cover 1 PM – 5 PM gap">
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
        <button type="submit" class="btn sun">✔ Save Adjusted Schedule</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
}

async function submitAdjustSchedule(e, appId) {
  e.preventDefault();
  const a = S.apps.find((x) => x.id === appId);
  const g = a ? gg(a.gig_id) : null;
  if (!a || !g) return closeM();
  const newStart = $("#adj-s")?.value;
  const newEnd = $("#adj-e")?.value;
  const reason = ($("#adj-reason")?.value || "").trim();
  const gigApps = S.apps.filter((x) => x.gig_id === g.id);
  const v = validateScheduleModificationRequest(a, g, newStart, newEnd, { checkCapacity: true, gigApps });
  if (!v.ok) return toast(v.reason);

  try {
    const { data } = await sb.auth.getSession();
    const token = data?.session?.access_token;
    if (token) {
      const vr = await fetch(apiUrl("/api/shift-validate"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: "adjust_schedule", gigId: g.id, appId, startTime: v.startTime, endTime: v.endTime }),
      });
      if (!vr.ok && vr.status < 500) {
        const vj = await vr.json().catch(() => ({}));
        return toast(vj.error || "Cannot adjust worker schedule.");
      }
    }
  } catch {}

  const b = e.target.querySelector('button[type="submit"]');
  if (b) b.disabled = true;
  try {
    let r = await sb.rpc("adjust_worker_schedule_by_employer", {
      p_app_id: appId,
      p_new_start: v.startTime,
      p_new_end: v.endTime,
      p_note: reason || null,
    });
    if (r.error && /function|schema cache|does not exist/i.test(r.error.message || "")) {
      const newAvail = `${fmt(g.d)}, ${t12(v.startTime)} – ${t12(v.endTime)}`;
      r = await sb
        .from("applications")
        .update({ avail_start: v.startTime, avail_end: v.endTime, assigned_start: v.startTime, assigned_end: v.endTime, availability: newAvail })
        .eq("id", appId);
      if (r.error && /column|assigned_start/i.test(r.error.message || "")) {
        r = await sb.from("applications").update({ availability: newAvail }).eq("id", appId);
      }
      if (!r.error) {
        await sb.from("notifications").insert({
          user_id: a.student_id,
          body: `Employer adjusted your shift schedule for "${g.t}" to ${formatClockLabel(v.startTime)} – ${formatClockLabel(v.endTime)}${reason ? `: ${reason}` : "."}`,
          link: "app",
        }).catch(() => {});
      }
    }
    if (r.error) return toast(r.error.message);
    await recalculateGigFillStatus(g.id);
    closeM();
    await load();
    toast("Worker schedule adjusted & coverage recalculated!");
    render();
  } finally {
    if (b && b.isConnected) b.disabled = false;
  }
}

async function markGigFilled(gigId) {
  const g = gg(gigId);
  if (!g) return false;
  const check = canMarkGigFullyStaffed(g, S.apps);
  if (!check.allowed) {
    toast(check.reason);
    return false;
  }
  try {
    const { data } = await sb.auth.getSession();
    const token = data?.session?.access_token;
    if (token) {
      const vr = await fetch(apiUrl("/api/shift-validate"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: "mark_filled", gigId }),
      });
      if (!vr.ok && vr.status < 500) {
        const vj = await vr.json().catch(() => ({}));
        toast(vj.error || check.reason);
        await load();
        render();
        return false;
      }
    }
  } catch {}

  if (BUSY) return false;
  BUSY = true;
  try {
    let r = await sb.rpc("mark_gig_fully_staffed", { p_gig_id: gigId });
    if (r.error && /function|schema cache|does not exist/i.test(r.error.message || "")) {
      r = await sb.from("gigs").update({ status: "filled" }).eq("id", gigId);
    }
    if (r.error) {
      toast(r.error.message);
      return false;
    }
    await load();
    confetti(35);
    toast("Gig marked Fully Staffed! All required shift intervals are covered.");
    render();
    return true;
  } finally {
    BUSY = false;
  }
}

function openModifyScheduleModal(appId) {
  const a = S.apps.find((x) => x.id === appId);
  const g = a ? gg(a.gig_id) : null;
  if (!a || !g) return;
  if (a.status !== "Accepted") return toast("Only confirmed shifts can request schedule changes.");
  if (getGigSchedulingMode(g) !== "flexible") {
    return toast("Full-Shift gigs require covering the entire posted schedule.");
  }
  const bounds = getGigBoundsMinutes(g);
  const cur = parseAppTimeWindow(a, g);
  modal(`<h2>🕒 Request Shift Schedule Change</h2>
    <p class="note">${esc(g.t)} · ${fmt(g.d)} · Employer shift bounds: <b>${esc(formatClockLabel(bounds.startTime))} – ${esc(formatClockLabel(bounds.endTime))}</b>.<br>Your confirmed hours stay active until the employer approves your request.</p>
    <form onsubmit="submitScheduleModification(event,${appId})">
      <div class="g2">
        <div>
          <label>New Start Time</label>
          <input type="hidden" name="new_start" id="mod-s" value="${esc(cur.startTime)}">
          <button type="button" class="dtp-trig" onclick="openClockPicker({title:'New Start Time',value:$('#mod-s')?.value,targetId:'mod-s',labelId:'mod-s-lbl'})">
            <span class="dtp-val"><span class="dtp-ico">🕒</span><span id="mod-s-lbl">${esc(formatClockLabel(cur.startTime))}</span></span>
            <span class="dtp-sub">Dial</span>
          </button>
        </div>
        <div>
          <label>New End Time</label>
          <input type="hidden" name="new_end" id="mod-e" value="${esc(cur.endTime)}">
          <button type="button" class="dtp-trig" onclick="openClockPicker({title:'New End Time',value:$('#mod-e')?.value,targetId:'mod-e',labelId:'mod-e-lbl'})">
            <span class="dtp-val"><span class="dtp-ico">🕕</span><span id="mod-e-lbl">${esc(formatClockLabel(cur.endTime))}</span></span>
            <span class="dtp-sub">Dial</span>
          </button>
        </div>
      </div>
      <label style="margin-top:10px">Reason for schedule change (min 5 chars)</label>
      <input name="reason" id="mod-reason" required minlength="5" maxlength="160" placeholder="e.g. Exam moved, available 1:00 PM – 5:00 PM instead">
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
        <button type="submit" class="btn sun">Send Request to Employer</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
}

async function submitScheduleModification(e, appId) {
  e.preventDefault();
  const a = S.apps.find((x) => x.id === appId);
  const g = a ? gg(a.gig_id) : null;
  if (!a || !g) return closeM();
  const newStart = $("#mod-s")?.value;
  const newEnd = $("#mod-e")?.value;
  const reason = ($("#mod-reason")?.value || "").trim();
  if (reason.length < 5) return toast("Please enter a short reason (at least 5 characters).");

  const v = validateScheduleModificationRequest(a, g, newStart, newEnd, {
    studentApps: mine(),
    gigLookup: gg,
  });
  if (!v.ok) return toast(v.reason);

  const minorCheck = checkMinorGigSafety({ ...g, stt: v.startTime, ett: v.endTime }, S.p, Math.max(0, myBookedHoursOn(g.d) - computeApplicationHours(a, g)));
  if (!minorCheck.allowed) return toast(minorCheck.reasons[0]);

  try {
    const { data } = await sb.auth.getSession();
    const token = data?.session?.access_token;
    if (token) {
      const vr = await fetch(apiUrl("/api/shift-validate"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: "modify_schedule", gigId: g.id, appId, startTime: v.startTime, endTime: v.endTime }),
      });
      if (!vr.ok && vr.status < 500) {
        const vj = await vr.json().catch(() => ({}));
        return toast(vj.error || "Requested hours conflict or exceed staffing limits.");
      }
    }
  } catch {}

  const b = e.target.querySelector('button[type="submit"]');
  if (b) b.disabled = true;
  try {
    let r = await sb.rpc("request_schedule_modification", {
      p_app_id: appId,
      p_new_start: v.startTime,
      p_new_end: v.endTime,
      p_reason: reason,
    });
    if (r.error && /function|schema cache|does not exist/i.test(r.error.message || "")) {
      const reqPayload = { start: v.startTime, end: v.endTime, reason, requested_at: new Date().toISOString() };
      r = await sb
        .from("applications")
        .update({ schedule_change_status: "pending", schedule_change_request: reqPayload })
        .eq("id", appId);
      if (r.error && /column|schedule_change/i.test(r.error.message || "")) {
        r = await sb.from("messages").insert({
          gig_id: g.id,
          student_id: a.student_id,
          sender_id: S.user.id,
          body: `[SCHEDULE_CHANGE_REQUEST] Requested shift ${formatClockLabel(v.startTime)} – ${formatClockLabel(v.endTime)} (${v.hours}h): ${reason}`,
        });
      } else if (!r.error && g.eid) {
        await sb.from("notifications").insert({
          user_id: g.eid,
          body: `${myName()} requested a shift change on "${g.t}" (${formatClockLabel(v.startTime)} – ${formatClockLabel(v.endTime)}).`,
          link: "app",
        }).catch(() => {});
      }
    }
    if (r.error) return toast(r.error.message);
    closeM();
    await load();
    toast("Schedule change request sent to employer for approval!");
    render();
  } finally {
    if (b && b.isConnected) b.disabled = false;
  }
}

async function respondScheduleMod(appId, approve) {
  const a = S.apps.find((x) => x.id === appId);
  const g = a ? gg(a.gig_id) : null;
  if (!a || !g) return;
  const req = a.schedule_change_request || {};
  const newStart = req.start || req.new_start;
  const newEnd = req.end || req.new_end;
  if (approve) {
    const gigApps = S.apps.filter((x) => x.gig_id === g.id);
    const v = validateScheduleModificationRequest(a, g, newStart, newEnd, { checkCapacity: true, gigApps });
    if (!v.ok) return toast(v.reason);
  }
  if (BUSY) return false;
  BUSY = true;
  try {
    let r = await sb.rpc("respond_schedule_modification", { p_app_id: appId, p_approve: !!approve });
    if (r.error && /function|schema cache|does not exist/i.test(r.error.message || "")) {
      if (approve) {
        const newAvail = `${fmt(g.d)}, ${t12(newStart)} – ${t12(newEnd)}`;
        r = await sb
          .from("applications")
          .update({
            avail_start: newStart,
            avail_end: newEnd,
            assigned_start: newStart,
            assigned_end: newEnd,
            availability: newAvail,
            schedule_change_status: "approved",
            schedule_change_request: null,
          })
          .eq("id", appId);
        if (r.error && /column|assigned_start|schedule_change/i.test(r.error.message || "")) {
          r = await sb.from("applications").update({ availability: newAvail }).eq("id", appId);
        }
      } else {
        r = await sb
          .from("applications")
          .update({ schedule_change_status: "declined", schedule_change_request: null })
          .eq("id", appId);
      }
      if (!r.error) {
        await sb.from("notifications").insert({
          user_id: a.student_id,
          body: approve
            ? `Your shift change for "${g.t}" was approved (${formatClockLabel(newStart)} – ${formatClockLabel(newEnd)}).`
            : `Your shift change request for "${g.t}" was declined. Your original confirmed schedule stays active.`,
          link: "app",
        }).catch(() => {});
      }
    }
    if (r.error) return toast(r.error.message);
    await recalculateGigFillStatus(g.id);
    await load();
    toast(approve ? "Shift change approved & coverage recalculated!" : "Schedule change declined; original hours kept.");
    render();
  } finally {
    BUSY = false;
  }
}

function openCancelGigModal(gigId) {
  const g = gg(gigId);
  if (!g) return;
  const acceptedCount = S.apps.filter((a) => a.gig_id === gigId && a.status === "Accepted").length;
  modal(`<h2>✖ Cancel Gig Posting</h2>
    <p class="note">${esc(g.t)} · ${fmt(g.d)} — ${acceptedCount ? `<b>${acceptedCount} confirmed worker(s)</b> and any pending applicants will be notified immediately.` : "Open/pending applicants will be notified."} ₱0 platform fee is billed for cancelled shifts.</p>
    <form onsubmit="submitCancelGig(event,${gigId})">
      <label>Cancellation reason (min 5 chars)</label>
      <input name="reason" required minlength="5" maxlength="160" placeholder="e.g. Event postponed due to weather">
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
        <button type="submit" class="btn bad">Confirm Gig Cancellation</button>
        <button type="button" class="btn alt" onclick="closeM()">Keep Gig</button>
      </p>
    </form>`);
}

async function submitCancelGig(e, gigId) {
  e.preventDefault();
  const reason = String(new FormData(e.target).get("reason") || "").trim();
  if (reason.length < 5) return toast("Please enter a short reason (at least 5 characters).");
  const g = gg(gigId);
  const b = e.target.querySelector('button[type="submit"]');
  if (b) b.disabled = true;
  try {
    let r = await sb.rpc("cancel_gig_with_notice", { p_gig_id: gigId, p_reason: reason });
    if (r.error && /function|schema cache|does not exist/i.test(r.error.message || "")) {
      r = await sb.from("gigs").update({ status: "closed" }).eq("id", gigId);
      if (!r.error) {
        const affected = S.apps.filter((a) => a.gig_id === gigId && ["Pending", "Waitlisted", "Accepted"].includes(a.status));
        if (affected.length) {
          await sb.from("applications").update({ status: "Cancelled" }).in("id", affected.map((a) => a.id)).catch(() => {});
          for (const a of affected) {
            await sb.from("notifications").insert({
              user_id: a.student_id,
              body: `Gig "${g?.t || "Shift"}" was cancelled by the employer: ${reason}`,
              link: "app",
            }).catch(() => {});
          }
        }
      }
    }
    if (r.error) return toast(r.error.message);
    closeM();
    await load();
    toast("Gig cancelled & affected applicants notified (₱0 fee).");
    render();
  } finally {
    if (b && b.isConnected) b.disabled = false;
  }
}

function openReplaceWorkerModal(appId) {
  const a = S.apps.find((x) => x.id === appId);
  const g = a ? gg(a.gig_id) : null;
  if (!a || !g) return;
  const win = parseAppTimeWindow(a, g);
  const stuName = S.stu[a.student_id]?.full_name || "Worker";
  const withoutWorker = S.apps.filter((x) => x.gig_id === g.id && x.id !== appId);
  const tl = buildShiftCoverageTimeline(g, S.apps.filter((x) => x.gig_id === g.id));
  const candidates = withoutWorker
    .filter((x) => ["Pending", "Waitlisted"].includes(x.status))
    .map((c) => ({
      app: c,
      name: S.stu[c.student_id]?.full_name || "Gigler",
      fit: evaluateApplicantCoverageFit(c, g, withoutWorker, [], {}),
    }))
    .sort((x, y) => (y.fit.isComplementary ? 1 : 0) - (x.fit.isComplementary ? 1 : 0) || y.fit.fillsGapHours - x.fit.fillsGapHours);

  modal(`<h2>🔁 Replace Worker / Backup List</h2>
    <p class="note">Cancelling <b>${esc(stuName)}</b>'s ${esc(formatClockLabel(win.startTime))}–${esc(formatClockLabel(win.endTime))} shift restores your slot immediately (₱0 fee for the dropped worker).</p>
    <div class="card" style="box-shadow:none;background:var(--pale);margin:8px 0">
      <b>📋 Backup List (${candidates.length} standby applicant${candidates.length === 1 ? "" : "s"}) · Fee-Cap Guarantee</b><br>
      <span class="note">Max platform fee stays capped at <b>₱${FEE * tl.totalWorkerLimit}</b> (${tl.totalWorkerLimit} × ₱${FEE} completed). Swapping in a backup worker never creates an extra ₱${FEE} charge.</span>
    </div>
    <form onsubmit="submitReplaceWorker(event,${appId})">
      <label>Reason (min 5 chars)</label>
      <input name="reason" required minlength="5" maxlength="160" placeholder="e.g. Worker unavailable; swapping shift coverage">
      <label style="margin-top:10px">Promote from Backup List (unchosen / waitlisted applicants)</label>
      <select name="replacement_id">
        <option value="">Just restore open position &amp; reopen gig</option>
        ${candidates.map((c) => `<option value="${c.app.id}" ${c.fit.canAccept ? "" : "disabled"}>${esc(c.name)} · ${esc(c.app.status)} · ${esc(formatClockLabel(c.fit.window.startTime))}–${esc(formatClockLabel(c.fit.window.endTime))} (${c.fit.window.hours}h)${c.fit.isComplementary ? ` — ✨ Covers ${c.fit.fillsGapHours}h` : c.fit.canAccept ? "" : " — Overlaps full slot"}</option>`).join("")}
      </select>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
        <button type="submit" class="btn sun">Confirm Replacement</button>
        <button type="button" class="btn bad" onclick="closeM();openCancelGigModal(${g.id})">✖ Cancel Entire Gig (₱0 fee)</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
}

async function submitReplaceWorker(e, appId) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const reason = String(fd.get("reason") || "").trim();
  const repId = Number(fd.get("replacement_id") || 0) || null;
  if (reason.length < 5) return toast("Please enter a short reason (at least 5 characters).");
  const a = S.apps.find((x) => x.id === appId);
  const g = a ? gg(a.gig_id) : null;
  if (!a || !g) return closeM();

  const b = e.target.querySelector('button[type="submit"]');
  if (b) b.disabled = true;
  try {
    let r = await sb.rpc("replace_unavailable_worker", {
      p_old_app_id: appId,
      p_reason: reason,
      p_new_app_id: repId,
    });
    if (r.error && /function|schema cache|does not exist/i.test(r.error.message || "")) {
      r = await sb.from("applications").update({ status: "Cancelled" }).eq("id", appId);
      if (!r.error) {
        await sb.from("notifications").insert({
          user_id: a.student_id,
          body: `Your booking for "${g.t}" was replaced/cancelled: ${reason}`,
          link: "app",
        }).catch(() => {});
        if (repId) {
          const repApp = S.apps.find((x) => x.id === repId);
          if (repApp) {
            const win = parseAppTimeWindow(repApp, g);
            let r2 = await sb
              .from("applications")
              .update({ status: "Accepted", assigned_start: win.startTime, assigned_end: win.endTime })
              .eq("id", repId);
            if (r2.error && /column|assigned_start/i.test(r2.error.message || "")) {
              r2 = await sb.from("applications").update({ status: "Accepted" }).eq("id", repId);
            }
            if (!r2.error) {
              await sb.from("notifications").insert({
                user_id: repApp.student_id,
                body: `A shift spot opened on "${g.t}" and you have been confirmed (${formatClockLabel(win.startTime)} – ${formatClockLabel(win.endTime)})!`,
                link: "app",
              }).catch(() => {});
            }
          }
        }
      }
    }
    if (r.error) return toast(r.error.message);
    await recalculateGigFillStatus(g.id);
    closeM();
    await load();
    toast(repId ? "Worker replaced & positions updated!" : "Position reopened for new applicants!");
    render();
  } finally {
    if (b && b.isConnected) b.disabled = false;
  }
}

async function submitReasonAction(e, kind, appId) {
  e.preventDefault();
  const reason = String(new FormData(e.target).get("reason") || "").trim();
  if (reason.length < 5) return toast("Please enter a short reason (at least 5 characters).");
  const a = S.apps.find((x) => x.id === appId);
  if (!a) return closeM();
  const g = gg(a.gig_id);
  const wasAccepted = a.status === "Accepted";
  closeM();
  if (kind === "reject") {
    let r = await sb.from("applications").update({ status: "Rejected", rejection_reason: reason }).eq("id", appId);
    if (r.error && /rejection_reason|column/i.test(r.error.message || "")) {
      r = await sb.from("applications").update({ status: "Rejected" }).eq("id", appId);
    }
    if (r.error) return toast(r.error.message);
    if (S.user) {
      await sb.from("messages").insert({ gig_id: a.gig_id, student_id: a.student_id, sender_id: S.user.id, body: `Application update: ${reason}` }).catch(() => {});
    }
    await recalculateGigFillStatus(a.gig_id);
    await load();
    render();
    toast("Application rejected");
  } else if (kind === "withdraw") {
    let r = await sb.from("applications").update({ status: "Withdrawn", withdrawal_reason: reason }).eq("id", appId);
    if (r.error && /withdrawal_reason|column/i.test(r.error.message || "")) {
      r = await sb.from("applications").update({ status: "Withdrawn" }).eq("id", appId);
    }
    if (r.error) return toast(r.error.message);
    if (S.user) {
      await sb.from("messages").insert({ gig_id: a.gig_id, student_id: a.student_id, sender_id: S.user.id, body: `Student withdrew application: ${reason}` }).catch(() => {});
      if (wasAccepted && g?.eid) {
        const win = parseAppTimeWindow(a, g);
        await sb.from("notifications").insert({
          user_id: g.eid,
          body: `Confirmed worker withdrew from "${g.t}" (${formatClockLabel(win.startTime)}–${formatClockLabel(win.endTime)}): ${reason}. Interval capacity has been restored.`,
          link: "app",
        }).catch(() => {});
      }
    }
    await recalculateGigFillStatus(a.gig_id);
    await load();
    render();
    toast(wasAccepted ? "Shift cancelled & slot availability restored" : "Application withdrawn");
  } else if (kind === "noshow") {
    let r = await sb.from("applications").update({ status: "Cancelled", no_show: true, rejection_reason: reason }).eq("id", appId);
    if (r.error && /rejection_reason|column/i.test(r.error.message || "")) {
      r = await sb.from("applications").update({ status: "Cancelled", no_show: true }).eq("id", appId);
    }
    if (r.error) return toast(r.error.message);
    if (S.user) {
      await sb.from("feedback").insert({ name: myName(), email: S.user.email || "employer@giglet.site", topic: "No-Show Attendance Log", message: `App #${appId} marked no-show: ${reason}` }).catch(() => {});
      await sb.from("notifications").insert({
        user_id: a.student_id,
        body: `Your booking for "${g?.t || "shift"}" was marked absent / cancelled: ${reason}`,
        link: "app",
      }).catch(() => {});
    }
    await recalculateGigFillStatus(a.gig_id);
    await load();
    render();
    toast("Marked as absent / no-show (₱0 platform fee) & slot restored");
  }
}

async function promoteWaitlisted(appId) {
  const a = S.apps.find((x) => x.id === appId);
  if (!a) return;
  const g = gg(a.gig_id);
  if (g) {
    const gigApps = S.apps.filter((x) => x.gig_id === g.id);
    const fit = evaluateApplicantCoverageFit(a, g, gigApps, [], {});
    if (!fit.canAccept) {
      return toast(fit.blockReason || "Selected shift intervals are currently full. Wait for an opening or adjust slots.");
    }
  }
  await setApp(appId, "Accepted");
}

function confirmCheckOutPrompt(appId) {
  const a = S.apps.find((x) => x.id === appId);
  const g = a ? gg(a.gig_id) : null;
  const win = a && g ? parseAppTimeWindow(a, g) : null;
  const timing = a && g ? evaluateCheckOutTiming(a, g, new Date()) : { isEarlyExit: false };
  const earlyWarn = timing.isEarlyExit
    ? `<div class="warnbox" style="margin:8px 0"><b>⏰ Early Check-Out Detected (${timing.earlyMinutes} mins before ${esc(formatClockLabel(win?.endTime || ""))})</b><br>Hours worked so far: <b>${timing.actualWorkedHours}h of ${timing.scheduledHours}h</b> · Est. Prorated Pay: <b>₱${timing.proratedPayPhp}</b>. Your employer will be notified to approve prorated pay or flag an unexcused early exit.</div>`
    : "";
  modal(`<h2>🏁 Confirm Shift Check-Out</h2>
    <p class="note">${g ? `${esc(g.t)} · ${esc(g.h)}` : "Active shift"} — confirm you finished your shift cleanly before employer confirmation.</p>
    ${earlyWarn}
    <form onsubmit="submitCheckOutPrompt(event,${appId})">
      <label>Shift completion type</label>
      <select name="kind" required>
        ${!timing.isEarlyExit ? '<option value="Full scheduled shift completed">Full scheduled shift completed</option>' : ""}
        <option value="Early dismissal approved by employer">Early dismissal approved by employer</option>
        <option value="Incomplete shift (left early / emergency)">Incomplete shift (left early / emergency)</option>
      </select>
      <label>${timing.isEarlyExit ? "Reason / handoff note (required for early check-out)" : "Optional handoff note (tools returned, supervisor name)"}</label>
      <input name="note" ${timing.isEarlyExit ? 'required minlength="5"' : ""} maxlength="140" placeholder="e.g. Store closed early per Ate Ana at 6:00 PM">
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button type="submit" class="btn sun">✔ Confirm Check-Out</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
}

async function submitCheckOutPrompt(e, appId) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const kind = String(fd.get("kind") || "").trim();
  const note = String(fd.get("note") || "").trim();
  const a = S.apps.find((x) => x.id === appId);
  const g = a ? gg(a.gig_id) : null;
  const timing = a && g ? evaluateCheckOutTiming(a, g, new Date()) : { isEarlyExit: false };
  closeM();
  const ok = await chk(appId, "checked_out");
  if (ok && a && S.user) {
    const isEarlyExit = timing.isEarlyExit || !/Full scheduled/i.test(kind);
    const earlyTag = isEarlyExit
      ? `[EARLY_CHECKOUT_REQUEST] app:${appId} | hrs:${timing.actualWorkedHours || computeApplicationHours(a, g)} | pay:${timing.proratedPayPhp || appPay(a, g)} | earlyMins:${timing.earlyMinutes || 0} | `
      : "";
    const body = `${earlyTag}Check-out logged (${kind})${note ? ": " + note : ""}`;
    await sb.from("messages").insert({ gig_id: a.gig_id, student_id: a.student_id, sender_id: S.user.id, body }).catch(() => {});
    if (isEarlyExit && g?.eid) {
      await sb.from("notifications").insert({
        user_id: g.eid,
        body: `Early check-out logged on "${g.t}" (${timing.actualWorkedHours || ""}h worked · Est. ₱${timing.proratedPayPhp || ""}). Open Dispatch to approve prorated pay or decline.`,
        link: "app",
      }).catch(() => {});
    }
  }
}

function reportEmployer(empId, empName = "Employer") {
  if (!S.user) return toast("Log in first.");
  modal(`<h2>🚩 Report Suspicious Employer</h2>
    <p class="note">Flag <b>${esc(empName)}</b> for requesting upfront fees, off-platform contact coercion, misleading pay, or unsafe work before accepting any offer.</p>
    <form onsubmit="submitEmployerReport(event,'${escJsAttr(empId)}','${escJsAttr(empName)}')">
      <label>Reason</label>
      <select name="cat" required>
        <option>Asked for upfront registration or GCash fee</option>
        <option>Misleading job title, pay, or hidden duties</option>
        <option>Requested personal contact / inappropriate chat</option>
        <option>Fake business or unsafe workplace concern</option>
      </select>
      <label>Details (min 10 characters)</label>
      <textarea name="details" required minlength="10" placeholder="Describe what happened so Admins can review…"></textarea>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button type="submit" class="btn bad">Submit Employer Report</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
}

async function submitEmployerReport(e, empId, empName) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const cat = String(fd.get("cat") || "").trim();
  const details = String(fd.get("details") || "").trim();
  if (details.length < 10) return toast("Please enter at least 10 characters of detail.");
  const r = await sb.from("feedback").insert({
    name: myName(),
    email: S.user?.email || "student@giglet.site",
    topic: `Employer Report: ${cat}`,
    message: sanitizePublicContactMessage(`Employer ${empName} (${empId}) — ${cat}: ${details}`),
  });
  if (r.error) return toast(r.error.message);
  closeM();
  toast("🚩 Employer report submitted for immediate Admin moderation.");
}

async function requestBizReupload(empId, empName = "Employer") {
  await rpc("admin_verify", { u: empId, v: false });
  await sb.from("notifications").insert({
    user_id: empId,
    body: `Business verification requires a clearer supporting document for ${empName}. Please re-upload a readable DTI/Permit/ID under Employer Verification.`,
  }).catch(() => {});
  toast(`Requested document re-upload from ${empName}.`);
}

// Expose handlers globally for inline event attributes (preserving getter/setter descriptors!)
Object.defineProperties(window, Object.getOwnPropertyDescriptors({
  S, TB, $, act, toast, gg, ss, tdy, chrome, dash,
  go, render, menu, openShareQrModal, setQrTarget, downloadWebsiteQrPng, printWebsiteQrPoster, setLang, setTheme, closeM, confirmBox, confirmYes, logout, logoutAllDevices,
  toggleCaptcha, resetCaptcha, refreshCaptcha, pickCaptcha, saveClassSchedule, openSchoolCompliancePacket, printCompliancePacket,
  openThemeCustomizer, previewThemePreset, updateThemeColorInput, saveSiteThemeNow, resetSiteThemeNow,
  openEmailTemplatesModal, copyAuthTemplate, selectEmailStudioTab, updateEmailBrandingField, updateEmailTemplateField, saveEmailBrandingCustom, resetEmailBrandingCustom, sendTestBrandedEmail, adminSaveMaintBanner,
  refreshEmailVerificationStatus, handleVerifyAction, verifyModal, toggleAlertPref, saveAlertFilters, setDispatchFilter, saveNotificationSettingsPanel, requestBrowserPushPermission, testInstantAlert, dismissInstantBanner, openInstantBannerTarget, openAvailabilityPingModal, sendAvailabilityPing, openAnnounceGigModal, sendGigStudentAlert,
  openFeeInvoiceModal, openWageDisputeModal, submitWageDispute, openReviewDisputeModal, submitReviewDispute,
  reportPassportRecord, submitPassportReport, reportAiAnswer, submitAiAnswerReport,
  verifyPhoneModal, submitPhoneVerify, resendPhoneOtp, openAppealModal, submitSuspensionAppeal,
  requestAccountDeletion, submitAccountDeletion, openCodesOfConduct,
  setTxFilter, setEmpAnalyticsRange,
  openReasonActionModal, submitReasonAction, promoteWaitlisted, submitCheckOutPrompt, submitCheckInOverride,
  confirmCheckOutPrompt, reportEmployer, submitEmployerReport, requestBizReupload, respondEarlyCheckOut,
  pickGapSlot, refreshDetailCoverage, onPostSchedModeChange, onWorkerLimitInput, onSimStaffInput, togglePerkPreset, syncPerksPicker, markGigFilled, openIncreaseLimitModal, submitIncreaseLimit, openAcceptPartialModal, submitAcceptPartial, openAdjustScheduleModal, submitAdjustSchedule, openModifyScheduleModal, submitScheduleModification, respondScheduleMod, openCancelGigModal, submitCancelGig, openReplaceWorkerModal, submitReplaceWorker, previewFinPay,
  setHowTab, setNotifFilter, setMapMode, mapZoom, toggleEmptyPins, setMapFilter, clearMapTown, setMapTown, toggleMapViewMode, focusGigOnMap, togglePinMySpot, clearMyPin,
  detail, tog, apply, syncApplyAvailability, ask, rep, submitRep, checkInPrompt, confirmCheckIn, arrivedSafely,
  postGig, empModeSw, onTownChangePost, geocodeGigPin, editGigLoc, saveGigLoc, destroyPinPicker, tpl, est, g2, rm, performRemoveGig, toggleArchiveGig, toggleEmpArchivedView, hideStudentApp, toggleStuHiddenAppsView, canDeleteStudentApp, deleteStudentApp, ed, saveEd, rpc, setApp, setEmpAppFilter, setEmpAgeFilter, onPostAgePolicyChange, withdrawApp, admReject, admRevoke, admMarkPaid, chk, noShow, togShortlist, compareApps,
  rateStu, openRateStuModal, fin, rateEmp, saveEmpRating, previewPayProof, payModal, savePay, confPay, confirmAllPays, openCashOutModal, submitCashOutRequest, printEarningsReceipt, openFeeSettleModal, submitFeeSettle, confirmFeeSettlement, startGatewayFeeSettlement, openEscrowFundModal, startEscrowCheckout, submitManualEscrowHold, saveEarningsGoal, invitePastStudent, payTo, svEarnPayout, onPayMethodUi, genCashRef, startPayMongoCheckout, checkPayMongoStatus, emerg, pdet, editPD, svPD,
  profile, tsk, svP, svE, togEmail, setupModal, setupRoleSw, syncSetupDob, saveSetup, newC, openConsentNow, copyC, shareC, sigClear, subG, upV, upStuId, viewC, viewDocs,
  lookupGuardianPortal, revokeGuardianPortal, sendGuardianConsentOtp, guardianPage, stopPhoneOtpTimer,
  ecard, viewS, printPassport, openAvatarStudio, selAvaOpt, randAvatarCfg, applyCustomAvatar, uploadProfilePhoto, removeProfilePhoto, toggleResumeContact, svPrefs, svPort, getPrivacy, savePrivacy, subQuiz, postTip, togAvail, pl, setLearnTab, equipGigiHat, syncNow, downloadBackup, copyTxt, retestGoogle, retestOAuth,
  openThread, chat, renderConvs, renderThread, sendInline, qsend, openMsgMenu, closeMsgMenu, editMsg, saveEditMsg, unsendMsgModal, doUnsendAll, doHideForMe, reactMsg, notes, markRead2, deleteNotification, clearAllNotifications, openN,
  openClockPicker, openCalPicker, closeDtp, formatClockLabel, formatDateChipLabel,
  calNav, calToday, calSel, drawList, qFilter, togglePastPreview, clearFilters, loc, calc, bizCalc, updateFeesCalc, terms, priv, openLawInfo, lawLink, ageInfo, ageMsg,
  syncDob, roleSw, gdTog, normalizePhInput, doAuth, onAuthEmailInput, applyEmailTypo, useGmailAliasSignup, goSignupWithEmail, goResetWithEmail, resend, forgot, sendReset, oauthSignIn, saveNewPw, sendFB, faqF, postAnn, aiReview, gset, setSafetyScanPreset, runAdminSafetyScan, testCloudflareConnection,
  setAdmFilter, setAdmSearch, apiOrigin, isAllowedApiOrigin,
  expEarnings, expFees, expAdminRevenue, expApps, docReport, ics,
  get sb() { return sb; },
  get LM() { return LM; },
  set F(v) { F = v; },
  get F() { return F; },
  set MODE(v) { MODE = v; },
  get MODE() { return MODE; },
  set MAP_MODE_F(v) { MAP_MODE_F = v; },
  get MAP_MODE_F() { return MAP_MODE_F; },
  set MS(v) { MS = v; },
  get MS() { return MS; },
  set SHOW_EMPTY_PINS(v) { SHOW_EMPTY_PINS = v; },
  get SHOW_EMPTY_PINS() { return SHOW_EMPTY_PINS; },
  set PIN_SPOT_MODE(v) { PIN_SPOT_MODE = v; },
  get PIN_SPOT_MODE() { return PIN_SPOT_MODE; },
  set HT(v) { HT = v; },
  get HT() { return HT; },
  set NF(v) { NF = v; },
  get NF() { return NF; },
  set SEL(v) { SEL = v; },
  get SEL() { return SEL; },
  set QS(v) { QS = v; },
  get QS() { return QS; },
  set THF(v) { THF = v; },
  get THF() { return THF; },
  set DUP(v) { DUP = v; },
  get DUP() { return DUP; },
  set AUTOV(v) { AUTOV = v; },
  get AUTOV() { return AUTOV; },
}));

async function boot() {
  document.body.insertAdjacentHTML(
    "afterbegin",
    '<div id="ann" role="status"></div>' + SPRITE_SVG
  );
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if ($("#dtp-ov")) closeDtp();
      else if ($("#msg-ctx")) closeMsgMenu();
      else if ($("#mod")) closeM();
    }
  });
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }

  initAnimations();
  initGigiWidget();

  if (!window.supabase) {
    $("#app").innerHTML = '<section class="card"><h2>Could not load</h2><p>The Giglet database library failed to load. Check your internet connection and refresh.</p></section>';
    return;
  }

  // Explicitly persist session in localStorage so refreshing NEVER logs out!
  sb = window.supabase.createClient(SB_URL, SB_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: window.localStorage,
    },
  });

  // Render loading skeleton immediately while Supabase resolves session + data
  render();

  // Surface any OAuth error returned in URL query/hash and clean OAuth tokens once parsed
  const urlParams = new URLSearchParams(location.search);
  if (urlParams.get("q") && !F.q) {
    F.q = String(urlParams.get("q") || "").slice(0, 80);
  }
  const hashParams = new URLSearchParams(location.hash.startsWith("#") ? location.hash.slice(1) : "");
  const oauthErr = urlParams.get("error_description") || hashParams.get("error_description") || "";
  const oauthErrCode = urlParams.get("error_code") || hashParams.get("error_code") || urlParams.get("error") || hashParams.get("error") || "";
  if (oauthErr || oauthErrCode) {
    setTimeout(() => {
      if (!$("#mod")) oauthErrorModal(oauthErr, oauthErrCode);
      toast(oauthErr || oauthErrCode);
    }, 300);
  }

  const hashQuery = location.hash.includes("?") ? location.hash.slice(location.hash.indexOf("?") + 1) : "";
  const hq = new URLSearchParams(hashQuery || location.search.slice(1));
  const paidReturnId = Number(hq.get("paid") || 0);
  const escrowPaidId = Number(hq.get("escrow_paid") || 0);
  const escrowCompleteId = Number(hq.get("escrow_complete") || 0);
  const feePaidFlag = hq.get("fee_paid") === "1";
  const pmSessionId = String(hq.get("session_id") || "").trim();

  if (paidReturnId || escrowPaidId || escrowCompleteId) TB.e = "y";
  if (feePaidFlag) TB.e = "f";

  const oauthBridgeId = String(urlParams.get("oauth_bridge") || "").trim();
  const res = await sb.auth.getSession();
  const sessionData = res?.data;
  S.user = sessionData?.session?.user || null;

  if (oauthBridgeId && sessionData?.session?.access_token && sessionData?.session?.refresh_token) {
    fetch(apiUrl("/api/oauth-bridge"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "complete",
        id: oauthBridgeId,
        access_token: sessionData.session.access_token,
        refresh_token: sessionData.session.refresh_token,
      }),
    }).then((br) => {
      if (br.ok) toast("Signed in! Your preview frame is synced too 🐸");
    }).catch(() => {});
  }

  if (oauthBridgeId || urlParams.has("code") || urlParams.has("error") || hashParams.has("error") || location.hash.includes("access_token=") || paidReturnId || escrowPaidId || escrowCompleteId || feePaidFlag) {
    const cleanR = route();
    const cleanTarget = cleanR === "home" ? "/" : CLEAN_PATH_ROUTES.has(cleanR) ? `/${cleanR}` : `/#${cleanR}`;
    try { history.replaceState(null, "", cleanTarget); } catch {}
  }

  const wasGamePlaying = () => {
    const ov = document.querySelector("#pond-game-root #pg-overlay");
    return !!(ov && ov.style.display === "none");
  };

  await load();
  initRealtimeAlerts();
  if (S.user && role() === "admin" && ["student", "employer", "login", "signup"].includes(route())) {
    history.replaceState(null, "", "/admin");
  }
  if (!wasGamePlaying()) render();
  if (route() === "parents") {
    const pt = new URLSearchParams(location.search).get("token");
    if (pt) lookupGuardianPortal(null, pt);
  }

  if (feePaidFlag && S.user) {
    const tok = sessionData?.session?.access_token;
    const redeemedKey = "redeemed_pm_sessions_" + S.user.id;
    const redeemedList = readStore(redeemedKey, []);
    const alreadyRedeemed =
      !!pmSessionId &&
      (redeemedList.includes(pmSessionId) || getFeeSettlements().some((x) => x.sessionId === pmSessionId));

    if (alreadyRedeemed) {
      toast("This PayMongo fee settlement session was already recorded.");
    } else {
      let verifiedSession = null;
      if (pmSessionId && tok && !pmSessionId.includes("{")) {
        try {
          const vr = await fetch(apiUrl("/api/payout-checkout"), {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${tok}` },
            body: JSON.stringify({ kind: "verify_session", expectedKind: "fee_settlement", sessionId: pmSessionId }),
          });
          const vj = await vr.json().catch(() => ({}));
          if (vr.ok && vj.paid && vj.kind === "fee_settlement" && Number(vj.gigsCount || vj.metadata?.gigsCount || 0) > 0) {
            verifiedSession = vj;
          }
        } catch {}
      }
      if (verifiedSession) {
        const verifiedGigs = Number(verifiedSession.gigsCount || verifiedSession.metadata?.gigsCount || 0);
        const refCode = verifiedSession.referenceNumber || verifiedSession.metadata?.ref || `GIGFEE-${Date.now().toString().slice(-6)}`;
        const amt = verifiedSession.amountPhp > 0 ? verifiedSession.amountPhp : verifiedGigs * FEE;
        const unpaidIds = getUnsettledEmployerAppIds();
        const appsTag = unpaidIds.length ? ` | apps:${unpaidIds.join(",")}` : "";
        if (unpaidIds.length) {
          await sb.rpc("settle_employer_fees_atomic", {
            p_app_ids: unpaidIds,
            p_channel: "PayMongo Gateway",
            p_ref: refCode,
            p_session_id: pmSessionId,
            p_verified_online: true,
          }).catch(() => {});
        }
        await submitStructuredTicketRpc(
          "FEE_SETTLEMENT",
          "Platform Fee Settlement",
          `emp:${S.user.id} | gigs:${verifiedGigs} | amount:${amt} | channel:PayMongo Gateway | ref:${refCode} | session:${pmSessionId}${appsTag}`,
          unpaidIds[0] || null
        ).catch(() => {});
        writeStore(redeemedKey, [pmSessionId, ...redeemedList].slice(0, 50));
        saveFeeSettlements([{ ref: refCode, sessionId: pmSessionId, channel: "PayMongo Gateway", amount: amt, gigs: verifiedGigs, appIds: unpaidIds, createdAt: new Date().toISOString() }, ...getFeeSettlements()]);
        await load();
        confetti(50);
        toast(`💳 Fee settlement ₱${amt} verified & recorded via PayMongo!`);
        render();
      } else {
        toast("Payment session unverified — submit your transaction Ref # under Fees.");
      }
    }
  }

  // Idle session expiration (60 minutes inactivity) for signed-in accounts
  const resetIdleTimer = () => {
    clearTimeout(IDLE_TIMER);
    if (!S.user) return;
    IDLE_TIMER = setTimeout(async () => {
      if (!S.user) return;
      try { await sb.auth.signOut(); } catch {}
      S.user = null;
      S.p = null;
      go("home");
      toast("🔒 Signed out automatically after 60 minutes of inactivity for your security.");
    }, 60 * 60 * 1000);
  };
  ["pointerdown", "keydown", "touchstart"].forEach((evt) => {
    addEventListener(evt, resetIdleTimer, { passive: true });
  });
  resetIdleTimer();

  if (escrowPaidId && S.user && role() === "employer") {
    const tok = sessionData?.session?.access_token;
    if (pmSessionId && tok && !pmSessionId.includes("{")) {
      try {
        const vr = await fetch(apiUrl("/api/payout-checkout"), {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${tok}` },
          body: JSON.stringify({ kind: "verify_session", expectedKind: "escrow_fund", sessionId: pmSessionId }),
        });
        const vj = await vr.json().catch(() => ({}));
        if (vr.ok && vj.paid && vj.kind === "escrow_fund" && Number(vj.appId || vj.metadata?.appId || 0) === escrowPaidId) {
          const escrowRef = String(vj.referenceNumber || `ESC-${escrowPaidId}`).slice(0, 60);
          const fr = await sb.rpc("fund_application_escrow", {
            p_app_id: escrowPaidId,
            p_channel: "PayMongo Gateway",
            p_ref: escrowRef,
            p_session_id: pmSessionId,
            p_amount: null,
            p_include_fee: vj.includeFee !== false,
          });
          if (!fr.error) {
            await load();
            confetti(50);
            toast("🔒 Digital Escrow funded via PayMongo!");
            render();
          } else {
            toast(fr.error.message);
          }
        } else {
          toast("Escrow payment session could not be verified.");
        }
      } catch {
        toast("Could not verify PayMongo escrow session.");
      }
    }
  }

  if (escrowCompleteId && S.user && role() === "employer") {
    const tok = sessionData?.session?.access_token;
    if (pmSessionId && tok && !pmSessionId.includes("{")) {
      try {
        const vr = await fetch(apiUrl("/api/payout-checkout"), {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${tok}` },
          body: JSON.stringify({ kind: "verify_session", expectedKind: "escrow_complete", sessionId: pmSessionId }),
        });
        const vj = await vr.json().catch(() => ({}));
        if (vr.ok && vj.paid && vj.kind === "escrow_complete" && Number(vj.appId || vj.metadata?.appId || 0) === escrowCompleteId) {
          const escApp = S.apps.find((x) => x.id === escrowCompleteId);
          const escrowRef = String(vj.referenceNumber || `GIGCOM-${escrowCompleteId}`).slice(0, 60);
          if (escApp && escApp.status === "Accepted") {
            await sb.rpc("fund_application_escrow", {
              p_app_id: escrowCompleteId,
              p_channel: "PayMongo Gateway",
              p_ref: escrowRef,
              p_session_id: pmSessionId,
              p_amount: null,
              p_include_fee: vj.includeFee !== false,
            }).catch(() => {});
            await load();
            render();
            setTimeout(() => { if (!$("#mod")) openRateStuModal(escrowCompleteId); }, 250);
            toast("🔒 PayMongo escrow funded — confirm rating to stamp Passport & release payout!");
          } else if (escApp && escApp.status === "Completed") {
            await sb.rpc("settle_employer_fees_atomic", {
              p_app_ids: [escrowCompleteId],
              p_channel: "PayMongo Gateway",
              p_ref: escrowRef,
              p_session_id: pmSessionId,
              p_verified_online: true,
            }).catch(() => {});
            await load();
            confetti(50);
            toast("💳 Completion payout & ₱20 fee verified via PayMongo!");
            render();
          }
        } else {
          toast("Escrow completion session could not be verified.");
        }
      } catch {
        toast("Could not verify PayMongo completion session.");
      }
    }
  }

  if (paidReturnId && S.user && role() === "employer") {
    const paidApp = S.apps.find((x) => x.id === paidReturnId);
    if (paidApp && pst(paidApp) === "unpaid") {
      const tok = sessionData?.session?.access_token;
      let payoutVerified = false;
      let verifiedRef = "";
      if (pmSessionId && tok && !pmSessionId.includes("{")) {
        try {
          const vr = await fetch(apiUrl("/api/payout-checkout"), {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${tok}` },
            body: JSON.stringify({ kind: "verify_session", expectedKind: "payout", sessionId: pmSessionId }),
          });
          const vj = await vr.json().catch(() => ({}));
          if (vr.ok && vj.paid && vj.kind === "payout" && Number(vj.appId || vj.metadata?.appId || 0) === paidReturnId) {
            payoutVerified = true;
            verifiedRef = String(vj.referenceNumber || pmSessionId);
          }
        } catch {}
      }
      setTimeout(() => {
        if (!$("#mod")) payModal(paidReturnId, { verifiedRef: payoutVerified ? verifiedRef : "" });
        toast(payoutVerified ? "PayMongo checkout verified! Confirm and notify the Gigler." : "Payment session could not be verified — check your transfer receipt before recording.");
      }, 250);
    }
  }
  if (S.user && needsSetup()) {
    setTimeout(() => { if (!$("#mod")) setupModal(); }, 250);
  }

  sb.auth.onAuthStateChange((ev, ses) => {
    setTimeout(async () => {
      const nu = ses?.user || null;
      const changed = (nu?.id || null) !== (S.user?.id || null);
      S.user = nu;
      if (ev === "PASSWORD_RECOVERY") {
        recov();
        return;
      }
      if (ev === "INITIAL_SESSION" || ev === "TOKEN_REFRESHED" || (ev === "SIGNED_IN" && !changed && S.ready)) {
        if (nu && !S.p) {
          await load();
          if (!wasGamePlaying()) render();
        }
        return;
      }
      if (!nu) {
        S.p = null;
        S.adminDbSyncNeeded = false;
        stopRealtimeAlerts();
      }
      await load();
      if (nu) initRealtimeAlerts();
      const r = route();
      if (ev === "SIGNED_IN" && changed && (r === "login" || r === "signup" || (role() === "admin" && ["student", "employer"].includes(r)))) {
        go(dash());
      } else if (ev === "SIGNED_OUT") {
        go("home");
        render();
      } else if (!wasGamePlaying()) {
        render();
      }
      if (ev === "SIGNED_IN" && nu && needsSetup() && !$("#mod")) {
        setTimeout(() => { if (!$("#mod") && needsSetup()) setupModal(); }, 200);
      }
    }, 0);
  });

  const onRouteChange = async () => {
    const alreadyReady = S.ready;
    render();
    scrollTopSmooth();
    if (S.user || route() !== "home") {
      await load();
      const onGame = route() === "play" || (route() === "learn" && LEARN_TAB === "game");
      if (!$("#mod") && !dirty() && !(alreadyReady && onGame) && !wasGamePlaying()) render();
    }
  };
  const syncCrossTabSession = async () => {
    try {
      const { data } = await sb.auth.getSession();
      const nu = data?.session?.user || null;
      if ((nu?.id || null) !== (S.user?.id || null)) {
        S.user = nu;
        if (!nu) {
          S.p = null;
          stopRealtimeAlerts();
        }
        await load();
        if (nu) {
          initRealtimeAlerts();
          closeM();
          if (["login", "signup", "reset"].includes(route())) go(dash());
          else render();
          if (needsSetup() && !$("#mod")) setTimeout(() => { if (!$("#mod") && needsSetup()) setupModal(); }, 200);
        } else {
          render();
        }
      }
    } catch {}
  };
  addEventListener("storage", (ev) => {
    if (!ev.key || /supabase|auth-token/i.test(ev.key)) syncCrossTabSession();
  });
  addEventListener("focus", syncCrossTabSession);

  addEventListener("hashchange", onRouteChange);
  addEventListener("popstate", onRouteChange);
}

boot();
