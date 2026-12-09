// Modular Learning Corner courses, micro-certificates, community tips & user local preference store

export const COURSES = [
  {
    id: "readiness",
    icon: "🎒",
    badge: "First Gig Ready",
    mins: 3,
    title: "First Gig Readiness",
    summary: "How to apply with a standout message, arrive prepared, and nail your very first one-day shift.",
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
      },
      {
        q: "How much of your advertised Giglet pay do you keep?",
        opts: ["80% after commission", "100% — employers pay the ₱20 fee", "50% until your 5th gig"],
        ans: 1,
      },
    ],
  },
  {
    id: "safety",
    icon: "🛡️",
    badge: "Safety Certified",
    mins: 3,
    title: "Safe & Smart Gigging",
    summary: "Spot verified employers, know South Cotabato minor protections (RA 9231), and protect your privacy.",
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
      },
      {
        q: "What is the maximum daily hours for Giglers aged 15–17?",
        opts: ["12 hours including night shifts", "Max 8 daytime hours of light, non-hazardous work", "Unlimited hours on weekends"],
        ans: 1,
      },
    ],
  },
  {
    id: "service",
    icon: "🤝",
    badge: "Customer Care Pro",
    mins: 4,
    title: "Booth & Customer Service Pro",
    summary: "Smile, greet customers naturally, handle booth inventory neatly, and earn 5-star employer endorsements.",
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
      },
      {
        q: "How do you earn Skill Endorsements on your Giglet Passport?",
        opts: ["Buy them with points", "Complete a gig well and let the employer rate & endorse you", "Message random employers"],
        ans: 1,
      },
    ],
  },
  {
    id: "digital",
    icon: "⌨️",
    badge: "Digital Basics",
    mins: 4,
    title: "Encoding & Digital Accuracy",
    summary: "Speed up spreadsheet entry, spot typos before submitting, and communicate progress clearly (15+ & adults).",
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
      },
      {
        q: "Online remote gigs on Giglet are available to which age group?",
        opts: ["15 and up (safe daytime shifts for 15–17; any hours for 18+)", "18 and older only", "Under 15"],
        ans: 0,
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
