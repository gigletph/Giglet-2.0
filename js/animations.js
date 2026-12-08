// Smooth scrolling (Lenis) + GSAP scroll/hover micro-interactions + React-Bits spotlight glow

let lenisInstance = null;
let reducedMotion = false;

export function initAnimations() {
  reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Lenis smooth scroll (graceful if CDN unavailable)
  if (!reducedMotion && window.Lenis && !lenisInstance) {
    try {
      lenisInstance = new window.Lenis({
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.5,
      });
      const raf = (time) => {
        lenisInstance.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    } catch {
      lenisInstance = null;
    }
  }

  // Register GSAP ScrollTrigger if available
  if (window.gsap && window.ScrollTrigger) {
    try {
      window.gsap.registerPlugin(window.ScrollTrigger);
    } catch {
      // ignore if already registered
    }
  }

  // React-Bits-inspired cursor spotlight glow on interactive cards (event delegation)
  document.addEventListener("pointermove", (e) => {
    const card = e.target?.closest?.(".card.interactive-card");
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    card.style.setProperty("--my", `${e.clientY - rect.top}px`);
  });
}

export function scrollTopSmooth() {
  if (lenisInstance) {
    lenisInstance.scrollTo(0, { immediate: false });
  } else {
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  }
}

export function runViewAnimations(routeName) {
  if (reducedMotion || !window.gsap) return;
  const gsap = window.gsap;

  try {
    // Hero entrance stagger + joyful Gigi welcome hop
    if (routeName === "home") {
      const heroItems = document.querySelectorAll(".hero-anim");
      if (heroItems.length) {
        gsap.fromTo(
          heroItems,
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.55, stagger: 0.08, ease: "power2.out", clearProps: "transform" }
        );
      }
      const heroStage = document.querySelector(".hero-pond-wrap");
      if (heroStage) {
        gsap.fromTo(
          heroStage,
          { y: 14, scale: 0.96, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: 0.65, ease: "back.out(1.45)", clearProps: "transform" }
        );
      }
    }

    // Card stagger reveal with ScrollTrigger (safe fallback: immediate if ScrollTrigger missing)
    const cards = document.querySelectorAll("#app .anim-card");
    if (cards.length) {
      if (window.ScrollTrigger) {
        window.ScrollTrigger.getAll().forEach((st) => st.kill());
        window.ScrollTrigger.batch(cards, {
          start: "top 92%",
          once: true,
          onEnter: (batch) => {
            gsap.fromTo(
              batch,
              { y: 20, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.48, stagger: 0.06, ease: "power2.out", clearProps: "transform" }
            );
          },
        });
      } else {
        gsap.fromTo(
          cards,
          { y: 16, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.45, stagger: 0.05, ease: "power2.out", clearProps: "transform" }
        );
      }
    }

    // Stat counter roll-up
    document.querySelectorAll("#app .stat b[data-count]").forEach((el) => {
      const target = Number(el.dataset.count);
      const prefix = el.dataset.prefix || "";
      if (Number.isNaN(target)) return;
      const obj = { val: 0 };
      gsap.to(obj, {
        val: target,
        duration: 0.65,
        ease: "power2.out",
        onUpdate: () => {
          el.textContent = prefix + Math.round(obj.val).toLocaleString();
        },
      });
    });
  } catch {
    // Never let animation errors block rendering
  }
}

let frogTipTimer = null;

export function triggerFrogHop(svgEl, tipEl) {
  const puns = [
    "Ribbit! Ready for your next gig! 🐸",
    "Every hop counts! ✨",
    "Leap into a verified gig! 💚",
    "100% pay stays with Giglers! 🐸",
    "Tadpole today, Pond Champion tomorrow! 🍃",
  ];
  if (tipEl) {
    tipEl.textContent = puns[Math.floor(Math.random() * puns.length)];
    tipEl.classList.add("show");
    tipEl.setAttribute("aria-hidden", "false");
    if (frogTipTimer) clearTimeout(frogTipTimer);
    frogTipTimer = setTimeout(() => {
      tipEl.classList.remove("show");
      tipEl.setAttribute("aria-hidden", "true");
      frogTipTimer = null;
    }, 2600);
  }
  if (!reducedMotion && window.gsap && svgEl) {
    window.gsap
      .timeline()
      .to(svgEl, { y: -14, scale: 1.04, duration: 0.18, ease: "power2.out" })
      .to(svgEl, { y: 0, scale: 1, duration: 0.42, ease: "bounce.out" });
  }
  confetti(35);
}

export function confetti(n = 60) {
  if (reducedMotion) return;
  const c = document.getElementById("cfx");
  if (!c) return;
  const x = c.getContext("2d");
  if (!x) return;
  c.width = window.innerWidth;
  c.height = window.innerHeight;
  c.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:75";
  const cl = ["#F6C453", "#8DAF83", "#456B50", "#DDE8D3", "#f2a79a"];
  const p = Array.from({ length: n }, () => ({
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    vx: (Math.random() - 0.5) * 14,
    vy: Math.random() * -14 - 3,
    s: 6 + Math.random() * 6,
    c: cl[(Math.random() * cl.length) | 0],
    r: Math.random() * 6,
  }));
  let f = 0;
  (function tick() {
    x.clearRect(0, 0, c.width, c.height);
    p.forEach((q) => {
      q.x += q.vx;
      q.y += q.vy;
      q.vy += 0.42;
      q.r += 0.18;
      x.save();
      x.translate(q.x, q.y);
      x.rotate(q.r);
      x.fillStyle = q.c;
      x.fillRect(0, 0, q.s, q.s * 0.65);
      x.restore();
    });
    if (++f < 85) requestAnimationFrame(tick);
    else x.clearRect(0, 0, c.width, c.height);
  })();
}
