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
  generateCheckInCode,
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
  PLUS_PLANS,
  getTierDisplayName,
  checkPlusQuota,
  getActivePlusState,
  parsePlusClaimNote,
  computeSubscriptionRevenue,
  buildGatewayPaymentSummary,
  buildSouthCotabatoPayInsights,
  PRIVATE_VENUE_TAG,
  parseVenuePrivacy,
  buildLocationStorageValue,
  formatPublicLocation,
  DEFAULT_CLASS_SCHEDULE,
  checkClassScheduleConflict,
  TRIAL_PRESETS,
  SUPABASE_PLAN_ACCOUNTS,
  getPlanShowcaseAccountByEmail,
  SITE_THEME_PRESETS,
  normalizeCustomTheme,
} from "./logic.js?v=29";
import { LANGUAGES, getTX } from "./i18n.js?v=29";
import { COURSES, DEFAULT_TIPS, readStore, writeStore } from "./learn.js?v=29";
import { SPRITE_SVG, ic, gigi, heroScene } from "./mascot.js?v=29";
import { initAnimations, runViewAnimations, triggerFrogHop, confetti, scrollTopSmooth } from "./animations.js?v=29";
import { mountPondGame, destroyPondGame } from "./game.js?v=29";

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
const apiOrigin = () => {
  const custom = String(ls("api_base", "") || "").trim().replace(/\/+$/, "");
  if (custom) return custom;
  return isStaticFirebaseHost() ? DEFAULT_CF_API_ORIGIN : "";
};
const apiUrl = (path) => `${apiOrigin()}${path}`;

const S = {
  ready: false,
  user: null,
  p: null,
  gigs: [],
  emp: {},
  apps: [],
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
  safetyAlerts: [],
  adminDbSyncNeeded: false,
  lang: ls("lang", "en"),
  saved: JSON.parse(ls("saved", "[]") || "[]"),
  recent: JSON.parse(ls("recent", "[]") || "[]"),
  band: ls("band", ""),
  verifyDismissed: false,
};

const ADMIN_EMAILS = new Set(["usegiglet.ph+admin@gmail.com", "admin@giglet.site"]);
const isAdminEmail = (u = S.user) => ADMIN_EMAILS.has(String(u?.email || "").trim().toLowerCase());
const ADM_SQL_SYNC = `alter table public.profiles add column if not exists verify_level text default 'manual';
alter table public.profiles add column if not exists consent_status text default 'none';
alter table public.profiles add column if not exists verified boolean default false;
alter table public.profiles add column if not exists birthdate date;
alter table public.profiles add column if not exists suspended boolean default false;
alter table public.profiles add column if not exists app_state jsonb default '{}'::jsonb;
do $$ begin
  alter table public.profiles drop constraint if exists profiles_consent_status_check;
  alter table public.profiles add constraint profiles_consent_status_check check (consent_status in ('none', 'pending', 'submitted', 'verified', 'revoked'));
exception when others then null;
end $$;
insert into public.profiles (id, role, full_name, verified, verify_level, consent_status, birthdate)
select id, 'admin', 'Giglet Admin', true, 'admin', 'none', null
from auth.users
where lower(email) in ('usegiglet.ph+admin@gmail.com', 'admin@giglet.site')
on conflict (id) do update
  set role = 'admin', verified = true, verify_level = 'admin', consent_status = 'none', birthdate = null,
      full_name = case when lower(coalesce(trim(public.profiles.full_name), '')) in ('', 'usegiglet.ph+admin', 'admin', 'gigler') then 'Giglet Admin' else public.profiles.full_name end;`;

let F = {};
let MS = "";
let MAP_MODE_F = "";
let USER_GEO = null;
let SHOW_EMPTY_PINS = true;
let SHOW_PAST_PREVIEW = false;
let TB = { s: "o", e: "o", a: "q" };
let ADM_F = { eStatus: "all", eQuery: "", cStatus: "all", cQuery: "", gStatus: "all", gQuery: "", sStatus: "all", sQuery: "" };
let EMP_APP_F = "all";
let PLUS_CYCLE = "monthly";
let PLAN_ROLE_TAB = "student";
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
const getPlusRaw = () => (S.p?.app_state?.plus && typeof S.p.app_state.plus === "object" ? S.p.app_state.plus : readStore(ukey("plus"), null));
const savePlusRaw = (v) => {
  writeStore(ukey("plus"), v || null);
  if (S.p) {
    S.p.app_state = { ...(S.p.app_state || {}), plus: v || null };
  }
  syncCloudBackup(true);
};
const getUserPlus = (prof = S.p) => {
  let raw = prof === S.p ? getPlusRaw() : prof?.app_state?.plus;
  if (!raw && prof === S.p && S.user?.email) {
    const sc = getPlanShowcaseAccountByEmail(S.user.email);
    if (sc && sc.cycle !== "free") {
      const days = sc.cycle === "weekly" ? 7 : sc.cycle === "yearly" ? 365 : 30;
      raw = {
        status: "active",
        planRole: sc.role,
        cycle: sc.cycle,
        amount: PLUS_PLANS[sc.role]?.cycles?.[sc.cycle]?.price || 49,
        channel: "Supabase Tier Account",
        ref: `SHOWCASE-${sc.cycle.toUpperCase()}`,
        activatedAt: new Date(Date.now() - 3600000).toISOString(),
        expiresAt: new Date(Date.now() + days * 86400000).toISOString(),
      };
    }
  }
  return getActivePlusState({ plus: raw });
};
const getCustomTheme = () => {
  const raw = S.p?.app_state?.customTheme && typeof S.p.app_state.customTheme === "object" ? S.p.app_state.customTheme : readStore(ukey("custom_theme"), null);
  return normalizeCustomTheme(raw);
};
const saveCustomTheme = (nextTheme) => {
  const norm = nextTheme ? normalizeCustomTheme(nextTheme) : null;
  writeStore(ukey("custom_theme"), norm);
  if (S.p) S.p.app_state = { ...(S.p.app_state || {}), customTheme: norm };
  applyTheme();
  syncCloudBackup(true);
};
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
  if (isTrialMode()) {
    const td = getTrialData();
    if (td?.profile) {
      td.profile.app_state = { ...(td.profile.app_state || {}), classSchedule: next };
      saveTrialData(td);
    }
  } else {
    syncCloudBackup(true);
  }
  toast(next.enabled ? "📚 Class schedule protection saved! We will warn you before any school-hour overlap." : "Class hours guard saved (off).");
  render();
}

/* ---------- 8-Tier Trial Sandbox & Pond Shield CAPTCHA ---------- */
const TRIAL_KEY = "g_trial_session_v1";
const getTrialData = () => {
  try {
    const raw = localStorage.getItem(TRIAL_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};
const saveTrialData = (td) => {
  try {
    if (td) localStorage.setItem(TRIAL_KEY, JSON.stringify(td));
    else localStorage.removeItem(TRIAL_KEY);
  } catch {}
};
const isTrialMode = () => !!getTrialData();

function addDaysIso(offset = 1, skipWeekends = false) {
  const dt = new Date();
  dt.setDate(dt.getDate() + offset);
  if (skipWeekends) {
    while (dt.getDay() === 0 || dt.getDay() === 6) dt.setDate(dt.getDate() + 1);
  }
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

function nextSatIso() {
  const dt = new Date();
  const diff = (6 - dt.getDay() + 7) % 7 || 7;
  dt.setDate(dt.getDate() + diff);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

function buildTrialScenario(planRole = "student", cycle = "free") {
  const rk = planRole === "employer" ? "employer" : "student";
  const cyId = ["free", "weekly", "monthly", "yearly"].includes(cycle) ? cycle : "free";
  const isPaid = cyId !== "free";
  const preset = TRIAL_PRESETS.find((x) => x.role === rk && x.cycle === cyId) || TRIAL_PRESETS[0];
  const stuId = "trial-student-001";
  const empId = "trial-employer-001";
  const emp2Id = "trial-employer-002";
  const uid = rk === "student" ? stuId : empId;
  const nowIso = new Date().toISOString();
  const expIso = new Date(Date.now() + (cyId === "weekly" ? 7 : cyId === "yearly" ? 365 : 30) * 86400000).toISOString();
  const plusState = isPaid
    ? { status: "active", planRole: rk, cycle: cyId, amount: PLUS_PLANS[rk].cycles[cyId].price, channel: "Trial Sandbox", ref: `TRIAL-${cyId.toUpperCase()}`, activatedAt: nowIso, expiresAt: expIso }
    : null;

  const satDate = nextSatIso();
  const schoolDayDate = addDaysIso(1, true);
  const yesterdayIso = addDaysIso(-2, false);

  const sampleEmp = {
    [empId]: {
      id: empId,
      name: rk === "employer" ? "Marbel Craft & Trade Co. (Trial)" : "Marbel Craft & Trade Co.",
      verified: true,
      is_plus: rk === "employer" ? isPaid : true,
      municipality: "Koronadal City",
      rating: 4.9,
      done: 14,
    },
    [emp2Id]: {
      id: emp2Id,
      name: "Santos Family Residence",
      verified: true,
      is_plus: false,
      municipality: "Polomolok",
      rating: 4.8,
      done: 5,
    },
  };

  const sampleStu = {
    [stuId]: {
      id: stuId,
      full_name: "Maria Clara (Trial Gigler)",
      municipality: "Koronadal City",
      school: "Koronadal National Comprehensive High School (SHS)",
      age: 19,
      is_plus: rk === "student" ? isPaid : true,
      avg_rating: 4.9,
      done: 4,
      no_shows: 0,
      skills: ["Proactive", "Good communicator", "Punctual", "Tech-savvy", "Creative"],
      game_best: 1450,
      game_coins: 36,
      game_xp: 240,
    },
    "trial-student-002": {
      id: "trial-student-002",
      full_name: "Carlo Dela Cruz",
      municipality: "Polomolok",
      school: "Polomolok National High School",
      age: 17,
      is_plus: false,
      avg_rating: 4.7,
      done: 2,
      no_shows: 0,
      skills: ["Customer service", "Honest", "Punctual"],
      game_best: 820,
      game_coins: 18,
      game_xp: 120,
    },
  };

  const sampleGigs = [
    {
      id: 9001,
      eid: empId,
      t: "Marbel Fiesta Trade Booth Assistant",
      c: "Events & Bazaars",
      m: "Koronadal City",
      loc: "KCC Mall of Marbel Main Atrium, Morales Ave",
      lat: 6.4976,
      lng: 124.8473,
      d: satDate,
      h: "9:00 AM – 1:00 PM",
      hr: 4,
      r: 110,
      n: 3,
      p: "Free merienda + water",
      q: "Friendly, tidy uniform",
      x: "Assist our local craft booth during the Saturday weekend rush. Light indoor setup, greeting visitors, and handing out flyers.",
      st: "open",
      f: true,
      mode: "physical",
      rs: "approved",
      rn: "",
      stt: "09:00",
      ett: "13:00",
    },
    {
      id: 9002,
      eid: emp2Id,
      t: "Grade 7 Math After-School Tutor",
      c: "Tutoring",
      m: "Polomolok",
      loc: `${PRIVATE_VENUE_TAG} Blk 4 Lot 9, Purok Mabuhay, Brgy. Poblacion`,
      lat: 6.2185,
      lng: 125.0642,
      d: schoolDayDate,
      h: "4:00 PM – 6:00 PM",
      hr: 2,
      r: 150,
      n: 1,
      p: "Snacks provided",
      q: "Patient & strong in Grade 7 Math",
      x: "Review fractions and algebra exercises after class hours with a parent present in the living room. Exact house address unlocks only upon acceptance.",
      st: "open",
      f: false,
      mode: "physical",
      rs: "approved",
      rn: "",
      stt: "16:00",
      ett: "18:00",
    },
    {
      id: 9003,
      eid: empId,
      t: "Short-Form Reels & TikTok Video Editor",
      c: "Creative",
      m: "Online",
      loc: "",
      lat: null,
      lng: null,
      d: satDate,
      h: "2:00 PM – 6:00 PM",
      hr: 4,
      r: 140,
      n: 2,
      p: "Flexible remote output · Bonus for viral clip",
      q: "CapCut / Premiere Pro, portfolio link",
      x: "Edit 4 crisp 30-second vertical product reels remotely from home or after class (15+ Online Gig). Clips shared via Google Drive.",
      st: "open",
      f: true,
      mode: "online",
      rs: "approved",
      rn: "",
      stt: "14:00",
      ett: "18:00",
    },
    {
      id: 9004,
      eid: empId,
      t: "Canva Menu & Promo Poster Designer",
      c: "Creative",
      m: "Online",
      loc: "",
      lat: null,
      lng: null,
      d: schoolDayDate,
      h: "5:00 PM – 8:00 PM",
      hr: 3,
      r: 135,
      n: 1,
      p: "Remote · 100% digital GCash payout",
      q: "Clean Canva layout eye (Ages 15+ & All Free-Time Earners)",
      x: "Design 3 summer menu posters and Instagram story promos remotely during your free hours.",
      st: "open",
      f: false,
      mode: "online",
      rs: "approved",
      rn: "",
      stt: "17:00",
      ett: "20:00",
    },
    {
      id: 9005,
      eid: empId,
      t: "Morning Store Inventory Tagging",
      c: "Store Helper",
      m: "Surallah",
      loc: "Surallah Public Market Hardware Stall #12",
      lat: 6.3688,
      lng: 124.7395,
      d: schoolDayDate,
      h: "9:00 AM – 12:00 PM",
      hr: 3,
      r: 95,
      n: 2,
      p: "Lunch included",
      q: "Organized & attentive",
      x: "Morning shift example so you can test the Class Schedule Conflict Guard during weekday school hours (7:30 AM – 3:30 PM).",
      st: "open",
      f: false,
      mode: "physical",
      rs: "approved",
      rn: "",
      stt: "09:00",
      ett: "12:00",
    },
    {
      id: 9006,
      eid: empId,
      t: "Weekend Product Packing & Stickers",
      c: "Packing & Inventory",
      m: "Koronadal City",
      loc: "Koronadal Commercial Hub, Gen. Santos Dr",
      lat: 6.5011,
      lng: 124.8448,
      d: yesterdayIso,
      h: "9:00 AM – 1:00 PM",
      hr: 4,
      r: 100,
      n: 2,
      p: "Merienda included",
      q: "Neat & punctual",
      x: "Completed weekend packing batch for local gift boxes.",
      st: "closed",
      f: false,
      mode: "physical",
      rs: "approved",
      rn: "",
      stt: "09:00",
      ett: "13:00",
    },
  ];

  const sampleApps = [
    {
      id: 9501,
      gig_id: 9001,
      student_id: stuId,
      status: "Accepted",
      availability: `${satDate}, 9:00 AM – 1:00 PM`,
      message: "Hi! Excited to help at the KCC booth on Saturday.",
      created_at: nowIso,
      pay_status: "unpaid",
    },
    {
      id: 9502,
      gig_id: 9006,
      student_id: stuId,
      status: "Completed",
      availability: `${yesterdayIso}, 9:00 AM – 1:00 PM`,
      message: "Ready to pack and label neatly!",
      created_at: new Date(Date.now() - 172800000).toISOString(),
      checked_in: new Date(Date.now() - 150000000).toISOString(),
      checked_out: new Date(Date.now() - 135600000).toISOString(),
      pay_status: "unpaid",
      fee_paid: false,
      rating_quality: 5,
      rating_punctuality: 5,
      rating_attitude: 5,
      feedback: "Super punctual and careful with fragile jars!",
      endorsed: ["Punctual", "Proactive", "Good communicator"],
    },
    {
      id: 9503,
      gig_id: 9003,
      student_id: "trial-student-002",
      status: "Pending",
      availability: `${satDate}, 2:00 PM – 6:00 PM`,
      message: "Hello! Can I assist with product photo tagging?",
      created_at: nowIso,
      pay_status: "unpaid",
    },
  ];

  const sampleMsgs = [
    {
      id: 9801,
      gig_id: 9001,
      student_id: stuId,
      sender_id: empId,
      body: "Hi Maria Clara! Welcome to our Saturday KCC Atrium booth team. Your 4-digit check-in code is ready in your dashboard.",
      created_at: nowIso,
    },
  ];

  const profile =
    rk === "student"
      ? {
          id: stuId,
          role: "student",
          full_name: "Maria Clara (Trial)",
          birthdate: "2006-05-14",
          municipality: "Koronadal City",
          school: "Koronadal National Comprehensive High School (SHS)",
          phone: "09171234567",
          emergency_contact: "Elena Clara (Mother)",
          emergency_phone: "09187654321",
          skills: ["Proactive", "Good communicator", "Punctual", "Tech-savvy", "Creative"],
          verified: true,
          verify_level: "manual",
          consent_status: "none",
          payout_method: "GCash",
          payout_name: "Maria Clara",
          payout_number: "09171234567",
          share_passport: true,
          app_state: {
            plus: plusState,
            goalPhp: 2500,
            classSchedule: { ...DEFAULT_CLASS_SCHEDULE, enabled: true, schoolName: "Koronadal National Comprehensive High School", gradeLevel: "Grade 12 / College Prep" },
            game: { best: 1450, plays: 5, xp: 240, coins: 36, lastScore: 420, hat: isPaid ? "crown" : "cap" },
            certs: ["safety-101", "booth-pro"],
          },
        }
      : {
          id: empId,
          role: "employer",
          full_name: "Benjie Mendoza (Trial)",
          business_name: "Marbel Craft & Trade Co.",
          municipality: "Koronadal City",
          phone: "09179998888",
          verified: true,
          verify_level: "manual",
          consent_status: "none",
          app_state: { plus: plusState },
        };

  return {
    preset,
    role: rk,
    cycle: cyId,
    user: { id: uid, email: `trial+${rk}.${cyId}@giglet.site`, email_confirmed_at: nowIso, user_metadata: { role: rk } },
    profile,
    emp: sampleEmp,
    stu: sampleStu,
    gigs: sampleGigs,
    apps: sampleApps,
    msgs: sampleMsgs,
    privateDetails: {
      9001: { address: "KCC Mall of Marbel Ground Floor Atrium, Booth #4", contact_person: "Ate Rose", contact_number: "09179998888", instructions: "Wear clean white polo or t-shirt and closed shoes." },
      9002: { address: "Blk 4 Lot 9, Purok Mabuhay, Brgy. Poblacion, Polomolok (Yellow Gate)", contact_person: "Mrs. Liza Santos", contact_number: "09182223344", instructions: "Ring doorbell at the main gate; parent will welcome you." },
    },
    notes: [
      { id: 9701, kind: "gig", body: `Trial Sandbox active: testing ${preset.label} (${preset.priceLabel})`, read: false, created_at: nowIso, link: "gig:9001" },
    ],
  };
}

function applyTrialSnapshot() {
  const td = getTrialData();
  if (!td) return false;
  S.user = td.user;
  S.p = td.profile;
  const pubGigs = (S.gigs || []).filter((g) => g.id < 9000);
  const trialIds = new Set((td.gigs || []).map((g) => g.id));
  S.gigs = [...(td.gigs || []), ...pubGigs.filter((g) => !trialIds.has(g.id))];
  S.emp = { ...(S.emp || {}), ...(td.emp || {}) };
  S.stu = { ...(S.stu || {}), ...(td.stu || {}) };
  S.apps = td.apps || [];
  S.msgs = td.msgs || [];
  S.notes = td.notes || [];
  S.cr = null;
  S.crs_me = [];
  S.safetyAlerts = [];
  S.adminDbSyncNeeded = false;
  hydrateCloudBackup();
  S.ready = true;
  return true;
}

function startTrialAccount(planRole = "student", cycle = "free") {
  const td = buildTrialScenario(planRole, cycle);
  saveTrialData(td);
  writeStore(`certs_${td.user.id}`, td.profile.app_state?.certs || []);
  writeStore(`game_${td.user.id}`, td.profile.app_state?.game || { best: 0, plays: 0, xp: 0, coins: 0, lastScore: 0, hat: "" });
  writeStore(`plus_${td.user.id}`, td.profile.app_state?.plus || null);
  writeStore(`class_sched_${td.user.id}`, td.profile.app_state?.classSchedule || DEFAULT_CLASS_SCHEDULE);
  writeStore(`custom_theme_${td.user.id}`, td.profile.app_state?.customTheme || null);
  applyTrialSnapshot();
  applyTheme();
  closeM();
  confetti(40);
  toast(`🧪 Trial Mode active: ${td.preset.icon} ${td.preset.label} (${td.preset.priceLabel})`);
  go(td.role === "employer" ? "employer" : "student");
  render();
}

async function exitTrialAccount() {
  saveTrialData(null);
  S.user = null;
  S.p = null;
  S.apps = [];
  S.msgs = [];
  S.notes = [];
  applyTheme();
  await load();
  toast("Exited Trial Sandbox Mode.");
  go("plans");
  render();
}

let CAPTCHA_ST = { status: "idle", ok: false };
let CAPTCHA_TIMER = null;

function refreshCaptcha(updateDom = true) {
  if (CAPTCHA_TIMER) {
    clearTimeout(CAPTCHA_TIMER);
    CAPTCHA_TIMER = null;
  }
  CAPTCHA_ST = { status: "idle", ok: false };
  if (updateDom) {
    const box = $("#rc-robot-box");
    if (box) box.outerHTML = renderCaptchaBox();
  }
}

function toggleRobotCaptcha() {
  if (CAPTCHA_ST.status === "verifying") return;
  if (CAPTCHA_ST.ok) {
    refreshCaptcha(true);
    return;
  }
  CAPTCHA_ST = { status: "verifying", ok: false };
  const box = $("#rc-robot-box");
  if (box) box.outerHTML = renderCaptchaBox();
  CAPTCHA_TIMER = setTimeout(() => {
    CAPTCHA_ST = { status: "ok", ok: true };
    const b2 = $("#rc-robot-box");
    if (b2) b2.outerHTML = renderCaptchaBox();
  }, 450);
}

function renderCaptchaBox() {
  const isOk = !!CAPTCHA_ST.ok;
  const isVer = CAPTCHA_ST.status === "verifying";
  return `<div class="rc-widget ${isOk ? "verified" : ""}" id="rc-robot-box">
    <div class="rc-left">
      <button type="button" class="rc-chk-btn ${isOk ? "checked" : isVer ? "verifying" : ""}" onclick="toggleRobotCaptcha()" role="checkbox" aria-checked="${isOk ? "true" : "false"}" aria-label="I'm not a robot">
        ${
          isOk
            ? `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="#16A34A" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.5l5 5 10-10.5"/></svg>`
            : isVer
              ? `<span class="rc-spinner" aria-hidden="true"></span>`
              : ""
        }
      </button>
      <span class="rc-label" onclick="toggleRobotCaptcha()">${isVer ? "Verifying…" : "I'm not a robot"}</span>
    </div>
    <div class="rc-brand">
      <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
        <path fill="#1C73E8" d="M16 4a12 12 0 0 1 10.6 6.4l2.2-2.2v8.2h-8.2l3.1-3.1A8 8 0 0 0 8 16H4A12 12 0 0 1 16 4z"/>
        <path fill="#9CA3AF" d="M16 28A12 12 0 0 1 5.4 21.6l-2.2 2.2v-8.2h8.2l-3.1 3.1A8 8 0 0 0 24 16h4a12 12 0 0 1-12 12z"/>
      </svg>
      <span class="rc-brand-title">reCAPTCHA</span>
      <span class="rc-brand-links"><button type="button" onclick="priv()">Privacy</button> · <button type="button" onclick="terms()">Terms</button></span>
    </div>
  </div>`;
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
    plus: getPlusRaw(),
    customTheme: getCustomTheme(),
    goalPhp: getEarningsGoal(),
    classSchedule: getClassSchedule(),
    lang: S.lang,
    updatedAt: new Date().toISOString(),
  };
}

let SYNC_TIMER = null;
function syncCloudBackup(immediate = false) {
  if (!sb || !S.user || !S.p || isTrialMode()) return;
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
  if (cloud.plus && typeof cloud.plus === "object") {
    writeStore(ukey("plus"), cloud.plus);
  }
  if (cloud.customTheme && typeof cloud.customTheme === "object") {
    writeStore(ukey("custom_theme"), normalizeCustomTheme(cloud.customTheme));
  }
  if (cloud.goalPhp) {
    writeStore(ukey("goal"), Number(cloud.goalPhp) || 2500);
  }
  if (cloud.updatedAt) CLOUD_SYNCED_AT = dstr(cloud.updatedAt) || "Synced";
  applyTheme();

  // Push any newly migrated guest/local progress up to Supabase
  if (gCerts.length || (gGame.best || 0) > (cloudGame.best || 0) || mergedSaved.length > (cloud.saved || []).length || !cloud.updatedAt) {
    syncCloudBackup(true);
  }
}

async function syncNow() {
  if (!S.user) return toast("Log in first to sync your account backup.");
  if (isTrialMode()) return toast("🧪 Trial Sandbox active — progress is saved locally in your browser.");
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
  "gigs", "map", "about", "plans", "login", "signup", "reset",
  "inbox", "notifications", "student", "employer", "admin",
  "faq", "safety", "parents", "hire", "contact", "play", "learn",
]);

const ROUTE_SEO = {
  home: ["Giglet – Small Gigs. Big Opportunities.", "Safe, verified one-day physical & online gigs across South Cotabato for students and free-time earners (ages 15–24+). Keep 100% of ₱65+/hr pay and cash out easily."],
  gigs: ["Find Local & Online Gigs in South Cotabato – Giglet", "Browse verified physical booths and online editing/design gigs across South Cotabato for students and free-time earners (15–24+). Keep 100% of your pay."],
  map: ["South Cotabato Pond Map – Live Gigs | Giglet", "Explore open physical booths, stores, and remote online gigs across Koronadal, Polomolok, Tupi, Surallah, and Lake Sebu on an interactive map."],
  hire: ["For Employers – Hire Verified Help | Giglet", "Post verified physical or online gigs in South Cotabato, compare trust-scored Giglers (15–24+), verify 4-digit check-ins, and pay directly via GCash or Cash."],
  learn: ["Learning Corner & Pond Hop – Giglet", "Complete 3-minute job-readiness quizzes, earn verified Giglet Passport XP badges, and play Pond Hop while getting gig-ready."],
  play: ["Pond Hop Arcade – Earn Passport XP | Giglet", "Play Pond Hop inside Giglet to unlock frog hats, Pond Coins, scam-spotter badges, and bonus Passport XP."],
  plans: ["Plans & Pricing (Free Forever Core) – Giglet", "Core student, free-time earner, and employer features stay free forever with ₱0 taken from wages. Unlock Theme Studio, fee waivers, and VIP boosts."],
  safety: ["Safety Center & Minor Protection – Giglet", "How Giglet protects workers 15–24+ under RA 9231, RA 11930, and RA 10173 with verified employers, guardian consent (15–17), and 4-digit check-in codes."],
  parents: ["For Parents, Guardians & Schools – Student Safety | Giglet", "See how parents, schools, and registrars review, approve, and protect students aged 15–17 working outside class hours on Giglet."],
  about: ["About Giglet – Mission, Ethics & Model", "Discover how Giglet connects students and free-time earners (15–24+) with verified local businesses safely using an ethical freemium model."],
  faq: ["Frequently Asked Questions – Giglet", "Answers about 15–24+ eligibility, 15+ online gigs, parent consent, 100% pay, Theme Studio subscriber perks, and employer verification."],
  contact: ["Contact Giglet Support – South Cotabato", "Reach the Giglet team for safety reports, employer verification help, school partnerships, or general feedback."],
  signup: ["Sign Up Free – Giglet", "Join Giglet free as a student or free-time earner (15–24+) or verified local employer to find or post safe one-day physical & online gigs."],
  login: ["Log In – Giglet", "Log in to your Giglet Gigler, employer, or admin account to manage gigs, messages, and payouts."],
  reset: ["Reset Password – Giglet", "Reset your Giglet account password securely via email."],
};

const route = () => {
  const h = location.hash.slice(1);
  if (h && !h.startsWith("access_token=") && !h.startsWith("error=") && !h.startsWith("type=")) {
    return h.split("?")[0];
  }
  const seg = location.pathname.replace(/^\/+|\/+$/g, "").split("/")[0].toLowerCase();
  if (CLEAN_PATH_ROUTES.has(seg)) return seg;
  return "home";
};
const go = (r) => {
  const clean = String(r || "home").replace(/^#/, "").split("?")[0] || "home";
  if (clean === "home" || CLEAN_PATH_ROUTES.has(clean)) {
    const target = clean === "home" ? "/" : `/${clean}`;
    try {
      if (location.pathname !== target || location.hash) {
        history.pushState(null, "", target);
      }
      render();
      scrollTopSmooth();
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
    .filter((g) => g.st === "open" && !S.emp[g.eid]?.suspended && g.d >= tdy())
    .sort((a, b) => (b.f ? 1 : 0) - (a.f ? 1 : 0));

const role = () => {
  if (S.p?.role === "admin" || isAdminEmail(S.user)) return "admin";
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
const amt = (a) => (gg(a.gig_id) ? P(gg(a.gig_id)) : 0);
const filled = (g) => S.apps.filter((a) => a.gig_id === g.id && ["Accepted", "Completed"].includes(a.status)).length;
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
  if (r === "admin" || isAdminEmail(S.user)) return false;
  if (!S.p.municipality) return true;
  if (r === "student" && !S.p.birthdate) return true;
  return false;
};
const setupBanner = () =>
  needsSetup()
    ? `<div class="setup-banner"><div><h3>Finish your Giglet profile</h3><p class="note">Add your account role, town${role() === "student" ? ", and birthdate (15+)" : ""} to unlock everything.</p></div><button class="btn sun" onclick="setupModal()">Complete setup</button></div>`
    : "";
const trChip = (id) => {
  const t = trust(S.stu[id]);
  return t == null ? '<span class="chip">New Gigler</span>' : `<span class="chip v">Trust ${t}</span>`;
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
const PHA =
  'type="tel" inputmode="numeric" maxlength="11" minlength="11" pattern="09[0-9]{9}" placeholder="09XXXXXXXXX" title="11-digit mobile number starting with 09" oninput="this.value=this.value.replace(/\\D/g,\'\')"';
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
  document.body.append(m);
  document.body.style.overflow = "hidden";
  setTimeout(() => m.firstChild?.focus?.({ preventScroll: true }), 30);
}

function closeM() {
  closeDtp();
  closeMsgMenu();
  if (POST_MAP && !$("#post-pin-map")) destroyPinPicker();
  $("#mod")?.remove();
  document.body.classList.remove("printing-resume");
  document.body.classList.remove("printing-packet");
  CONFIRM_CB = null;
  document.body.style.overflow = "";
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
    const r = await sb.from("announcements").select("*").eq("active", true).order("id", { ascending: false }).limit(1);
    S.ann = r.data?.[0] || null;
  } catch {
    S.ann = null;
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
    try {
      const gr = await Promise.all([
        sb.from("gigs").select("*").order("created_at", { ascending: false }),
        sb.from("employer_public").select("*"),
      ]);
      if (gr[0].error) throw gr[0].error;
      S.gigs = (gr[0].data || []).map((g) => ({
        id: g.id,
        eid: g.employer_id,
        t: g.title,
        c: g.category,
        m: g.municipality,
        loc: g.location_address || "",
        lat: g.lat != null ? Number(g.lat) : null,
        lng: g.lng != null ? Number(g.lng) : null,
        d: g.work_date,
        h: g.hours_text,
        hr: +g.hours,
        r: +g.rate,
        n: g.slots,
        p: g.perks || "—",
        q: g.requirements || "—",
        x: g.description || "",
        st: g.status,
        f: !!g.featured,
        mode: g.mode || "physical",
        rs: g.review_status || "approved",
        rn: g.review_note || "",
        stt: g.start_time,
        ett: g.end_time,
      }));
      S.emp = {};
      (gr[1].data || []).forEach((e) => { S.emp[e.id] = e; });
    } catch (pubErr) {
      if (!isTrialMode()) throw pubErr;
      S.gigs = [];
      S.emp = {};
    }

    if (isTrialMode()) {
      applyTrialSnapshot();
      return;
    }

    if (!S.user) {
      S.p = null;
      S.adminDbSyncNeeded = false;
      S.apps = [];
      S.msgs = [];
      S.notes = [];
      S.stu = {};
      S.profs = [];
      S.reps = [];
      return;
    }

    const [pr, ap, ms, nt, st] = await Promise.all([
      sb.from("profiles").select("*").eq("id", S.user.id).maybeSingle(),
      sb.from("applications").select("*").order("created_at", { ascending: false }),
      sb.from("messages").select("*").order("created_at"),
      sb.from("notifications").select("*").order("created_at", { ascending: false }).limit(40),
      sb.from("student_public").select("*"),
    ]);
    S.p = pr.data;
    const shouldPromoteAdmin = isAdminEmail(S.user) && S.p?.role !== "admin";
    if (!S.p || shouldPromoteAdmin) {
      try {
        await sb.rpc("ensure_profile");
        const pr2 = await sb.from("profiles").select("*").eq("id", S.user.id).maybeSingle();
        if (pr2.data) S.p = pr2.data;
      } catch {}
    }
    if (!S.p) {
      const md = S.user.user_metadata || {};
      const adm = isAdminEmail(S.user);
      const sc = getPlanShowcaseAccountByEmail(S.user.email);
      S.p = {
        id: S.user.id,
        role: adm ? "admin" : sc ? sc.role : (md.role || "student"),
        full_name: adm ? "Giglet Admin" : sc ? sc.label : (md.full_name || md.name || (S.user.email || "Gigler").split("@")[0]),
        business_name: adm ? null : sc?.role === "employer" ? sc.label : (md.business_name || null),
        birthdate: adm ? null : sc?.role === "student" ? (md.birthdate || "2004-06-15") : (md.birthdate || null),
        municipality: md.municipality || "Koronadal City",
        consent_status: sc?.role === "student" ? "verified" : "none",
        verified: adm || !!sc,
        skills: [],
      };
    } else {
      const sc = getPlanShowcaseAccountByEmail(S.user.email);
      if (sc) {
        S.p.role = sc.role;
        S.p.verified = true;
        if (sc.role === "student" && !S.p.birthdate) S.p.birthdate = "2004-06-15";
        if (sc.role === "student") S.p.consent_status = "verified";
      }
    }
    S.adminDbSyncNeeded = isAdminEmail(S.user) && S.p?.role !== "admin";
    S.apps = ap.data || [];
    S.msgs = ms.data || [];
    S.notes = nt.data || [];
    S.stu = {};
    (st.data || []).forEach((s) => { S.stu[s.id] = s; });

    hydrateCloudBackup();
    const scPlusAcct = getPlanShowcaseAccountByEmail(S.user.email);
    if (scPlusAcct && S.p) {
      if (scPlusAcct.cycle === "free") {
        if (S.p.app_state?.plus) S.p.app_state = { ...S.p.app_state, plus: null };
      } else if (!getUserPlus(S.p).active) {
        const days = scPlusAcct.cycle === "weekly" ? 7 : scPlusAcct.cycle === "yearly" ? 365 : 30;
        const scPlus = {
          status: "active",
          planRole: scPlusAcct.role,
          cycle: scPlusAcct.cycle,
          amount: PLUS_PLANS[scPlusAcct.role]?.cycles?.[scPlusAcct.cycle]?.price || 49,
          channel: "Supabase Tier Account",
          ref: `SHOWCASE-${scPlusAcct.cycle.toUpperCase()}`,
          activatedAt: new Date(Date.now() - 3600000).toISOString(),
          expiresAt: new Date(Date.now() + days * 86400000).toISOString(),
        };
        S.p.app_state = { ...(S.p.app_state || {}), plus: scPlus };
      }
    }

    if (role() === "admin" && !S.adminDbSyncNeeded) {
      const [a, b] = await Promise.all([
        sb.from("profiles").select("*"),
        sb.from("reports").select("*").order("id", { ascending: false }),
      ]);
      S.profs = a.data || [];
      S.reps = b.data || [];
    } else if (role() === "admin") {
      S.profs = [];
      S.reps = [];
    }
    await loadExtra();
  } catch (e) {
    console.error("Load error:", e);
    toast("Could not load data. Check your connection and refresh.");
  } finally {
    S.ready = true;
  }
}

async function act(p, ok) {
  if (isTrialMode()) {
    if (ok) toast(`🧪 Trial Mode: ${ok}`);
    render();
    return true;
  }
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
  if (!S.user || isTrialMode()) return false;
  let changed = false;
  try {
    const reqs = [
      sb.from("messages").select("*").order("created_at"),
      sb.from("notifications").select("*").order("created_at", { ascending: false }).limit(40),
    ];
    if (includeApps) {
      reqs.push(sb.from("applications").select("*").order("created_at", { ascending: false }));
    }
    const [ms, nt, ap] = await Promise.all(reqs);
    if (ms?.data) S.msgs = ms.data;
    if (nt?.data) S.notes = nt.data;
    if (includeApps && ap?.data) {
      const prevSig = S.apps.map((a) => `${a.id}:${a.status}:${a.pay_status}:${a.pay_method || ""}:${a.pay_ref || ""}`).join("|");
      const nextSig = ap.data.map((a) => `${a.id}:${a.status}:${a.pay_status}:${a.pay_method || ""}:${a.pay_ref || ""}`).join("|");
      if (prevSig !== nextSig) {
        S.apps = ap.data;
        changed = true;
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

  // Announcement + Trial Sandbox + email verification reminder banner
  let banners = "";
  const tdNow = getTrialData();
  if (tdNow) {
    banners += `<div class="trial-banner">
      <span>🧪 <b>Trial Sandbox: ${esc(tdNow.preset?.icon || "")} ${esc(tdNow.preset?.label || "Demo")} (${esc(tdNow.preset?.priceLabel || "Free")})</b> · Interactive preview (no live database writes)</span>
      <div class="trial-banner-actions">
        <button type="button" class="btn sm sun" onclick="go('plans')">Switch Tier</button>
        <button type="button" class="btn sm alt" onclick="exitTrialAccount()">Exit Trial Mode</button>
      </div>
    </div>`;
  }
  if (S.ann) {
    banners += `<div class="annbar">📢 ${esc(S.ann.body)}</div>`;
  }
  if (S.user && !isTrialMode() && !S.user.email_confirmed_at && !S.verifyDismissed) {
    banners += `<div class="verify-banner">
      <span>📧 Please verify <b>${esc(S.user.email)}</b> using the confirmation link in your inbox.</span>
      <button class="btn sm sun" onclick="resend('${escJsAttr(S.user.email)}')">Resend email</button>
      <button class="btn sm alt" onclick="S.verifyDismissed=true;chrome()" aria-label="Dismiss reminder">×</button>
    </div>`;
  }
  $("#ann").innerHTML = banners;

  // Role-specific desktop nav links (PDF #12 & #15!)
  let navLinks = "";
  if (!userRole) {
    navLinks =
      nv("gigs", tx.nav.find) +
      nv("map", tx.nav.map) +
      nv("learn", "Learn") +
      nv("plans", "Plans") +
      nv("hire", tx.nav.hire) +
      nv("safety", tx.nav.safety);
  } else if (userRole === "student") {
    navLinks =
      nv("student", tx.nav.dashboard) +
      nv("gigs", tx.nav.find) +
      nv("map", tx.nav.map) +
      nv("learn", "Learn") +
      nv("plans", "Plans") +
      nv("safety", tx.nav.safety);
  } else if (userRole === "employer") {
    navLinks =
      `<button class="lk dk ${r === "employer" && TB.e !== "p" && TB.e !== "a" ? "on" : ""}" onclick="TB.e='o';go('employer');render()">${tx.nav.dashboard}</button>` +
      `<button class="lk dk ${r === "employer" && TB.e === "p" ? "on" : ""}" onclick="TB.e='p';go('employer');render()">${tx.nav.postGig}</button>` +
      `<button class="lk dk ${r === "employer" && TB.e === "a" ? "on" : ""}" onclick="TB.e='a';go('employer');render()">${tx.nav.applicants}</button>` +
      nv("map", tx.nav.map) +
      nv("plans", "Plans");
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
  const myPlus = u ? getUserPlus(S.p) : { active: false };
  document.body.classList.toggle("vip-mode", !!myPlus.active);
  const plusNavChip = myPlus.active
    ? `<button type="button" class="plus-badge dk" onclick="openPlusModal('${userRole === "employer" ? "employer" : "student"}','${escJsAttr(myPlus.cycle)}')" title="Active Giglet Plus Plan">💎 ${esc(getTierDisplayName(userRole === "employer" ? "employer" : "student", myPlus))}</button>`
    : "";
  $("#nav").innerHTML = `
    <div class="logo" role="link" tabindex="0" aria-label="Giglet home" onclick="go('home')" onkeydown="if(event.key==='Enter')go('home')">
      <img class="logo-img" src="/assets/gigi-logo.png" alt="Giglet 3D Gigi mascot" width="38" height="38">
      <span>Giglet</span>
      <button class="age" onclick="event.stopPropagation();ageInfo()" aria-label="Age requirements 15+">15+</button>
    </div>
    ${navLinks}
    ${ageChipHtml}
    ${plusNavChip}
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
      ["gigs", "search", "Gigs"],
      ["map", "map", "Map"],
      ["inbox", "chat", "Chats"],
    ];
  } else if (userRole === "student") {
    tbItems = [
      ["student", "dash", "Dash"],
      ["gigs", "search", "Gigs"],
      ["map", "map", "Map"],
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

  // Hide Gigi chat FAB for Admins (PDF #12)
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

  // Localized footer with clean crawlable URLs for sitelinks
  const ft = document.querySelector("footer");
  if (ft) {
    const fl = (k, label) =>
      `<a href="/${k}" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();go('${k}');}">${label}</a>`;
    ft.className = "foot";
    ft.innerHTML = `<div class="wrap"><div class="cols">
      <div><h4 style="display:flex;align-items:center;gap:8px"><img class="logo-img" src="/assets/gigi-logo.png" alt="" width="28" height="28" style="width:28px;height:28px"><span>Giglet</span></h4><p class="note">${esc(tx.footer.desc)}</p></div>
      <div><h4>${esc(tx.footer.students)}</h4>${fl("gigs", esc(tx.nav.find))}${fl("map", esc(tx.nav.map))}${fl("learn", "Learning Corner")}${fl("parents", "For parents")}</div>
      <div><h4>${esc(tx.footer.employers)}</h4>${fl("hire", esc(tx.nav.hire))}${u ? fl(dash(), "Open Dashboard") : fl("signup", esc(tx.nav.signup))}</div>
      <div><h4>${esc(tx.footer.help)}</h4>${fl("plans", "Plans &amp; Pricing")}${fl("safety", esc(tx.nav.safety))}${fl("faq", esc(tx.footer.faq))}${fl("contact", esc(tx.footer.contact))}</div>
      <div><h4>${esc(tx.footer.legal)}</h4><a href="#" onclick="terms();return false">${esc(tx.footer.terms)}</a><a href="#" onclick="priv();return false">${esc(tx.footer.privacy)}</a>${fl("about", esc(tx.nav.about))}</div>
    </div><p class="note" style="margin-top:18px">© ${new Date().getFullYear()} Giglet · South Cotabato, Philippines · ${esc(tx.brand.tagline)}</p></div>`;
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
  const roleBadgeLabel = userRole === "student" ? "Gigler (Student / Free-Time Earner)" : userRole === "employer" ? "Verified Employer Hub" : userRole === "admin" ? "🛡️ Platform Admin" : "Member";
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
    ${I("search", tx.nav.find, "closeM();go('gigs')")}
    ${I("map", tx.nav.map, "closeM();go('map')")}
    ${I("book", "Learning Corner & Tips", "closeM();go('learn')")}
    ${I("star", "💎 Plans &amp; Subscriptions", "closeM();go('plans')")}
    ${userRole !== "student" ? I("wallet", tx.nav.hire, "closeM();go('hire')") : ""}
    ${I("users", "For parents", "closeM();go('parents')")}
    ${I("shield", "Safety Center", "closeM();go('safety')")}
    ${I("info", "FAQ & help", "closeM();go('faq')")}
    ${I("mail", "Contact us", "closeM();go('contact')")}
    <div class="row" style="border:0">
      <span>${ic("globe")} Language</span>
      <select aria-label="Language" style="width:auto" onchange="setLang(this.value)">
        ${LANGUAGES.map(([k, n]) => `<option value="${k}" ${S.lang === k ? "selected" : ""}>${n}</option>`).join("")}
      </select>
    </div>
    <div class="row" style="border:0">
      <span>🌓 Theme</span>
      <span><button class="btn sm ${ls("theme", "light") === "dark" ? "alt" : "sun"}" onclick="setTheme('light')">Light</button> <button class="btn sm ${ls("theme", "light") === "dark" ? "sun" : "alt"}" onclick="setTheme('dark')">Dark</button></span>
    </div>
    ${u ? `<div class="row" style="border:0"><span>✉️ Email alerts</span><button class="btn sm alt" onclick="togEmail()">${u.email_notifs === false ? "Off · turn on" : "On · turn off"}</button></div>` : ""}
    ${u ? `<button class="btn bad" style="width:100%;margin-top:12px" onclick="logout()">${ic("out")} ${esc(tx.nav.out)}</button>` : ""}
  `);
}

function setLang(lang) {
  S.lang = lang;
  ss("lang", lang);
  closeM();
  render();
  toast(`Language: ${T().langName}`);
}

function setTheme(m) {
  ss("theme", m);
  applyTheme();
  closeM();
}
function applyTheme() {
  const isDark = ls("theme", "light") === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  const root = document.documentElement.style;
  const ct = !isDark && S.user && getUserPlus(S.p).active ? getCustomTheme() : null;
  if (ct) {
    root.setProperty("--bg", ct.bg);
    root.setProperty("--card", ct.card);
    root.setProperty("--pale", ct.pale);
    root.setProperty("--forest", ct.accent);
    root.setProperty("--forest-deep", ct.deep);
    root.setProperty("--sun", ct.sun);
    root.setProperty("--sun-deep", ct.sun);
    root.setProperty("--band-bg", ct.band);
    root.setProperty("--band-bd", ct.deep);
    root.setProperty("--ink", "#1C271E");
  } else {
    ["--bg", "--card", "--pale", "--forest", "--forest-deep", "--sun", "--sun-deep", "--band-bg", "--band-bd", "--ink"].forEach((k) =>
      root.removeProperty(k)
    );
  }
}
applyTheme();

function selectSiteThemePreset(presetId) {
  if (!S.user || !getUserPlus(S.p).active) {
    toast("👑 Subscribe to any Student or Employer Plus pass to unlock Giglet Theme Studio!");
    go("plans");
    return;
  }
  const preset = SITE_THEME_PRESETS.find((x) => x.id === presetId);
  if (!preset) return;
  if (preset.id === "default") {
    saveCustomTheme(null);
    toast("Theme reset to Classic Pond 🌿");
  } else {
    saveCustomTheme({ ...preset, presetId: preset.id, enabled: true });
    toast(`${preset.icon} ${preset.name} website theme applied!`);
  }
  render();
  if ($("#mod .theme-studio-card")) profile();
}

function setCustomThemeColor(key, val) {
  if (!S.user || !getUserPlus(S.p).active) {
    toast("👑 Theme Studio is an exclusive subscriber perk!");
    return;
  }
  const cur = getCustomTheme() || { ...SITE_THEME_PRESETS[0], presetId: "default", enabled: true };
  saveCustomTheme({ ...cur, [key]: val, enabled: true });
}

function resetCustomSiteTheme() {
  if (!S.user || !getUserPlus(S.p).active) return;
  saveCustomTheme(null);
  toast("Restored default Giglet Pond colors 🌿");
  render();
  if ($("#mod .theme-studio-card")) profile();
}

function renderThemeStudio(context = "dashboard") {
  const unlocked = !!(S.user && getUserPlus(S.p).active);
  const cur = getCustomTheme() || { ...SITE_THEME_PRESETS[0], presetId: "default" };
  const colorFields = [
    ["bg", "Page Background"],
    ["accent", "Buttons & Theme"],
    ["card", "Card Surface"],
    ["pale", "Soft Panel Tint"],
    ["band", "Hero / Passport Banner"],
  ];
  return `<div class="card theme-studio-card" style="margin-top:16px">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap">
      <div>
        <span class="plus-badge">${unlocked ? "👑 Subscriber Exclusive Unlocked" : "🔒 Subscriber Exclusive Perk"}</span>
        <h3 style="margin:6px 0 2px">🎨 Giglet Theme Studio — Customize Every Website Color</h3>
        <p class="note" style="margin:0">${unlocked ? "Pick a curated palette or customize Giglet's background, buttons, cards, and banners live across every page!" : "Ordinary free accounts use Classic Pond green. Paid subscribers unlock full color customization for the whole website!"}</p>
      </div>
      ${
        unlocked
          ? `<button type="button" class="btn sm alt" onclick="resetCustomSiteTheme()">↺ Reset Default</button>`
          : `<button type="button" class="btn sm sun" onclick="closeM();${S.user ? `openPlusModal('${role() === "employer" ? "employer" : "student"}','monthly')` : "go('plans')"}">💎 Unlock from ₱19/wk →</button>`
      }
    </div>
    <div class="theme-swatch-grid">
      ${SITE_THEME_PRESETS.map((pr) => {
        const isSel = unlocked && (cur.presetId === pr.id && cur.bg === pr.bg);
        return `<button type="button" class="theme-swatch-btn ${isSel ? "on" : ""}" ${unlocked ? "" : 'title="Subscriber exclusive perk"'} onclick="selectSiteThemePreset('${pr.id}')">
          <span class="theme-swatch-dots">
            <i style="background:${pr.bg}"></i>
            <i style="background:${pr.accent}"></i>
            <i style="background:${pr.sun}"></i>
          </span>
          <span>${pr.icon} ${esc(pr.name)}</span>
        </button>`;
      }).join("")}
    </div>
    <div class="theme-picker-row" ${unlocked ? "" : 'style="opacity:0.65"'}>
      ${colorFields
        .map(
          ([k, lbl]) => `<label class="theme-color-field">
            <span>${esc(lbl)}</span>
            <input type="color" value="${esc(cur[k] || SITE_THEME_PRESETS[0][k])}" ${unlocked ? `oninput="setCustomThemeColor('${k}',this.value)" onchange="setCustomThemeColor('${k}',this.value)"` : "disabled"}>
          </label>`
        )
        .join("")}
    </div>
    ${context === "plans" && !unlocked ? `<p class="note" style="margin:10px 0 0">✨ Switch to any paid tier (Sprout Pass ₱19/wk, Pond VIP ₱49/mo, Boost ₱79/wk, or Partner Pro ₱199/mo) or test via Showcase accounts below to paint the entire Giglet site your own colors!</p>` : ""}
  </div>`;
}

async function logout() {
  closeM();
  if (isTrialMode()) {
    await exitTrialAccount();
    return;
  }
  try { await sb.auth.signOut(); } catch {}
  S.user = null;
  S.p = null;
  S.apps = [];
  S.msgs = [];
  S.notes = [];
  applyTheme();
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
  const hrs = effHrs(g);
  const totalPay = calculatePay(g);
  const spotsLeft = Math.max(0, (g.n || 1) - filled(g));
  const isPast = !!(g.d && g.d < tdy());
  const tx = T();
  const vp = parseVenuePrivacy(g.loc);
  const modeLabel = g.mode === "online" ? "💻 Online · 15+ & All Ages" : "🏢 Physical · 15+";
  const whereLine = g.mode === "online" ? "💻 Online · Remote (Ages 15+)" : `📍 ${esc(formatPublicLocation(g, own || acceptedMe))}`;
  const privacyChip = g.mode === "online" ? '<span class="venue-privacy-badge online">💻 Remote Online</span>' : vp.isPrivate ? '<span class="venue-privacy-badge priv">🔒 Private Residence</span>' : '<span class="venue-privacy-badge pub">📍 Public Booth/Venue</span>';
  return `<div class="card interactive-card anim-card gig-card">
    <div class="gig-top">
      <span class="gig-cat-label">${CI[g.c] || "🧰"} ${esc(g.c)}</span>
      <div class="gig-badges">
        ${g.f ? '<span class="chip sun">⭐ Featured</span>' : ""}
        ${S.emp[g.eid]?.is_plus ? '<span class="plus-badge">💎 Partner</span>' : ""}
        ${ver(g) ? '<span class="chip v">✔ Verified</span>' : '<span class="chip" style="border-style:dashed">Pending</span>'}
        ${privacyChip}
        ${isPast ? '<span class="chip warn">📅 Past date</span>' : ""}
        ${g.st !== "open" ? `<span class="chip">${g.st === "filled" ? "Full" : "Closed"}</span>` : spotsLeft === 0 ? '<span class="chip">Full</span>' : ""}
        ${own ? `<span class="chip">${filled(g)}/${g.n} filled</span>` : ""}
        ${g.rs === "flagged" ? '<span class="chip warn">Under review</span>' : ""}
      </div>
    </div>
    <h3 style="margin:0 0 4px">${esc(g.t)}</h3>
    <div class="note">${esc(en(g))}${ver(g) ? " ✔" : ""} · ${whereLine}${r ? ` · ⭐ ${r}` : ""}</div>
    <div class="gig-meta-line">
      📅 ${fmt(g.d)} · ${esc(g.h)} (${hrs} hr${hrs === 1 ? "" : "s"}) · ${modeLabel}<br>
      👥 ${g.st === "open" && !isPast ? `${spotsLeft}/${g.n} open` : `${g.n} ${esc(tx.gigs.needed)}`}${g.p && g.p !== "—" ? " · 🎁 " + esc(g.p) : ""}<br>
      💳 ${esc(tx.gigs.directPay)}
    </div>
    <div class="gig-paybar">
      <div class="pay">₱${g.r}/hr</div>
      <span class="note" style="font-weight:800;font-variant-numeric:tabular-nums">≈ ₱${totalPay} total</span>
    </div>
    <div class="gig-actions">
      <button class="btn sm" onclick="detail(${g.id})">${esc(tx.gigs.viewGig)}</button>
      <button class="btn sm alt" onclick="tog(${g.id})">${s ? `<span class="stary">★</span> ${esc(tx.gigs.saved)}` : `<span class="stary">☆</span> ${esc(tx.gigs.save)}`}</button>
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
    ["search", "Browse", "Filter by town, date, pay, physical or online."],
    ["chat", "Ask first", "Message the employer. No one-click blind applying."],
    ["check", "Get confirmed", "Accepted? Private meeting details & check-in code unlock."],
    ["clock", "Do the gig", "Check in and out inside the app, plus safety ping."],
    ["star", "Get paid & rated", "Confirm direct pay, earn Giglet Passport stamps and reviews."],
  ],
  e: [
    ["leaf", "Sign up & verify", "Upload a permit or valid ID for the ✔ badge."],
    ["booth", "Post a gig", "Start from a template and preview total cost upfront."],
    ["users", "Pick your team", "Compare Gigler skills, trust scores, and reviews."],
    ["wallet", "Pay directly", "GCash, Maya, bank, or cash. Record with optional receipt."],
    ["star", "Rate & rebook", "Endorse skills and invite great Giglers back."],
  ],
};

const WHY = [
  ["shield", "Verified employers", "Admins review permits and IDs. Unverified gigs are clearly labeled."],
  ["users", "Guardian-approved", "Ages 15–17 need verified parent ID, consent, and signature."],
  ["chat", "In-app chat", "Ask questions safely without sharing your personal phone number."],
  ["clock", "Verified check-in", "4-digit gig-day check-in codes and timestamps track attendance."],
  ["wallet", "Payments tracked", "Methods, references, and receipts confirmed by both sides."],
  ["star", "Two-way reviews", "Employers and Giglers rate each other after every completed gig."],
  ["leaf", "Giglet Passport", "A shareable, printable work record you can attach to your CV."],
  ["map", "South Cotabato Map", "Spot open gigs by town on street, satellite, or terrain maps."],
];

const FAQ = [
  ["s", "How do I know I got the job?", "You get a clickable notification and your status changes to Accepted. Private meeting details unlock."],
  ["s", "Is Giglet free for Giglers (students)?", "Yes! Giglers keep 100% of the advertised pay. Only employers pay a ₱20 service fee per completed gig (or ₱0 on Employer Plus)."],
  ["s", "How old do I need to be?", "15 or older. Ages 15–17 need a parent or guardian to approve through a private link. Under 15 cannot join."],
  ["s", "How do you make sure students only work during free time and not skip classes?", "Students declare their school class hours (e.g., 7:30 AM – 3:30 PM Mon–Fri) inside Minor Safety & Calendar. Giglet automatically warns or flags any shift overlapping class hours so students strictly work before/after class, during vacant periods, or on weekends."],
  ["s", "Can 15–17 students and 18–24+ users take online gigs like video editing or Canva design?", "Yes! Verified users aged 15+—both students (with 3-doc guardian consent & daytime 6 AM–8 PM limits) and 18–24+ free-time earners—can take 💻 Online (Remote) gigs like CapCut/Reels editing, Canva design, social media, and data encoding."],
  ["s", "How do I get paid?", "The employer pays you directly by cash, GCash, Maya, MariBank, or bank transfer. They record it, and you confirm receipt."],
  ["s", "What is the Giglet Passport?", "A verified record of your completed gigs, ratings, skills, and endorsements with a shareable public link and printable CV view."],
  ["s", "What if a gig looks like a scam?", "Never pay a fee to get a gig. Tap Report on the gig or chat—admins and the AI Safety Monitor review reports and suspend bad actors immediately."],
  ["p", "How does Giglet coordinate with schools, principals, and the registrar?", "Giglet requires students to upload their School ID / Certificate of Enrollment for anti-spoofing review, enforces the student's declared class schedule, and provides a 1-click Printable School, Registrar & Guardian Verification Packet under Safety & Parents."],
  ["p", "How do you guarantee there is zero child labor or abuse?", "Under DOLE DO 149-16 and RA 9231, ages under 15 are blocked, 15–17 are restricted to daytime light work (6 AM–8 PM, max 8 hrs/day, no hazardous venues, outside class hours), and every chat is scanned in real time under RA 11930."],
  ["p", "What do you collect from parents?", "Name, phone, address, valid ID photo, live selfie, signature, and emergency notes—stored privately for verification and emergencies only under RA 10173."],
  ["p", "Which gigs can a 15–17 year old take?", "Light, non-hazardous, daytime physical or online gigs (such as booth help, encoding, Canva, or video editing) up to 8 hours/day outside class hours, 6 AM–8 PM only."],
  ["p", "Can I withdraw my consent?", "Yes. Parents/guardians can contact us anytime and an admin revokes consent immediately."],
  ["e", "How do I get the Verified badge?", "Upload a business permit or valid ID in your Employer dashboard. Once reviewed, your ✔ Verified badge goes live."],
  ["e", "Are private home tutoring addresses hidden on the map?", "Yes! Employers can check Private Residence/Home Venue when posting. Only the town area shows publicly on Find Gigs & Map—the exact street address unlocks only after acceptance in chat."],
  ["e", "What is the minimum pay?", "Giglet requires at least ₱65/hr to align with Region XII daily minimum wage standards."],
  ["g", "Which towns are covered?", "Koronadal City, Banga, Tantangan, Norala, Surallah, Tupi, Polomolok, T'boli, Lake Sebu, Sto. Niño, and Tampakan—plus remote online gigs for all ages 15–24+."],
];
const FG = { s: "Giglers (Students & Free-Time Earners)", p: "Parents, Schools & Protection", e: "Employers", g: "General" };

const views = {
  home() {
    const tx = T();
    const L = live();
    const gd = [...L].filter(ver).sort((a, b) => b.r - a.r)[0];
    const towns = Object.keys(MU).map((m) => [m, L.filter((g) => g.m === m).length]);
    const catCount = (c) => L.filter((g) => g.c === c).length;

    return `
      <div class="hero">
        <div>
          <span class="chip sun hero-anim">${ic("leaf")} ${esc(tx.brand.chip)}</span>
          <h1 class="hero-anim">${esc(tx.brand.tagline)}</h1>
          <p class="hero-anim">${esc(tx.brand.sub)}</p>
          <form class="sb hero-anim" onsubmit="event.preventDefault();F={q:$('#hq').value,m:$('#hm').value};go('gigs')" role="search">
            <input id="hq" placeholder="${esc(tx.home.searchPh)}" aria-label="Search gigs">
            <select id="hm" aria-label="Town">
              <option value="">${esc(tx.home.allTowns)}</option>
              ${Object.keys(MU).map((m) => `<option>${m}</option>`).join("")}
            </select>
            <button class="btn coral">${esc(tx.home.findBtn)}</button>
          </form>
          <p class="note hero-anim">${esc(tx.home.popular)}: ${["booth", "tutor", "encoder", "packing"]
            .map((k) => `<a href="/gigs" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();F={q:'${k}'};go('gigs');}" style="margin:0 4px">${k}</a>`)
            .join(" · ")}</p>
          <div class="trust hero-anim">
            <span class="good">${ic("shield")} ${esc(tx.home.trust1)}</span>
            <span class="good">${ic("users")} ${esc(tx.home.trust2)}</span>
            <span class="good">${ic("wallet")} ${esc(tx.home.trust3)}</span>
          </div>
        </div>
        <div class="hero-anim">${heroScene()}</div>
      </div>

      ${
        !S.ready
          ? skelStats()
          : `<div class="g4">
              <div class="card stat interactive-card">${esc(tx.home.statOpen)}<b data-count="${L.length}">${L.length}</b></div>
              <div class="card stat interactive-card">${esc(tx.home.statEmp)}<b data-count="${Object.values(S.emp).filter((e) => e.verified).length}">${Object.values(S.emp).filter((e) => e.verified).length}</b></div>
              <div class="card stat interactive-card">${esc(tx.home.statTowns)}<b data-count="${new Set(L.map((g) => g.m)).size}">${new Set(L.map((g) => g.m)).size}</b></div>
              <div class="card stat interactive-card">${esc(tx.home.statCats)}<b data-count="${CATS.length}">${CATS.length}</b></div>
            </div>`
      }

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
            <span class="chip v" style="margin:0 0 6px">💻 Digital &amp; Remote Gigs (Open to 15+ &amp; All Free-Time Earners)</span>
            <h3 style="margin:0 0 4px">Physical booths OR Online Creative &amp; Editing Gigs — built for students &amp; 15–24+ free-time earners!</h3>
            <p class="note" style="margin:0">Turn skills in <b>Video Editing (Reels/TikTok)</b>, <b>Canva Design</b>, <b>Social Media</b>, and <b>Encoding</b> into ₱100–₱150/hr side income during study breaks or weekends (15–17 work daytime hours with guardian consent; 18–24+ anytime).</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn sm sun" onclick="F={mo:'online'};go('gigs')">💻 Browse Online Gigs</button>
            <button type="button" class="btn sm alt" onclick="role()==='employer'?(TB.e='p',go('employer'),render()):go('hire')">Post Online Gig →</button>
          </div>
        </div>
      </section>

      ${
        !S.ready
          ? ""
          : gd
            ? `<section><div class="band anim-card"><span class="chip sun">⭐ ${esc(tx.home.gigOfDay)}</span><h2>${esc(gd.t)} · ₱${gd.r}/hr</h2><p>${esc(en(gd))} in ${esc(gd.m)} on ${fmt(gd.d)} (${effHrs(gd)} hrs ≈ ₱${P(gd)}).</p><button class="btn sun" onclick="detail(${gd.id})">${esc(tx.home.seeThisGig)}</button></div></section>`
            : `<section><div class="band anim-card"><h2>${esc(tx.home.beFirstEmp)}</h2><p>${esc(tx.home.beFirstDesc)}</p><button class="btn sun" onclick="go('signup')">${esc(tx.nav.signup)}</button></div></section>`
      }

      <section>
        <h2>${esc(tx.home.freshGigs)}</h2>
        ${
          !S.ready
            ? skelCards(3)
            : `<div class="grid">${L.slice(0, 6).map(card).join("") || `<div class="card" style="grid-column:1/-1;text-align:center">${gigi("happy", "cap", 88)}<h3>New gigs drop daily across South Cotabato</h3><p class="note">${esc(tx.home.noGigsYet)} Explore Learning Corner, play Pond Hop for bonus XP, or sign up for gig alerts.</p><p style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn sun" onclick="go('learn')">🎓 Learning Corner</button><button class="btn alt" onclick="go('play')">🐸 Play Pond Hop</button><button class="btn alt" onclick="go('signup')">Get Gig Alerts</button></p></div>`}</div>
               <p style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap"><button class="btn alt" onclick="go('gigs')">${esc(tx.home.seeAllGigs)}</button><button class="btn alt" onclick="go('play')">🐸 Play Pond Hop Mini-Game</button></p>`
        }
      </section>

      <section>
        <h2>${esc(tx.home.howWorks)}</h2>
        <div class="tgl" id="how-tgl" role="tablist" aria-label="How Giglet works">
          <button type="button" role="tab" aria-selected="${HT === "s" ? "true" : "false"}" class="${HT === "s" ? "on" : ""}" onclick="setHowTab('s')">${esc(tx.home.forStudents)}</button>
          <button type="button" role="tab" aria-selected="${HT === "e" ? "true" : "false"}" class="${HT === "e" ? "on" : ""}" onclick="setHowTab('e')">${esc(tx.home.forEmployers)}</button>
        </div>
        <div class="g4" id="how-steps" style="margin-top:20px">
          ${HOW[HT].map(
            ([i, a, b], k) =>
              `<div class="card step interactive-card anim-card"><span class="n">${k + 1}</span><span class="ibox ${ICOL[k % 4]}">${ic(i)}</span><h3>${a}</h3><p class="note">${b}</p></div>`
          ).join("")}
        </div>
      </section>

      <section>
        <h2>${esc(tx.home.whyTitle)}</h2>
        <div class="g4">
          ${WHY.map(
            ([i, a, b], k) =>
              `<div class="card interactive-card anim-card"><span class="ibox ${ICOL[k % 4]}">${ic(i)}</span><h3>${a}</h3><p class="note">${b}</p></div>`
          ).join("")}
        </div>
      </section>

      <section>
        <h2>${esc(tx.home.cmpTitle)}</h2>
        <div class="card tw">
          <table class="cmp">
            <tr><th></th><th>Giglet</th><th>Facebook posts</th></tr>
            ${[
              "Employers checked by admins",
              "Guardian consent for minors (15–17)",
              "Private in-app chat",
              "4-digit check-in / check-out record",
              "Payment tracking & receipts",
              "Verified ratings & reviews",
              "Shareable Giglet Passport",
            ]
              .map((r) => `<tr><td>${r}</td><td class="good">${ic("check")}</td><td class="badx">${ic("x")}</td></tr>`)
              .join("")}
          </table>
        </div>
      </section>

      <section>
        <h2>${esc(tx.home.exploreTitle)}</h2>
        <div class="g4">
          ${towns
            .map(
              ([m, n]) =>
                `<button class="card cat interactive-card anim-card" onclick="F={m:'${escJsAttr(m)}'};go('gigs')"><span class="ibox ${ICOL[m.length % 4]}">${ic("pin")}</span><span class="cat-title" style="font-size:1.05rem">${esc(m)}</span><span class="cat-cnt">${n} ${esc(tx.home.gigSuffix)}</span></button>`
            )
            .join("")}
        </div>
      </section>

      <section>
        <h2>${esc(tx.home.scenariosTitle)}</h2>
        <p class="note">${esc(tx.home.scenariosSub)}</p>
        <div class="g4">
          ${[
            ["Maria, 19 · Gigler", "College student in Koronadal City", "Takes a Saturday booth gig between classes, earns ₱360, and earns her first 5-star Passport stamp."],
            ["Mang Ben · Employer", "Bakery owner in Surallah", "Needs 3 packers for a holiday order. Posts at night using a template, confirms a team by morning."],
            ["Jon, 17 · Gigler", "Grade 12 student in Polomolok", "His mother approves via phone link in 2 minutes so he can hop into safe daytime gigs."],
          ]
            .map(([a, b, c], k) => `<div class="card interactive-card anim-card"><span class="ibox ${ICOL[k + 1]}">${ic("user")}</span><h3>${a}</h3><div class="note"><b>${b}</b></div><p>${c}</p></div>`)
            .join("")}
        </div>
      </section>

      <section>
        <div class="band anim-card" style="display:grid;gap:16px;grid-template-columns:auto 1fr;align-items:center">
          ${gigi("happy", "shield", 90)}
          <div>
            <h2 style="margin:0 0 6px">${esc(tx.home.safetyTitle)}</h2>
            <p style="margin:0 0 10px">${esc(tx.home.safetyDesc)} Built with <b>Class Hours Guard</b> and School Registrar &amp; Principal compliance under DOLE DO 149-16 &amp; RA 9231.</p>
            <p style="display:flex;gap:8px;flex-wrap:wrap;margin:0">
              <button class="btn sun" onclick="go('safety')">${esc(tx.home.visitSafety)}</button>
              <button class="btn alt" onclick="openSchoolCompliancePacket()">🏫 School &amp; Gov Compliance Packet</button>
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
        <h2>📖 Student Step-by-Step Guide (From Sign Up to Cash Out)</h2>
        <p class="note">New to Giglet? Follow these 5 simple steps to work safely across South Cotabato and keep 100% of your pay:</p>
        <div class="g4" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">
          ${[
            ["1. Verify Age & School ID", "Confirm your birthdate (must be 15+) and upload your School ID or valid Gov ID under Minor Safety for anti-spoofing verification."],
            ["2. Parent Consent (15–17)", "Minors generate a private consent link in 1 tap so a parent/guardian submits their Valid ID, Selfie Photo, and Signature."],
            ["3. Ask & Apply Safely", "Filter verified local businesses by town & pay (₱65+/hr). Message the employer inside Giglet first — never pay fees."],
            ["4. 4-Digit Check-In & Work", "When Accepted, venue details & your 4-digit check-in code unlock. Tap Check In on arrival and Send Safe Ping."],
            ["5. Cash Out 100% Pay", "Tap 💸 Cash Out on completed gigs for GCash, Maya, MariBank, Bank, or Cash — then print your Resume Passport & Receipt."],
          ]
            .map(([t, d], idx) => `<div class="card step interactive-card anim-card"><span class="n">${idx + 1}</span><h3>${t}</h3><p class="note">${d}</p></div>`)
            .join("")}
        </div>
      </section>

      <section>
        <div class="band anim-card" style="text-align:center">
          ${
            S.user
              ? `<h2>Welcome back, ${esc(myName().split(" ")[0])}! 🐸</h2>
                 <p>${role() === "employer" ? "Manage your applicants, gig pins, and completed payouts in your Employer dashboard." : role() === "admin" ? "Review pending verifications and monitor Minor Protection alerts from the Admin queue." : "100% free for Giglers — hop into open South Cotabato gigs or print your Resume Passport."}</p>
                 <p style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:10px 0 0">
                   <button class="btn sun" onclick="go('${dash()}')">Open My Dashboard →</button>
                   ${role() === "employer"
                     ? `<button class="btn alt" onclick="TB.e='p';go('employer');render()">Post a New Gig</button>`
                     : role() === "admin"
                       ? `<button class="btn alt" onclick="TB.a='mprot';go('admin');render()">🛡️ Minors Protection</button>`
                       : `<button class="btn alt" onclick="go('gigs')">Browse Open Gigs</button>`}
                 </p>`
              : `<h2>${esc(tx.home.readyTitle)}</h2>
                 <p>${esc(tx.home.readySub)}</p>
                 <button class="btn sun" onclick="go('signup')">${esc(tx.home.signStudent)}</button>
                 <button class="btn sun" onclick="go('hire')">${esc(tx.home.imEmployer)}</button>`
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
      <p class="note">${esc(tx.gigs.note)}</p>
      <div class="filter-grid">
        <input id="fq" placeholder="${esc(tx.gigs.searchPh)}" aria-label="Search gigs">
        <select id="fm" aria-label="Filter by town"><option value="">${esc(tx.gigs.allTowns)}</option>${Object.keys(MU).map((m) => `<option>${m}</option>`).join("")}</select>
        <select id="fc" aria-label="Filter by category"><option value="">${esc(tx.gigs.allCats)}</option>${CATS.map((m) => `<option>${m}</option>`).join("")}</select>
        <select id="fmo" aria-label="Filter by mode"><option value="">${esc(tx.gigs.allModes)}</option><option value="physical">${esc(tx.gigs.physicalOnly)}</option><option value="online">${esc(tx.gigs.onlineOnly)}</option></select>
        <input type="hidden" id="fd" value="${esc(F.d || "")}">
        <div class="dtp-trig-wrap">
          <button type="button" class="dtp-trig" id="fd-btn" onclick="openCalPicker({title:'Filter gigs by date',value:$('#fd')?.value,allowClear:true,targetId:'fd',labelId:'fd-lbl',syncFn:(val)=>{F.d=val;if($('#fd-clr'))$('#fd-clr').style.display=val?'':'none';drawList();}})" aria-label="Filter by date">
            <span class="dtp-val"><span class="dtp-ico">📅</span><span id="fd-lbl">${F.d ? esc(formatDateChipLabel(F.d)) : "Any date"}</span></span>
            <span class="dtp-sub">Pick</span>
          </button>
          <button type="button" class="dtp-clear-btn" id="fd-clr" style="display:${F.d ? "" : "none"}" onclick="F.d='';if($('#fd'))$('#fd').value='';if($('#fd-lbl'))$('#fd-lbl').textContent='Any date';this.style.display='none';drawList();" aria-label="Clear date filter">×</button>
        </div>
        <select id="fr" aria-label="Minimum hourly rate"><option value="">${esc(tx.gigs.anyRate)}</option>${[65, 80, 100, 120].map((x) => `<option value="${x}">₱${x}+/hr</option>`).join("")}</select>
        <select id="fo" aria-label="Sort gigs"><option value="r">${esc(tx.gigs.sortRate)}</option><option value="d">${esc(tx.gigs.sortDate)}</option><option value="p">${esc(tx.gigs.sortPay)}</option></select>
        <div class="filter-checks">
          <label><input type="checkbox" id="fv"> ${esc(tx.gigs.verifiedOnly)}</label>
          <label><input type="checkbox" id="fs"> ${esc(tx.gigs.savedOnly)}</label>
          <button type="button" class="btn sm alt" onclick="clearFilters()">${esc(tx.gigs.clearFilters)}</button>
        </div>
      </div>
      <div class="qfilter-bar">
        <div class="qfilter-pills" role="group" aria-label="Quick filters">
          <button type="button" class="qpill" data-qf="all" onclick="qFilter('all')">All</button>
          <button type="button" class="qpill" data-qf="physical" onclick="qFilter('physical')">🏢 Physical</button>
          <button type="button" class="qpill" data-qf="online" onclick="qFilter('online')">💻 Online (Editing / Canva · 15+)</button>
          <button type="button" class="qpill" data-qf="verified" onclick="qFilter('verified')">✔ Verified</button>
          <button type="button" class="qpill" data-qf="rate100" onclick="qFilter('rate100')">₱100+/hr</button>
        </div>
        <div id="gigs-count" class="gigs-count" style="margin:0"></div>
      </div>
      <div class="online-promo-band" style="margin:10px 0 14px;padding:12px 16px">
        <span>💻 <b>Online &amp; Flexible Free-Time Gigs (Ages 15–24+)!</b> Filter by <i>Online</i> for remote Video Editing, Canva Design, Social Media &amp; Encoding shifts alongside local South Cotabato booths.</span>
        <button type="button" class="btn sm sun" onclick="qFilter('online')">Filter Online Gigs</button>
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
      <p class="note">${esc(tx.map.sub)}</p>
      <div class="tabs" id="map-ctrl-tabs">
        ${[["s", tx.map.street], ["a", tx.map.sat], ["t", tx.map.terr]].map(([k, n]) => `<button type="button" class="btn sm map-mode-btn ${MODE === k ? "sun" : "alt"}" data-mapmode="${k}" onclick="setMapMode('${k}')">${n}</button>`).join("")}
        <button type="button" class="btn sm alt" onclick="mapZoom(1)" aria-label="Zoom in">＋</button>
        <button type="button" class="btn sm alt" onclick="mapZoom(-1)" aria-label="Zoom out">－</button>
        <button type="button" class="btn sm alt" id="map-near-btn" onclick="loc()">${esc(tx.map.nearMe)}</button>
        <button type="button" class="btn sm ${PIN_SPOT_MODE ? "sun" : "alt"}" id="map-pin-spot-btn" onclick="togglePinMySpot()">${PIN_SPOT_MODE ? "🎯 Tap Map to Pin…" : USER_GEO ? "📍 Move My Pin" : "📍 Pin My Spot"}</button>
        ${USER_GEO ? `<button type="button" class="btn sm alt" onclick="clearMyPin()">✕ Clear Pin</button>` : ""}
        <button type="button" class="btn sm ${SHOW_EMPTY_PINS ? "sun" : "alt"}" id="map-empty-btn" onclick="toggleEmptyPins()">${esc(tx.map.showEmpty)}</button>
        ${role() === "employer" ? `<button type="button" class="btn sm sun" onclick="TB.e='p';go('employer');render()">➕ Post & Pin Gig</button>` : ""}
      </div>
      ${PIN_SPOT_MODE ? `<div class="pin-banner">🎯 <b>Location Pinner Active:</b> Tap anywhere on the map below to drop your personal pin and sort nearby gigs by exact distance. <button type="button" class="btn sm alt" onclick="togglePinMySpot()">Cancel</button></div>` : USER_GEO ? `<div class="pin-banner ok">📍 <b>Location Pinned (${USER_GEO[0].toFixed(4)}, ${USER_GEO[1].toFixed(4)})</b> — Drag your blue pin anytime to re-center distances.</div>` : ""}
      <div class="map-split">
        <div>
          <div id="lm" class="lm ${PIN_SPOT_MODE ? "pin-crosshair" : ""}"></div>
          <p id="mn" class="note"></p>
        </div>
        <div class="card">
          <div style="display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:10px">
            <h3 style="margin:0" id="mh"></h3>
            <button type="button" class="btn sm alt" id="map-all-towns" style="display:${MS ? "inline-flex" : "none"}" onclick="clearMapTown()">All towns</button>
          </div>
          <div id="map-modes" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
            ${[["", "All"], ["physical", "🏢 Physical"], ["online", "💻 Online"]].map(([k, l]) => `<button type="button" class="btn sm ${MAP_MODE_F === k ? "sun" : "alt"}" data-mode="${k}" onclick="setMapFilter('${k}')">${l}</button>`).join("")}
          </div>
          <div class="map-panel" id="ml"></div>
        </div>
      </div>
    </section>`;
  },

  about() {
    return `<section>
      <h2>About Giglet</h2>
      <div class="card">
        <p><b>What is Giglet?</b> A hyperlocal micro-employment platform connecting South Cotabato students (<b>Giglers</b>) with verified local businesses for short, flexible, one-day gigs.</p>
        <p><b>The problem:</b> Giglers need flexible income between classes, local businesses need reliable short-term help, and unverified social media job posts carry real safety risks.</p>
        <p><b>Mission:</b> Help Giglers hop into safe work, learn real skills, and build a verified Giglet Passport while studying.</p>
      </div>
      <h2 style="margin-top:22px">Safety and the law</h2>
      <div class="card">
        <p class="note" style="margin:0 0 8px">Tap any Republic Act below to read how Giglet enforces it and open the official government reference:</p>
        <ul>
          <li><b>${lawLink("10173", "RA 10173 (Data Privacy Act of 2012)")}:</b> minimal collection, private guardian records, and deletion on request.</li>
          <li><b>${lawLink("9231", "RA 9231 (Child Labor Protections)")}:</b> under 15 cannot work; ages 15–17 are restricted to light, daytime, non-hazardous work (max 8 hours/day).</li>
          <li><b>${lawLink("11930", "RA 11930 (Anti-OSAEC &amp; Anti-CSAEM)")}:</b> in-app chat, hidden personal contact details, and one-tap reporting.</li>
        </ul>
      </div>
      <h2 style="margin-top:22px">How Giglet earns &amp; Labor compliance</h2>
      <div class="card">
        <p>Giglet uses an <b>Ethical Freemium Model</b>: core accounts, applying, posting, chat, map, safety check-ins, and 100% wage Cash Out stay <b>completely free</b> for every student and employer.</p>
        <p>Pay-as-you-go employers pay a flat <b>₱${FEE} service fee per completed gig</b> (₱0 to post, ₱0 cut from Giglers). Employers or students can also pick an <b>optional Weekly, Monthly, or Yearly Giglet Plus pass</b> for convenience upgrades.</p>
        <p>Minimum pay is set at <b>₱${MIN_RATE}/hr</b> to respect Region XII (SOCCSKSARGEN) daily minimum wage standards.</p>
      </div>
      <h2 style="margin-top:22px">💚 Why Subscriptions Are Optional (Ethical Freemium — Never Paywalled)</h2>
      <div class="card">
        <ul>
          <li><b>₱0 Commission from Students:</b> Giglet never takes a cut from student wages. Students keep 100% of every peso earned.</li>
          <li><b>Free Core Forever:</b> Students get 5 free applications/day (~150/month) and Employers get 5 active gigs at a time — plenty for normal use while preventing spam floods.</li>
          <li><b>Power-User Convenience Only:</b> Optional Plus passes (starting at ₱19/wk) serve busy businesses and high-frequency applicants who want unlimited volume, Auto-Featured pins, and ₱0 per-gig fee waivers — which helps fund hosting and AI safety monitoring so free accounts stay free.</li>
        </ul>
      </div>
      <h2 style="margin-top:22px">Optional Giglet Plus Plans (Weekly · Monthly · Yearly)</h2>
      <div class="card">
        <p class="note" style="margin-top:0"><b>100% optional upgrades:</b> Free users can still access every core feature on Giglet. Subscribers simply unlock convenience boosts and badges.</p>
        ${plusPromoGridHtml()}
      </div>
      <h2 style="margin-top:22px">Business model, Profit &amp; Break-Even Calculator</h2>
      <div class="card">
        <p class="note" style="margin-top:0"><b>Why Giglet stays profitable ("Hindi malulugi"):</b> Serverless hosting on Cloudflare Pages + Supabase starts at ₱0/mo and scales cleanly near ₱1,500/mo, with zero payment-gateway cuts or escrow risk because employers pay Giglers directly.</p>
        <div class="g4">
          <div><label>Completed gigs per month</label><input type="number" id="b1" value="500" min="0" oninput="bizCalc()"></div>
          <div><label>Fee per gig (₱)</label><input type="number" id="b2" value="${FEE}" min="0" oninput="bizCalc()"></div>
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
          <button class="btn sun" onclick="calc()">🧮 Open Gigler pay calculator</button>
          <a class="btn alt" href="/plans" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();go('plans');}">💎 Open Plans &amp; Gateway</a>
        </p>
      </div>
    </section>`;
  },

  plans() {
    const uRole = role();
    const rk = (uRole === "employer" || PLAN_ROLE_TAB === "employer") && uRole !== "student" ? "employer" : PLAN_ROLE_TAB === "employer" ? "employer" : "student";
    const p = PLUS_PLANS[rk];
    const myP = S.user ? getUserPlus(S.p) : { active: false };
    const isMyRoleActive = S.user && myP.active && (uRole === rk || !uRole);
    const weekly = p.cycles.weekly;
    const monthly = p.cycles.monthly;
    const yearly = p.cycles.yearly;

    const rows =
      rk === "student"
        ? [
            ["All core gigs, chat, map & Learning Corner", "✔ Free", "✔ Free", "✔ Free", "✔ Free"],
            ["100% of wages (₱0 platform deduction)", "✔ ₱0 fee", "✔ ₱0 fee", "✔ ₱0 fee", "✔ ₱0 fee"],
            ["🎨 Theme Studio (Customize All Site Colors)", "—", "✔ Full Picker", "✔ Full Picker", "✔ Full Picker"],
            ["Daily gig application limit", "5 / day", "12 / day", "Unlimited", "Unlimited"],
            ["Pond Hop XP boost multiplier", "1.0x XP", "1.25x XP", "1.5x XP", "2.0x XP"],
            ["Priority badge in Employer Compare", "—", "🌱 Early-Bird", "👑 Top VIP", "💎 Scholar VIP"],
            ["Resume Passport Seal & Theme", "Standard", "Sprout Frame", "Gold VIP UI", "Official Scholar Seal"],
            ["Monthly Goal & South Cotabato Pay Insights", "Preview", "✔ Basic", "✔ Full Tracker", "✔ Full + History"],
          ]
        : [
            ["All core posting, applicant compare & chat", "✔ Free", "✔ Free", "✔ Free", "✔ Free"],
            ["🎨 Theme Studio (Customize All Site Colors)", "—", "✔ Full Picker", "✔ Full Picker", "✔ Full Picker"],
            ["Max active open gigs at once", "5 gigs", "15 gigs", "Unlimited", "Unlimited"],
            ["Platform fee on completed gigs", "₱20 / gig", "₱0 Waived", "₱0 Waived", "₱0 Waived"],
            ["Auto-Featured ⭐ pin on Find Gigs", "—", "⭐ Boosted", "💎 Top-of-Feed", "🏆 Banner Pin"],
            ["Booth badge on gig cards", "Standard", "⭐ Boosted", "💎 Partner Pro", "🏆 Gold Partner"],
            ["Re-hire invites & audit exports", "Basic", "Shortlist Matrix", "1-Tap Re-Hire", "Multi-Town + Audit CSV"],
          ];

    return `<section>
      <div class="plans-hero">
        <span class="plus-badge">💎 Optional Upgrades · Free Forever Core</span>
        <h1 style="margin:10px 0 6px">Giglet Plans &amp; Subscriber Perks</h1>
        <p style="margin:0;max-width:680px">Free <b>Hopper</b> &amp; <b>Starter Booth</b> accounts keep every core feature unlocked forever. Paid subscribers unlock exclusive perks ordinary users don't get—like full <b>🎨 Website Color Customization</b>, <b>₱0 fee waivers</b>, <b>Auto-Featured pins</b>, and <b>VIP priority</b>.</p>
        <div class="plus-cycle-row" style="margin:14px 0 0;background:rgba(255,255,255,0.14);border-color:rgba(255,255,255,0.3)">
          <button type="button" class="plus-cycle-btn ${rk === "student" ? "on" : ""}" style="${rk !== "student" ? "color:#FFF" : ""}" onclick="setPlanRoleTab('student')">🎒 Gigler (15–24+) Plans</button>
          <button type="button" class="plus-cycle-btn ${rk === "employer" ? "on" : ""}" style="${rk !== "employer" ? "color:#FFF" : ""}" onclick="setPlanRoleTab('employer')">🏢 Employer Plans</button>
        </div>
      </div>

      ${isMyRoleActive ? `<div class="plus-card" style="margin-bottom:16px">
        <div class="plus-head">
          <div><span class="plus-badge">👑 Active: ${esc(getTierDisplayName(rk, myP))}</span><h3 style="margin:6px 0 2px">Active until ${fmt(myP.expiresAt?.slice(0, 10) || tdy())} (${myP.daysLeft} days left)</h3><p class="note" style="margin:0">Theme Studio, priority badges, and exclusive subscriber perks are active on your account.</p></div>
          <button type="button" class="btn sm alt" onclick="openPlusModal('${rk}','${escJsAttr(myP.cycle)}')">Manage / Renew</button>
        </div>
      </div>` : ""}

      <div class="plans-grid">
        <div class="plans-tier">
          <div>
            <span class="chip">Free Forever</span>
            <h3 style="margin:8px 0 4px">${esc(p.freeName)}</h3>
            <div class="plus-price">₱0 <small>/ always free</small></div>
            <p class="note">${esc(p.subtitle)}</p>
            <ul class="plus-perks">
              <li>✔ ${esc(p.freeLimitLabel)}</li>
              <li>✔ Full Map, Chat &amp; Resume Passport</li>
              <li>✔ Direct GCash, Maya, MariBank &amp; Cash</li>
            </ul>
          </div>
          <div style="display:grid;gap:8px">
            <button type="button" class="btn alt" onclick="go('${S.user ? dash() : "signup"}')">${S.user ? "Current Free Base" : "Start Free →"}</button>
          </div>
        </div>

        ${[weekly, monthly, yearly]
          .map((cy) => {
            const isPopular = cy.id === "monthly";
            const per = cy.id === "weekly" ? "week" : cy.id === "yearly" ? "year" : "month";
            const cyPerks = Array.isArray(cy.perks) && cy.perks.length ? cy.perks : p.perks;
            return `<div class="plans-tier ${isPopular ? "popular" : ""}">
              <div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                  <span class="plus-badge">${esc(cy.tag)}</span>
                  ${cy.badge ? `<span class="chip sun" style="margin:0">${esc(cy.badge)}</span>` : ""}
                </div>
                <h3 style="margin:8px 0 4px">${esc(cy.name)}</h3>
                <div class="plus-price">₱${cy.price.toLocaleString()} <small>/ ${per}</small></div>
                <p class="note">${cy.days}-day pass · ${rk === "student" ? (cy.dailyLimit ? `${cy.dailyLimit} applications/day` : "Unlimited applications/day") : cy.openLimit ? `${cy.openLimit} active gigs` : "Unlimited active gigs"}</p>
                <ul class="plus-perks">${cyPerks.map((x) => `<li>✔ ${x}</li>`).join("")}</ul>
              </div>
              <div style="display:grid;gap:8px">
                <button type="button" class="btn ${isPopular ? "sun" : ""}" onclick="openPlusModal('${rk}','${cy.id}')">💳 Pay ₱${cy.price.toLocaleString()} via Gateway</button>
              </div>
            </div>`;
          })
          .join("")}
      </div>

      ${renderThemeStudio("plans")}

      <div class="card" style="margin-top:20px;border:2px dashed var(--forest)">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div>
            <span class="chip sun" style="margin:0 0 6px">🔑 Real Supabase Tier Showcase Accounts</span>
            <h3 style="margin:0">Test Every Student &amp; Employer Plan via Real Log In</h3>
            <p class="note" style="margin:4px 0 0">Every plan has its own dedicated Supabase account (password: <code>GigletDemo2026!</code> — modeled like <code>usegiglet.ph+admin@gmail.com</code>). Tap <b>Log In Email</b> to pre-fill Log In cleanly, or launch a local sandbox preview.</p>
          </div>
          ${isTrialMode() ? `<button type="button" class="btn sm bad" onclick="exitTrialAccount()">Exit Sandbox Preview</button>` : ""}
        </div>
        <div class="showcase-acct-grid">
          ${SUPABASE_PLAN_ACCOUNTS.map((acc) => {
            const tp = TRIAL_PRESETS.find((x) => x.id === acc.tierId) || {};
            return `<div class="showcase-acct-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                <b>${tp.icon || "💎"} ${esc(acc.label)}</b>
                <span class="chip ${acc.role === "employer" ? "v" : "sun"}" style="margin:0">${acc.role === "employer" ? "Employer" : "Gigler"} · ${esc(tp.priceLabel || acc.badge)}</span>
              </div>
              <code class="showcase-acct-email">${esc(acc.email)}</code>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">
                <button type="button" class="btn sm sun" onclick="prefillLoginEmail('${escJsAttr(acc.email)}')">🔑 Log In Email →</button>
                <button type="button" class="btn sm alt" onclick="copyTxt('${escJsAttr(acc.email)}','Email copied!')">📋 Copy</button>
                <button type="button" class="btn sm alt" onclick="startTrialAccount('${acc.role}','${acc.cycle}')">🧪 Preview</button>
              </div>
            </div>`;
          }).join("")}
        </div>
      </div>

      <div class="card" style="margin-top:20px">
        <h3 style="margin-top:0">Compare All ${rk === "student" ? "Gigler" : "Employer"} Features</h3>
        <div class="tw"><table class="cmp">
          <tr><th>Feature</th><th>${esc(p.freeName)}</th><th>${esc(weekly.name)}</th><th>${esc(monthly.name)}</th><th>${esc(yearly.name)}</th></tr>
          ${rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td><b>${r[3]}</b></td><td><b>${r[4]}</b></td></tr>`).join("")}
        </table></div>
        <p class="note" style="margin:12px 0 0">💳 Supports instant <b>PayMongo Checkout</b> (GCash, Maya, QR Ph, Online Banking, Card) and <b>Built-In QR Ph / e-Wallet Gateway</b>.</p>
      </div>

      <div class="card" style="margin-top:20px;background:var(--pale)">
        <h3 style="margin-top:0">💚 Ethical Freemium Promise — Why Subscriptions Are 100% Optional</h3>
        <ul style="margin-bottom:0">
          <li><b>Workers Keep 100% of Pay:</b> Giglet never deducts any commission from wages (₱0 platform cut, always ₱65+/hr minimum).</li>
          <li><b>Core Accounts Stay Free Forever:</b> Free Hopper Giglers can apply to 5 verified gigs/day (~150/month) and Free Starter employers can keep 5 open gigs active at a time — enough for everyday work while preventing spam floods.</li>
          <li><b>Exclusive Convenience &amp; Style Perks Only:</b> Optional Weekly, Monthly, and Yearly passes (from ₱19/wk) unlock 🎨 Theme Studio full-site color customization, Auto-Featured pins, VIP priority, and ₱0 employer fee waivers.</li>
        </ul>
      </div>
    </section>`;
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
          <input class="auth-pill" type="email" name="em" placeholder="Email" aria-label="Email" required autocomplete="email" value="${esc(PREFILL_EMAIL || "")}">
          <button type="submit" class="btn auth-submit dark-pill">Reset password</button>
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
    const IC = { app: "check", chat: "chat", gig: "booth", pay: "wallet", consent: "shield", admin: "info" };
    const actionLabel = (n) => {
      const tgt = inferNotificationTarget(n, { gigs: S.gigs, apps: S.apps, msgs: S.msgs, role: role() });
      if (tgt.type === "chat") return "Open chat →";
      if (tgt.type === "gig") return "View gig →";
      if (tgt.type === "app") return "View applications →";
      if (tgt.type === "pay") return "View payment →";
      if (tgt.type === "queue") return "Open review queue →";
      return "Open dashboard →";
    };
    return `<section>
      <h2>🔔 Notifications</h2>
      <div class="tabs">
        <button type="button" class="btn sm ${NF === "all" ? "sun" : "alt"}" onclick="setNotifFilter('all')">All</button>
        <button type="button" class="btn sm ${NF === "unread" ? "sun" : "alt"}" onclick="setNotifFilter('unread')">Unread (${unn()})</button>
        <button type="button" class="btn sm alt" onclick="markRead2()">Mark all read</button>
      </div>
      ${
        L.map(
          (n) => `<button class="nrow ${n.read ? "" : "unread"}" onclick="openN(${n.id})">
            <span class="nic">${ic(IC[n.kind] || "bell")}</span>
            <span style="flex:1">
              <b style="display:block">${esc(n.body)}</b>
              <span class="note">${new Date(n.created_at).toLocaleString("en-PH")} · <span style="color:var(--forest-deep);font-weight:800">${actionLabel(n)}</span></span>
            </span>
            ${n.read ? "" : '<span class="cnt">new</span>'}
          </button>`
        ).join("") || `<div class="card" style="text-align:center">${gigi("happy", "", 80)}<p class="note">${NF === "unread" ? "No unread notifications." : "Nothing here yet."}</p></div>`
      }
    </section>`;
  },

  student() {
    if (role() === "admin") {
      setTimeout(() => { if (route() === "student" && role() === "admin") history.replaceState(null, "", "#admin"); }, 0);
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

    const tabs = `${setupBanner()}<div class="tabs">${[["o", "Overview"], ["a", "Applications"], ["e", "Earnings"], ["c", "Calendar"], ["p", "Passport"], ["safety", "🛡️ Minor Safety"], ["r", "Reviews"], ["s", "Saved"]].map(([k, n]) => `<button class="btn sm ${t === k ? "sun" : "alt"}" onclick="TB.s='${k}';render()">${n}</button>`).join("")}<button class="btn sm alt" onclick="go('learn')">🎓 Learn</button><button class="btn sm alt" onclick="go('play')">🐸 Play</button></div>`;
    let b = "";

    if (t === "o") {
      const wk = d.length;
      const ageSt = stuAgeSt;
      const chk = [
        ["Verify age / birthdate (Minor vs 18+ Adult)", !!S.p?.birthdate, "setupModal()", "Add DOB"],
        ["Upload School ID / Age Proof (Anti-Spoofing)", !!S.p?.verified || !!S.p?.verification_path, "TB.s='safety';render()", "Upload ID"],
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
        ${minorNeedsConsent ? `<div style="margin-top:14px">${consentCard()}</div>` : ""}
        <details class="card" style="margin-top:14px">
          <summary><b>📖 Step-by-Step Guide: How to Apply, Check In &amp; Cash Out</b></summary>
          <ol style="margin:10px 0 0;padding-left:20px;line-height:1.65;font-size:.9rem">
            <li><b>Verify Age &amp; ID:</b> Confirm your birthdate + attach a School ID / Valid ID in <b>🛡️ Minor Safety</b>.</li>
            <li><b>Guardian Consent (Ages 15–17):</b> Share your private consent link with your parent/guardian to upload their ID, selfie, and signature.</li>
            <li><b>Ask &amp; Apply:</b> Open any gig under <b>Find Gigs</b>, message the employer safely inside Giglet, and submit your availability.</li>
            <li><b>Work Safely:</b> When Accepted, open your <b>4-digit check-in code</b>, tap <b>Check In</b> at the venue, and send your <b>Safe Ping</b>.</li>
            <li><b>Cash Out 100% Pay:</b> After completion, tap <b>💸 Cash Out</b> in Earnings to get paid via GCash, Maya, MariBank, Bank, or Cash — then print your Receipt &amp; Resume!</li>
          </ol>
        </details>
        <div class="card" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-top:14px">
          ${gigi("happy", heroHat, 84)}
          <div style="flex:1;min-width:220px">
            <h3>${greet()}, Gigler ${esc(myName().split(" ")[0])}! 🍃</h3>
            <p class="note">${["Reply to employers within a day—it boosts your Trust score!", "Arrive 10 minutes early and say hello with a smile.", "Play Pond Hop or finish courses to level up your Passport Rank & unlock badges!"][new Date().getDate() % 3]}</p>
            <p>
              <span class="chip sun">${lvl}</span>
              ${(() => {
                const sp = getUserPlus(S.p);
                const sq = checkPlusQuota("student_daily_apply", ms, sp, { todayKey: tdy() });
                return `${sp.active ? `<span class="plus-badge">👑 ${esc(sq.tierName)}</span>` : ""} <span class="quota-pill ${sq.allowed ? "" : "full"}">${sq.isUnlimited ? "🚀 Unlimited daily applies" : `📋 ${sq.used}/${sq.limit} daily applies (${esc(sq.tierName)})`}</span>`;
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
        ${plusDashboardCard("student")}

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

        <div class="card" style="margin-top:16px">
          <h3>🎯 Smart Gig Match & Alerts</h3>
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
            <button class="btn sm sun">Save smart alerts</button>
          </form>
        </div>

        <div class="card" style="margin-top:16px">
          <h3>📣 Pond Updates & New Gigs</h3>
          ${S.ann ? `<div class="warnbox" style="margin-bottom:10px"><b>Announcement:</b> ${esc(S.ann.body)}</div>` : ""}
          ${freshPosts.map((g) => `<div class="row"><span><b>${esc(g.t)}</b> · ${esc(g.m)} · ₱${g.r}/hr</span><button class="btn sm alt" onclick="detail(${g.id})">View</button></div>`).join("") || '<p class="note">No new gigs posted right now.</p>'}
          <p class="note" style="margin-top:8px">Gig email alerts: <b>${S.p?.gig_alerts ? "On" : "Off"}</b> · <a href="#" onclick="profile();return false">Manage alerts</a></p>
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
                ? `<div class="row"><span><b>${fmt(g.d)}</b> ${esc(g.t)}<br><span class="note">${esc(g.h)} · ${esc(g.m)} · Code: <b>${generateCheckInCode(g.id, S.user.id)}</b></span></span><span><button class="btn sm alt" onclick="pdet(${g.id})">📍 Details</button> <button class="btn sm sun" onclick="arrivedSafely(${a.id})">🛡️ Arrived safely</button></span></div>`
                : "";
            })
            .join("") || '<p class="note">No upcoming gigs.</p>'}
        </div>
      `;
    }

    if (t === "a") {
      b = `<div class="card"><h3>My applications & 5-step tracker</h3>${
        ms
          .map((a) => {
            const g = gg(a.gig_id);
            if (!g) return "";
            const code = generateCheckInCode(g.id, S.user.id);
            const steps = [
              ["Applied", true],
              ["Accepted", ["Accepted", "Completed"].includes(a.status)],
              ["Checked In", !!a.checked_in || a.status === "Completed"],
              ["Completed", a.status === "Completed"],
              ["Paid", pst(a) === "confirmed"],
            ];
            return `<div class="row">
              <div style="flex:1;min-width:220px">
                <b>${esc(g.t)}</b> · ${esc(en(g))}
                <div class="note">${fmt(g.d)} · ${esc(g.h)} · You: ${esc(a.availability)}${a.created_at ? " · Applied " + dstr(a.created_at) : ""}${a.checked_in ? " · In " + tm(a.checked_in) : ""}${a.checked_out ? " · Out " + tm(a.checked_out) : ""}</div>
                ${a.status === "Pending" ? '<div class="note">⏳ Employers usually respond within 24 hours — message them in chat if you have questions!</div>' : ""}
                ${a.status === "Accepted" ? `<div class="note"><b>Gig-day check-in code:</b> <span class="chip sun">${code}</span></div>` : ""}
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
                ${
                  a.status === "Accepted"
                    ? !a.checked_in
                      ? `<button class="btn sm sun" onclick="checkInPrompt(${a.id},${g.id})">📍 Check in</button>`
                      : !a.checked_out
                        ? `<button class="btn sm sun" onclick="chk(${a.id},'checked_out')">🏁 Check out</button> <button class="btn sm alt" onclick="arrivedSafely(${a.id})">🛡️ Safe ping</button>`
                        : '<span class="chip v">Checked out</span>'
                    : ""
                }
                ${["Pending", "Accepted"].includes(a.status) ? `<button class="btn sm alt" onclick="withdrawApp(${a.id})">Withdraw</button>` : ""}
                ${a.status === "Completed" ? `${payChip(a)}${pst(a) === "paid" ? ` <button class="btn sm sun" onclick="confPay(${a.id})">Confirm received</button>` : ""}${!a.employer_rating ? ` <button class="btn sm sun" onclick="rateEmp(${a.id})">Rate employer</button>` : ""}` : ""}
              </div>
            </div>`;
          })
          .join("") || `<div style="text-align:center;padding:12px">${gigi("happy", "", 72)}<p class="note">No applications yet. Hop into Find Gigs and use a Quick Pitch to apply in seconds!</p><button class="btn sm sun" onclick="go('gigs')">Browse gigs</button></div>`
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
                  : "Employers pay 100% of your gig pay directly to your GCash, Maya, MariBank, Bank, or Cash — ₱0 fee deducted."}
            </p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            ${paidWaiting.length ? `<button type="button" class="btn sm sun" onclick="confirmAllPays()">✔ Confirm Received (₱${wait})</button>` : ""}
            ${unpaidCompleted.length ? `<button type="button" class="btn sm ${paidWaiting.length ? "alt" : "sun"}" onclick="openCashOutModal()">💸 Request Cash Out (₱${owed})</button>` : `<button type="button" class="btn sm alt" onclick="openCashOutModal()">💸 Cash Out / Channels</button>`}
            <button type="button" class="btn sm alt" onclick="printEarningsReceipt()">🧾 Print Receipt</button>
          </div>
        </div>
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
        <form onsubmit="svEarnPayout(event)">
          <label>Preferred channel</label>
          <select name="payout_method" id="earn-pm" onchange="onPayMethodUi(this.value,'earn')">
            <option value="">Choose channel…</option>
            ${PAYOUT_METHODS.map((m) => `<option value="${m.id}" ${curPM === m.id ? "selected" : ""}>${m.icon} ${m.label}</option>`).join("")}
          </select>
          <p class="note" id="earn-pm-hint" style="margin:6px 0">${pmMeta ? pmMeta.hint : "Pick how you want employers to send your earnings."}</p>
          <div id="earn-pm-fields" style="display:${curPM === "Cash" ? "none" : "block"}">
            <label>Account name (must match your wallet/bank)</label>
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
            return g
              ? `<div class="row"><span><b>${esc(g.t)}</b> · ${fmt(g.d)}<br><span class="note">${esc(en(g))}${a.pay_method ? " · " + esc(normalizePayoutMethod(a.pay_method)) : ""}${a.pay_ref ? " · ref " + esc(a.pay_ref) : ""}</span></span><span><b>₱${P(g)}</b> ${payChip(a)}${pst(a) === "paid" ? ` <button class="btn sm sun" onclick="confPay(${a.id})">✔ Confirm Cash Out</button>` : ""}${pst(a) === "unpaid" ? ` <button class="btn sm alt" onclick="openCashOutModal(${a.id})">💸 Cash Out</button> <button class="btn sm alt" onclick="chat('${g.id}|${S.user.id}')">💬 Chat</button>` : ""}</span></div>`
              : "";
          })
          .join("") || '<p class="note">No completed gigs yet. Once an employer marks your gig Completed, it appears here so you can request Cash Out or confirm receipt.</p>'}
        <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
          <button class="btn sm alt" onclick="expEarnings()">⬇ Download CSV</button>
          <button class="btn sm alt" onclick="printEarningsReceipt()">🧾 Print / Save PDF Receipt</button>
        </p>
      </div>
      ${(() => {
        const stuPlus = getUserPlus(S.p);
        const ins = buildSouthCotabatoPayInsights(S.gigs, d, { goalPhp: getEarningsGoal() });
        return `<div class="card" style="margin-top:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div>
              <span class="plus-badge">${stuPlus.active ? "👑 Subscriber Perk Unlocked" : "✨ Plus Preview"}</span>
              <h3 style="margin:6px 0 2px">🎯 Monthly Goal &amp; South Cotabato Pay Insights</h3>
              <p class="note" style="margin:0">Live market average across ${ins.openGigCount} open South Cotabato gig(s): <b>₱${ins.avgMarketRate}/hr</b>.</p>
            </div>
            ${stuPlus.active
              ? `<div style="display:flex;gap:6px;align-items:center"><input type="number" id="stu-goal-inp" min="500" max="50000" step="100" value="${ins.goalPhp}" style="width:120px" aria-label="Monthly goal PHP"><button type="button" class="btn sm sun" onclick="saveEarningsGoal(document.getElementById('stu-goal-inp')?.value)">Save Goal</button></div>`
              : `<button type="button" class="btn sm sun" onclick="openPlusModal('student','monthly')">Unlock Full Insights (₱49/mo)</button>`}
          </div>
          <div style="margin:12px 0">
            <div style="display:flex;justify-content:space-between;font-size:.84rem;font-weight:800;margin-bottom:5px"><span>Progress toward ₱${ins.goalPhp.toLocaleString()} goal</span><span>₱${ins.earnedPhp.toLocaleString()} (${ins.goalPct}%)</span></div>
            <div class="bar"><i style="width:${ins.goalPct}%"></i></div>
          </div>
          ${stuPlus.active
            ? `<div class="insights-grid">
                <div class="card" style="box-shadow:none;background:var(--bg);padding:12px"><b>🔥 Highest-Paying Categories</b>${ins.topCategories.map((c) => `<div class="insight-pill-row"><span>${esc(c.category)} (${c.count})</span><b>Avg ₱${c.avgRate}/hr</b></div>`).join("") || '<p class="note">No open listings yet.</p>'}</div>
                <div class="card" style="box-shadow:none;background:var(--bg);padding:12px"><b>📍 Most Active Towns</b>${ins.topTowns.map((tw) => `<div class="insight-pill-row"><span>${esc(tw.town)} (${tw.count})</span><b>Avg ₱${tw.avgRate}/hr</b></div>`).join("") || '<p class="note">No town data yet.</p>'}</div>
              </div>`
            : `<p class="note" style="margin:0">Top-paying town &amp; category breakdown unlocks with Sprout Pass (₱19/wk) or Pond VIP (₱49/mo).</p>`}
        </div>`;
      })()}`;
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
                  ${getUserPlus(S.p).active ? `<span class="plus-badge">👑 ${esc(getTierDisplayName("student", getUserPlus(S.p)))}</span>` : ""}
                  <span class="chip" style="margin:0;background:rgba(255,255,255,0.16);color:#FFF;border-color:rgba(255,255,255,0.3)">🛂 ${d.length} Stamp${d.length === 1 ? "" : "s"}</span>
                  ${pRw.scamSpotterReady ? '<span class="chip" style="margin:0;background:#22C55E;color:#fff;border-color:#16A34A">🛡️ Scam-Spotter Ready</span>' : ""}
                </div>
                <h2 style="margin:0;font-size:1.75rem">${esc(myName())} · Giglet Passport</h2>
                <p style="margin:2px 0 0;opacity:0.9;font-size:0.88rem">${esc(S.p?.school || "South Cotabato Gigler (15–24+)")} ${S.p?.municipality ? "· " + esc(S.p.municipality) : ""}</p>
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
          <div class="stamp-grid">
            ${d
              .map((a) => {
                const g = gg(a.gig_id);
                return g
                  ? `<div class="stamp-card">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px">
                        <span class="stamp-seal">✔ Verified Stamp</span>
                        <span class="stamp-stars">${"⭐".repeat(Math.max(1, r3(a)))}</span>
                      </div>
                      <b style="font-size:1rem;display:block">${esc(g.t)}</b>
                      <div class="note" style="margin:3px 0 6px">${esc(en(g))} · 📍 ${esc(g.loc ? `${g.loc}, ${g.m}` : g.m)}</div>
                      <div style="font-size:0.82rem;font-weight:800;color:var(--forest-deep)">${fmt(g.d)} · ${effHrs(g)} hrs · ₱${P(g)}</div>
                      ${a.feedback ? `<p class="note" style="margin:6px 0 0;font-style:italic">“${esc(a.feedback)}”</p>` : ""}
                    </div>`
                  : "";
              })
              .join("")}
            ${Array.from({ length: emptySlots }, (_, idx) => `<div class="stamp-slot-empty"><div style="font-size:1.5rem;opacity:0.7">🪷</div><b>Stamp Slot #${d.length + idx + 1}</b><div class="note">Complete a verified gig to ink this Passport stamp!</div></div>`).join("")}
          </div>
          ${!d.length ? `<p style="margin-top:12px"><button class="btn sm sun" onclick="go('gigs')">Find Your First Stamp →</button></p>` : ""}
        </div>
        <div class="card" style="margin-top:16px">
          <h3>🎓 Learning Micro-Certificates (${certs.length}/${COURSES.length})</h3>
          ${certs.length ? `<div style="display:flex;gap:8px;flex-wrap:wrap">${certs.map((cid) => { const c = COURSES.find((x) => x.id === cid); return c ? `<span class="cert-badge">${c.icon} ${esc(c.badge)}</span>` : ""; }).join("")}</div>` : '<p class="note">Complete quick quizzes in the Learning Corner to earn verified badges (+50 XP each) for your Passport.</p>'}
          <p style="margin-top:10px"><button class="btn sm sun" onclick="go('learn')">Open Learning Corner</button> <button class="btn sm alt" onclick="go('play')">Play Pond Hop (+Rewards)</button></p>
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
          ${S.p?.share_passport ? `<input readonly value="${location.origin}/#passport-${S.user.id}" onclick="this.select()"><p><button class="btn sm sun" onclick="navigator.clipboard?.writeText('${location.origin}/#passport-${S.user.id}');toast('Link copied')">Copy link</button> <button class="btn sm alt" onclick="go('passport-${S.user.id}')">Preview public Passport</button></p>` : ""}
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

    return `<section><h2>Kumusta, Gigler ${esc(myName().split(" ")[0])}! 🐸🌱</h2>${tabs}${b}</section>`;
  },

  employer() {
    if (role() === "admin") {
      setTimeout(() => { if (route() === "employer" && role() === "admin") history.replaceState(null, "", "#admin"); }, 0);
      return views.admin();
    }
    if (role() !== "employer") return nl("employer");
    const t = TB.e;
    const mg = S.gigs.filter((g) => g.eid === S.user.id);
    const openGigs = mg.filter((g) => g.st === "open" && g.d >= tdy());
    const penApps = S.apps.filter((a) => a.status === "Pending");
    const cd = S.apps.filter((a) => a.status === "Completed");
    const unpaidCnt = cd.filter((a) => pst(a) === "unpaid").length;
    const empPlus = getUserPlus(S.p);
    const due = empPlus.active ? 0 : cd.filter((a) => !a.fee_paid).length;
    const pd = empPlus.active ? cd.length : cd.length - due;
    const vf = S.p?.verified;
    const rt = formatRating(S.emp[S.user.id]?.rating);
    const v = (k) => esc(DUP?.[k] ?? "");

    const tabItems = [
      ["o", "Overview", 0],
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
    if (t === "a") {
      const gs = mg.filter((g) => S.apps.some((a) => a.gig_id === g.id));
      const appFilterBar = `<div class="card" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          ${[["all", "All"], ["Pending", `Pending (${penApps.length})`], ["Accepted", "Confirmed"], ["Completed", "Completed"]].map(([fk, fl]) => `<button type="button" class="btn sm ${EMP_APP_F === fk ? "sun" : "alt"}" onclick="setEmpAppFilter('${fk}')">${fl}</button>`).join("")}
        </div>
        <span class="note">🛡️ Confirmed minors (15–17) work 6 AM – 8 PM only under ${lawLink("9231", "RA 9231")}.</span>
      </div>`;
      const filteredBlocks = gs
        .map((g) => {
          const gappsAll = S.apps.filter((a) => a.gig_id === g.id);
          const gapps = EMP_APP_F === "all" ? gappsAll : gappsAll.filter((a) => a.status === EMP_APP_F);
          if (!gapps.length) return "";
          return `<div class="card" style="margin-bottom:16px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <h3 style="margin:0">${esc(g.t)} <span class="chip ${filled(g) >= g.n ? "v" : ""}">${filled(g)}/${g.n} filled</span> <span class="chip">${fmt(g.d)}</span></h3>
              ${gappsAll.length >= 2 ? `<button class="btn sm sun" onclick="compareApps(${g.id})">⚖️ Compare (${gappsAll.length})</button>` : ""}
            </div>
            ${gapps.map((a) => arow(a, g)).join("")}
          </div>`;
        })
        .filter(Boolean)
        .join("");
      b = appFilterBar + (filteredBlocks || `<div class="card" style="text-align:center">${gigi("happy", "hat", 72)}<p class="note">${gs.length ? `No ${EMP_APP_F.toLowerCase()} applicants right now.` : "No applicants yet. Share your open gigs or adjust the pay rate to attract Giglers!"}</p></div>`);
    }
    if (t === "l") {
      b = `<div class="grid">${
        mg
          .map(
            (g) => `<div>${card(g)}<p style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 4px">
              <button class="btn sm alt" onclick="g2(${g.id},'${g.st === "closed" ? "open" : "closed"}')">${g.st === "closed" ? "Reopen" : "Close"}</button>
              <button class="btn sm alt" onclick="ed(${g.id})">Edit pay</button>
              ${g.mode !== "online" ? `<button class="btn sm alt" onclick="editGigLoc(${g.id})">📍 Pin / Address</button>` : ""}
              <button class="btn sm alt" onclick="editPD(${g.id})">🔐 Private notes</button>
              <button class="btn sm alt" onclick="DUP=gg(${g.id});TB.e='p';render()">Duplicate</button>
              <button class="btn sm bad" onclick="rm(${g.id})">Remove</button>
            </p></div>`
          )
          .join("") || `<div class="card" style="grid-column:1/-1;text-align:center">${gigi("happy", "hat", 72)}<p class="note">No listings yet. Start from a template in Post a gig!</p><button class="btn sm sun" onclick="TB.e='p';render()">➕ Post Your First Gig</button></div>`
      }</div>`;
    }
    if (t === "p") {
      const defTown = DUP?.m || S.p?.municipality || "Koronadal City";
      const defCoords = DUP?.lat != null && DUP?.lng != null ? [DUP.lat, DUP.lng] : MU[defTown] || [6.503, 124.847];
      b = `<div class="card"><h3>Post a new gig</h3>
        <form onsubmit="postGig(event)" oninput="est()">
          <label>Start from a template (optional)</label>
          <select onchange="tpl(this.value)" aria-label="Template"><option value="">Blank gig</option>${TPLS.map((tp, i) => `<option value="${i}">${tp[0]}</option>`).join("")}</select>
          <label>Job title</label><input name="t" required value="${v("t")}">
          <div class="g4">
            <div><label>Mode</label><select name="mode" onchange="empModeSw(this.value)"><option value="physical" ${DUP?.mode !== "online" ? "selected" : ""}>🏢 Physical (in person)</option><option value="online" ${DUP?.mode === "online" ? "selected" : ""}>💻 Online (remote · 15+)</option></select></div>
            <div id="emp-mu-wrap" ${DUP?.mode === "online" ? 'style="display:none"' : ""}><label>City / Municipality</label><select name="m" id="post-mu" onchange="onTownChangePost(this.value,'post')">${Object.keys(MU).map((m) => `<option ${defTown === m ? "selected" : ""}>${m}</option>`).join("")}</select></div>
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
              <label>Start time</label>
              <input type="hidden" name="st" id="post-st" value="${DUP?.stt || "09:00"}">
              <button type="button" class="dtp-trig" id="post-st-btn" onclick="openClockPicker({title:'Gig Start Time',value:$('#post-st')?.value,targetId:'post-st',labelId:'post-st-lbl',syncFn:est})" aria-label="Start time">
                <span class="dtp-val"><span class="dtp-ico">🕒</span><span id="post-st-lbl">${esc(formatClockLabel(DUP?.stt || "09:00"))}</span></span>
                <span class="dtp-sub">Dial</span>
              </button>
            </div>
            <div>
              <label>End time (max 8 hrs)</label>
              <input type="hidden" name="et" id="post-et" value="${DUP?.ett || "12:00"}">
              <button type="button" class="dtp-trig" id="post-et-btn" onclick="openClockPicker({title:'Gig End Time',value:$('#post-et')?.value,targetId:'post-et',labelId:'post-et-lbl',syncFn:est})" aria-label="End time">
                <span class="dtp-val"><span class="dtp-ico">🕕</span><span id="post-et-lbl">${esc(formatClockLabel(DUP?.ett || "12:00"))}</span></span>
                <span class="dtp-sub">Dial</span>
              </button>
            </div>
            <div><label>Rate ₱/hr (min ${MIN_RATE})</label><input type="number" name="r" min="${MIN_RATE}" required value="${v("r")}"></div>
            <div><label>Giglers needed</label><input type="number" name="n" min="1" value="${DUP?.n || 1}"></div>
            <div><label>Perks</label><input name="p" value="${DUP && DUP.p !== "—" ? v("p") : ""}"></div>
          </div>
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
          <label>Requirements</label><input name="q" value="${DUP && DUP.q !== "—" ? v("q") : ""}">
          <label>Description</label><textarea name="x" required>${v("x")}</textarea>
          <h3 style="margin-top:14px">🔐 Private meeting details <span class="note">(room/gate/contact person — only accepted Giglers see these)</span></h3>
          <label>Exact meetup spot / booth / room</label><input name="addr" placeholder="e.g. Ground Floor Main Atrium, Booth #4">
          <label>Contact person</label><input name="cp">
          <label>Contact number</label><input name="cn" ${PHA}>
          <label>Instructions (dress code, what to bring)</label><textarea name="ins"></textarea>
          <div id="est" class="card" style="box-shadow:none;background:var(--pale);margin:12px 0">Pick start and end time, rate, and slots to see your estimated cost.</div>
          <p class="note">Minimum ₱${MIN_RATE}/hr aligns with Region XII minimum wage. Light, non-hazardous shifts comply with ${lawLink("9231", "RA 9231")} &amp; ${lawLink("11930", "RA 11930")}.</p>
          <button class="btn sun">Publish gig</button>
        </form>
      </div>`;
    }
    if (t === "y") {
      const ep = computePayoutSummary(S.apps, gg);
      b = `<div class="g4">
        <div class="card stat ${ep.unpaid > 0 ? "warn" : ""}">To pay now<b>₱${ep.unpaid}</b><span class="note">${ep.unpaidCount} unpaid gig(s)</span></div>
        <div class="card stat">Sent · awaiting confirm<b>₱${ep.awaitingConfirm}</b><span class="note">${ep.awaitingConfirmCount} sent</span></div>
        <div class="card stat">Confirmed paid<b>₱${ep.confirmed}</b><span class="note">${ep.confirmedCount} confirmed</span></div>
        <div class="card stat">Total completed pay<b>₱${ep.totalCompleted}</b><span class="note">${ep.completedCount} completed</span></div>
      </div>
      <div class="payout-channels">
        ${PAYOUT_METHODS.map((m) => {
          const st = ep.byMethod[m.id] || { count: 0, amount: 0 };
          return `<span class="payout-ch-pill ${st.count ? "active" : ""}">${m.icon} ${m.short}: <b>₱${st.amount}</b> (${st.count})</span>`;
        }).join("")}
      </div>
      <div class="card" style="margin-top:12px"><h3>💳 Payments to Giglers</h3><p class="note">Pay directly via <b>GCash</b>, <b>Maya (PayMaya)</b>, <b>MariBank</b> (InstaPay/QR Ph), <b>Bank transfer</b>, or <b>Cash</b> with ₱0 platform cut. Tap <b>Pay</b> to open the Gigler's wallet info and record your transfer.</p>
        ${cd
          .map((a) => {
            const g = gg(a.gig_id);
            return g
              ? `<div class="row"><span><b>${esc(S.stu[a.student_id]?.full_name || "Gigler")}</b> · ${esc(g.t)} · ${fmt(g.d)}<br><span class="note">${pst(a) !== "unpaid" ? esc(normalizePayoutMethod(a.pay_method || "")) + (a.pay_ref ? " · ref " + esc(a.pay_ref) : "") : "Waiting for your payout"}</span></span><span><b>₱${P(g)}</b> ${payChip(a)}${pst(a) === "unpaid" ? ` <button class="btn sm sun" onclick="payModal(${a.id})">💳 Pay ₱${P(g)}</button>` : ""}</span></div>`
              : "";
          })
          .join("") || '<p class="note">Completed gigs will appear here once you Confirm & rate a Gigler.</p>'}
      </div>`;
    }
    if (t === "c") b = calEmployer();
    if (t === "f") {
      const feeSettles = getFeeSettlements();
      const pendingFeeSettle = due > 0 ? feeSettles.find((x) => Number(x.amount) > 0) : null;
      const waivedByPlus = empPlus.active;
      b = `<div class="grid">
        <div class="card stat">Completed gigs<b>${cd.length}</b><span class="note">${waivedByPlus ? "₱0 fee (Plus Waiver)" : `₱${FEE} platform fee each`}</span></div>
        <div class="card stat ${due > 0 ? "warn" : ""}">Fees due now<b>₱${due * FEE}</b><span class="note">${waivedByPlus ? "💎 Waived on your Plus Plan!" : `${due} unpaid completed gig(s)`}</span></div>
        <div class="card stat">Fees settled / waived<b>₱${pd * FEE}</b><span class="note">${pd} gig(s) cleared</span></div>
      </div>
      <div class="card cashout-hero" style="margin-top:14px">
        <div class="cashout-hero-row">
          <div>
            <span class="chip ${waivedByPlus ? "v" : due > 0 ? "sun" : "v"}" style="margin:0 0 6px">${waivedByPlus ? "💎 ₱0 Platform Fee Waiver Active" : due > 0 ? "💳 Platform Revenue Settlement" : "✔ Account Settled"}</span>
            <h3 style="margin:0 0 4px">${waivedByPlus ? "₱0 Fees — Covered by Employer Plus" : due > 0 ? `Settle ₱${due * FEE} Platform Fee` : "All Platform Fees Paid"}</h3>
            <p class="note" style="margin:0">${waivedByPlus ? `Your active <b>${esc(getTierDisplayName("employer", empPlus))}</b> waives every ₱${FEE}/gig completion fee so you keep 100% margin on top of direct payouts!` : due > 0 ? `Pay Giglet's flat ₱${FEE}/gig service fee via GCash, Maya, QR Ph, or Bank Transfer and send your reference to Admin for instant clearance.` : "Thank you for supporting fair, zero-deduction gigs in South Cotabato!"}</p>
            ${pendingFeeSettle && !waivedByPlus ? `<p class="note" style="margin:6px 0 0">⏳ Latest submission: <b>${esc(pendingFeeSettle.ref)}</b> via ${esc(pendingFeeSettle.channel)} (₱${pendingFeeSettle.amount}) — awaiting Admin verification.</p>` : ""}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            ${due > 0 && !waivedByPlus ? `<button type="button" class="btn sm sun" onclick="openFeeSettleModal(${due},${due * FEE})">💳 Settle ₱${due * FEE} Now</button>` : ""}
            <button type="button" class="btn sm alt" onclick="expFees()">⬇ Download CSV</button>
          </div>
        </div>
      </div>
      <div class="card" style="margin-top:16px"><h3>Fee statement</h3><p class="note">Giglet charges free <b>Starter</b> employers ₱${FEE} per completed gig (₱0 on Employer Plus passes). Giglers keep 100% of their pay.</p>
        ${cd
          .map((a) => {
            const g = gg(a.gig_id);
            return g ? `<div class="row"><span>${fmt(g.d)} · ${esc(g.t)} · ${esc(S.stu[a.student_id]?.full_name || "Gigler")}</span><span>${waivedByPlus ? '₱0 <span class="st Completed">Plus Waived</span>' : `₱${FEE} <span class="st ${a.fee_paid ? "Completed" : ""}">${a.fee_paid ? "Paid" : "Due"}</span>`}</span></div>` : "";
          })
          .join("") || '<p class="note">No completed gigs yet.</p>'}
      </div>
      ${plusDashboardCard("employer")}`;
    }
    if (t === "r") b = revTab();

    const headerCard = `<div class="cmd-hero">
      <div class="cmd-hero-id">
        <span class="av" style="width:52px;height:52px;font-size:1.3rem">${esc((myName()[0] || "E").toUpperCase())}</span>
        <div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:4px">
            <span class="chip ${vf ? "v" : "sun"}" style="margin:0">${vf ? "✔ Verified Employer" : "⏳ Pending Verification"}</span>
            ${empPlus.active ? `<span class="plus-badge">💎 Plus (${esc(empPlus.cycle)})</span>` : ""}
            ${S.p?.municipality ? `<span class="chip" style="margin:0">📍 ${esc(S.p.municipality)}</span>` : ""}
            ${rt ? `<span class="chip sun" style="margin:0">⭐ ${rt}</span>` : ""}
          </div>
          <h2 style="margin:0">${esc(myName())}</h2>
        </div>
      </div>
      <div class="cmd-hero-actions">
        <button type="button" class="btn sm sun" onclick="TB.e='p';render()">➕ Post &amp; Pin Gig</button>
        <button type="button" class="btn sm alt" onclick="profile()">✏️ Business Profile</button>
      </div>
    </div>`;

    const vbox = vf
      ? ""
      : `<div class="card" style="box-shadow:none;margin-bottom:14px;border-color:var(--sun-deep)">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div>
              <b>⏳ Verification needed for the ✔ Verified badge</b>
              <p class="note" style="margin:4px 0 0">Upload a clear photo or PDF of your business permit or valid ID. You can post gigs now; they automatically upgrade to Verified once an admin approves.</p>
            </div>
            ${S.p?.verification_path ? '<span class="chip sun">✔ Doc submitted · awaiting admin review</span>' : ""}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px">
            <input type="file" class="vfile" accept="image/*,.pdf" style="max-width:300px">
            <button type="button" class="btn sm sun" onclick="upV()">Upload document</button>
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

    const dbSyncCard = S.adminDbSyncNeeded
      ? `<div class="card admin-sync-card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
            <div>
              <span class="chip sun" style="margin:0 0 6px">⚠️ One-Time Supabase 2.0 Admin Sync Needed</span>
              <h3 style="margin:0 0 4px">Promote ${esc(S.user?.email || "admin account")} inside your Supabase 2.0 database</h3>
              <p class="note" style="margin:0">You are recognized as Admin here (no Gigler verification or DOB required), but your Supabase database row still says <code>role = 'student'</code>, so RLS hides other users' queues until you run this SQL once in <b>Supabase → SQL Editor</b> (also adds any missing <code>verify_level</code> column automatically; run <code>giglet-supabase-complete.sql</code> once if your database is brand-new or missing consent/safety RPCs):</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn sm sun" onclick="copyAdminSqlSync()">📋 Copy Admin SQL</button>
              <button type="button" class="btn sm alt" onclick="recheckAdminSync()">🔄 Re-check Role</button>
            </div>
          </div>
          <pre class="sql-snippet">${esc(ADM_SQL_SYNC)}</pre>
        </div>`
      : "";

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
      const subRev = computeSubscriptionRevenue(S.fbs || []);
      const totalCollected = rev.collectedFees + subRev.totalPhp;
      const econ = computePlatformUnitEconomics({ completedGigsMonth: rev.completedCount, feePerGig: FEE, fixedMonthlyCostPhp: 1500 });
      const pendingSettles = (S.fbs || []).filter((m) => m.status === "New").map(parseFeeSettlementNote).filter(Boolean);
      const pendingPlus = subRev.claims.filter((c) => c.status === "New");
      const empById = Object.fromEntries(emps.map((e) => [e.id, e]));
      b = `<div class="g4">
        <div class="card stat">Total Revenue Collected<b>₱${totalCollected}</b><span class="note">₱${rev.collectedFees} fees + ₱${subRev.totalPhp} Plus</span></div>
        <div class="card stat ${rev.pendingFees ? "warn" : ""}">Fees pending<b>₱${rev.pendingFees}</b><span class="note">${rev.pendingCount} unpaid gig(s) · ${rev.collectionRate}% rate</span></div>
        <div class="card stat">Optional Plus Revenue<b>₱${subRev.totalPhp}</b><span class="note">${subRev.activeCount} active · ${subRev.pendingCount} pending</span></div>
        <div class="card stat ${pendingSettles.length + pendingPlus.length ? "warn" : ""}">Pending claims<b>${pendingSettles.length + pendingPlus.length}</b><span class="note">${pendingSettles.length} fee · ${pendingPlus.length} Plus</span></div>
      </div>
      <div class="card" style="margin-top:14px">
        <h3 style="margin:0 0 6px">📈 Sustainability &amp; Break-Even Guardrail</h3>
        <p class="note" style="margin:0 0 10px">Direct P2P student wages avoid 2.5%–3.5% escrow gateway cuts. Break-even at paid server scale (₱${econ.fixedCost.toLocaleString()}/mo) is only <b>${econ.breakEvenGigs} completed gigs/month</b> (even faster with optional Weekly/Monthly/Yearly Giglet Plus!).</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <span class="chip sun">Gross Gig Fees: ₱${rev.totalFees}</span>
          <span class="chip sun">Plus Plans: ₱${subRev.totalPhp} (₱${subRev.byCycle.weekly} wk · ₱${subRev.byCycle.monthly} mo · ₱${subRev.byCycle.yearly} yr)</span>
          <span class="chip">GMV Paid to Giglers: ₱${rev.totalGmv}</span>
          <span class="chip ${totalCollected >= econ.fixedCost ? "v" : "sun"}">${totalCollected >= econ.fixedCost ? "✔ Above Paid-Tier Break-Even" : `${Math.max(0, econ.breakEvenGigs - rev.collectedCount)} paid gigs to break-even`}</span>
        </div>
      </div>
      ${
        pendingPlus.length
          ? `<div class="card admin-settle-card" style="margin-top:14px">
              <h3>👑 Optional Giglet Plus Claims Awaiting Activation (${pendingPlus.length})</h3>
              <p class="note">Verify the user's reference and click <b>Activate Plus</b> to unlock their Weekly / Monthly / Yearly perks &amp; log subscription revenue.</p>
              ${pendingPlus
                .map(
                  (c) => `<div class="row">
                    <span>
                      <span class="plus-badge">💎 ${esc(c.planRole === "employer" ? "Employer Plus" : "Gigler Plus")} · ${esc(c.cycle)}</span>
                      <b>${esc(c.name)}</b> · <span class="chip sun">${esc(c.channel)}</span>
                      ${c.ref ? `<code>${esc(c.ref)}</code>` : ""}
                      <br><span class="note">₱${c.amount} (${esc(c.cycle)})${c.note ? " · " + esc(c.note) : ""}${c.createdAt ? " · " + new Date(c.createdAt).toLocaleString("en-PH") : ""}</span>
                    </span>
                    <span style="display:flex;gap:6px;flex-wrap:wrap">
                      <button type="button" class="btn sm sun" onclick="activatePlusClaim(${c.id},'${escJsAttr(c.uid)}','${escJsAttr(c.planRole)}','${escJsAttr(c.cycle)}',${c.amount},'${escJsAttr(c.ref)}')">✔ Activate Plus (₱${c.amount})</button>
                      <button type="button" class="btn sm alt" onclick="act(sb.from('feedback').update({status:'Done'}).eq('id',${c.id}),'Plus claim dismissed.')">Dismiss</button>
                    </span>
                  </div>`
                )
                .join("")}
            </div>`
          : ""
      }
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
                      <br><span class="note">Submitted ₱${s.amount || collectAmt} for ${s.gigsCount || liveDue} gig(s)${s.note ? " · " + esc(s.note) : ""}${s.createdAt ? " · " + new Date(s.createdAt).toLocaleString("en-PH") : ""}</span>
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

    return `<section>${dbSyncCard}${adminHero}${tabs}${b}</section>`;
  },

  faq() {
    return `<section><h2>Help &amp; FAQ</h2>
      <input id="fqs" placeholder="Search questions…" aria-label="Search FAQ" oninput="faqF(this.value)">
      ${Object.keys(FG).map((g) => `<div class="fg"><h3 style="margin-top:18px">${FG[g]}</h3>${FAQ.filter((f) => f[0] === g).map((f) => `<details><summary>${f[1]}</summary><p>${f[2]}</p></details>`).join("")}</div>`).join("")}
      ${schoolRegistrarComplianceCard()}
      <div class="card" style="margin-top:18px"><b>Still need help?</b> <button class="btn sm sun" onclick="go('contact')">Contact us</button></div>
    </section>`;
  },

  safety() {
    return page(
      "Safety Center",
      gigi("happy", "shield", 90),
      `<div class="g4" style="margin-top:18px">
        ${[
          ["For Giglers (Students)", ["Apply only to ✔ Verified employers.", "Never pay a fee to get a gig.", "Set your Class Hours Guard so shifts fit before/after school or weekends.", "Keep chats inside Giglet. Don't share your personal number early.", "Use the 'I Arrived Safely' ping and tell your emergency contact.", "Meet in public or staffed places. Leave if you feel unsafe."]],
          ["For Parents &amp; Schools", ["Guardians approve accounts with Valid ID, live selfie, emergency notes, and signature.", "Minors (15–17) do light, non-hazardous physical or online work only, max 8 hours, 6 AM–8 PM only.", "Zero Class Interference: students declare school hours & upload School ID/COE.", "Ask us to revoke consent or export a School Compliance Packet anytime."]],
          ["For Employers", ["Get verified for the ✔ badge via Business Permit or Valid ID.", "Pay at least ₱65/hr and pay directly on time (₱0 cut from Giglers).", "No hazardous tasks. Respect curfew & student class schedules.", "Toggle Private Residence for home tutoring so exact address stays masked until acceptance.", "Never ask Giglers for money, IDs, or private photos."]],
        ]
          .map(([h, l], k) => `<div class="card"><span class="ibox ${ICOL[k + 1]}">${ic(["user", "users", "store"][k])}</span><h3>${h}</h3><ul>${l.map((x) => `<li>${x}</li>`).join("")}</ul></div>`)
          .join("")}
      </div>
      ${schoolRegistrarComplianceCard()}
      <div class="card" style="margin-top:18px"><h3>How we protect the community</h3><ul><li><b>Verification:</b> admins review employer permits/IDs and student School IDs.</li><li><b>Guardian consent:</b> 3-document parent verification required for ages 15–17.</li><li><b>Reports &amp; AI Monitor:</b> every gig and chat is screened under RA 11930 with one-tap reporting.</li><li><b>Audit trail:</b> 4-digit check-in codes, timestamps, payments, and reviews are recorded.</li><li><b>Laws we follow:</b> ${lawLink("10173", "RA 10173 (Data Privacy)")}, ${lawLink("9231", "RA 9231 (Child Labor)")}, and ${lawLink("11930", "RA 11930 (Online Child Protection)")}.</li></ul><p><b>In an emergency, call 911.</b> Then let us know through Contact.</p><button class="btn sun" onclick="go('contact')">Report a concern</button></div>`
    );
  },

  parents() {
    return page(
      "For Parents & Guardians",
      gigi("happy", "", 90),
      `<div class="card" style="margin-top:18px"><h3>How consent works (2 minutes)</h3>
        <div class="g4">
          ${[
            ["Your child creates a private link", "They tap “Create parent consent link” in their profile."],
            ["You open it on your phone", "No account needed."],
            ["Your guardian fills in the form", "Name, phone, ID photo, guardian selfie, and signature."],
            ["Admins verify & approve", "Once checked and approved, your child can join safe daytime gigs."],
          ]
            .map(([a, b], k) => `<div class="card step"><span class="n">${k + 1}</span><h3>${a}</h3><p class="note">${b}</p></div>`)
            .join("")}
        </div>
      </div>
      ${schoolRegistrarComplianceCard()}
      <div class="card" style="margin-top:18px"><h3>What your child can and can't do</h3><ul><li>Light, non-hazardous physical &amp; supervised online gigs (like Canva design or video editing) — strictly outside declared school class hours.</li><li>Maximum 8 hours a day, daytime 6:00 AM – 8:00 PM only.</li><li>Every chat and listing stays under active RA 11930 AI protection with hidden private phone numbers.</li><li>All payments are recorded with method and reference (₱0 commission).</li></ul><button class="btn sun" onclick="go('contact')">Questions? Contact us</button></div>`
    );
  },

  hire() {
    return page(
      "For Employers",
      gigi("happy", "hat", 90),
      `<div class="g4" style="margin-top:18px">
        ${[
          ["Find reliable help fast", "Post a gig in minutes using templates."],
          ["See who you're hiring", "Skills, trust scores, endorsements, and reviews."],
          ["Safe and compliant", "Guardian-approved minors and minimum-pay checks."],
          ["Simple pricing", `₱${FEE} per completed gig. Nothing to post.`],
        ]
          .map(([a, b], k) => `<div class="card"><span class="ibox ${ICOL[k]}">${ic(["clock", "users", "shield", "wallet"][k])}</span><h3>${a}</h3><p class="note">${b}</p></div>`)
          .join("")}
      </div>
      <div class="card" style="margin-top:18px"><h3>How to start</h3><ol><li>Sign up as an employer and upload a permit or valid ID.</li><li>Post a gig and add private meeting details.</li><li>Review Gigler applicants, accept your team, and chat in-app.</li><li>Verify their 4-digit check-in code, confirm completion, and rate them.</li><li>Pay each Gigler directly and record it. Settle the ₱${FEE} fee per completed gig.</li></ol>${S.user ? `<button class="btn sun" onclick="go('${dash()}')">Open My Dashboard →</button>` : `<button class="btn sun" onclick="go('signup')">Sign up as an employer</button>`}</div>`
    );
  },

  contact() {
    return page(
      "Contact us",
      gigi("wow", "", 90),
      `<div class="card" style="margin-top:18px;max-width:640px">
        <form onsubmit="sendFB(event)">
          <label>Your name</label><input name="name" required maxlength="120" value="${esc(S.p?.full_name || "")}">
          <label>Email</label><input type="email" name="email" required maxlength="200" value="${esc(S.user?.email || "")}">
          <label>Topic</label><select name="topic"><option>Question</option><option>Report a concern</option><option>Revoke parent consent</option><option>Feedback or idea</option><option>Delete my data</option></select>
          <label>Message</label><textarea name="message" required minlength="5" maxlength="2000"></textarea>
          <input name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">
          <p><button class="btn sun">Send message</button></p>
        </form>
        <p class="note">In an emergency, call 911.</p>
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
  return `<div class="card" style="margin-top:18px;border:2px solid var(--forest);background:linear-gradient(135deg,#F2FAEE 0%,#FFFDF7 100%)">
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
        <p class="note" style="margin:4px 0 0">Enforces <b>DOLE DO 149-16</b> &amp; <b>RA 9231</b> (under-15 blocked; 15–17 6 AM–8 PM light physical only), <b>RA 11930</b> AI chat monitor, <b>RA 10173</b> privacy, and <b>₱65+/hr</b> Region XII wage floor.</p>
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
      <div><b>📜 Official School, Registrar &amp; Gov Compliance Packet</b><br><span class="note">Print or Save PDF for Principal, School Registrar, Parents, or Capstone Defense review.</span></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn sm sun" onclick="printCompliancePacket()">🖨️ Print / Save Official PDF</button>
        <button type="button" class="btn sm alt" onclick="closeM()">Close</button>
      </div>
    </div>
    <div class="packet-sheet">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;border-bottom:2px solid #1E4427;padding-bottom:12px;margin-bottom:14px">
        <div style="display:flex;align-items:center;gap:10px">
          <img src="/assets/gigi-logo.png" alt="Giglet" width="44" height="44" style="border-radius:12px">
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
        <li><b>DOLE Department Order No. 149-16 &amp; RA 9231 (Zero Child Labor):</b> Hard birthdate enforcement blocks anyone under age 15; minors aged 15–17 are limited to light, non-hazardous physical &amp; supervised online gigs, max 8 hours/day, strictly 6:00 AM – 8:00 PM curfew, outside class hours.</li>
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

/* ---------- Auth (Clean Log In / Sign Up + 3-part Birthdate Picker + reCAPTCHA Checkbox) ---------- */
function auth(su) {
  if (S.user) {
    return `<section class="auth-shell"><div class="card auth-card" style="text-align:center"><h2>Welcome back, ${esc(myName().split(" ")[0])}! 🐸</h2><p class="auth-sub">You are already logged in to Giglet.</p><p style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn sun" onclick="go(dash())">Open Dashboard</button><button class="btn alt" onclick="go('gigs')">Find Gigs</button><button class="btn alt" onclick="logout()">Log out</button></p></div></section>`;
  }
  const tx = T().auth;
  const currentYear = new Date().getFullYear();
  const years = [];
  for (let y = currentYear - 10; y >= 1960; y--) years.push(y);
  const days = Array.from({ length: 31 }, (_, i) => i + 1);

  const preEmp = su && /\+?(employer|starter|boost|partner)\b/i.test(PREFILL_EMAIL || "");
  return `<section class="auth-shell">
    <div class="card auth-card">
      <div class="auth-brand">
        <img class="auth-brand-img" src="/assets/gigi-logo.png" alt="Giglet 3D Gigi logo" width="44" height="44">
        <span>Giglet</span>
      </div>
      <div class="auth-seg" role="tablist" aria-label="Authentication mode">
        <button type="button" role="tab" aria-selected="${su ? "true" : "false"}" class="${su ? "on" : ""}" onclick="go('signup')">${esc(tx.signUpBtn)}</button>
        <button type="button" role="tab" aria-selected="${su ? "false" : "true"}" class="${!su ? "on" : ""}" onclick="go('login')">${esc(tx.logInBtn || "Log in")}</button>
      </div>
      <p class="auth-sub">${su ? "Sign up with your email" : "Log in with your email"}</p>
      <form onsubmit="doAuth(event,${su})">
        <input class="auth-pill" type="email" name="em" placeholder="${esc(tx.email)}" aria-label="${esc(tx.email)}" required autocomplete="email" value="${esc(PREFILL_EMAIL || "")}">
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
                    <select id="bd_m" aria-label="${esc(tx.month)}" onchange="syncDob()">
                      <option value="">${esc(tx.month)}</option>
                      ${MONTHS.map((m, idx) => `<option value="${idx + 1}">${m}</option>`).join("")}
                    </select>
                    <select id="bd_d" aria-label="${esc(tx.day)}" onchange="syncDob()">
                      <option value="">${esc(tx.day)}</option>
                      ${days.map((d) => `<option value="${d}">${d}</option>`).join("")}
                    </select>
                    <select id="bd_y" aria-label="${esc(tx.year)}" onchange="syncDob()">
                      <option value="">${esc(tx.year)}</option>
                      ${years.map((y) => `<option value="${y}">${y}</option>`).join("")}
                    </select>
                  </div>
                  <input type="hidden" name="bd" id="bd">
                  <span class="note">${esc(tx.dobHint)}</span>

                  <label>${esc(tx.city)}</label><select name="mu" ${preEmp ? "" : "required"}>${muOpts("")}</select>
                  <label>${esc(tx.school)}</label><input name="sc">
                  <label>${esc(tx.mobile)}</label><input name="ph" ${PHA}>

                  <h3 style="margin-top:14px">${esc(tx.emergTitle)}</h3>
                  <label>${esc(tx.emergName)}</label><input name="ecn" ${preEmp ? "" : "required"} maxlength="100">
                  <label>${esc(tx.emergPhone)}</label><input name="ecp" ${preEmp ? "" : "required"} ${PHA}>

                  <div id="gd" style="display:none">
                    <h3 style="margin-top:14px">${esc(tx.guardTitle)}</h3>
                    <label>${esc(tx.guardName)}</label><input name="pg" maxlength="100">
                    <label>${esc(tx.guardPhone)}</label><input name="pn" ${PHA}>
                    <p class="note">Your guardian will also complete a quick consent link after you sign up.</p>
                  </div>
                </div>
                <div id="ex" style="display:${preEmp ? "block" : "none"}">
                  <label>${esc(tx.bizName)}</label><input name="biz" ${preEmp ? "required" : ""} maxlength="120">
                  <label>${esc(tx.bizPhone)}</label><input name="bph" ${preEmp ? "required" : ""} ${PHA}>
                  <label>${esc(tx.city)}</label><select name="mu2" ${preEmp ? "required" : ""}>${muOpts("")}</select>
                </div>
                <label style="font-weight:600;display:flex;align-items:flex-start;gap:6px;margin-top:12px">
                  <input type="checkbox" required style="margin-top:4px">
                  <span>I agree to the <a href="#" onclick="event.preventDefault();event.stopPropagation();priv();return false">Privacy Notice (RA 10173)</a> and the <a href="#" onclick="event.preventDefault();event.stopPropagation();terms();return false">Terms of Use</a>.</span>
                </label>
              </div>`
            : `<p style="text-align:right;margin:10px 4px 0"><a href="#reset" onclick="go('reset');return false" style="font-size:.86rem;font-weight:700">${esc(tx.forgot)}</a></p>`
        }
        ${renderCaptchaBox()}
        <button type="submit" class="btn sun auth-submit">${esc(su ? tx.signUpBtn : tx.logInBtn || "Log in")}</button>
        ${!su ? '<div id="auth-err-box"></div>' : ""}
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
    </div>
  </section>`;
}

function prefillLoginEmail(em = "") {
  PREFILL_EMAIL = String(em || "").trim();
  refreshCaptcha(false);
  go("login");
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
  document.querySelectorAll('#sx input[name="ecn"], #sx input[name="ecp"], #sx select[name="mu"]').forEach((el) => {
    el.required = isStu;
  });
  document.querySelectorAll('#ex input[name="biz"], #ex input[name="bph"], #ex select[name="mu2"]').forEach((el) => {
    el.required = !isStu;
  });
}

function gdTog(v) {
  const a = ageOf(v);
  if ($("#gd")) $("#gd").style.display = a != null && a >= 15 && a < 18 ? "block" : "none";
}

async function doAuth(e, su) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  f.em = String(f.em || "").trim().toLowerCase();
  const b = e.target.querySelector('button[type="submit"], button.sun');
  const errBox = $("#auth-err-box");
  if (errBox) errBox.innerHTML = "";
  if (!CAPTCHA_ST.ok) {
    toast('Please check the "I\'m not a robot" box first.');
    return;
  }
  if (b) b.disabled = true;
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
      const r = await sb.auth.signUp({
        email: f.em,
        password: f.pw,
        options: {
          emailRedirectTo: location.origin,
          data: {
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
          },
        },
      });
      if (r.error) throw r.error;
      PREFILL_EMAIL = "";
      refreshCaptcha(false);
      if (!r.data.session) verifyModal(f.em);
      else toast("Welcome to Giglet!");
    } else {
      const r = await sb.auth.signInWithPassword({ email: f.em, password: f.pw });
      if (r.error) {
        if (/confirm/i.test(r.error.message)) verifyModal(f.em, true);
        if (/invalid login credentials/i.test(r.error.message)) {
          if (errBox) {
            errBox.innerHTML = `<div class="auth-err-hint">
              <b>Account not found or wrong password in this Supabase database.</b>
              <p class="note" style="margin:4px 0 8px">If you haven't created <b>${esc(f.em)}</b> yet, sign up below or check your password:</p>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="btn sm sun" onclick="goSignupWithEmail('${escJsAttr(f.em)}')">Sign up with this email →</button>
                <button type="button" class="btn sm alt" onclick="goResetWithEmail('${escJsAttr(f.em)}')">Reset password</button>
              </div>
            </div>`;
          }
          throw Error("Invalid email or password for this Supabase database. Check your password or create/sign up this account.");
        }
        throw r.error;
      }
      PREFILL_EMAIL = "";
      refreshCaptcha(false);
      toast("Logged in!");
    }
  } catch (er) {
    toast(er.message);
  } finally {
    if (b) b.disabled = false;
  }
}

function verifyModal(em, again) {
  modal(`<h2>📧 ${again ? "Please verify your email" : "Check your email"}</h2>
    <p>${again ? "Your email isn't verified yet. " : ""}We sent a confirmation link to <b>${esc(em)}</b>. Click the link to verify your account, then log in.</p>
    <p class="note">Tip: Check your Spam or Promotions folder if you don't see it within a minute.</p>
    <p><button class="btn sun" onclick="resend('${escJsAttr(em)}')">Resend email</button> <button class="btn alt" onclick="closeM();go('login')">OK</button></p>`);
}

async function resend(em) {
  const r = await sb.auth.resend({ type: "signup", email: em, options: { emailRedirectTo: location.origin } });
  toast(r.error ? r.error.message : "Verification email sent again.");
}

function forgot() {
  closeM();
  go("reset");
}

async function sendReset(e) {
  e.preventDefault();
  const b = e.target.querySelector('button[type="submit"], button.auth-submit');
  if (b) b.disabled = true;
  try {
    const em = new FormData(e.target).get("em");
    const r = await sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin });
    closeM();
    toast(r.error ? r.error.message : "If that email has an account, a reset link is on its way.");
    if (!r.error) go("login");
  } finally {
    if (b) b.disabled = false;
  }
}

function cleanRedirectUrl() {
  return `${location.origin}/`;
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
    <p class="note">${esc(pm.name)} Sign-In uses your Supabase project's <b>${esc(pm.name)}</b> OAuth provider, which isn't turned on yet.</p>
    <div style="text-align:left;font-size:0.9rem;line-height:1.55">
      <p><b>1. In ${esc(pm.console)}:</b><br>
      Add this Authorized Callback / Redirect URI:<br>
      <code style="display:inline-block;padding:4px 8px;background:var(--pale);border-radius:8px;word-break:break-all">${esc(cbUrl)}</code>
      <button type="button" class="btn sm alt" onclick="copyTxt('${escJsAttr(cbUrl)}','Callback URL copied!')">Copy</button></p>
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

    const opts = {
      redirectTo: cleanRedirectUrl(),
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

    if (window.self === window.top) {
      window.location.assign(data.url);
      return;
    }
    try {
      window.top.location.href = data.url;
      return;
    } catch {}
    modal(`<h2>Continue with ${esc(pm.name)}</h2>
      <p class="note">For security, ${esc(pm.name)} Sign-In opens in a full browser tab outside this preview frame. Click below to finish signing ${isSignup ? "up" : "in"}!</p>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
        <a class="btn sun" href="${esc(data.url)}" target="_blank" rel="noopener noreferrer" onclick="closeM()">Continue with ${esc(pm.name)} →</a>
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
  const o = $("#fo")?.value || "r";
  const tx = T();
  let L = live().filter(
    (g) =>
      (!f.q || (g.t + en(g) + g.x + g.c + g.m + (g.loc || "")).toLowerCase().includes(f.q.toLowerCase())) &&
      (!f.m || g.m === f.m) &&
      (!f.c || g.c === f.c) &&
      (!f.mo || g.mode === f.mo) &&
      (!f.v || ver(g)) &&
      (!f.d || g.d === f.d) &&
      (!f.r || g.r >= Number(f.r)) &&
      (!f.s || S.saved.includes(g.id))
  );
  L.sort(
    (a, b) =>
      ((b.f || S.emp[b.eid]?.is_plus) ? 1 : 0) - ((a.f || S.emp[a.eid]?.is_plus) ? 1 : 0) ||
      (ver(b) ? 1 : 0) - (ver(a) ? 1 : 0) ||
      (o === "d" ? (a.d > b.d ? 1 : -1) : o === "p" ? P(b) - P(a) : b.r - a.r)
  );
  document.querySelectorAll(".qpill").forEach((b) => {
    const qk = b.dataset.qf;
    const on =
      (qk === "all" && !f.mo && !f.v && Number(f.r || 0) < 100) ||
      (qk === "physical" && f.mo === "physical") ||
      (qk === "online" && f.mo === "online") ||
      (qk === "verified" && !!f.v) ||
      (qk === "rate100" && Number(f.r) === 100);
    b.classList.toggle("on", on);
  });
  const activeFilters = [f.q, f.m, f.c, f.mo, f.d, f.r, f.v, f.s].filter(Boolean).length;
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
  const m = { fq: "q", fm: "m", fc: "c", fmo: "mo", fd: "d", fr: "r" };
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
  if ($("#fo")) $("#fo").onchange = drawList;
  drawList();
}

function myBookedHoursOn(workDate) {
  if (!workDate || role() !== "student") return 0;
  return S.apps
    .filter((a) => a.student_id === S.user?.id && ["Pending", "Accepted", "Completed"].includes(a.status))
    .map((a) => gg(a.gig_id))
    .filter((x) => x && x.d === workDate)
    .reduce((sum, x) => sum + effHrs(x), 0);
}

function detail(id) {
  const g = gg(id);
  if (!g) return;
  S.recent = [g.id, ...S.recent.filter((x) => x !== g.id)].slice(0, 6);
  ss("recent", JSON.stringify(S.recent));

  const r = formatRating(S.emp[g.eid]?.rating);
  const v = ver(g);
  const on = g.mode === "online";
  const hrs = effHrs(g);
  const totalPay = calculatePay(g);
  const isPast = !!(g.d && g.d < tdy());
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

  modal(`<h2>${esc(g.t)}</h2>
    <p>
      ${v ? '<span class="chip v">✔ Verified employer</span>' : '<span class="chip" style="border-style:dashed">⚠ Unverified employer</span>'}
      <span class="chip">${CI[g.c] || "🧰"} ${esc(g.c)}</span>
      <span class="chip">${on ? "💻 Online · 15+" : "🏢 Physical · 15+"}</span>
      ${vp.isPrivate && !on ? '<span class="chip sun">🔒 Private Residence</span>' : !on && vp.address ? '<span class="chip v">🎪 Public Venue</span>' : ""}
      ${isPast ? '<span class="chip warn">📅 Past date</span>' : ""}
      ${minor ? '<span class="chip sun">🛡️ Minor Protected</span>' : ageInfo?.isAdult ? '<span class="chip v">✔ Adult 18+</span>' : ""}
      ${r ? `<a href="#" class="chip sun" style="text-decoration:none" onclick="ecard('${g.eid}');return false">⭐ ${r}</a>` : ""}
    </p>
    ${v ? "" : '<div class="card" style="box-shadow:none;background:var(--pale);margin-bottom:10px"><b>⚠ Awaiting verification</b><br>An admin has not verified this employer yet. You can read the gig, and applying unlocks once verification is complete.</div>'}
    ${isPast ? '<div class="warnbox" style="margin-bottom:10px">📅 <b>Past date (Preview only):</b> This gig\'s scheduled date has passed, so applications are closed.</div>' : ""}
    ${classClash.conflict ? `<div class="warnbox" style="margin-bottom:10px">📚 <b>Class Hours Conflict (${esc(classClash.dayName)}):</b> ${esc(classClash.reason)}</div>` : role() === "student" && getClassSchedule().enabled ? '<p class="chip v" style="margin-bottom:10px">✔ Fits Outside Your Class Schedule</p>' : ""}
    <p>${esc(g.x)}</p>
    <p>
      <b>Employer:</b> <a href="#" onclick="ecard('${g.eid}');return false">${esc(en(g))}</a><br>
      <b>Where:</b> ${esc(whereTxt)}${on ? "" : ` · <a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}">${vp.isPrivate && !unlocked ? "Town Area Map" : "Directions"}</a> · <a href="#" onclick="focusGigOnMap(${g.id});return false">🗺️ View on Map</a>`}<br>
      <b>When:</b> ${fmt(g.d)}, ${esc(g.h)} (${hrs} hr${hrs === 1 ? "" : "s"})<br>
      <b>Needs:</b> ${esc(g.q)}<br>
      <b>Perks:</b> ${esc(g.p)} · <b>Spots:</b> ${g.n}<br>
      <b>Payout:</b> Direct pay via Cash, GCash, Maya, or Bank transfer (Giglers keep 100%)
    </p>
    <div id="pd"></div>
    <div class="card" style="box-shadow:none;background:var(--pale)">
      <b>Pay calculator</b><br>
      ₱${g.r}/hr × <input type="number" id="hrs" value="${hrs}" min="1" max="8" step="0.5" style="width:76px;display:inline;padding:3px 8px" oninput="document.getElementById('cp').textContent='₱'+Math.round(${g.r}*this.value)"> hrs = <b class="pay" id="cp">₱${totalPay}</b>
    </div>
    <p class="note">Safety: meet in public or staffed places, ping your emergency contact, and never pay a fee to get a gig. <a href="#" onclick="rep(${id});return false">🚩 Report</a></p>
    ${
      isPast
        ? '<button class="btn alt" onclick="closeM()">Close</button>'
        : g.st !== "open"
          ? `<p class="chip">This gig is ${g.st === "filled" ? "full" : "closed"}</p>`
          : role() === "employer" || role() === "admin"
            ? '<p class="note">Log in as a Gigler account (students &amp; free-time earners) to apply.</p>'
            : !v
              ? '<button class="btn alt" onclick="closeM()">Close</button>'
              : !safetyCheck.allowed
                ? `<div class="warnbox" style="margin:10px 0"><b>🛡️ Blocked by Minor Safety Protocol</b><ul style="margin:6px 0 0 18px">${safetyCheck.reasons.map((rs) => `<li>${esc(rs)}</li>`).join("")}</ul></div><button class="btn alt" onclick="closeM()">Close</button>`
                : `<label>Your available date &amp; hours</label>
                   <input type="hidden" id="avd" value="${esc(g.d && g.d >= tdy() ? g.d : tdy())}">
                   <input type="hidden" id="avs" value="${esc(g.stt || "09:00")}">
                   <input type="hidden" id="ave" value="${esc(g.ett || "12:00")}">
                   <div class="dtp-field-row">
                     <button type="button" class="dtp-trig" id="avd-btn" onclick="openCalPicker({title:'Your Available Date',value:$('#avd')?.value,min:tdy(),targetId:'avd',labelId:'avd-lbl',syncFn:syncApplyAvailability})" aria-label="Available date">
                       <span class="dtp-val"><span class="dtp-ico">📅</span><span id="avd-lbl">${esc(formatDateChipLabel(g.d && g.d >= tdy() ? g.d : tdy()))}</span></span>
                       <span class="dtp-sub">Pick</span>
                     </button>
                     <button type="button" class="dtp-trig" id="avs-btn" onclick="openClockPicker({title:'Available From',value:$('#avs')?.value,targetId:'avs',labelId:'avs-lbl',syncFn:syncApplyAvailability})" aria-label="Available from">
                       <span class="dtp-val"><span class="dtp-ico">🕒</span><span id="avs-lbl">${esc(formatClockLabel(g.stt || "09:00"))}</span></span>
                       <span class="dtp-sub">Dial</span>
                     </button>
                     <button type="button" class="dtp-trig" id="ave-btn" onclick="openClockPicker({title:'Available Until',value:$('#ave')?.value,targetId:'ave',labelId:'ave-lbl',syncFn:syncApplyAvailability})" aria-label="Available until">
                       <span class="dtp-val"><span class="dtp-ico">🕕</span><span id="ave-lbl">${esc(formatClockLabel(g.ett || "12:00"))}</span></span>
                       <span class="dtp-sub">Dial</span>
                     </button>
                   </div>
                   <p class="note" id="av-dur-note" style="margin:6px 0 0">Selected shift: ${esc(formatClockLabel(g.stt || "09:00"))} – ${esc(formatClockLabel(g.ett || "12:00"))} (${hrs} hr${hrs === 1 ? "" : "s"})</p>
                   ${(() => {
                     const myOpenGigs = role() === "student" ? S.apps.filter((a) => a.student_id === S.user?.id && ["Pending", "Accepted"].includes(a.status)).map((a) => gg(a.gig_id)).filter(Boolean) : [];
                     const clash = hasScheduleConflict(g, myOpenGigs);
                     return clash ? `<div class="warnbox" style="margin-top:8px">⚠️ <b>Schedule overlap:</b> You already have <b>${esc(clash.t)}</b> (${esc(clash.h)}) on ${fmt(g.d)}. Double-check timings before applying!</div>` : "";
                   })()}
                   <label>Short intro (one-tap Quick Pitch)</label>
                   <div class="quick-pitch">
                     <button type="button" onclick="$('#im').value=this.dataset.p" data-p="Hi! I'm reliable, punctual, and excited to help with ${esc(g.t)}.">⚡ Reliable & punctual</button>
                     <button type="button" onclick="$('#im').value=this.dataset.p" data-p="Good day! I have experience in ${esc(g.c)} and great communication skills.">✨ Experienced</button>
                     <button type="button" onclick="$('#im').value=this.dataset.p" data-p="Hello! I live nearby in ${esc(S.p?.municipality || g.m)} and can arrive early.">📍 Local & ready</button>
                   </div>
                   <input id="im" placeholder="Hi! I'm a reliable Gigler…">
                   <label style="font-weight:600;display:flex;gap:6px;align-items:flex-start"><input type="checkbox" id="ag" style="margin-top:4px"> <span>Work agreement: I will arrive on time, do the listed tasks, stay respectful, and check in/out in Giglet.</span></label>
                   <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
                     <button class="btn sun" onclick="apply(${id},this)">Apply for this gig</button>
                     <button class="btn" onclick="ask(${id})">💬 Message employer</button>
                     <button class="btn alt" onclick="closeM()">Close</button>
                   </p>`
    }`);
  fillPD(id, unlocked);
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

async function submitApp(id, av, msg, btn) {
  if (btn) btn.disabled = true;
  try {
    if (isTrialMode()) {
      const td = getTrialData();
      if (td) {
        if ((td.apps || []).some((a) => a.gig_id === id && a.student_id === S.user.id && a.status !== "Withdrawn")) {
          return toast("You already applied to this gig in Trial Mode.");
        }
        td.apps = [
          {
            id: 9500 + Math.floor(Math.random() * 9000),
            gig_id: id,
            student_id: S.user.id,
            status: "Pending",
            availability: av,
            message: msg,
            created_at: new Date().toISOString(),
            pay_status: "unpaid",
            fee_paid: false,
          },
          ...(td.apps || []),
        ];
        saveTrialData(td);
        applyTrialSnapshot();
      }
      closeM();
      confetti(45);
      TB.s = "a";
      toast("🧪 Trial Mode: Application submitted locally! 🐸");
      go("student");
      render();
      return;
    }
    const r = await sb.from("applications").insert({ gig_id: id, student_id: S.user.id, availability: av, message: msg });
    if (r.error) return toast(r.error.message.includes("one_active") ? "You already applied." : r.error.message);
    closeM();
    confetti(45);
    TB.s = "a";
    await load();
    toast("Application submitted! Hop to your gig! 🐸");
    go("student");
  } finally {
    if (btn) btn.disabled = false;
  }
}

function syncApplyAvailability() {
  const s1 = $("#avs")?.value;
  const e1 = $("#ave")?.value;
  const note = $("#av-dur-note");
  if (!s1 || !e1 || !note) return;
  const hrs = Math.round(((tmin(e1) - tmin(s1)) / 60) * 100) / 100;
  note.textContent = hrs > 0
    ? `Selected availability: ${formatClockLabel(s1)} – ${formatClockLabel(e1)} (${hrs} hr${hrs === 1 ? "" : "s"})`
    : "End time must be after start time.";
}

async function apply(id, btn) {
  if (needStu()) return;
  if (S.p?.suspended) return toast("Your account is suspended.");
  const g = gg(id);
  if (!g) return;
  if (g.d && g.d < tdy()) return toast("This gig's date has already passed.");
  if (!ver(g)) return toast("This employer isn't verified yet.");
  if (!S.p?.birthdate) {
    toast("Please add your birthdate first.");
    setupModal();
    return;
  }
  const d1 = $("#avd")?.value || g.d || tdy();
  const s1 = $("#avs")?.value;
  const e1 = $("#ave")?.value;
  if (d1 < tdy()) return toast("Choose today or a future availability date.");
  if (!s1 || !e1 || s1 >= e1) return toast("Choose a valid start and end time.");
  const minorCheck = checkMinorGigSafety({ ...g, d: d1, stt: s1, ett: e1 }, S.p, myBookedHoursOn(d1));
  if (!minorCheck.allowed) return toast(minorCheck.reasons[0]);
  if (!can()) return toast("Guardian consent with all 3 uploaded documents is needed first.");
  const myStuPlus = getUserPlus(S.p);
  const stuApps = S.apps.filter((a) => a.student_id === S.user.id);
  const quota = checkPlusQuota("student_daily_apply", stuApps, myStuPlus, { todayKey: tdy() });
  if (!quota.allowed) {
    modal(`<h2>🚀 Daily Limit Reached (${quota.used}/${quota.limit})</h2>
      <p class="note">Your free <b>${esc(quota.tierName)}</b> account includes <b>5 applications per day</b> (resets automatically tomorrow so all Giglers get a fair shot).</p>
      <p>Want to apply to <b>12 gigs/day</b> or <b>Unlimited</b> right now with a Priority VIP badge?</p>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button type="button" class="btn sun" onclick="openPlusModal('student','weekly')">🌱 Sprout Pass (₱19/wk)</button>
        <button type="button" class="btn sun" onclick="openPlusModal('student','monthly')">👑 Pond VIP (₱49/mo)</button>
        <button type="button" class="btn alt" onclick="closeM()">Wait for tomorrow</button>
      </p>`);
    return;
  }
  const av = `${fmt(d1)}, ${t12(s1)} – ${t12(e1)}`;
  if (!$("#ag").checked) return toast("Please accept the work agreement.");
  const msg = $("#im")?.value || "";
  const classClash = checkClassScheduleConflict({ ...g, d: d1, stt: s1, ett: e1 }, getClassSchedule());
  if (classClash.conflict) {
    confirmBox("📚 Class Hours Conflict", `${classClash.reason} Proceed only if this is a school holiday or declared free/vacant period.`, "Confirm Vacant / Apply", () => submitApp(id, av, msg, btn));
    return;
  }
  const myActiveGigs = S.apps.filter((a) => a.student_id === S.user.id && ["Pending", "Accepted"].includes(a.status)).map((a) => gg(a.gig_id)).filter(Boolean);
  const clash = hasScheduleConflict({ ...g, d: d1, stt: s1, ett: e1 }, myActiveGigs);
  if (clash) {
    confirmBox("Schedule overlap", `You already have "${clash.t}" (${clash.h}) on ${fmt(d1)}. Apply anyway?`, "Apply anyway", () => submitApp(id, av, msg, btn));
    return;
  }
  await submitApp(id, av, msg, btn);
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
function checkInPrompt(appId, gigId) {
  const expected = generateCheckInCode(gigId, S.user.id);
  modal(`<h2>📍 Check in to your gig</h2>
    <p class="note">Ask the employer for your 4-digit gig-day check-in code (your code: <b>${expected}</b>), or confirm arrival below.</p>
    <label>4-digit check-in code</label>
    <input id="chk_code" inputmode="numeric" maxlength="4" value="${expected}" placeholder="4-digit code">
    <p style="margin-top:12px">
      <button class="btn sun" onclick="confirmCheckIn(${appId},'${expected}')">Confirm Check-in</button>
      <button class="btn alt" onclick="closeM()">Cancel</button>
    </p>`);
}

async function confirmCheckIn(appId, expected) {
  const val = ($("#chk_code")?.value || "").trim();
  if (val !== expected) return toast("Check-in code doesn't match. Ask the employer for your 4-digit code.");
  closeM();
  await chk(appId, "checked_in");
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
  ["Booth assistant", "Events & Bazaars", 3, 100, 2, "Friendly, responsible", "Set up the booth, greet customers, hand out samples and help pack up.", "physical"],
  ["Document encoder (Physical)", "Encoding", 4, 90, 1, "Fast, accurate typing", "Encode forms into spreadsheets. Laptop provided on site.", "physical"],
  ["Product packer & labeler", "Packing & Inventory", 4, 85, 3, "Careful and neat", "Pack and label products for orders.", "physical"],
  ["Flyer distributor", "Flyers & Promo", 3, 80, 4, "Outgoing, daytime", "Hand out flyers around the area during daytime hours.", "physical"],
  ["Tutor (1 student · Private Home)", "Tutoring", 2, 150, 1, "Patient, strong in subject", "Review lessons with a student. A parent is present.", "physical"],
  ["Inventory helper", "Store Helper", 4, 95, 2, "Organized and honest", "Count and tag stock and tidy shelves.", "physical"],
  ["Food stall crew", "Food Stall", 4, 90, 2, "Clean and quick", "Serve customers and handle orders at a food stall.", "physical"],
  ["Event photo assistant", "Creative", 4, 120, 1, "Basic photo skills", "Assist the photographer and tag photos.", "physical"],
  ["💻 Online Video Editor (Reels / TikTok)", "Creative", 4, 130, 1, "CapCut or Premiere, 15+", "Edit 3–5 short promotional clips with subtitles and clean transitions remotely.", "online"],
  ["💻 Canva Poster & Social Media Designer", "Creative", 3, 120, 1, "Canva / clean layout, 15+", "Design 4 matching promo posters and story cards remotely during free time.", "online"],
  ["💻 Online Spreadsheet & Data Encoder", "Encoding", 4, 100, 2, "Fast accurate typing, 15+", "Encode scanned receipts and sign-up sheets into Google Sheets remotely.", "online"],
  ["💻 Online Chat & Content Coordinator", "Creative", 4, 110, 1, "Clear Tagalog/English, 15+", "Organize caption drafts, reply to customer FAQs, and prep content calendars online.", "online"],
];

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
  set("r", tp[3]);
  set("n", tp[4]);
  set("q", tp[5]);
  set("x", tp[6]);
  est();
}

function est() {
  const f = document.querySelector("#app form[onsubmit^=postGig]");
  const el = $("#est");
  if (!f || !el) return;
  const r = +f.elements.r.value || 0;
  const s = f.elements.st.value;
  const e2 = f.elements.et.value;
  const n = +f.elements.n.value || 1;
  const h = s && e2 ? (tmin(e2) - tmin(s)) / 60 : 0;
  const pay = Math.round(r * h * n);
  const feeRate = getUserPlus(S.p).active ? 0 : FEE;
  el.innerHTML =
    r && h > 0
      ? `Estimated cost: <b>₱${pay}</b> in Gigler pay (${Math.round(h * 100) / 100} hrs × ₱${r} × ${n}) + <b>₱${feeRate * n}</b> Giglet fee${feeRate === 0 ? " (💎 Plus Waiver)" : ""} = <b>₱${pay + feeRate * n}</b>.${r < MIN_RATE ? ` <span class="badx">Minimum is ₱${MIN_RATE}/hr.</span>` : ""}${h > 8 ? ' <span class="badx">Max 8 hours.</span>' : ""}`
      : "Pick start and end time, rate, and slots to see your estimated cost.";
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
  if (S.p?.suspended) return toast("Your employer account is suspended.");
  const f = Object.fromEntries(new FormData(e.target));
  const b = e.target.querySelector("button.sun");
  const on = f.mode === "online";
  const hrs = Math.round(((tmin(f.et) - tmin(f.st)) / 60) * 100) / 100;
  if (!(hrs > 0)) return toast("End time must be after start time.");
  if (hrs > 8) return toast("Maximum 8 hours per gig.");
  if (+f.r < MIN_RATE) return toast(`Minimum rate is ₱${MIN_RATE}/hr (Region XII minimum wage).`);
  if (f.d < tdy()) return toast("Pick today or a future date.");
  if (!on && !f.m) return toast("Choose a city or municipality.");
  const rawAddr = on ? "" : (f.loc_addr || "").trim();
  const isPrivateVenue = !on && !!f.is_private_venue;
  const locAddr = on ? null : buildLocationStorageValue(rawAddr, isPrivateVenue);
  if (!on && !rawAddr) return toast("Please enter the venue, street, or barangay address.");
  if (f.cn && !isPH(f.cn)) return toast("Contact number must be 11 digits starting with 09.");
  const latVal = !on && f.lat !== "" && Number.isFinite(Number(f.lat)) ? Number(f.lat) : null;
  const lngVal = !on && f.lng !== "" && Number.isFinite(Number(f.lng)) ? Number(f.lng) : null;

  const myGigs = S.gigs.filter((g) => g.eid === S.user.id);
  const plusState = getUserPlus(S.p);
  const empRisk = computeEmployerRiskProfile(S.p || {}, myGigs, S.apps, S.reps, FEE);
  if (empRisk.feeLocked && !plusState.active) {
    toast(`Please settle your ₱${empRisk.pendingFees} overdue platform fees before posting new gigs.`);
    TB.e = "f";
    render();
    return;
  }

  const empQuota = checkPlusQuota("employer_open_gigs", myGigs, plusState, { verified: !!S.p?.verified });
  if (!empQuota.allowed) {
    if (!S.p?.verified) {
      toast(`Unverified accounts can keep ${empQuota.limit} active booths/listings at once. Upload your permit or ID for Verified ✔ status!`);
      return;
    }
    modal(`<h2>📋 Active Gig Limit Reached (${empQuota.used}/${empQuota.limit})</h2>
      <p class="note">Your free <b>${esc(empQuota.tierName)}</b> account can keep up to <b>${empQuota.limit} active gigs open at once</b>.</p>
      <p>Close or complete one of your existing listings under <b>My listings</b> to free a slot for ₱0—or upgrade for <b>15 active / Unlimited gigs + Auto-Featured ⭐ + ₱0/gig fee waiver</b>:</p>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button type="button" class="btn sun" onclick="openPlusModal('employer','weekly')">⚡ Boost Weekly (₱79/wk)</button>
        <button type="button" class="btn sun" onclick="openPlusModal('employer','monthly')">💎 Pond Partner Pro (₱199/mo)</button>
        <button type="button" class="btn alt" onclick="closeM();TB.e='l';render()">Manage My Listings</button>
      </p>`);
    return;
  }
  const basePayload = {
    employer_id: S.user.id,
    title: f.t,
    category: f.c,
    municipality: on ? "Online" : f.m,
    mode: f.mode || "physical",
    work_date: f.d,
    hours_text: t12(f.st) + " – " + t12(f.et),
    start_time: f.st,
    end_time: f.et,
    hours: hrs,
    rate: +f.r,
    slots: +f.n,
    perks: f.p || null,
    requirements: f.q || null,
    description: f.x,
    ...(plusState.active ? { featured: true } : {}),
  };

  const troll = detectTrollOrFakeGig({ ...basePayload, location_address: rawAddr }, S.p, S.gigs);
  if (troll.risk === "block") {
    return toast(troll.reasons[0] || "Listing blocked by Anti-Troll & Booth Safety filter.");
  }

  if (b) b.disabled = true;
  try {
    if (isTrialMode()) {
      const td = getTrialData();
      if (td) {
        const newId = 9100 + Math.floor(Math.random() * 8000);
        const newGig = {
          id: newId,
          eid: S.user.id,
          t: f.t,
          c: f.c,
          m: on ? "Online" : f.m,
          loc: locAddr,
          lat: latVal,
          lng: lngVal,
          mode: f.mode || "physical",
          d: f.d,
          h: `${t12(f.st)} – ${t12(f.et)}`,
          stt: f.st,
          ett: f.et,
          hr: hrs,
          r: +f.r,
          n: +f.n,
          p: f.p || "—",
          q: f.q || "—",
          x: f.x,
          st: "open",
          f: !!plusState.active,
          rs: troll.risk === "flag" ? "flagged" : "approved",
          rn: troll.risk === "flag" ? troll.summary.slice(0, 240) : "",
        };
        td.gigs = [newGig, ...(td.gigs || [])];
        td.privateDetails = td.privateDetails || {};
        td.privateDetails[newId] = {
          address: (f.addr || rawAddr || "").trim(),
          contact_person: f.cp || "",
          contact_number: f.cn || "",
          instructions: f.ins || "",
        };
        saveTrialData(td);
        applyTrialSnapshot();
      }
      DUP = null;
      destroyPinPicker();
      TB.e = "l";
      render();
      toast(`🧪 Trial Mode: Gig published${isPrivateVenue ? " with Private Venue shield 🔒" : " with exact map pin 📍"}!`);
      confetti(30);
      return;
    }

    const flaggedFields = troll.risk === "flag" ? { review_status: "flagged", review_note: troll.summary.slice(0, 240) } : {};
    let r = await sb
      .from("gigs")
      .insert({ ...basePayload, ...flaggedFields, location_address: locAddr, lat: latVal, lng: lngVal })
      .select("id,review_status,review_note")
      .single();

    if (r.error && /location_address|lat|lng|column/i.test(r.error.message || "")) {
      r = await sb.from("gigs").insert({ ...basePayload, ...flaggedFields }).select("id,review_status,review_note").single();
    }
    if (r.error) return toast(r.error.message);

    if (troll.risk === "flag" && r.data?.id) {
      sb.rpc("log_minor_safety_alert", {
        p_student_id: S.user.id,
        p_kind: "troll_or_fake_booth",
        p_severity: "caution",
        p_detail: troll.summary.slice(0, 240),
        p_gig_id: r.data.id,
      }).then(() => {}, () => {});
    }

    const privAddr = (f.addr || rawAddr || "").trim();
    if (privAddr || f.cp || f.cn || f.ins) {
      await sb.from("gig_private").insert({
        gig_id: r.data.id,
        address: privAddr,
        contact_person: f.cp,
        contact_number: f.cn,
        instructions: f.ins,
      });
    }
    DUP = null;
    destroyPinPicker();
    TB.e = "l";
    await load();
    render();
    if (r.data.review_status === "flagged") {
      modal(`<h2>⚠ Your gig is under review</h2><p>It was held back automatically: <b>${esc(r.data.review_note || "needs a quick check")}</b>.</p><button class="btn sun" onclick="closeM()">OK</button>`);
    } else {
      toast(S.p?.verified ? "Gig published with exact location pin! 📍🐸" : "Saved. It shows as Unverified until you're verified.");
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
}

async function saveGigLoc(e, id) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const lat = Number(f.lat);
  const lng = Number(f.lng);
  const locVal = buildLocationStorageValue(f.loc_addr, !!f.is_private_venue);
  const b = e.target.querySelector("button.sun");
  if (b) b.disabled = true;
  try {
    if (isTrialMode()) {
      const td = getTrialData();
      const target = (td?.gigs || []).find((x) => x.id === id);
      if (target) {
        target.m = f.m;
        target.loc = locVal;
        target.lat = Number.isFinite(lat) ? lat : null;
        target.lng = Number.isFinite(lng) ? lng : null;
        saveTrialData(td);
        applyTrialSnapshot();
      }
      destroyPinPicker();
      closeM();
      render();
      toast("🧪 Trial Mode: Gig location & privacy updated! 📍");
      return;
    }
    const r = await sb
      .from("gigs")
      .update({
        municipality: f.m,
        location_address: locVal,
        lat: Number.isFinite(lat) ? lat : null,
        lng: Number.isFinite(lng) ? lng : null,
      })
      .eq("id", id);
    if (r.error) return toast(r.error.message);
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

function empOv() {
  const mg = S.gigs.filter((g) => g.eid === S.user.id);
  const act2 = mg.filter((g) => g.st !== "closed" && g.d >= tdy());
  const pen = S.apps.filter((a) => a.status === "Pending").length;
  const hi = S.apps.filter((a) => a.status === "Accepted").length;
  const cd = S.apps.filter((a) => a.status === "Completed");
  const ep = computePayoutSummary(S.apps, gg);
  const rt = formatRating(S.emp[S.user.id]?.rating);
  const totalSlots = mg.reduce((s, g) => s + (g.n || 1), 0);
  const fillRate = totalSlots ? Math.min(100, Math.round(((hi + cd.length) / totalSlots) * 100)) : 0;
  const pastStudents = [...new Map(cd.map((a) => [a.student_id, S.stu[a.student_id]])).values()].filter(Boolean);
  const empRisk = computeEmployerRiskProfile(S.p || {}, mg, S.apps, S.reps, FEE);
  const epPlus = getUserPlus(S.p);
  const chk = [
    ["Get verified (upload permit or ID)", !!S.p?.verified || !!S.p?.verification_path, "document.querySelector('.vfile')?.scrollIntoView({behavior:'smooth',block:'center'});document.querySelector('.vfile')?.focus()", "Upload doc"],
    ["Post your first gig", mg.length > 0, "TB.e='p';render()", "Post a gig"],
    ["Complete your first gig", cd.length > 0, "TB.e='a';render()", "Applicants"],
  ];

  return `${
    empRisk.feeLocked && !epPlus.active
      ? `<div class="payout-banner" style="margin-bottom:14px"><div><b>⛔ ₱${empRisk.pendingFees} Overdue Platform Fees</b><div class="note">New gig postings are paused after ${empRisk.unpaidCount} unsettled completed gigs. Settle under the Fees tab to resume posting.</div></div><button class="btn sm sun" onclick="TB.e='f';render()">Settle Fees →</button></div>`
      : !S.p?.verified
        ? `<div class="card" style="margin-bottom:14px;border-left:4px solid var(--sun)"><b>🛡️ Booth Safety &amp; Anti-Troll Limit</b><p class="note" style="margin:4px 0 0">Unverified businesses can keep up to <b>2 active booth listings</b> (${mg.filter((g) => g.st === "open").length}/2 used) and cannot accept minors until your business permit or Gov ID is approved.</p></div>`
        : ""
  }<div class="card" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
    ${gigi("happy", "hat", 84)}
    <div style="flex:1;min-width:220px">
      <h3>${greet()}, ${esc(myName().split(" ")[0])}! 🐸</h3>
      <p class="note">${pen ? `${pen} applicant${pen === 1 ? " is" : "s are"} waiting for your review.` : ep.unpaid > 0 ? `₱${ep.unpaid} in completed Gigler payouts waiting to be sent.` : act2.length ? `${act2.length} active gig listing(s) open for Giglers.` : "You're all caught up — ready to post a shift!"}</p>
      ${(() => {
        const epPlus = getUserPlus(S.p);
        const eq = checkPlusQuota("employer_open_gigs", mg, epPlus, { verified: !!S.p?.verified });
        return `<p style="margin:6px 0"><span class="quota-pill ${eq.allowed ? "" : "full"}">${eq.isUnlimited ? `💎 Unlimited active gigs (${esc(eq.tierName)})` : `📋 ${eq.used}/${eq.limit} active gigs (${esc(eq.tierName)})`}</span></p>`;
      })()}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
        ${pen ? `<button class="btn sm sun" onclick="TB.e='a';render()">👥 Review applicants (${pen})</button>` : ep.unpaid > 0 ? `<button class="btn sm sun" onclick="TB.e='y';render()">💳 Pay Giglers (₱${ep.unpaid})</button>` : `<button class="btn sm sun" onclick="TB.e='p';render()">➕ Post &amp; Pin a Gig</button>`}
        <button class="btn sm alt" onclick="TB.e='l';render()">📋 My listings (${mg.length})</button>
        <button class="btn sm alt" onclick="TB.e='c';render()">📅 Schedule</button>
        <button class="btn sm alt" onclick="TB.e='f';render()">${epPlus.active ? "🎨 Theme Studio" : "💎 Plans &amp; Theme"}</button>
      </div>
    </div>
  </div>
  <div class="g4" style="margin-top:16px">
    <div class="card stat">Active gigs<b>${act2.length}</b><span class="note">${mg.length} total posted</span></div>
    <div class="card stat ${pen ? "warn" : ""}">Waiting / Confirmed<b>${pen} / ${hi}</b><span class="note">Applicant pipeline</span></div>
    <div class="card stat">Fill rate<b>${fillRate}%</b><span class="note">${hi + cd.length}/${totalSlots || 0} slots</span></div>
    <div class="card stat ${ep.unpaid > 0 ? "warn" : ""}">To pay / Total pay<b>₱${ep.unpaid} / ₱${ep.totalCompleted}</b></div>
    <div class="card stat">Confirmed paid<b>₱${ep.confirmed}</b></div>
    <div class="card stat">Rating<b style="font-size:1.5rem">${rt ? "⭐ " + rt : "New"}</b></div>
  </div>
  <div class="grid">
    <div class="card"><h3>Applicants per gig (${S.apps.length} total)</h3>${hbars(mg.map((g) => [g.t, S.apps.filter((a) => a.gig_id === g.id).length]).filter((x) => x[1]).slice(0, 6))}${S.apps.length ? "" : '<p class="note">No applicants yet.</p>'}</div>
    <div class="card"><h3>✅ Getting started</h3><div class="bar"><i style="width:${(chk.filter((c) => c[1]).length / chk.length) * 100}%"></i></div>${chk.map((c) => `<div class="row"><span>${c[1] ? "✔" : "○"} ${c[0]}</span>${c[1] ? "" : `<button class="btn sm sun" onclick="${c[2]}">${c[3]}</button>`}</div>`).join("")}</div>
  </div>
  ${
    pastStudents.length
      ? `<div class="card" style="margin-top:16px"><h3>🔁 Re-hire past Giglers</h3><p class="note">Invite reliable Giglers who already completed shifts for your business:</p>${pastStudents
          .slice(0, 5)
          .map((s) => `<div class="row"><span><b>${esc(s.full_name)}</b>${s.is_plus ? ' <span class="plus-badge">👑 VIP</span>' : ""} · ${s.done || 1} completed${s.avg_rating ? ` · ⭐ ${Number(s.avg_rating).toFixed(1)}/5` : ""}</span><span style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm sun" onclick="invitePastStudent('${escJsAttr(s.id)}','${escJsAttr(s.full_name || "Gigler")}')">🔁 Invite</button><button class="btn sm alt" onclick="viewS('${escJsAttr(s.id)}')">View profile</button></span></div>`)
          .join("")}</div>`
      : ""
  }`;
}

function arow(a, g) {
  const s = S.stu[a.student_id] || {};
  const rw = computePondRewards({ best: s.game_best || 0, coins: s.game_coins || 0, xp: s.game_xp || 0 });
  const code = generateCheckInCode(g.id, a.student_id);
  const sl = getShortlist().includes(a.student_id);
  const ageTag = s.age != null
    ? s.age < 18
      ? `<span class="chip sun">🛡️ Minor (${s.age} · Daytime 6AM–8PM only)</span>`
      : `<span class="chip v">✔ Adult (${s.age} · 18+)</span>`
    : "";
  return `<div class="row">
    <div>
      <b>${esc(s.full_name || "Gigler")}</b> ${s.is_plus ? '<span class="plus-badge">👑 VIP</span>' : ""} ${trChip(a.student_id)} ${ageTag}${rw.scamSpotterReady ? ' <span class="chip v">🛡️ Scam-Spotter</span>' : ""}
      <div>${(s.skills || []).map((x) => `<span class="sk">${esc(x)}</span>`).join("")}</div>
      <div class="note">${esc(a.availability)}${a.message ? " · “" + esc(a.message) + "”" : ""}${a.checked_in ? " · ⏱ In " + tm(a.checked_in) : ""}${a.checked_out ? " · Out " + tm(a.checked_out) : ""}</div>
      ${a.status === "Accepted" ? `<div class="note">Check-in code for this Gigler: <span class="chip sun">${code}</span></div>` : ""}
    </div>
    <div>
      <span class="st ${a.status}">${a.status}</span>${a.status === "Completed" ? " " + payChip(a) : ""}<br>
      <button class="btn sm alt ${sl ? "shortlist-on" : ""}" onclick="togShortlist('${a.student_id}')" title="Shortlist applicant">${sl ? "⭐ Shortlisted" : "☆ Shortlist"}</button>
      <button class="btn sm alt" onclick="chat('${g.id}|${a.student_id}')" aria-label="Chat">💬</button>
      <button class="btn sm alt" onclick="viewS('${a.student_id}')" aria-label="View Gigler profile">👤</button>
      ${["Accepted", "Completed"].includes(a.status) ? ` <button class="btn sm alt" onclick="emerg('${a.student_id}')">🚑 Emergency</button>` : ""}
      ${a.status === "Pending" ? ` <button class="btn sm" onclick="setApp(${a.id},'Accepted')">Accept</button> <button class="btn sm bad" onclick="setApp(${a.id},'Rejected')">Reject</button>` : ""}
      ${a.status === "Accepted" ? ` <button class="btn sm sun" onclick="rateStu(${a.id})">Confirm & rate</button> <button class="btn sm bad" onclick="noShow(${a.id})">No-show</button>` : ""}
      ${a.status === "Completed" && pst(a) === "unpaid" ? ` <button class="btn sm sun" onclick="payModal(${a.id})">💳 Pay ₱${P(g)}</button>` : ""}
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
      (S.stu[b.student_id]?.is_plus ? 1 : 0) - (S.stu[a.student_id]?.is_plus ? 1 : 0) ||
      (trust(S.stu[b.student_id]) || 0) - (trust(S.stu[a.student_id]) || 0)
  );
  modal(`<h2>⚖️ Compare applicants · ${esc(g.t)}</h2>
    <p class="note">Shortlisted, VIP Giglers &amp; highest-trust Giglers appear first.</p>
    <div class="tw"><table class="cmp">
      <tr><th>Gigler</th><th>Age Status</th><th>Trust</th><th>Gigs done</th><th>Skills</th><th>Status</th><th>Action</th></tr>
      ${sorted.map((a) => {
        const s = S.stu[a.student_id] || {};
        const t = trust(s);
        const rw = computePondRewards({ best: s.game_best || 0, coins: s.game_coins || 0, xp: s.game_xp || 0 });
        const ageCell = s.age != null ? (s.age < 18 ? `<span class="chip sun">🛡️ Minor (${s.age})</span>` : `<span class="chip v">✔ Adult (${s.age})</span>`) : "—";
        return `<tr>
          <td>${sl.includes(a.student_id) ? "⭐ " : ""}<b>${esc(s.full_name || "Gigler")}</b>${s.is_plus ? ' <span class="plus-badge">👑 VIP</span>' : ""}${rw.scamSpotterReady ? ' <span class="chip v">🛡️</span>' : ""}<br><span class="note">${esc(s.municipality || "")}</span></td>
          <td>${ageCell}</td>
          <td>${t == null ? "New" : `<b>${t}/100</b>`}</td>
          <td>${s.done || 0}${s.avg_rating ? ` · ⭐ ${Number(s.avg_rating).toFixed(1)}` : ""}</td>
          <td>${(s.skills || []).slice(0, 3).map((x) => `<span class="sk">${esc(x)}</span>`).join("") || "—"}</td>
          <td><span class="st ${a.status}">${a.status}</span></td>
          <td>${a.status === "Pending" ? `<button class="btn sm" onclick="closeM();setApp(${a.id},'Accepted')">Accept</button>` : `<button class="btn sm alt" onclick="closeM();chat('${g.id}|${a.student_id}')">Chat</button>`}</td>
        </tr>`;
      }).join("")}
    </table></div>
    <p style="margin-top:12px"><button class="btn alt" onclick="closeM()">Close</button></p>`);
}

const g2 = (id, s) => {
  if (isTrialMode()) {
    const td = getTrialData();
    const g = (td?.gigs || []).find((x) => x.id === id);
    if (g) { g.st = s; saveTrialData(td); applyTrialSnapshot(); }
    toast(`🧪 Trial Mode: Gig ${s === "open" ? "reopened" : "closed"}`);
    render();
    return true;
  }
  return act(sb.from("gigs").update({ status: s }).eq("id", id));
};
const rm = (id) =>
  confirmBox("Remove this gig?", "This permanently removes the gig listing.", "Remove gig", () => {
    if (isTrialMode()) {
      const td = getTrialData();
      if (td) {
        td.gigs = (td.gigs || []).filter((x) => x.id !== id);
        td.apps = (td.apps || []).filter((a) => a.gig_id !== id);
        saveTrialData(td);
        applyTrialSnapshot();
      }
      toast("🧪 Trial Mode: Gig removed");
      render();
      return;
    }
    return act(sb.from("gigs").delete().eq("id", id), "Gig removed");
  }, true);
function ed(id) {
  const g = gg(id);
  if (!g) return;
  modal(`<h2>Edit pay &amp; slots</h2>
    <p class="note">${esc(g.t)} · ${fmt(g.d)}</p>
    <form onsubmit="saveEd(event,${id})">
      <label>Hourly rate (₱/hr, min ₱${MIN_RATE})</label>
      <input type="number" name="rate" min="${MIN_RATE}" required value="${g.r}">
      <label>Giglers needed (slots)</label>
      <input type="number" name="slots" min="1" required value="${g.n || 1}">
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button class="btn sun">Save changes</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
}
async function saveEd(e, id) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const rate = +f.rate;
  const slots = +f.slots;
  if (!(rate >= MIN_RATE)) return toast(`Minimum rate is ₱${MIN_RATE}/hr.`);
  if (!(slots >= 1)) return toast("At least 1 slot is required.");
  const b = e.target.querySelector("button.sun");
  if (b) b.disabled = true;
  try {
    if (isTrialMode()) {
      const td = getTrialData();
      const g = (td?.gigs || []).find((x) => x.id === id);
      if (g) { g.r = rate; g.n = slots; saveTrialData(td); applyTrialSnapshot(); }
      closeM();
      toast("🧪 Trial Mode: Gig pay & slots updated");
      render();
      return;
    }
    const ok = await act(sb.from("gigs").update({ rate, slots }).eq("id", id), "Gig updated");
    if (ok) closeM();
  } finally {
    if (b) b.disabled = false;
  }
}
const rpc = (n, a) => act(sb.rpc(n, a), "Done");
const setApp = (id, s) => {
  if (isTrialMode()) {
    const td = getTrialData();
    const a = (td?.apps || []).find((x) => x.id === id);
    if (a) { a.status = s; saveTrialData(td); applyTrialSnapshot(); }
    toast(`🧪 Trial Mode: Status ${s}`);
    render();
    return true;
  }
  return act(sb.from("applications").update({ status: s }).eq("id", id), "Status: " + s);
};
const withdrawApp = (id) =>
  confirmBox("Withdraw application?", "You can reapply later if spots remain open.", "Withdraw", () => setApp(id, "Withdrawn"), true);
const admReject = (id) =>
  confirmBox("Reject this gig?", "The employer will be notified that this listing was rejected.", "Reject", () => gset(id, "rejected", "Rejected by admin"), true);
const admRevoke = (uid) =>
  confirmBox("Revoke parental consent?", "This minor will not be able to apply until new consent is approved.", "Revoke consent", () => rpc("admin_revoke_consent", { u: uid }), true);
const admMarkPaid = (eid, dd) =>
  confirmBox("Mark fees as paid?", `Record ${dd} completed gig fee(s) (₱${dd * FEE}) as settled?`, "Mark paid", () => rpc("admin_mark_fees", { e: eid }));
const chk = (id, k) => {
  if (isTrialMode()) {
    const td = getTrialData();
    const a = (td?.apps || []).find((x) => x.id === id);
    if (a) { a[k] = new Date().toISOString(); saveTrialData(td); applyTrialSnapshot(); }
    toast(k === "checked_in" ? "🧪 Trial Mode: Checked in! Have a great gig! 🐸" : "🧪 Trial Mode: Checked out! Employer can confirm & rate.");
    render();
    return true;
  }
  return act(
    sb.from("applications").update({ [k]: new Date().toISOString() }).eq("id", id),
    k === "checked_in" ? "Checked in. Have a great gig! 🐸" : "Checked out. Wait for employer confirmation."
  );
};
function noShow(id) {
  confirmBox(
    "Mark as no-show?",
    "Marking this Gigler as a no-show cancels the slot and lowers their Trust Score.",
    "Mark no-show",
    () => {
      if (isTrialMode()) {
        const td = getTrialData();
        const a = (td?.apps || []).find((x) => x.id === id);
        if (a) { a.status = "Cancelled"; a.no_show = true; saveTrialData(td); applyTrialSnapshot(); }
        toast("🧪 Trial Mode: Marked as no-show");
        render();
        return;
      }
      return act(sb.from("applications").update({ status: "Cancelled", no_show: true }).eq("id", id), "Marked as no-show");
    },
    true
  );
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
  if (isTrialMode()) {
    if (btn) btn.disabled = false;
    const td = getTrialData();
    if (td) {
      td.msgs = [
        ...(td.msgs || []),
        { id: 9800 + Math.floor(Math.random() * 9000), gig_id: +gid, student_id: sid, sender_id: S.user.id, body: v, created_at: new Date().toISOString() },
      ];
      saveTrialData(td);
      applyTrialSnapshot();
    }
    renderThread();
    renderConvs();
    return;
  }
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
    ? '<img src="/assets/gigi-logo.png?v=28" alt="Gigi" class="logo-img" width="28" height="28">'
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
  [/cash\s?out|withdraw|payout|gcash|maya|maribank|pay|bayad|sahod|sweldo/, "Open Dashboard → Earnings and tap '💸 Request Cash Out' to send your GCash, Maya, MariBank, Bank, or Cash details to your employer (100% pay, ₱0 fees!). Once sent, tap '✔ Confirm Cash Out' to update your receipt!", [{ label: "Open Earnings →", route: "student" }]],
  [/consent|parental|guardian|upload.*file|attach/, "Ages 15–17: open Dashboard → 🛡️ Minor Safety (or Passport), tap 'Create parent consent link', then tap '✍️ Fill Out & Attach Files Now' (or send the link to your guardian) to upload Guardian Valid ID, Picture & Signature.", [{ label: "Open Minor Safety →", route: "student" }]],
  [/apply|application|paano.*apply|mag.?apply/, "Open any Verified gig, ask the employer a question if needed, choose your availability, accept the work agreement, and tap Apply! 🐸", [{ label: "Find Gigs →", route: "gigs" }]],
  [/accept|status|got the job|natanggap/, "You'll receive a clickable notification when the employer decides. Check Applications in your Gigler dashboard!", [{ label: "Dashboard →", route: "student" }]],
  [/post|employer|mag.?post|negosyo/, "Employers: sign up, upload a permit or ID for the ✔ Verified badge, then open Dashboard > Post a gig.", [{ label: "For Employers →", route: "hire" }]],
  [/safe|scam|report|trust|ligtas/, "Look for ✔ Verified, never pay to get a gig, keep chats in Giglet, and tap 🚩 Report if anything feels off.", [{ label: "Safety Center →", route: "safety" }]],
  [/age|minor|edad|magulang|15|17/, "Ages 15–17 need verified parent/guardian consent and do daytime physical or online gigs (6 AM–8 PM, max 8 hrs). Under 15 cannot register. Ages 18–24+ have full adult access.", [{ label: "For Parents →", route: "parents" }]],
  [/badge|point|reward|passport|level|cert|learn|quiz/, "Completed gigs and 3-minute Learning Corner quizzes earn XP, micro-certificates, and Passport badges (Tadpole → Tree Frog → Pond Champion)!", [{ label: "Learning Corner →", route: "learn" }]],
  [/plan|subscri|tier|vip|partner|paymongo|qr\s?ph|weekly|monthly|yearly|plus/, "Free Hopper & Starter Booth accounts keep every core feature forever. Optional Weekly/Monthly/Yearly Plus tiers unlock 🎨 Theme Studio full-site color customization, VIP/Partner badges & ₱0 fee waivers!", [{ label: "View Plans & Pricing →", route: "plans" }]],
  [/fee|service|kaltas|bawas/, `Giglet charges employers ₱${FEE} per completed gig (or ₱0 on Employer Plus). Giglers pay ₱0!`, []],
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
      text: `To Cash Out your completed gig earnings with ₱0 deducted, open Dashboard → Earnings and tap "💸 Request Cash Out"! Confirm your GCash, Maya, MariBank, Bank, or Cash details to notify your employer, then tap "✔ Confirm Cash Out" when it arrives.`,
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
  if (/plan|subscri|tier|vip|partner|paymongo|qr\s?ph|weekly|monthly|yearly|plus/.test(t)) {
    return {
      text: `Free Hopper & Starter Booth accounts include all core tools forever! Optional Plus passes start at ₱19/wk (Student) and ₱79/wk (Employer) via PayMongo or zero-fee QR Ph.`,
      gigs: [],
      actions: [{ label: "View Plans & Pricing →", route: "plans" }],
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
  modal(`<h2>Age &amp; Eligibility Rules on Giglet</h2>
    <div class="g4">
      <div class="card"><h3>Under 15</h3><p class="note">Not allowed to work on Giglet yet (RA 9231).</p></div>
      <div class="card"><h3>15–17 (Students &amp; Youth)</h3><p class="note">Guardian consent required, light daytime physical &amp; online gigs (6 AM–8 PM, outside class hours), max 8 hrs/day.</p></div>
      <div class="card"><h3>18–24+ (All Free-Time Earners)</h3><p class="note">Full access to all physical booths, tutoring, and remote online gigs—welcome for students &amp; anyone seeking break-time income!</p></div>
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
      <li><b>Your rights:</b> access, correct, revoke consent, or request deletion anytime via Contact.</li>
    </ul>
    <p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm sun" onclick="openLawInfo('10173')">Read RA 10173 Details</button> <button class="btn sm alt" onclick="closeM()">Close</button></p>`);
}

const stars = (k) =>
  `<div id="${k}" data-v="5">${[1, 2, 3, 4, 5].map((i) => `<button type="button" class="star" aria-label="${i} stars" onclick="$('#${k}').dataset.v=${i};[...$('#${k}').children].forEach((b,j)=>b.textContent=j<${i}?'★':'☆')">★</button>`).join("")}</div>`;

function rateStu(id) {
  const a = S.apps.find((x) => x.id === id);
  if (!a) return;
  if (!a.checked_out) {
    confirmBox("Gigler hasn't checked out", "This Gigler hasn't checked out in Giglet yet. Confirm and rate anyway?", "Continue", () => openRateStuModal(id));
    return;
  }
  openRateStuModal(id);
}

function openRateStuModal(id) {
  modal(`<h2>Confirm completed work</h2>
    <p class="note">Rate the Gigler. This stamps their Giglet Passport and records the ₱${FEE} service fee.</p>
    <b>Quality of work</b>${stars("rs")}
    <b>Punctuality</b>${stars("rp")}
    <b>Attitude</b>${stars("ra")}
    <label>Endorse skills</label>
    <div>${SK.map((s) => `<label style="display:inline;font-weight:600;margin-right:8px"><input type="checkbox" class="en" value="${s}"> ${s}</label>`).join("")}</div>
    <label>Feedback</label><textarea id="fb" placeholder="What did they do well?"></textarea>
    <p><button class="btn sun" onclick="fin(${id})">Confirm & stamp</button> <button class="btn alt" onclick="closeM()">Cancel</button></p>`);
}

async function fin(id) {
  const o = {
    status: "Completed",
    rating_quality: +$("#rs").dataset.v,
    rating_punctuality: +$("#rp").dataset.v,
    rating_attitude: +$("#ra").dataset.v,
    feedback: $("#fb").value || "Great job!",
    endorsed: [...document.querySelectorAll(".en:checked")].map((x) => x.value),
  };
  closeM();
  if (isTrialMode()) {
    const td = getTrialData();
    const a = (td?.apps || []).find((x) => x.id === id);
    if (a) {
      Object.assign(a, o);
      saveTrialData(td);
      applyTrialSnapshot();
    }
    toast("🧪 Trial Mode: Passport stamped & Gigler rated! 🐸");
    confetti();
    render();
    return;
  }
  if (await act(sb.from("applications").update(o).eq("id", id), "Passport stamped! Another milestone unlocked! 🐸")) confetti();
}

function rateEmp(id) {
  modal(`<h2>Review the employer</h2>${stars("re")}
    <label>Your review (optional)</label><textarea id="rv" placeholder="Was the employer clear, fair, and on time with pay?"></textarea>
    <p><button class="btn sun" onclick="const v=+$('#re').dataset.v,t=$('#rv').value;closeM();act(sb.from('applications').update({employer_rating:v,employer_review:t||null}).eq('id',${id}),'Thanks for your review!')">Submit</button></p>`);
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
  if (isTrialMode()) {
    const td = getTrialData();
    if (td?.profile) {
      Object.assign(td.profile, payload);
      saveTrialData(td);
      applyTrialSnapshot();
    }
    toast(`🧪 Trial Mode: Payout account saved (${method})`);
    render();
    return;
  }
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
    return sum + (g ? P(g) : 0);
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
        <label>Account name (must match your wallet/bank)</label>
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
                      <span><b>${esc(g.t)}</b> · ${esc(en(g))} (${fmt(g.d)})</span>
                      <b>₱${P(g)}</b>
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
    const payload = {
      payout_method: method,
      payout_name: accountName || myName(),
      payout_number: method === "Cash" ? null : accountNum,
    };
    if (!isTrialMode()) {
      const pr = await sb.from("profiles").update(payload).eq("id", S.user.id);
      if (pr.error) return toast(pr.error.message);
    } else {
      const td = getTrialData();
      if (td?.profile) {
        Object.assign(td.profile, payload);
        saveTrialData(td);
      }
    }
    Object.assign(S.p, payload);

    const d = dn();
    const allUnpaid = d.filter((a) => pst(a) === "unpaid");
    const chosenApps = allUnpaid.filter((a) => selectedIds.includes(Number(a.id)));
    if (allUnpaid.length > 0 && !chosenApps.length) {
      return toast("Select at least one completed gig to cash out.");
    }
    if (!chosenApps.length) {
      closeM();
      toast(`Cash Out channel saved (${method})!`);
      render();
      return;
    }

    const ref = formatCashOutRef(Date.now());
    let totalAmount = 0;
    const gigTitles = [];
    let msgWarn = "";
    for (const a of chosenApps) {
      const g = gg(a.gig_id);
      if (!g) continue;
      const amt = P(g);
      totalAmount += amt;
      gigTitles.push(g.t);
      const maskedAcc = maskPayoutAccount(method, accountNum);
      const destLabel = method === "Cash" ? "Cash (in-person)" : `${method} (${accountName} · ${maskedAcc})`;
      const body = `Cash Out Request [${ref}]: Please send ₱${amt} via ${destLabel} for "${g.t}". View full account details via Payments → Pay.${note ? " Note: " + note : ""}`;
      if (isTrialMode()) {
        const td = getTrialData();
        if (td) {
          td.msgs = [...(td.msgs || []), { id: 9850 + Math.floor(Math.random() * 9000), gig_id: g.id, student_id: S.user.id, sender_id: S.user.id, body, created_at: new Date().toISOString() }];
          saveTrialData(td);
        }
      } else {
        const mr = await sb.from("messages").insert({
          gig_id: g.id,
          student_id: S.user.id,
          sender_id: S.user.id,
          body,
        });
        if (mr.error && !msgWarn) msgWarn = mr.error.message;
      }
    }

    const cur = getCashOuts();
    saveCashOuts([
      {
        ref,
        appIds: chosenApps.map((a) => a.id),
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
    if (isTrialMode()) applyTrialSnapshot();
    else await load();
    confetti(45);
    toast(
      msgWarn
        ? `Cash Out ${ref} saved, but chat notice failed (${msgWarn}).`
        : `${isTrialMode() ? "🧪 Trial Mode: " : ""}Cash Out Request ${ref} (₱${totalAmount}) sent to employer(s)! 💸`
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
  if (isTrialMode()) {
    const td = getTrialData();
    (td?.apps || []).forEach((a) => { if (ids.includes(a.id)) a.pay_status = "confirmed"; });
    saveTrialData(td);
    applyTrialSnapshot();
    confetti(60);
    toast(`🧪 Trial Mode: Confirmed ${waiting.length} payout(s)! Earnings updated 💚`);
    render();
    return;
  }
  const res = await sb.from("applications").update({ pay_status: "confirmed" }).in("id", ids);
  if (res.error) return toast(res.error.message);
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
                return `<tr>
                  <td>${fmt(g.d)}</td>
                  <td><b>${esc(g.t)}</b><br><span class="note">${esc(en(g))}</span></td>
                  <td>${esc(normalizePayoutMethod(a.pay_method || curPM) || "—")}${a.pay_ref ? `<br><span class="note">${esc(a.pay_ref)}</span>` : ""}</td>
                  <td><b>₱${P(g)}</b></td>
                  <td>${pst(a) === "confirmed" ? "✔ Cashed Out" : pst(a) === "paid" ? "⏳ Sent" : "Requested / Due"}</td>
                </tr>`;
              })
              .join("")}
          </table></div>`
        : '<p class="note">No completed gigs on record yet.</p>'}
      <p class="note" style="margin-top:14px">Platform deduction: <b>₱0.00</b> · Giglers keep 100% of wages under Giglet South Cotabato Student Earnings Policy.</p>
    </div>`);
}

function renderGatewayQrCard(amountPhp, label, ref) {
  const seedStr = `${label}|${ref}|${amountPhp}`;
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const size = 15;
  const cells = [];
  const inFinder = (r, c) => (r < 4 && c < 4) || (r < 4 && c >= size - 4) || (r >= size - 4 && c < 4);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      let dark = false;
      if (inFinder(r, c)) {
        const lr = r >= size - 4 ? r - (size - 4) : r;
        const lc = c >= size - 4 ? c - (size - 4) : c;
        dark = lr === 0 || lr === 3 || lc === 0 || lc === 3 || (lr >= 1 && lr <= 2 && lc >= 1 && lc <= 2);
      } else {
        const mix = (h ^ ((r * 31 + c * 17) * 2654435761)) >>> 0;
        dark = (mix & 3) === 0 || (mix & 5) === 5;
      }
      if (dark) cells.push(`<rect x="${c * 6 + 5}" y="${r * 6 + 5}" width="5" height="5" rx="1" fill="#152C14"/>`);
    }
  }
  return `<div class="qr-gw-card">
    <svg class="qr-gw-svg" viewBox="0 0 100 100" role="img" aria-label="QR Ph Payment Gateway Pass">
      ${cells.join("")}
    </svg>
    <div class="qr-gw-meta">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
        <span class="chip sun" style="margin:0">🇵🇭 QR Ph / e-Wallet Gateway</span>
        <b>₱${Number(amountPhp || 0).toLocaleString()}</b>
      </div>
      <div class="note" style="margin:5px 0">${esc(label)} · Ref: <code>${esc(ref)}</code></div>
      <div class="gw-method-chips">
        <span class="gw-method-chip">💙 GCash: 0917-000-4445</span>
        <span class="gw-method-chip">💚 Maya: 0917-000-4445</span>
        <span class="gw-method-chip">🧡 MariBank: 1089-4402-1190</span>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
        <button type="button" class="btn sm alt" onclick="copyTxt('09170004445','GCash / Maya number copied!')">📋 Copy Wallet</button>
        <button type="button" class="btn sm alt" onclick="copyTxt('${Number(amountPhp || 0)}','Amount ₱${Number(amountPhp || 0)} copied!')">📋 Copy ₱${Number(amountPhp || 0)}</button>
      </div>
    </div>
  </div>`;
}

function setPlanRoleTab(rk) {
  PLAN_ROLE_TAB = rk === "employer" ? "employer" : "student";
  render();
}

function invitePastStudent(studentId, studentName) {
  const myOpen = S.gigs.filter((g) => g.eid === S.user?.id && g.st === "open" && g.d >= tdy());
  if (!myOpen.length) {
    toast(`Post an active gig first, then you can invite ${studentName} in 1 tap!`);
    TB.e = "p";
    render();
    return;
  }
  const epPlus = getUserPlus(S.p);
  modal(`<h2>🔁 Invite ${esc(studentName)} Back</h2>
    <p class="note">${epPlus.active ? "💎 Employer Plus Priority Re-Hire: Pick an active gig to send an instant chat invite!" : "Pick an open gig to message & invite this Gigler back:"}</p>
    ${myOpen
      .map((g) => `<div class="row">
        <span><b>${esc(g.t)}</b><br><span class="note">${fmt(g.d)} · ${esc(g.h)} · ₱${g.r}/hr</span></span>
        <button type="button" class="btn sm sun" onclick="closeM();chat('${g.id}|${studentId}')">💬 Invite to This Gig</button>
      </div>`)
      .join("")}
    <p style="margin-top:12px"><button type="button" class="btn alt" onclick="closeM()">Cancel</button></p>`);
}

async function startGatewaySubscription(planRole, cycle) {
  const btn = $("#plus-online-btn");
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
      body: JSON.stringify({ kind: "subscription", planRole, cycle }),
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
      btn.textContent = "⚡ Pay Instantly via PayMongo (GCash · Maya · QR Ph · Card)";
    }
  }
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

function openFeeSettleModal(dueCount = 0, amountPhp = 0) {
  if (!S.user || role() !== "employer") return;
  const due = Number(dueCount) || S.apps.filter((a) => a.status === "Completed" && !a.fee_paid).length;
  const total = Number(amountPhp) || due * FEE;
  if (!due || total <= 0) return toast("You have no unpaid platform fees right now!");
  const summary = buildGatewayPaymentSummary("fee_settlement", { gigsCount: due, feePerGig: FEE });
  const autoRef = `GIGFEE-${Math.floor(1000 + Math.random() * 9000)}`;
  modal(`<h2>💳 Settle Platform Fee (₱${total})</h2>
    <p class="note">Settling <b>${due} completed gig(s)</b> × ₱${FEE} platform service fee. Giglers always receive 100% of their wages.</p>
    <div id="fee-gw-online" style="margin-bottom:10px"></div>
    ${renderGatewayQrCard(total, summary.label, autoRef)}
    <form onsubmit="submitFeeSettle(event,${due},${total})">
      <label>Mode of Payment used</label>
      <select name="channel" required>
        <option value="QR Ph (GCash / Maya / MariBank)">🇵🇭 QR Ph (GCash / Maya / MariBank)</option>
        <option value="GCash">💙 GCash</option>
        <option value="Maya (PayMaya)">💚 Maya (PayMaya)</option>
        <option value="MariBank / InstaPay">🧡 MariBank / InstaPay</option>
        <option value="Bank transfer">🏦 Bank transfer</option>
        <option value="Cash (Verified Meetup)">💵 Cash (Admin Counter)</option>
      </select>
      <label>Payment Reference No. / Transaction ID</label>
      <input name="ref" id="fee-settle-ref" required maxlength="60" value="${esc(autoRef)}" placeholder="e.g. GCash Ref # or ${esc(autoRef)}">
      <label>Notes for Admin (optional)</label>
      <input name="note" maxlength="160" placeholder="e.g. Settled for ${esc(myName())} (${due} gigs)">
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
        <button type="submit" class="btn sun">✔ Submit Fee Settlement (₱${total})</button>
        <button type="button" class="btn alt" onclick="closeM()">Cancel</button>
      </p>
    </form>`);
  checkPayMongoStatus().then((hasOnline) => {
    const wrap = $("#fee-gw-online");
    if (!wrap) return;
    if (hasOnline && total >= 20) {
      wrap.innerHTML = `<button type="button" id="fee-online-btn" class="btn sun" style="width:100%" onclick="startGatewayFeeSettlement(${due},${total})">⚡ Pay ₱${total} Instantly via PayMongo</button>`;
    } else {
      wrap.innerHTML = `<p class="note" style="margin:0">💡 Scan the <b>QR Ph card</b> or transfer directly below, then enter your transaction Ref #.</p>`;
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
  const b = e.target.querySelector('button[type="submit"]');
  if (b) b.disabled = true;
  try {
    const biz = myName();
    if (isTrialMode()) {
      saveFeeSettlements([
        { ref, channel, amount: amountPhp, gigs: dueCount, createdAt: new Date().toISOString() },
        ...getFeeSettlements(),
      ]);
      closeM();
      confetti(45);
      toast(`🧪 Trial Mode: Fee settlement ₱${amountPhp} recorded! 💳`);
      render();
      return;
    }
    const structured = `[FEE_SETTLEMENT] emp:${S.user.id} | gigs:${dueCount} | amount:${amountPhp} | channel:${channel} | ref:${ref}${note ? " | note:" + note : ""}`;
    const r = await sb.from("feedback").insert({
      name: biz,
      email: S.user.email || "employer@giglet.site",
      topic: "Platform Fee Settlement",
      message: structured,
    });
    if (r.error) return toast("Could not submit fee settlement: " + r.error.message);

    saveFeeSettlements([
      { ref, channel, amount: amountPhp, gigs: dueCount, createdAt: new Date().toISOString() },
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
  if (!isAdminEmail() && role() !== "admin") return toast("Admin only.");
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

function setPlusCycle(cycle) {
  if (!["weekly", "monthly", "yearly"].includes(cycle)) return;
  PLUS_CYCLE = cycle;
  render();
  if ($("#mod .plus-cycle-row")) openPlusModal(window._plusModalRole || (role() === "employer" ? "employer" : "student"), PLUS_CYCLE);
}

function plusPromoGridHtml(onlyRole = "") {
  const roles = onlyRole ? [onlyRole] : ["student", "employer"];
  const cycleTabs = `<div class="plus-cycle-row" role="tablist" aria-label="Subscription cycle">
    ${["weekly", "monthly", "yearly"]
      .map((c) => {
        const meta = PLUS_PLANS.student.cycles[c];
        return `<button type="button" class="plus-cycle-btn ${PLUS_CYCLE === c ? "on" : ""}" onclick="setPlusCycle('${c}')">${meta.label} · ${meta.tag}</button>`;
      })
      .join("")}
  </div>`;
  const cards = roles
    .map((rk) => {
      const p = PLUS_PLANS[rk];
      const cy = p.cycles[PLUS_CYCLE] || p.cycles.monthly;
      const tierPerks = cy.perks || p.perks;
      const myP = getUserPlus(S.p);
      const isMine = (role() === rk || !S.user) && myP.active && myP.planRole === rk && myP.cycle === cy.id;
      return `<div class="plus-plan-box ${rk === "employer" || cy.id === "monthly" ? "highlight" : ""}">
        <div>
          <span class="plus-badge">${esc(cy.badge || (rk === "employer" ? "💎 For Businesses" : "✨ For Students"))}</span>
          <h3 style="margin:8px 0 4px">${esc(cy.name)} <span class="chip">${cy.label}</span></h3>
          <div class="plus-price">₱${cy.price.toLocaleString()} <small>/ ${cy.id === "weekly" ? "week" : cy.id === "yearly" ? "year" : "month"}</small></div>
          <p class="note" style="margin:4px 0">${p.subtitle}</p>
          <ul class="plus-perks">${tierPerks.map((x) => `<li>✔ ${esc(x)}</li>`).join("")}</ul>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn sm ${isMine ? "v" : "sun"}" onclick="openPlusModal('${rk}','${cy.id}')">${isMine ? `✔ Active (${myP.daysLeft}d left)` : `Choose ${cy.name} (${cy.label})`}</button>
          <button type="button" class="btn sm alt" onclick="startTrialAccount('${rk}','${cy.id}')">🧪 Try ${cy.name}</button>
        </div>
      </div>`;
    })
    .join("");
  return `${cycleTabs}<div class="plus-grid">${cards}</div>`;
}

function plusDashboardCard(planRole = "student") {
  const p = PLUS_PLANS[planRole] || PLUS_PLANS.student;
  const st = getUserPlus(S.p);
  const cy = p.cycles[st.cycle || PLUS_CYCLE] || p.cycles.monthly;
  const cyPerks = cy.perks || p.perks;
  const tierNm = getTierDisplayName(planRole, st);
  const goalDone = planRole === "student" ? S.apps.filter((a) => a.student_id === S.user?.id && a.status === "Completed").reduce((s, a) => { const g = gg(a.gig_id); return s + (g ? P(g) : 0); }, 0) : 0;
  const vipGoal = getEarningsGoal();
  const vipPct = Math.min(100, Math.round((goalDone / vipGoal) * 100));
  return `<div class="plus-card">
    <div class="plus-head">
      <div>
        <span class="plus-badge">${st.active ? `👑 ${esc(tierNm)} Active${cy.xpMultiplier > 1 ? ` · ${cy.xpMultiplier}x XP` : ""}` : st.pending ? `⏳ ${esc(cy.name)} Pending Activation` : `✨ ${esc(p.freeName)} · Upgrade Optional`}</span>
        <h3 style="margin:6px 0 2px">${st.active ? `${esc(tierNm)} until ${fmt(st.expiresAt?.slice(0, 10) || tdy())} (${st.daysLeft}d left)` : st.pending ? `Ref ${esc(st.ref)} submitted — Admin verifying payment` : `${p.cycles.weekly.name} ₱${p.cycles.weekly.price}/wk · ${p.cycles.monthly.name} ₱${p.cycles.monthly.price}/mo · Yearly ₱${p.cycles.yearly.price}/yr`}</h3>
        <p class="note" style="margin:0">${st.active ? esc(cyPerks[0]) + " · " + esc(cyPerks[1] || "") : p.subtitle}</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn sm ${st.active ? "alt" : "sun"}" onclick="openPlusModal('${planRole}','${cy.id}')">${st.active ? "💎 Manage Plan" : "✨ Compare Tiers (Optional)"}</button>
        <a class="btn sm alt" href="/plans" onclick="if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();go('plans');}">Full Plans &amp; Trials</a>
      </div>
    </div>
    ${st.active && planRole === "student" ? `<div style="margin-top:12px;padding-top:10px;border-top:1px dashed var(--bd)">
      <div style="display:flex;justify-content:space-between;font-size:.82rem;font-weight:800;margin-bottom:5px"><span>🎯 VIP Monthly Earnings Goal</span><span>₱${goalDone.toLocaleString()} / ₱${vipGoal.toLocaleString()} (${vipPct}%)</span></div>
      <div class="bar"><i style="width:${vipPct}%"></i></div>
    </div>` : ""}
  </div>
  ${renderThemeStudio("dashboard")}`;
}

function openPlusModal(planRole = "student", cycle = PLUS_CYCLE) {
  const rk = planRole === "employer" ? "employer" : "student";
  const cyId = ["weekly", "monthly", "yearly"].includes(cycle) ? cycle : "monthly";
  PLUS_CYCLE = cyId;
  window._plusModalRole = rk;
  const p = PLUS_PLANS[rk];
  const cy = p.cycles[cyId];
  const tierPerks = cy.perks || p.perks;
  const autoRef = `GIGPLUS-${Math.floor(1000 + Math.random() * 9000)}`;
  modal(`<h2>👑 ${esc(cy.name)} <span class="chip sun">${esc(cy.badge || "Optional")}</span></h2>
    <p class="note">Free <b>${esc(p.freeName)}</b> stays unlocked forever (${esc(p.freeLimitLabel)}). Each tier unlocks distinct perks:</p>
    <div class="plus-cycle-row">
      ${["weekly", "monthly", "yearly"]
        .map((c) => {
          const item = p.cycles[c];
          return `<button type="button" class="plus-cycle-btn ${cyId === c ? "on" : ""}" onclick="openPlusModal('${rk}','${c}')">${item.name} · ₱${item.price.toLocaleString()}</button>`;
        })
        .join("")}
    </div>
    <div class="card" style="box-shadow:none;background:var(--pale);margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div><b style="font-size:1.1rem">${esc(cy.name)} (${cy.label})</b><div class="note">${cy.tag} · ${cy.days} days active · Replaces ${esc(p.freeLimitLabel)}</div></div>
        <div class="plus-price">₱${cy.price.toLocaleString()}</div>
      </div>
      <ul class="plus-perks">${tierPerks.map((x) => `<li>✔ ${esc(x)}</li>`).join("")}</ul>
      <div style="margin-top:8px"><button type="button" class="btn sm alt" onclick="startTrialAccount('${rk}','${cyId}')">🧪 Test ${esc(cy.name)} Free in Trial Sandbox →</button></div>
    </div>
    ${
      S.user
        ? `<div id="plus-gw-online" style="margin-bottom:10px"></div>
          ${renderGatewayQrCard(cy.price, `${cy.name} (${cy.label})`, autoRef)}
          <form onsubmit="submitPlusClaim(event,'${rk}','${cyId}')">
            <label>Mode of Payment used</label>
            <select name="channel" required>
              <option value="QR Ph (GCash / Maya / MariBank)">🇵🇭 QR Ph (GCash / Maya / MariBank)</option>
              <option value="GCash">💙 GCash (Express Send / QR)</option>
              <option value="Maya (PayMaya)">💚 Maya (PayMaya)</option>
              <option value="MariBank / InstaPay QR Ph">🧡 MariBank / InstaPay / QR Ph</option>
              <option value="Bank transfer">🏦 BPI / BDO / LandBank Transfer</option>
            </select>
            <label>Reference No. / Transaction ID</label>
            <input name="ref" required maxlength="60" value="${esc(autoRef)}" placeholder="e.g. GCash 13-digit Ref # or ${esc(autoRef)}">
            <label>Sender Wallet Name &amp; Last 4 Digits (for fast Admin check)</label>
            <input name="note" maxlength="140" placeholder="e.g. Juan D. ••••4567 (${esc(cy.name)})">
            <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
              <button type="submit" class="btn sun">💎 Submit Payment &amp; Activate ${esc(cy.name)} (₱${cy.price.toLocaleString()})</button>
              <button type="button" class="btn alt" onclick="closeM()">Stay Free (${esc(p.freeName)})</button>
            </p>
          </form>`
        : `<p style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn sun" onclick="closeM();go('signup')">Create Free Account First →</button><button type="button" class="btn alt" onclick="closeM()">Maybe later</button></p>`
    }`);
  if (S.user) {
    checkPayMongoStatus().then((hasOnline) => {
      const wrap = $("#plus-gw-online");
      if (!wrap) return;
      if (hasOnline && cy.price >= 20) {
        wrap.innerHTML = `<button type="button" id="plus-online-btn" class="btn sun" style="width:100%" onclick="startGatewaySubscription('${rk}','${cyId}')">⚡ Pay Instantly via PayMongo (GCash · Maya · QR Ph · Card)</button>`;
      } else {
        wrap.innerHTML = `<p class="note" style="margin:0">${cy.price < 20 ? "💡 Sprout Pass (₱19) uses zero-fee QR Ph / e-Wallet transfer below so no payment gateway fee eats your pass!" : "💡 Scan the <b>QR Ph card</b> or send via GCash / Maya / MariBank, then submit your Ref # below."}</p>`;
      }
    });
  }
}

async function submitPlusClaim(e, planRole, cycle) {
  e.preventDefault();
  if (!S.user) return toast("Please log in first.");
  const fd = new FormData(e.target);
  const channel = String(fd.get("channel") || "GCash").trim();
  const ref = String(fd.get("ref") || "").trim();
  const note = String(fd.get("note") || "").trim();
  if (!ref) return toast("Please enter your payment reference number.");
  const rk = planRole === "employer" ? "employer" : "student";
  const cyId = ["weekly", "monthly", "yearly"].includes(cycle) ? cycle : "monthly";
  const cy = PLUS_PLANS[rk].cycles[cyId];
  const b = e.target.querySelector('button[type="submit"]');
  if (b) b.disabled = true;
  try {
    if (isTrialMode()) {
      const now = new Date();
      const exp = new Date(now.getTime() + cy.days * 86400000);
      savePlusRaw({
        status: "active",
        planRole: rk,
        cycle: cyId,
        amount: cy.price,
        channel,
        ref,
        activatedAt: now.toISOString(),
        expiresAt: exp.toISOString(),
      });
      closeM();
      confetti(55);
      toast(`🧪 Trial Mode: ${cy.name} activated immediately! 💎`);
      render();
      return;
    }
    const structured = `[PLUS_CLAIM] uid:${S.user.id} | role:${rk} | cycle:${cyId} | amount:${cy.price} | channel:${channel} | ref:${ref}${note ? " | note:" + note : ""}`;
    const r = await sb.from("feedback").insert({
      name: myName(),
      email: S.user.email || "user@giglet.site",
      topic: "Giglet Plus Subscription",
      message: structured,
    });
    if (r.error) return toast("Could not submit Plus request: " + r.error.message);

    savePlusRaw({
      status: "pending",
      planRole: rk,
      cycle: cyId,
      amount: cy.price,
      channel,
      ref,
      submittedAt: new Date().toISOString(),
    });
    closeM();
    confetti(45);
    toast(`${PLUS_PLANS[rk].title} (${cy.label}) submitted! Admin can activate it in Revenue 💎`);
    render();
  } finally {
    if (b && b.isConnected) b.disabled = false;
  }
}

async function activatePlusClaim(fbId, uid, planRole, cycle, amount, ref) {
  if (!isAdminEmail() && role() !== "admin") return toast("Admin only.");
  const rk = planRole === "employer" ? "employer" : "student";
  const cyId = ["weekly", "monthly", "yearly"].includes(cycle) ? cycle : "monthly";
  const days = PLUS_PLANS[rk]?.cycles?.[cyId]?.days || 30;
  const now = new Date();
  const exp = new Date(now.getTime() + days * 86400000);
  const plusObj = {
    status: "active",
    planRole: rk,
    cycle: cyId,
    amount: Number(amount) || PLUS_PLANS[rk].cycles[cyId].price,
    ref: ref || "",
    activatedAt: now.toISOString(),
    expiresAt: exp.toISOString(),
  };

  if (isTrialMode()) {
    toast(`🧪 Trial Mode: ${rk} Plus (${cyId}) simulated.`);
    render();
    return;
  }
  if (uid) {
    let activatedViaRpc = false;
    try {
      const rpcRes = await sb.rpc("admin_activate_plus", { p_uid: uid, p_plus: plusObj });
      if (!rpcRes.error) activatedViaRpc = true;
    } catch {}
    if (!activatedViaRpc) {
      const { data: prof } = await sb.from("profiles").select("app_state").eq("id", uid).maybeSingle();
      const curState = prof && typeof prof.app_state === "object" && prof.app_state ? prof.app_state : {};
      const up = await sb.from("profiles").update({ app_state: { ...curState, plus: plusObj } }).eq("id", uid);
      if (up.error) return toast("Could not activate Plus on profile: " + up.error.message);
    }
  }
  const fbRes = await sb.from("feedback").update({ status: "PlusActive" }).eq("id", fbId);
  if (fbRes.error) return toast(fbRes.error.message);

  await load();
  confetti(55);
  toast(`Activated ${rk === "employer" ? "Employer" : "Gigler"} Plus (${cyId}) · +₱${plusObj.amount} added to Revenue! 💎`);
  render();
}

async function payModal(id) {
  const a = S.apps.find((x) => x.id === id);
  const g = a ? gg(a.gig_id) : null;
  const stuName = a ? (S.stu[a.student_id]?.full_name || "Gigler") : "Gigler";
  const amountPhp = g ? P(g) : 0;

  modal(`<h2>💳 Pay ${esc(stuName)}</h2>
    ${g ? `<p class="note">${esc(g.t)} · ${fmt(g.d)}</p>` : ""}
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
      <input id="pr" placeholder="e.g. GCash/Maya/MariBank Ref # or CASH-1234" style="flex:1">
      <button type="button" id="pm-cash-btn" class="btn sm alt" style="display:none;flex:none" onclick="genCashRef()">💵 Cash code</button>
    </div>
    <label>Photo of receipt or screenshot (optional)</label>
    <input type="file" id="pf" accept="image/*">
    <p style="margin-top:12px"><button class="btn sun" onclick="savePay(${id})">✔ Record Payment & Notify Gigler</button> <button class="btn alt" onclick="closeM()">Cancel</button></p>`);

  onPayMethodUi($("#pm")?.value || "GCash", "modal");

  if (a?.student_id) {
    const [walletRes, hasOnline] = await Promise.all([
      isTrialMode()
        ? Promise.resolve({ data: { method: S.stu[a.student_id]?.payout_method || "GCash", name: stuName, number: S.stu[a.student_id]?.payout_number || "0917-555-0192" } })
        : sb.rpc("payout_info", { s: a.student_id }),
      checkPayMongoStatus(),
    ]);
    const d = walletRes?.data;
    const wEl = $("#pm-stu-wallet");
    if (wEl) {
      const mNorm = normalizePayoutMethod(d?.method);
      const mMeta = getPayoutMethodMeta(mNorm);
      if (d && mNorm === "Cash") {
        wEl.innerHTML = `<p style="margin:0"><b>${mMeta?.icon || "💵"} Preferred: Cash (In-person)</b><br><span class="note">Hand ₱${amountPhp} directly, tap <b>Cash code</b> below, and record it so both sides confirm.</span></p>`;
      } else if (d && d.number) {
        wEl.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div>
            <b>${mMeta?.icon || "💳"} ${esc(mNorm || d.method || "Wallet")}</b><br>
            <span>Name: <b>${esc(d.name || stuName)}</b></span><br>
            <span>Number: <b style="font-size:1.05rem">${esc(d.number)}</b></span>
          </div>
          <button type="button" class="btn sm sun" onclick="copyTxt('${escJsAttr(d.number)}','Account number copied!')">📋 Copy Number</button>
        </div>`;
      } else {
        wEl.innerHTML = `<p class="note" style="margin:0">This Gigler hasn't saved a GCash/Maya/MariBank number yet. Ask them in chat or pay in Cash.</p>`;
      }
      if (mNorm && $("#pm") && PAYM.includes(mNorm)) {
        $("#pm").value = mNorm;
        onPayMethodUi(mNorm, "modal");
      }
    }
    const oWrap = $("#pm-online-wrap");
    if (oWrap) {
      oWrap.innerHTML = hasOnline
        ? `<button type="button" id="pm-online-btn" class="btn sun" style="width:100%" onclick="startPayMongoCheckout(${id})">⚡ Pay Online Now (GCash · Maya · QR Ph / MariBank)</button>`
        : `<p class="note" style="margin:0">💡 <b>Direct Transfer = ₱0 fees</b> via GCash, Maya, MariBank (free InstaPay/QR Ph), or Cash. Send directly using the details above, then tap <b>Record Payment</b> below.</p>`;
    }
  }
}

async function savePay(id) {
  let m = $("#pm").value;
  if (m === "Other") m = $("#po").value.trim() || "Other";
  m = normalizePayoutMethod(m) || m;
  const ref = ($("#pr").value || "").trim();
  const f = $("#pf").files[0];
  let path = null;
  if (f && !isTrialMode()) {
    try {
      const b = await shrink(f);
      path = `${S.user.id}/proof-${Date.now()}.jpg`;
      const u = await sb.storage.from("consent-docs").upload(path, b, { contentType: "image/jpeg" });
      if (u.error) return toast(u.error.message);
    } catch (e) {
      return toast(e.message);
    }
  }
  closeM();
  if (isTrialMode()) {
    const td = getTrialData();
    const a = (td?.apps || []).find((x) => x.id === id);
    if (a) {
      a.pay_status = "paid";
      a.pay_method = m;
      a.pay_ref = ref || "TRIAL-REF";
      a.paid_at = new Date().toISOString();
      saveTrialData(td);
      applyTrialSnapshot();
    }
    toast(`🧪 Trial Mode: Payment recorded (${m})!`);
    render();
    return;
  }
  await act(sb.from("applications").update({ pay_status: "paid", pay_method: m, pay_ref: ref || null, paid_at: new Date().toISOString(), pay_proof_path: path }).eq("id", id), "Payment recorded! Gigler notified to confirm.");
}

const confPay = (id) => {
  if (isTrialMode()) {
    const td = getTrialData();
    const a = (td?.apps || []).find((x) => x.id === id);
    if (a) { a.pay_status = "confirmed"; saveTrialData(td); applyTrialSnapshot(); }
    confetti(45);
    toast("🧪 Trial Mode: Payout confirmed! Earnings updated 💚");
    render();
    return true;
  }
  return act(sb.from("applications").update({ pay_status: "confirmed" }).eq("id", id), "Payout confirmed! Counter updated 💚");
};
const payChip = (a) =>
  `<span class="st ${pst(a) === "confirmed" ? "Completed" : ""}">${pst(a) === "unpaid" ? "Unpaid" : pst(a) === "paid" ? "Paid · tap confirm" : "Pay confirmed"}</span>${a.pay_proof_path && role() === "student" ? ` <button class="btn sm alt" onclick="viewC('${escJsAttr(a.pay_proof_path)}')">🧾 Proof</button>` : ""}`;

async function fillPD(id, ok) {
  if (!ok) return;
  if (isTrialMode()) {
    const d = getTrialData()?.privateDetails?.[id];
    if (d && $("#pd")) {
      $("#pd").innerHTML = `<div class="card" style="box-shadow:none;background:var(--pale);margin-bottom:10px"><b>📍 Meeting details (private)</b><br>Where: ${esc(d.address || "—")}<br>Contact person: ${esc(d.contact_person || "—")} ${esc(d.contact_number || "")}<br>Instructions: ${esc(d.instructions || "—")}</div>`;
    }
    return;
  }
  const r = await sb.from("gig_private").select("*").eq("gig_id", id).maybeSingle();
  const d = r.data;
  if (!d || !$("#pd")) return;
  $("#pd").innerHTML = `<div class="card" style="box-shadow:none;background:var(--pale);margin-bottom:10px"><b>📍 Meeting details (private)</b><br>Where: ${esc(d.address || "—")}<br>Contact person: ${esc(d.contact_person || "—")} ${esc(d.contact_number || "")}<br>Instructions: ${esc(d.instructions || "—")}</div>`;
}
async function pdet(id) {
  modal(`<h2>📍 Meeting details</h2><div id="pd"><p class="note">Loading…</p></div><button class="btn alt" onclick="closeM()">Close</button>`);
  if (isTrialMode()) {
    const d = getTrialData()?.privateDetails?.[id];
    $("#pd").innerHTML = d ? `<p>Where: <b>${esc(d.address || "—")}</b></p><p>Contact person: <b>${esc(d.contact_person || "—")}</b> ${esc(d.contact_number || "")}</p><p>Instructions: ${esc(d.instructions || "—")}</p>` : '<p class="note">The employer has not added details yet. Ask in chat.</p>';
    return;
  }
  const r = await sb.from("gig_private").select("*").eq("gig_id", id).maybeSingle();
  $("#pd").innerHTML = r.data ? `<p>Where: <b>${esc(r.data.address || "—")}</b></p><p>Contact person: <b>${esc(r.data.contact_person || "—")}</b> ${esc(r.data.contact_number || "")}</p><p>Instructions: ${esc(r.data.instructions || "—")}</p>` : '<p class="note">The employer has not added details yet. Ask in chat.</p>';
}
async function editPD(id) {
  let d = {};
  if (isTrialMode()) {
    d = getTrialData()?.privateDetails?.[id] || {};
  } else {
    const r = await sb.from("gig_private").select("*").eq("gig_id", id).maybeSingle();
    d = r.data || {};
  }
  modal(`<h2>Private meeting details</h2><p class="note">Only accepted Giglers can see this.</p>
    <form onsubmit="svPD(event,${id})"><label>Exact address / meeting point</label><input name="address" value="${esc(d.address || "")}"><label>Contact person</label><input name="contact_person" value="${esc(d.contact_person || "")}"><label>Contact number</label><input name="contact_number" value="${esc(d.contact_number || "")}" ${PHA}><label>Instructions</label><textarea name="instructions">${esc(d.instructions || "")}</textarea><p><button class="btn sun">Save</button></p></form>`);
}
async function svPD(e, id) {
  e.preventDefault();
  const b = e.target.querySelector('button[type="submit"], button.sun');
  const orig = b ? b.textContent : "Save";
  const f = Object.fromEntries(new FormData(e.target));
  if (b) { b.disabled = true; b.textContent = "Saving…"; }
  try {
    if (isTrialMode()) {
      const td = getTrialData();
      if (td) {
        td.privateDetails = td.privateDetails || {};
        td.privateDetails[id] = { ...f };
        saveTrialData(td);
      }
      closeM();
      toast("🧪 Trial Mode: Meeting details saved!");
      return;
    }
    const r = await sb.from("gig_private").upsert({ gig_id: id, ...f }, { onConflict: "gig_id" });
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
  const myPlus = getUserPlus(p);
  if (rNow !== "student") {
    const isEmp = rNow === "employer";
    const isAdm = rNow === "admin";
    const myGigs = S.gigs.filter((g) => g.eid === p.id);
    const openCnt = myGigs.filter((g) => g.st === "open").length;
    const compCnt = S.apps.filter((a) => a.status === "Completed" && gg(a.gig_id)?.eid === p.id).length;
    const empRating = formatRating(S.emp[p.id]?.rating);
    modal(`<div class="profile-hero-card">
      <div class="profile-cover">
        <span class="chip ${isAdm ? "sun" : p.verified ? "v" : "sun"}" style="margin:0">${isAdm ? "🛡️ Platform Moderator" : p.verified ? "✔ Verified Employer" : "⏳ Verification Pending"}</span>
        ${myPlus.active ? `<span class="plus-badge">👑 ${esc(getTierDisplayName("employer", myPlus))}</span>` : ""}
      </div>
      <div class="profile-hero-body">
        <div style="display:flex;gap:14px;align-items:flex-end;flex-wrap:wrap">
          <div class="profile-avatar-ring">
            <div class="av" style="width:100%;height:100%;border-radius:0;font-size:1.7rem">${isAdm ? "🛡️" : esc((myName()[0] || "E").toUpperCase())}</div>
          </div>
          <div style="flex:1;min-width:190px;padding-bottom:2px">
            <h2 style="margin:0">${esc(myName())}</h2>
            <div class="note">${isAdm ? "Platform Safety & Compliance Administrator" : `${esc(p.municipality || "South Cotabato")} · ${esc(S.user?.email || "")}`}</div>
          </div>
        </div>
        ${
          isEmp
            ? `<div class="profile-stats-grid">
                <div class="profile-stat-tile"><b>${openCnt}</b><small>Open Gigs</small></div>
                <div class="profile-stat-tile"><b>${compCnt}</b><small>Completed Hires</small></div>
                <div class="profile-stat-tile"><b>${empRating ? "⭐ " + empRating : "New"}</b><small>Rating</small></div>
                <div class="profile-stat-tile"><b>${myPlus.active ? "₱0 Fee" : "₱" + FEE}</b><small>Platform Fee</small></div>
              </div>`
            : ""
        }
      </div>
    </div>
    ${isEmp ? renderThemeStudio("profile") : ""}
    <form onsubmit="svE(event)" style="margin-top:14px">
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
  const stuAge = ageOf(p.birthdate);
  const profAva = safeAvatarUrl(getPortfolio().avatar);
  const earnedPhp = d.filter((a) => pst(a) === "confirmed").reduce((x, a) => x + amt(a), 0);
  const pStats = computePassportRank(d.length, getCerts().length, getGameStats());
  modal(`<div class="profile-hero-card">
      <div class="profile-cover">
        <span class="passport-rank-pill">${pStats.rank}</span>
        ${myPlus.active ? `<span class="plus-badge">👑 ${esc(getTierDisplayName("student", myPlus))}</span>` : stuAge != null ? `<span class="chip sun" style="margin:0">Age ${stuAge}</span>` : ""}
      </div>
      <div class="profile-hero-body">
        <div style="display:flex;gap:14px;align-items:flex-end;flex-wrap:wrap">
          <div class="profile-avatar-ring">
            ${profAva ? `<img src="${esc(profAva)}" alt="${esc(p.full_name)}" style="width:100%;height:100%;object-fit:cover">` : gigi("happy", pStats.rewards.equippedHat || "", 66)}
          </div>
          <div style="flex:1;min-width:190px">
            <h2 style="margin:0">${esc(p.full_name)}</h2>
            <div class="note">${esc(p.school || "Free-Time Gigler")} · 📍 ${esc(p.municipality || "South Cotabato")}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
              <span class="chip v" style="margin:0">${p.verified ? "🪪 ID Verified" : "Gigler"}</span>
              ${stuAge != null ? "" : `<button type="button" class="btn sm sun" onclick="setupModal()">Add birthdate</button>`}
            </div>
          </div>
        </div>
        <div class="profile-stats-grid">
          <div class="profile-stat-tile"><b>${d.length}</b><small>Gigs Done</small></div>
          <div class="profile-stat-tile"><b>${h}h</b><small>Hours</small></div>
          <div class="profile-stat-tile"><b>₱${earnedPhp.toLocaleString()}</b><small>Confirmed Pay</small></div>
          <div class="profile-stat-tile"><b>${trExp.score == null ? "New" : trExp.score + "/100"}</b><small>Trust Score</small></div>
        </div>
      </div>
    </div>
    ${photoUploadWidget("profile")}
    <p class="note">${esc(trExp.summary)}</p>
    ${ageVerificationCard(true)}
    ${renderThemeStudio("profile")}
    ${consentCard()}
    <h3 style="margin-top:14px">Skills others &amp; employers can see</h3><p class="note">Tap to add or remove.</p>
    <div id="prof-skills">${SK.map((s) => `<span class="sk ${(p.skills || []).includes(s) ? "" : "off"}" onclick="tsk('${s}')">${s}</span>`).join("")}</div>
    <h3 style="margin-top:14px">My information</h3>
    <form onsubmit="svP(event)">
      <label>Full name (shown on your Resume &amp; Passport)</label><input name="full_name" value="${esc(p.full_name || "")}" required maxlength="100">
      <label>School / Organization (optional for adult earners)</label><input name="school" value="${esc(p.school || "")}">
      <label>My mobile number</label><input name="phone" value="${esc(p.phone || "")}" ${PHA}>
      <label>City / Municipality</label><select name="municipality">${muOpts(p.municipality)}</select>
      <h3 style="margin-top:14px">Emergency contact</h3>
      <label>Contact name</label><input name="emergency_contact" value="${esc(p.emergency_contact || "")}" required>
      <label>Contact mobile number</label><input name="emergency_phone" value="${esc(p.emergency_phone || "")}" required ${PHA}>
      <h3 style="margin-top:14px">Payout account (GCash · Maya · MariBank · Cash)</h3>
      <label>Method</label><select name="payout_method" onchange="onPayMethodUi(this.value,'prof')">${["", ...PAYM].map((o) => `<option value="${o}" ${normalizePayoutMethod(p.payout_method) === o ? "selected" : ""}>${o || "Choose…"}</option>`).join("")}</select>
      <p class="note" id="prof-pm-hint" style="margin:4px 0">${getPayoutMethodMeta(p.payout_method)?.hint || "Save your wallet/bank number or choose Cash."}</p>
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
  if (isTrialMode()) {
    const td = getTrialData();
    if (td?.profile) { td.profile.skills = n; saveTrialData(td); }
  } else {
    const r = await sb.from("profiles").update({ skills: n }).eq("id", S.user.id);
    if (r.error) return toast(r.error.message);
  }
  S.p.skills = n;
  const host = $("#prof-skills");
  if (host) {
    host.innerHTML = SK.map((x) => `<span class="sk ${n.includes(x) ? "" : "off"}" onclick="tsk('${x}')">${x}</span>`).join("");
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
    if (isTrialMode()) {
      const td = getTrialData();
      if (td?.profile) { Object.assign(td.profile, f); saveTrialData(td); }
      Object.assign(S.p, f);
      closeM();
      render();
      chrome();
      toast("🧪 Trial Mode: Profile saved!");
      return;
    }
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
          <select id="su_m" aria-label="${esc(tx.month)}" onchange="syncSetupDob()">
            <option value="">${esc(tx.month)}</option>
            ${MONTHS.map((m, idx) => `<option value="${idx + 1}" ${Number(bm) === idx + 1 ? "selected" : ""}>${m}</option>`).join("")}
          </select>
          <select id="su_d" aria-label="${esc(tx.day)}" onchange="syncSetupDob()">
            <option value="">${esc(tx.day)}</option>
            ${days.map((d) => `<option value="${d}" ${Number(bd) === d ? "selected" : ""}>${d}</option>`).join("")}
          </select>
          <select id="su_y" aria-label="${esc(tx.year)}" onchange="syncSetupDob()">
            <option value="">${esc(tx.year)}</option>
            ${years.map((y) => `<option value="${y}" ${Number(by) === y ? "selected" : ""}>${y}</option>`).join("")}
          </select>
        </div>
        <input type="hidden" name="birthdate" id="su_bd" value="${esc(p.birthdate || "")}">
        <label>${esc(tx.school)}</label>
        <input name="school" value="${esc(p.school || "")}">
        <label>${esc(tx.emergName)}</label>
        <input name="emergency_contact" value="${esc(p.emergency_contact || "")}" ${r === "student" ? "required" : ""}>
        <label>${esc(tx.emergPhone)}</label>
        <input name="emergency_phone" value="${esc(p.emergency_phone || "")}" ${r === "student" ? "required" : ""} ${PHA}>
      </div>
      <div id="su_emp" style="display:${r === "employer" ? "block" : "none"}">
        <label>${esc(tx.bizName)}</label>
        <input name="business_name" value="${esc(p.business_name || "")}" ${r === "employer" ? "required" : ""}>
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
    if (isTrialMode()) {
      const td = getTrialData();
      if (td?.profile) { Object.assign(td.profile, f); saveTrialData(td); }
      Object.assign(S.p, f);
      closeM();
      render();
      chrome();
      toast("🧪 Trial Mode: Business profile saved!");
      return;
    }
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
  if (isTrialMode()) {
    const td = getTrialData();
    if (td?.profile) { td.profile.email_notifs = v; saveTrialData(td); }
  } else {
    const r = await sb.from("profiles").update({ email_notifs: v }).eq("id", S.user.id);
    if (r.error) return toast(r.error.message);
  }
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
              <span class="chip">🌐 Physical &amp; Online (Daytime)</span>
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
        <p class="note">Website status: <b>Confirmed Adult (18–24+)</b> — No parental consent required; physical and online gigs unlocked anytime.</p>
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
        <div class="row"><span><b>Shift Hours Allowed</b></span><span>${ageSt.isMinor ? "6:00 AM – 8:00 PM only" : ageSt.isAdult ? "Any legal hours (18+)" : "Pending DOB"}</span></div>
        <div class="row"><span><b>Daily Hours Used Today</b></span><span><b>${bookedToday}h</b> / ${ageSt.isMinor ? "8h max" : "No minor cap"}</span></div>
        <div class="row"><span><b>Work Format</b></span><span>${ageSt.isMinor ? "Physical & Online (Daytime 6 AM–8 PM)" : ageSt.isAdult ? "Physical & Online" : "Pending DOB"}</span></div>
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
const CONSENT_SQL_FIX = `create or replace function create_consent_request() returns text
language plpgsql security definer set search_path = public, extensions as $$
declare tok text;
begin
  if auth.uid() is null then raise exception 'Not logged in'; end if;
  if not exists (select 1 from profiles where id = auth.uid() and role = 'student') then
    raise exception 'Only Gigler accounts can create consent requests';
  end if;
  update consent_requests set status = 'expired' where student_id = auth.uid() and status = 'pending';
  tok := replace(gen_random_uuid()::text, '-', '');
  insert into consent_requests (student_id, token, status) values (auth.uid(), tok, 'pending');
  return tok;
end $$;`;

function copyConsentSqlFix() {
  navigator.clipboard?.writeText(CONSENT_SQL_FIX);
  toast("SQL fix copied! Paste it into Supabase SQL Editor and click Run.");
}

function handleConsentRpcError(err) {
  const msg = String(err?.message || err || "Could not create consent request");
  if (/gen_random_bytes/i.test(msg) || /does not exist/i.test(msg)) {
    modal(`<h2>🛠️ One-Time Supabase SQL Fix Needed</h2>
      <p>Your Supabase database still has an older <code>create_consent_request()</code> function referencing <code>gen_random_bytes</code>:</p>
      <p class="note"><b>Error:</b> ${esc(msg)}</p>
      <p class="note">Run the updated <code>supabase/giglet-supabase-complete.sql</code> in <b>Supabase → SQL Editor</b>, or copy and run this quick 11-line fix now:</p>
      <pre style="background:var(--bg);border:1.5px solid var(--bd);border-radius:12px;padding:10px;font-size:.78rem;overflow:auto;white-space:pre-wrap">${esc(CONSENT_SQL_FIX)}</pre>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button type="button" class="btn sun" onclick="copyConsentSqlFix()">📋 Copy SQL Fix</button>
        <button type="button" class="btn alt" onclick="closeM()">Close</button>
      </p>`);
    return;
  }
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

async function guardianPage(t) {
  chrome();
  $("#app").innerHTML = '<section class="card"><p>Loading…</p></section>';
  const r = await sb.rpc("consent_info", { t });
  const i = r.data;
  if (r.error || !i) {
    $("#app").innerHTML = '<section class="card"><h2>Link not found</h2><p>This consent link is invalid. Ask the Gigler to create a new one.</p></section>';
    return;
  }
  if (i.status !== "pending") {
    $("#app").innerHTML = `<section class="card"><h2>${i.status === "approved" ? "✔ Already completed" : "Link expired"}</h2><p><button type="button" class="btn sm sun" onclick="go(S.user?dash():'home')">Back to Giglet</button></p></section>`;
    return;
  }
  $("#app").innerHTML = `<section style="max-width:580px;margin:auto"><div class="card"><h2>👪 Parental Consent &amp; Document Upload</h2>
    <p>Approving <b>${esc(i.student)}</b> for light, non-hazardous, daytime gigs (6:00 AM – 8:00 PM, max 8 hrs/day).</p>
    <p class="note">Attach clear photos or PDFs (max 5 MB each) for: <b>Guardian Valid ID</b>, <b>Guardian Picture</b>, and <b>Guardian Signature</b>.</p>
    <form id="gform" onsubmit="subG(event,'${escJsAttr(t)}')">
      <label>Guardian full name</label><input name="gname" required minlength="3" maxlength="100">
      <label>Relationship</label><select name="rel"><option>Mother</option><option>Father</option><option>Legal guardian</option><option>Other</option></select>
      <label>Guardian mobile number</label><input name="gphone" required ${PHA}>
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
  sigInit();
}

async function subG(e, t) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const b = e.target.querySelector("button.sun");
  const idf = $("#gid")?.files[0];
  const phf = $("#gphoto")?.files[0];
  const sigf = $("#gsigfile")?.files[0];
  if (!idf) return toast("Please attach the guardian's valid ID (image or PDF).");
  if (!phf) return toast("Please attach a picture/selfie of the guardian.");
  if (!isPH(f.gphone)) return toast("Mobile number must be 11 digits starting with 09.");
  if (!SIGN && !sigf) return toast("Please draw the guardian signature or attach a signature file.");
  b.disabled = true;
  toast("Uploading ID, picture & signature… please wait");
  try {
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
    if (S.user) await load();
    $("#app").innerHTML = `<section class="card" style="max-width:580px;margin:auto"><h2>✔ Consent Documents Submitted!</h2><p>Thank you! The guardian valid ID, picture, and signature were attached and sent for admin verification before the minor account is approved.</p>${S.user ? `<p><button type="button" class="btn sun" onclick="go('student')">Back to Dashboard →</button></p>` : ""}</section>`;
  } catch (er) {
    toast(er.message || "Upload failed");
    b.disabled = false;
  }
}

async function upV() {
  if (isTrialMode()) return toast("🧪 Trial Mode: Verification document upload simulated as Submitted! ✔");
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
  if (isTrialMode()) return toast("🧪 Trial Mode: School ID / Age Proof upload simulated! ✔");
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
      h += `<p class="note"><b>${n}:</b> <span style="color:#b45309">Missing / not uploaded</span></p>`;
      continue;
    }
    const r = await sb.storage.from("consent-docs").createSignedUrl(p, 120);
    h += r.data ? `<p><b>${n}</b><br>${docPreviewHtml(p, r.data.signedUrl, n, "220px")}</p>` : `<p class="note">${n}: unavailable</p>`;
  }
  $("#dl").innerHTML = h;
}

async function emerg(sid) {
  modal(`<h2>🚑 Emergency information</h2><div id="em"><p class="note">Loading…</p></div><button class="btn alt" onclick="closeM()">Close</button>`);
  if (isTrialMode()) {
    const s = S.stu[sid] || {};
    $("#em").innerHTML = `<p><b>${esc(s.full_name || "Gigler")}</b>, age ${s.age || 17}</p><p>Guardian: <b>Maria Dela Cruz (Parent)</b><br>Phone: <b>0917-555-0101</b></p><p>Emergency contact: <b>Maria Dela Cruz</b> 0917-555-0101</p><p>Medical notes: None provided</p>`;
    return;
  }
  const r = await sb.rpc("emergency_info", { s: sid });
  const d = r.data;
  $("#em").innerHTML = d ? `<p><b>${esc(d.student)}</b>, age ${d.age}</p><p>Guardian: <b>${esc(d.guardian_name || "—")}</b><br>Phone: <b>${esc(d.guardian_phone || "—")}</b></p><p>Emergency contact: <b>${esc(d.emergency_contact || "—")}</b> ${esc(d.emergency_phone || "")}</p><p>Medical notes: ${esc(d.notes || "None provided")}</p>` : '<p class="note">Not available.</p>';
}

async function payTo(sid) {
  modal(`<h2>💳 Pay this Gigler</h2><div id="pt"><p class="note">Loading…</p></div><button class="btn alt" onclick="closeM()">Close</button>`);
  if (isTrialMode()) {
    const s = S.stu[sid] || {};
    $("#pt").innerHTML = `<p>Method: <b>💙 GCash</b><br>Account name: <b>${esc(s.full_name || "Gigler")}</b><br>Number: <b>09175550192</b></p><button class="btn sm sun" onclick="copyTxt('09175550192','Account number copied!')">📋 Copy number</button>`;
    return;
  }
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
    return `<div class="row"><div><b>${"⭐".repeat(r)}</b> ${esc(g.t || "")}<br><span class="note">${st ? esc(en(g)) : esc(S.stu[a.student_id]?.full_name || "Gigler")}: “${esc((st ? a.feedback : a.employer_review) || "No comment")}”</span></div></div>`;
  }).join("") || '<p class="note">No reviews yet.</p>'}</div>${todo.length ? `<div class="card" style="margin-top:16px"><h3>Write a review</h3>${todo.map((a) => `<div class="row"><span>${esc(gg(a.gig_id)?.t || "")}</span><button class="btn sm sun" onclick="rateEmp(${a.id})">Review employer</button></div>`).join("")}</div>` : ""}`;
}

async function ecard(id) {
  const e = S.emp[id] || {};
  const rVal = formatRating(e.rating);
  const openCnt = S.gigs.filter((g) => g.eid === id && g.st === "open").length;
  const totalCnt = S.gigs.filter((g) => g.eid === id).length;
  const empName = e.name || "Employer";
  modal(`<div class="profile-hero-card">
      <div class="profile-cover">
        <span class="chip ${e.verified ? "v" : "sun"}" style="margin:0">${e.verified ? "✔ Verified Employer" : "⏳ Pending Verification"}</span>
        ${e.is_plus ? '<span class="plus-badge">💎 Partner Plus</span>' : ""}
      </div>
      <div class="profile-hero-body">
        <div style="display:flex;gap:14px;align-items:flex-end;flex-wrap:wrap">
          <div class="profile-avatar-ring">
            <div class="av" style="width:100%;height:100%;border-radius:0;font-size:1.7rem">${esc((empName[0] || "E").toUpperCase())}</div>
          </div>
          <div style="flex:1;min-width:190px">
            <h2 style="margin:0">${esc(empName)}</h2>
            <div class="note">📍 ${esc(e.municipality || "South Cotabato")}</div>
          </div>
        </div>
        <div class="profile-stats-grid">
          <div class="profile-stat-tile"><b>${openCnt}</b><small>Open Gigs</small></div>
          <div class="profile-stat-tile"><b>${totalCnt}</b><small>Total Posted</small></div>
          <div class="profile-stat-tile"><b>${rVal ? "⭐ " + rVal : "New"}</b><small>Avg Rating</small></div>
        </div>
      </div>
    </div>
    <h3>Reviews from Giglers</h3><div id="er"><p class="note">Loading…</p></div>
    <p style="margin-top:12px"><button class="btn alt" onclick="closeM()">Close</button></p>`);
  if (isTrialMode()) {
    const trialRev = S.apps.filter((a) => gg(a.gig_id)?.eid === id && a.employer_rating);
    const el = $("#er");
    if (el) el.innerHTML = trialRev.map((x) => `<div class="row"><span><b>${"⭐".repeat(x.employer_rating)}</b> ${esc(S.stu[x.student_id]?.full_name || "Gigler")}<br><span class="note">${esc(gg(x.gig_id)?.t || "")}: “${esc(x.employer_review || "Great employer!")}”</span></span></div>`).join("") || '<p class="note">No reviews yet.</p>';
    return;
  }
  const r = await sb.from("employer_reviews").select("*").eq("employer_id", id).order("created_at", { ascending: false }).limit(8);
  const el = $("#er");
  if (el) el.innerHTML = (r.data || []).map((x) => `<div class="row"><span><b>${"⭐".repeat(x.rating)}</b> ${esc(x.student)}<br><span class="note">${esc(x.title)}: “${esc(x.review || "No comment")}”</span></span></div>`).join("") || '<p class="note">No reviews yet.</p>';
}

async function viewS(id) {
  const s = S.stu[id] || {};
  const en2 = Object.entries(s.endorsements || {});
  const trExp = explainTrustScore(s);
  const sName = s.full_name || "Gigler";
  const sRw = computePondRewards({ best: s.game_best || 0, coins: s.game_coins || 0, xp: s.game_xp || 0 });
  const sPass = computePassportRank(s.done || 0, 0, { best: s.game_best || 0, coins: s.game_coins || 0, xp: s.game_xp || 0 });
  modal(`<div class="profile-hero-card">
      <div class="profile-cover">
        <span class="passport-rank-pill">${sPass.rank}</span>
        ${s.is_plus ? '<span class="plus-badge">👑 Pond VIP</span>' : s.id_verified ? '<span class="chip v" style="margin:0">🪪 ID Verified</span>' : ""}
      </div>
      <div class="profile-hero-body">
        <div style="display:flex;gap:14px;align-items:flex-end;flex-wrap:wrap">
          <div class="profile-avatar-ring">
            ${gigi("happy", sRw.equippedHat || (s.done >= 1 ? "cap" : ""), 66)}
          </div>
          <div style="flex:1;min-width:190px">
            <h2 style="margin:0">${esc(sName)}</h2>
            <div class="note">${esc(s.school || "Free-Time Earner")} · 📍 ${esc(s.municipality || "South Cotabato")}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
              ${trChip(id)}
              ${s.age != null && s.age < 18 ? `<span class="chip sun" style="margin:0">Minor · consent ${s.consent_status === "verified" ? "✔ verified" : "⏳ pending"}</span>` : '<span class="chip v" style="margin:0">Adult 18+</span>'}
              ${sRw.scamSpotterReady ? '<span class="chip v" style="margin:0">🛡️ Scam-Spotter</span>' : ""}
            </div>
          </div>
        </div>
        <div class="profile-stats-grid">
          <div class="profile-stat-tile"><b>${s.done || 0}</b><small>Gigs Done</small></div>
          <div class="profile-stat-tile"><b>${s.avg_rating ? "⭐ " + Number(s.avg_rating).toFixed(1) : "New"}</b><small>Rating</small></div>
          <div class="profile-stat-tile"><b>${trExp.score == null ? "New" : trExp.score + "/100"}</b><small>Trust Score</small></div>
          <div class="profile-stat-tile"><b>${s.no_shows || 0}</b><small>No-Shows</small></div>
        </div>
      </div>
    </div>
    <p class="note">${esc(trExp.summary)}</p>
    <h3>Skills</h3><p>${(s.skills || []).map((x) => `<span class="sk">${esc(x)}${s.endorsements?.[x] ? " · " + s.endorsements[x] + "✓" : ""}</span>`).join("") || '<span class="note">No skills listed yet.</span>'}</p>
    ${en2.length ? `<h3>Endorsed by employers</h3><p>${en2.map(([k, c]) => `<span class="sk">${esc(k)} · ${c}</span>`).join("")}</p>` : ""}
    <h3>Reviews from employers</h3><div id="sr"><p class="note">Loading…</p></div>
    <p style="margin-top:12px"><button class="btn alt" onclick="closeM()">Close</button></p>`);
  if (isTrialMode()) {
    const trialReviews = S.apps.filter((a) => a.student_id === id && a.status === "Completed" && a.rating_quality);
    const el = $("#sr");
    if (el) el.innerHTML = trialReviews.map((x) => { const avg = Math.round(((x.rating_quality || 0) + (x.rating_punctuality || 0) + (x.rating_attitude || 0)) / 3); return `<div class="row"><span><b>${"⭐".repeat(avg)}</b> ${esc(gg(x.gig_id) ? en(gg(x.gig_id)) : "Employer")} · ${esc(gg(x.gig_id)?.t || "")}<br><span class="note">“${esc(x.feedback || "No comment")}”</span></span></div>`; }).join("") || '<p class="note">No reviews yet.</p>';
    return;
  }
  const r = await sb.from("student_reviews").select("*").eq("student_id", id).order("work_date", { ascending: false }).limit(8);
  const el = $("#sr");
  if (el) el.innerHTML = (r.data || []).map((x) => `<div class="row"><span><b>${"⭐".repeat(x.rating || 0)}</b> ${esc(x.employer)} · ${esc(x.title)}<br><span class="note">“${esc(x.feedback || "No comment")}”</span></span></div>`).join("") || '<p class="note">No reviews yet.</p>';
}

function safeAvatarUrl(u) {
  const s = String(u || "").trim();
  if (/^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(s) && s.length <= 220000) return s;
  if (/^data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+$/i.test(s) && s.length <= 60000) return s;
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

async function passPub(id) {
  chrome();
  $("#app").innerHTML = '<section class="card"><p>Loading Giglet Passport…</p></section>';
  let p = null;
  if (isTrialMode() && S.user?.id === id) {
    const d = dn();
    p = {
      id,
      full_name: myName(),
      school: S.p?.school || "",
      municipality: S.p?.municipality || "Koronadal City",
      skills: S.p?.skills || [],
      done: d.length,
      is_plus: getUserPlus(S.p).active,
      stamps: d.map((a) => { const g = gg(a.gig_id) || {}; return { title: g.t || "Gig", employer: en(g), town: g.m || "Koronadal City", date: g.d || tdy(), hours: effHrs(g) || 4, rating: a.rating_quality || 5, feedback: a.feedback || "" }; }),
    };
  } else {
    const r = await sb.from("passport_public").select("*").eq("id", id).maybeSingle();
    p = r.data;
  }
  const isOwner = S.user?.id === id;
  const prv = isOwner ? getPrivacy() : { hideSchool: false, hideTown: false, hidePhoto: true };
  const certs = isOwner ? getCerts() : (Array.isArray(p?.certs) ? p.certs : []);
  const port = isOwner ? getPortfolio() : { bio: "", links: [], avatar: "" };
  const pubGame = isOwner ? getGameStats() : { best: p?.game_best || 0, coins: p?.game_coins || 0, xp: p?.game_xp || 0 };
  const metaParts = [prv.hideSchool ? "" : p?.school, prv.hideTown ? "" : p?.municipality].filter(Boolean).map(esc).join(" · ");
  const validLinks = (port.links || []).map(safeUrl).filter(Boolean);
  const pubAva = isOwner && !prv.hidePhoto ? safeAvatarUrl(port.avatar) : "";
  const pubPlusActive = p?.is_plus || (isOwner && getUserPlus(S.p).active);

  const pubInfo = p ? computePassportRank(p.done || 0, certs.length, pubGame) : null;
  const pubAcc = pubInfo?.rewards?.equippedHat || (p && p.done >= 1 ? "cap" : "");
  $("#app").innerHTML = p
    ? `<section>
        <div class="passport-hero">
          <div class="passport-top">
            <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
              ${pubAva ? `<div class="passport-ava-wrap"><img src="${esc(pubAva)}" alt="${esc(p.full_name)}" class="passport-ava-img"><span class="passport-ava-mini">${gigi(p.done >= 1 || pubInfo.rewards.unlocked.length ? "wink" : "happy", pubAcc, 34)}</span></div>` : gigi(p.done >= 1 || pubInfo.rewards.unlocked.length ? "wink" : "happy", pubAcc, 72)}
              <div>
                <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:4px">
                  <span class="passport-rank-pill">${pubInfo.rank}</span>
                  ${pubPlusActive ? '<span class="plus-badge">👑 Pond VIP</span>' : ""}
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
                (s) => `<div class="stamp-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px">
                    <span class="stamp-seal">✔ Verified Stamp</span>
                    <span class="stamp-stars">${"⭐".repeat(Math.max(1, s.rating || 0))}</span>
                  </div>
                  <b style="font-size:1rem;display:block">${esc(s.title)}</b>
                  <div class="note" style="margin:3px 0 6px">${esc(s.employer)} · 📍 ${esc(s.town)}</div>
                  <div style="font-size:0.82rem;font-weight:800;color:var(--forest-deep)">${esc(s.date)} · ${s.hours} hrs</div>
                  ${s.feedback ? `<p class="note" style="margin:6px 0 0;font-style:italic">“${esc(s.feedback)}”</p>` : ""}
                </div>`
              )
              .join("") || '<p class="note">No completed gigs yet.</p>'}
          </div>
        </div>
        <p class="note" style="margin-top:12px">Verified by Giglet. Work records come from employers and cannot be edited by the Gigler.</p>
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
    if (k >= 0 && k < 6) a[5 - k] += P(g);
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
  const ev = S.gigs.filter((g) => g.eid === S.user.id).map((g) => ({
    d: g.d, t: g.t, tm: g.stt, gid: g.id, cls: filled(g) >= g.n ? "" : "pen", sub: `${filled(g)}/${g.n} Giglers confirmed · ${g.h}`,
  }));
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

async function toggleAutoVerify() {
  const nextVal = !AUTOV;
  if (isTrialMode()) {
    AUTOV = nextVal;
    toast(`🧪 Trial Mode: Auto-verify employers ${AUTOV ? "On" : "Off"}`);
    render();
    return;
  }
  const r = await sb.rpc("admin_set_config", { k: "auto_verify", v: nextVal ? "on" : "off" });
  if (r.error) return toast(r.error.message);
  AUTOV = nextVal;
  await load();
  toast(`Auto-verify employers turned ${AUTOV ? "On" : "Off"}`);
  render();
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
  return `<div class="card" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">${gigi(tot ? "wow" : "happy", "shield", 74)}<div style="flex:1;min-width:200px"><h3>Review queue</h3><p class="note">${tot ? `${tot} item(s) need review.` : "🎉 All clear! Nothing needs moderation right now."}</p></div><span class="chip ${AUTOV ? "v" : ""}">Auto-verify employers: ${AUTOV ? "On" : "Off"}</span> <button type="button" class="btn sm alt" onclick="toggleAutoVerify()">Turn ${AUTOV ? "off" : "on"}</button></div><div style="margin-top:16px"></div>
    ${sec("🛡️ AI Minor Safety Alerts", sa.length, sa.map((a) => `<div class="row"><div><span class="chip sun">${esc((a.severity || a.risk_level || "alert").toUpperCase())}</span> <b>${esc(a.kind || a.category || "safety_alert")}</b><br><span class="note">${esc(a.detail || a.reason || a.excerpt || "")}</span></div><span><button class="btn sm" onclick="rpc('admin_resolve_safety_alert',{p_id:${a.id},p_status:'Resolved'})">Resolve</button> <button class="btn sm alt" onclick="TB.a='mprot';render()">Open Minors Hub</button></span></div>`).join(""))}
    ${sec("🚩 Flagged gigs", fg.length, fg.map((g) => `<div class="row"><div><b>${esc(g.t)}</b> · ${esc(en(g))}<br><span class="note">Why: ${esc(g.rn || "flagged")}</span></div><div><button class="btn sm" onclick="gset(${g.id},'approved',null)">Approve</button> <button class="btn sm bad" onclick="admReject(${g.id})">Reject</button> <button class="btn sm alt" onclick="aiReview(${g.id})">🤖 AI opinion</button></div></div>`).join(""))}
    ${sec("🪪 Students awaiting Age / School ID verification", ps.length, ps.map((p) => `<div class="row"><span><b>${esc(p.full_name || "Gigler")}</b> · Age ${ageOf(p.birthdate) ?? "—"} · ${esc(p.school || p.municipality || "")}</span><span><button class="btn sm alt" onclick="viewC('${escJsAttr(p.verification_path)}')">View ID Doc</button> <button class="btn sm sun" onclick="rpc('admin_verify',{u:'${p.id}',v:true})">✔ Verify Age/ID</button> <button class="btn sm bad" onclick="rpc('admin_suspend',{u:'${p.id}',s:true})">Suspend Fake</button></span></div>`).join(""))}
    ${sec("🏢 Employers awaiting verification", pe.length, pe.map((p) => `<div class="row"><span><b>${esc(p.business_name || p.full_name)}</b> · ${esc(p.municipality || "")}</span><span><button class="btn sm alt" onclick="viewC('${escJsAttr(p.verification_path)}')">View doc</button> <button class="btn sm sun" onclick="rpc('admin_verify',{u:'${p.id}',v:true})">Approve</button> <button class="btn sm bad" onclick="rpc('admin_suspend',{u:'${p.id}',s:true})">Suspend</button></span></div>`).join(""))}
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
    <div class="card" style="margin-top:16px"><h3>☁️ Cloudflare Workers AI &amp; API Host</h3><p class="note">When Giglet is opened on Firebase Hosting (<code>gigletph.web.app</code>), AI &amp; Payment API calls route to your Cloudflare Pages worker. Make sure <code>giglet-2.pages.dev</code> is deployed with the latest <code>functions/</code> folder so CORS + Workers AI respond live.</p><label>API Backend Origin</label><input value="${esc(apiOrigin() || location.origin)}" placeholder="${esc(DEFAULT_CF_API_ORIGIN)}" onchange="ss('api_base',this.value.trim().replace(/\\/+\$/,''));AIST=null;AIST_AT=0;HAS_PAYMONGO=null;toast('API host updated!');render()"><p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="btn sm sun" onclick="testCloudflareConnection()">🔍 Test AI &amp; Gateway Connection</button><button type="button" class="btn sm alt" onclick="ss('api_base','');AIST=null;AIST_AT=0;HAS_PAYMONGO=null;toast('Reset to default Cloudflare worker');render()">Reset Default</button></p><div id="cf-test-out"></div></div>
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
      <div style="margin-top:4px">💳 <b>Payment Gateway:</b> ${pmOk ? "🟢 PayMongo Online + QR Ph Ready" : "🟡 Built-In QR Ph / e-Wallet Gateway Active (add <code>PAYMONGO_SECRET_KEY</code> in Cloudflare Pages for online card/GCash redirect)"}</div>
    </div>`;
  }
}
function admMsgs() {
  return `<div class="card"><h3>📬 Messages, Plus Claims &amp; Fee Notices</h3>${(S.fbs || []).map((m) => {
    const fs = parseFeeSettlementNote(m);
    const pc = !fs ? parsePlusClaimNote(m) : null;
    const bodyHtml = fs
      ? `<span class="chip sun">💳 Fee Settlement</span> <b>₱${fs.amount}</b> (${fs.gigsCount} gig(s)) via <b>${esc(fs.channel)}</b> · Ref <code>${esc(fs.ref)}</code>${fs.note ? ` · ${esc(fs.note)}` : ""}`
      : pc
        ? `<span class="plus-badge">💎 Plus Claim (${esc(pc.planRole)})</span> <b>₱${pc.amount}</b> (${esc(pc.cycle)}) via <b>${esc(pc.channel)}</b> · Ref <code>${esc(pc.ref)}</code>${pc.note ? ` · ${esc(pc.note)}` : ""}`
        : esc(m.message);
    const actionBtn =
      (fs || pc) && m.status === "New"
        ? `<button class="btn sm sun" onclick="TB.a='v';render()">Review in Revenue →</button>`
        : m.status === "New"
          ? `<button class="btn sm" onclick="act(sb.from('feedback').update({status:'Done'}).eq('id',${m.id}))">Mark done</button>`
          : "";
    return `<div class="row"><div><b>${esc(m.topic)}</b> · ${esc(m.name)} · <a href="mailto:${esc(m.email)}">${esc(m.email)}</a><br><span class="note">${new Date(m.created_at).toLocaleString("en-PH")}</span><br>${bodyHtml}</div><span style="display:flex;gap:6px;flex-wrap:wrap"><span class="st">${esc(m.status)}</span> ${actionBtn}</span></div>`;
  }).join("") || '<p class="note">No messages yet.</p>'}</div>`;
}
function admAnn() {
  return `<div class="card"><h3>📢 Announcement banner</h3><form onsubmit="postAnn(event)"><input name="body" maxlength="200" placeholder="e.g. Fiesta gigs are open this week!" required><p><button class="btn sun">Publish banner</button></p></form>${(S.anns || []).map((a) => `<div class="row"><span>${a.active ? "🟢" : "⚪"} ${esc(a.body)}</span><span><button class="btn sm alt" onclick="act(sb.from('announcements').update({active:${!a.active}}).eq('id',${a.id}))">${a.active ? "Hide" : "Show"}</button> <button class="btn sm bad" onclick="act(sb.from('announcements').delete().eq('id',${a.id}))">Delete</button></span></div>`).join("")}</div>`;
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
    const r = await sb.from("feedback").insert({ name: f.name, email: f.email, topic: f.topic, message: f.message });
    if (r.error) return toast("Could not send. " + r.error.message);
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
  csv("giglet-earnings.csv", [["Date", "Gig", "Employer", "Hours", "Amount", "Payment status", "Method", "Reference"], ...d.map((a) => { const g = gg(a.gig_id); return g ? [g.d, g.t, en(g), effHrs(g), P(g), pst(a), a.pay_method || "", a.pay_ref || ""] : []; })]);
}
function expFees() {
  const mineRows = S.apps.filter((a) => a.status === "Completed" && gg(a.gig_id)?.eid === S.user?.id);
  csv("giglet-fee-statement.csv", [["Date", "Gig", "Fee", "Status"], ...mineRows.map((a) => [gg(a.gig_id)?.d, gg(a.gig_id)?.t, FEE, a.fee_paid ? "Paid" : "Due"])]);
}
function expAdminRevenue() {
  const emps = S.profs.filter((p) => p.role === "employer");
  const rev = computeAdminRevenueSummary(S.apps, S.gigs, emps, FEE);
  const subRev = computeSubscriptionRevenue(S.fbs || []);
  csv("giglet-admin-revenue.csv", [
    ["Source / Employer", "Municipality", "Completed Gigs", "Gig Pay GMV (PHP)", "Revenue Paid (PHP)", "Fees Pending (PHP)"],
    ...rev.perEmployer.map((r) => [r.name, r.municipality, r.completedCount, r.gmv, r.feesPaid, r.feesPending]),
    ["Giglet Plus Subscriptions (Optional)", "South Cotabato", subRev.activeCount, 0, subRev.totalPhp, 0],
    ["TOTAL COLLECTED", "South Cotabato", rev.completedCount, rev.totalGmv, rev.collectedFees + subRev.totalPhp, rev.pendingFees],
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
  const n = new Date(+g.d.slice(0, 4), +g.d.slice(5, 7) - 1, +g.d.slice(8, 10) + 1);
  const e = n.getFullYear() + pad2(n.getMonth() + 1) + pad2(n.getDate());
  const where = g.mode === "online" ? "Online (Remote)" : `${g.loc ? g.loc + ", " : ""}${g.m}, South Cotabato`;
  const t = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Giglet//EN", "BEGIN:VEVENT", "UID:g" + id + "@giglet", "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z", "DTSTART;VALUE=DATE:" + g.d.replace(/-/g, ""), "DTEND;VALUE=DATE:" + e, "SUMMARY:Giglet: " + g.t, "DESCRIPTION:" + g.h + " with " + en(g), "LOCATION:" + where, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([t], { type: "text/calendar" }));
  a.download = "giglet-" + id + ".ics";
  a.click();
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
      const stuPlus = role() === "student" ? getUserPlus(S.p) : { active: false };
      const xpMultiplier = stuPlus.active ? (PLUS_PLANS.student.cycles[stuPlus.cycle]?.xpMultiplier || 1.5) : 1;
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
    afterRender(r);
  } catch (e) {
    console.error("Render error:", e);
    $("#app").innerHTML = `<section class="card"><h2>Oops, Gigi tripped on a lilypad 🐸</h2><p class="note">${esc(e.message)}</p><button class="btn sun" onclick="location.reload()">Reload</button></section>`;
  }
}

async function copyAdminSqlSync() {
  try {
    await navigator.clipboard?.writeText(ADM_SQL_SYNC);
    toast("Admin SQL copied! Paste it into Supabase → SQL Editor and click Run.");
  } catch {
    toast("Select & copy the SQL block shown above.");
  }
}

async function recheckAdminSync() {
  toast("Checking admin status…");
  await load();
  render();
  if (!S.adminDbSyncNeeded) {
    toast("✔ Admin permissions synced from Supabase!");
    confetti(35);
  } else {
    toast("Still pending in Supabase — run the SQL block in Supabase SQL Editor first.");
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
            <button class="btn sm bad" onclick="rm(${g.id})">Remove</button>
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

// Expose handlers globally for inline event attributes (preserving getter/setter descriptors!)
Object.defineProperties(window, Object.getOwnPropertyDescriptors({
  S, TB, $, act, toast, gg, ss, tdy, chrome, dash,
  go, render, menu, setLang, setTheme, closeM, confirmBox, confirmYes, logout,
  startTrialAccount, exitTrialAccount, refreshCaptcha, toggleRobotCaptcha, prefillLoginEmail, selectSiteThemePreset, setCustomThemeColor, resetCustomSiteTheme, saveClassSchedule, openSchoolCompliancePacket, printCompliancePacket,
  setHowTab, setNotifFilter, setMapMode, mapZoom, toggleEmptyPins, setMapFilter, clearMapTown, focusGigOnMap, togglePinMySpot, clearMyPin,
  detail, tog, apply, syncApplyAvailability, ask, rep, submitRep, checkInPrompt, confirmCheckIn, arrivedSafely,
  postGig, empModeSw, onTownChangePost, geocodeGigPin, editGigLoc, saveGigLoc, destroyPinPicker, tpl, est, g2, rm, ed, saveEd, rpc, setApp, setEmpAppFilter, withdrawApp, admReject, admRevoke, admMarkPaid, chk, noShow, togShortlist, compareApps,
  rateStu, openRateStuModal, fin, rateEmp, payModal, savePay, confPay, confirmAllPays, openCashOutModal, submitCashOutRequest, printEarningsReceipt, openFeeSettleModal, submitFeeSettle, confirmFeeSettlement, setPlusCycle, setPlanRoleTab, openPlusModal, submitPlusClaim, activatePlusClaim, startGatewaySubscription, startGatewayFeeSettlement, saveEarningsGoal, invitePastStudent, payTo, svEarnPayout, onPayMethodUi, genCashRef, startPayMongoCheckout, checkPayMongoStatus, emerg, pdet, editPD, svPD,
  profile, tsk, svP, svE, togEmail, setupModal, setupRoleSw, syncSetupDob, saveSetup, newC, openConsentNow, copyConsentSqlFix, copyC, shareC, sigClear, subG, upV, upStuId, viewC, viewDocs,
  ecard, viewS, printPassport, openAvatarStudio, selAvaOpt, randAvatarCfg, applyCustomAvatar, uploadProfilePhoto, removeProfilePhoto, toggleResumeContact, svPrefs, svPort, getPrivacy, savePrivacy, subQuiz, postTip, togAvail, pl, setLearnTab, equipGigiHat, syncNow, downloadBackup, copyTxt, retestGoogle, retestOAuth,
  openThread, chat, renderConvs, renderThread, sendInline, qsend, openMsgMenu, closeMsgMenu, editMsg, saveEditMsg, unsendMsgModal, doUnsendAll, doHideForMe, reactMsg, notes, markRead2, openN,
  openClockPicker, openCalPicker, closeDtp, formatClockLabel, formatDateChipLabel,
  calNav, calToday, calSel, drawList, qFilter, togglePastPreview, clearFilters, loc, calc, bizCalc, terms, priv, openLawInfo, lawLink, ageInfo, ageMsg,
  syncDob, roleSw, gdTog, doAuth, goSignupWithEmail, goResetWithEmail, resend, forgot, sendReset, oauthSignIn, saveNewPw, sendFB, faqF, postAnn, aiReview, gset, setSafetyScanPreset, runAdminSafetyScan, testCloudflareConnection,
  copyAdminSqlSync, recheckAdminSync, setAdmFilter, setAdmSearch, toggleAutoVerify,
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
    '<a class="skip" href="javascript:void 0" onclick="document.getElementById(\'app\').focus()">Skip to content</a><div id="ann" role="status"></div>' + SPRITE_SVG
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
  const oauthErr = urlParams.get("error_description") || hashParams.get("error_description");
  if (oauthErr) {
    setTimeout(() => toast(oauthErr), 400);
  }

  const hashQuery = location.hash.includes("?") ? location.hash.slice(location.hash.indexOf("?") + 1) : "";
  const hq = new URLSearchParams(hashQuery || location.search.slice(1));
  const paidReturnId = Number(hq.get("paid") || 0);
  const plusPaidFlag = hq.get("plus_paid") === "1";
  const plusRoleReturn = hq.get("role") === "employer" ? "employer" : "student";
  const plusCycleReturn = ["weekly", "monthly", "yearly"].includes(hq.get("cycle") || "") ? hq.get("cycle") : "monthly";
  const plusRefReturn = hq.get("ref") || "";
  const feePaidFlag = hq.get("fee_paid") === "1";
  const feeGigsReturn = Number(hq.get("gigs") || 0);
  const feeRefReturn = hq.get("ref") || "";
  const pmSessionId = hq.get("session_id") || "";

  if (paidReturnId) TB.e = "y";
  if (feePaidFlag) TB.e = "f";

  let sessionData = null;
  if (isTrialMode()) {
    applyTrialSnapshot();
  } else {
    const res = await sb.auth.getSession();
    sessionData = res?.data;
    S.user = sessionData?.session?.user || null;
  }

  if (urlParams.has("code") || urlParams.has("error") || location.hash.includes("access_token=") || paidReturnId || plusPaidFlag || feePaidFlag) {
    const cleanR = route();
    const cleanTarget = cleanR === "home" ? "/" : CLEAN_PATH_ROUTES.has(cleanR) ? `/${cleanR}` : `/#${cleanR}`;
    try { history.replaceState(null, "", cleanTarget); } catch {}
  }

  const wasGamePlaying = () => {
    const ov = document.querySelector("#pond-game-root #pg-overlay");
    return !!(ov && ov.style.display === "none");
  };

  await load();
  if (S.user && role() === "admin" && ["student", "employer", "login", "signup"].includes(route())) {
    history.replaceState(null, "", "/admin");
  }
  if (!wasGamePlaying()) render();

  if ((plusPaidFlag || feePaidFlag) && S.user) {
    const tok = sessionData?.session?.access_token;
    let verifiedOk = false;
    if (pmSessionId && tok && !pmSessionId.includes("{")) {
      try {
        const vr = await fetch(apiUrl("/api/payout-checkout"), {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${tok}` },
          body: JSON.stringify({ kind: "verify_session", sessionId: pmSessionId }),
        });
        const vj = await vr.json().catch(() => ({}));
        if (vr.ok && vj.paid) verifiedOk = true;
      } catch {}
    }
    if (verifiedOk && plusPaidFlag) {
      const cy = PLUS_PLANS[plusRoleReturn].cycles[plusCycleReturn];
      const now = new Date();
      const exp = new Date(now.getTime() + cy.days * 86400000);
      const refCode = plusRefReturn || `GIGPLUS-${Date.now().toString().slice(-6)}`;
      savePlusRaw({
        status: "active",
        planRole: plusRoleReturn,
        cycle: plusCycleReturn,
        amount: cy.price,
        channel: "PayMongo Gateway",
        ref: refCode,
        activatedAt: now.toISOString(),
        expiresAt: exp.toISOString(),
      });
      await sb.from("feedback").insert({
        name: myName(),
        email: S.user.email || "user@giglet.site",
        topic: "Giglet Plus Subscription",
        status: "PlusActive",
        message: `[PLUS_CLAIM] uid:${S.user.id} | role:${plusRoleReturn} | cycle:${plusCycleReturn} | amount:${cy.price} | channel:PayMongo Gateway | ref:${refCode}`,
      });
      confetti(65);
      toast(`💎 ${cy.name} activated via PayMongo Gateway!`);
      render();
    } else if (verifiedOk && feePaidFlag && feeGigsReturn > 0) {
      const refCode = feeRefReturn || `GIGFEE-${Date.now().toString().slice(-6)}`;
      const amt = feeGigsReturn * FEE;
      await sb.from("feedback").insert({
        name: myName(),
        email: S.user.email || "employer@giglet.site",
        topic: "Platform Fee Settlement",
        message: `[FEE_SETTLEMENT] emp:${S.user.id} | gigs:${feeGigsReturn} | amount:${amt} | channel:PayMongo Gateway | ref:${refCode}`,
      });
      saveFeeSettlements([{ ref: refCode, channel: "PayMongo Gateway", amount: amt, gigs: feeGigsReturn, createdAt: new Date().toISOString() }, ...getFeeSettlements()]);
      confetti(50);
      toast(`💳 Fee settlement ₱${amt} verified via PayMongo!`);
      render();
    } else if (plusPaidFlag) {
      toast("Payment session unverified — submit your transaction Ref # below for activation.");
      setTimeout(() => { if (!$("#mod")) openPlusModal(plusRoleReturn, plusCycleReturn); }, 250);
    } else if (feePaidFlag) {
      toast("Payment session unverified — submit your transaction Ref # under Fees.");
    }
  }

  if (paidReturnId && S.user && role() === "employer") {
    const paidApp = S.apps.find((x) => x.id === paidReturnId);
    if (paidApp && pst(paidApp) === "unpaid") {
      setTimeout(() => {
        if (!$("#mod")) payModal(paidReturnId);
        toast("Checkout complete! Enter your reference no. to notify the Gigler.");
      }, 250);
    }
  }
  if (S.user && needsSetup()) {
    setTimeout(() => { if (!$("#mod")) setupModal(); }, 250);
  }

  sb.auth.onAuthStateChange((ev, ses) => {
    setTimeout(async () => {
      if (isTrialMode()) return;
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
      }
      await load();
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
  addEventListener("hashchange", onRouteChange);
  addEventListener("popstate", onRouteChange);
}

boot();
