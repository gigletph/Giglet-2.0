// Modular Learning Corner courses, micro-certificates, community tips & user local preference store

export const COURSES = [
  {
    id: "readiness",
    category: "Getting Started",
    icon: "🎒",
    badge: "First Gig Ready",
    mins: 3,
    title: "First Gig Readiness",
    summary: "How to apply with a standout message, arrive prepared, and nail your very first one-day shift.",
    objectives: [
      "Write a clear 1-sentence application note highlighting relevant skills.",
      "Prepare your shift essentials and confirm venue details ahead of time.",
      "Use the 4-digit PIN check-in and Keep-Safe arrival ping.",
    ],
    lessons: [
      "Send a friendly 1-sentence intro mentioning your skills or experience instead of a blank message.",
      "Double-check the exact meeting details, dress code, and bring water + a pen before leaving home.",
      "Use the in-app 4-digit check-in code and tap 'I Arrived Safely' to keep your emergency contact updated.",
    ],
    quiz: [
      {
        q: "What makes an employer more likely to accept your application?",
        opts: ["Sending a short, clear intro about why you fit the gig", "Leaving the message blank", "Asking to chat off-platform immediately"],
        ans: 0,
        explanation: "Employers screen dozens of applicants quickly — a polite 1-sentence note showing your readiness stands out right away.",
      },
      {
        q: "How much of your advertised Giglet pay do you keep?",
        opts: ["80% after commission", "100% — employers pay the ₱20 fee", "50% until your 5th gig"],
        ans: 1,
        explanation: "Giglers pay ₱0 in platform fees. Employers handle the ₱20 fee only when work is completed.",
      },
    ],
  },
  {
    id: "safety",
    category: "Safety & Rights",
    icon: "🛡️",
    badge: "Safety Certified",
    mins: 3,
    title: "Safety-Focused & Smart Gigging",
    summary: "Spot verified employers, know South Cotabato minor protections (RA 9231), and protect your privacy.",
    objectives: [
      "Verify employer badges and reject any upfront payment request.",
      "Apply minor-hour limits (6:00 AM–8:00 PM, max 8 hours/day) under RA 9231.",
      "Keep communication inside Giglet Dispatch/Inbox and use Report tools immediately.",
    ],
    lessons: [
      "Only apply to ✔ Verified employers, and never pay any 'processing' or 'uniform' fee to get hired.",
      "Keep all chats inside Giglet until accepted; ages 15–17 must stick to light, daytime gigs (max 8 hrs).",
      "If anything ever feels off or unsafe, leave the area and tap 🚩 Report right away.",
    ],
    quiz: [
      {
        q: "Should a Gigler ever pay a fee to get accepted for a gig?",
        opts: ["Yes, if the employer asks via GCash", "Never — Giglet gigs are 100% free for Giglers", "Only for online gigs"],
        ans: 1,
        explanation: "Any upfront fee, deposit, or starter-kit purchase request violates Giglet policy — decline and report immediately.",
      },
      {
        q: "What is the maximum daily hours for Giglers aged 15–17?",
        opts: ["12 hours including night shifts", "Max 8 daytime hours of light, non-hazardous work", "Unlimited hours on weekends"],
        ans: 1,
        explanation: "Under RA 9231, minors aged 15–17 are capped at 8 hours/day within 6:00 AM–8:00 PM on non-hazardous tasks.",
      },
    ],
  },
  {
    id: "service",
    category: "On-Site Skills",
    icon: "🤝",
    badge: "Customer Care Pro",
    mins: 4,
    title: "Booth & Customer Service Pro",
    summary: "Smile, greet customers naturally, handle booth inventory neatly, and earn 5-star employer endorsements.",
    objectives: [
      "Greet booth visitors politely within seconds.",
      "Double-count cash change and maintain accurate inventory logs.",
      "Coordinate breaks and end-of-shift cleanup with your point person.",
    ],
    lessons: [
      "Greet walk-ins within 5 seconds with a warm 'Good morning / Maayong adlaw!' and clear product info.",
      "Count change twice when handling cash and keep receipts or stock lists organized.",
      "Ask the point person before stepping away for a break and help tidy up at the end of your shift.",
    ],
    quiz: [
      {
        q: "What is the best habit when handling cash or booth sales?",
        opts: ["Count change twice and keep a neat tally", "Guess totals from memory", "Leave the booth unattended"],
        ans: 0,
        explanation: "Counting change twice and logging each sale prevents cash shortages and builds immediate employer trust.",
      },
      {
        q: "How do you earn Skill Endorsements on your Giglet Passport?",
        opts: ["Buy them with points", "Complete a gig well and let the employer rate & endorse you", "Message random employers"],
        ans: 1,
        explanation: "Skill Endorsements come directly from verified employers after a Completed worker-gig.",
      },
    ],
  },
  {
    id: "digital",
    category: "Digital Skills",
    icon: "⌨️",
    badge: "Digital Basics",
    mins: 4,
    title: "Encoding & Digital Accuracy",
    summary: "Speed up spreadsheet entry, spot typos before submitting, and communicate progress clearly (15+ & adults).",
    objectives: [
      "Confirm exact spreadsheet formatting rules before entering bulk data.",
      "Batch-verify entries every 10 rows to catch errors early.",
      "Deliver clean backups and a concise check-out summary.",
    ],
    lessons: [
      "Confirm the exact column format (dates, phone numbers starting with 09, capitalization) before encoding 50 rows.",
      "Spot-check every 10 entries against the original receipt or form so errors don't pile up.",
      "Save backups locally or in shared folders and send a short completion summary when checking out.",
    ],
    quiz: [
      {
        q: "Before encoding a stack of forms, what should you check first?",
        opts: ["The exact column names and date/number formatting", "Guess any format you prefer", "Skip unclear handwriting without asking"],
        ans: 0,
        explanation: "Checking format rules upfront prevents re-work — especially leading zeros on PH phone numbers.",
      },
      {
        q: "Online remote gigs on Giglet are available to which age group?",
        opts: ["15 and up (safe daytime shifts for 15–17; any hours for 18+)", "18 and older only", "Under 15"],
        ans: 0,
        explanation: "Students aged 15–17 with verified parent consent can take daytime remote gigs, while 18+ workers have full flexibility.",
      },
    ],
  },
  {
    id: "comms",
    category: "Professionalism",
    icon: "💬",
    badge: "Clear Communicator",
    mins: 3,
    title: "Workplace Communication & Punctuality",
    summary: "Give timely schedule updates, confirm expectations politely, and handle unexpected delays responsibly.",
    objectives: [
      "Notify employers early in Dispatch/Inbox if an emergency prevents attendance.",
      "Confirm duties, break rules, and payout channel before shift start.",
      "Close each shift clearly using Check-Out confirmation.",
    ],
    lessons: [
      "Message your employer at least 12–24 hours early via Giglet Dispatch if a sudden exam or family emergency comes up.",
      "Arrive 10–15 minutes early, locate the venue point person, and confirm your 4-digit PIN right away.",
      "Always submit your Check-Out confirmation before leaving so wage release and Passport credit stay smooth.",
    ],
    quiz: [
      {
        q: "What should you do if an urgent school exam conflicts with an accepted gig tomorrow?",
        opts: ["Just skip without messaging", "Notify the employer early in Giglet Dispatch/Inbox so they can replace your slot", "Wait until after the shift starts"],
        ans: 1,
        explanation: "Early notice protects your Trust Score (avoiding a -25 no-show penalty) and lets the employer assign a replacement worker.",
      },
      {
        q: "Why should you arrive 10–15 minutes early and complete Check-Out?",
        opts: ["To log accurate shift timestamps and ensure smooth wage confirmation", "So you get charged extra fees", "To skip talking to the supervisor"],
        ans: 0,
        explanation: "Verified check-in and check-out logs protect your attendance record in case of wage disputes.",
      },
    ],
  },
  {
    id: "scam_defense",
    category: "Safety & Rights",
    icon: "🚨",
    badge: "Scam Spotter",
    mins: 3,
    title: "Spotting Job Scams & Red Flags",
    summary: "Recognize upfront-fee traps, suspicious off-platform pressure, and unsafe task switches before accepting.",
    objectives: [
      "Identify upfront materials, deposit, or GCash registration traps.",
      "Verify that compensation stays locked after employer acceptance.",
      "Report suspicious employers or posts before meeting in person.",
    ],
    lessons: [
      "Never buy starter kits, uniforms, SIM loads, or pay deposits — employers cannot shift business expenses onto Giglers.",
      "Once an employer accepts your application, agreed pay cannot be reduced; report any sudden wage cut or off-app transfer pressure.",
      "For physical gigs, meet only at verifiable public venues listed on your accepted Dispatch pass.",
    ],
    quiz: [
      {
        q: "An employer asks you to pay ₱150 for an ID badge or starter kit before Day 1. What should you do?",
        opts: ["Send it via GCash quickly", "Decline immediately and tap 🚩 Report Gig", "Pay half upfront"],
        ans: 1,
        explanation: "Upfront purchase or fee demands are a top red flag for job scams and are prohibited on Giglet.",
      },
      {
        q: "Can an employer lower your hourly pay after accepting your application?",
        opts: ["No — agreed compensation is locked after acceptance", "Yes, anytime before payout", "Only for fixed-task gigs"],
        ans: 0,
        explanation: "Giglet locks agreed gig pay terms once a worker is accepted so employers cannot bait-and-switch wages.",
      },
    ],
  },
];

export const DEFAULT_TIPS = [
  {
    id: "t1",
    author: "Mara D. · Koronadal City",
    tag: "Booth Gig",
    body: "Bring a small water tumbler, powerbank, and extra black ballpen to bazaar shifts — employers always notice prepared Giglers!",
    date: "This week",
  },
  {
    id: "t2",
    author: "Kyle R. · Polomolok",
    tag: "First Gig",
    body: "Use the in-app chat to ask about dress code 1 day before your gig so you arrive confident and right on time.",
    date: "This week",
  },
  {
    id: "t3",
    author: "Tricia L. · Surallah",
    tag: "Safety",
    body: "Always test the 4-digit check-in code together with your supervisor when you arrive and tap 'I Arrived Safely' for your parents.",
    date: "Earlier",
  },
];

export function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem("g_" + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStore(key, val) {
  try {
    localStorage.setItem("g_" + key, JSON.stringify(val));
  } catch {}
}
