// Lightweight accessible SVG chart for Employer Analytics (Completed Gigs & Wage Expenditure over time)

function readThemePalette() {
  if (typeof window === "undefined" || !window.getComputedStyle) {
    return {
      forest: "#2F6844",
      sun: "#E5A922",
      ink: "#192619",
      mute: "#51634E",
      bd: "#CFE0C9",
      card: "#FFFFFF",
      pale: "#E8F2E2",
    };
  }
  const s = getComputedStyle(document.documentElement);
  const pick = (name, fb) => String(s.getPropertyValue(name) || "").trim() || fb;
  return {
    forest: pick("--forest", "#2F6844"),
    sun: pick("--sun-deep", pick("--sun", "#E5A922")),
    ink: pick("--ink", "#192619"),
    mute: pick("--mute", "#51634E"),
    bd: pick("--bd", "#CFE0C9"),
    card: pick("--card", "#FFFFFF"),
    pale: pick("--pale", "#E8F2E2"),
  };
}

function escHtml(v) {
  return String(v == null ? "" : v).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[m]));
}

function niceMax(val, minStep = 1) {
  const n = Math.max(0, Number(val) || 0);
  if (n <= minStep) return minStep;
  const exp = Math.pow(10, Math.floor(Math.log10(n)));
  const frac = n / exp;
  const niceFrac = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10;
  return Math.max(minStep, niceFrac * exp);
}

function fmtPhpCompact(v) {
  const n = Number(v) || 0;
  if (n >= 1000) return `₱${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`;
  return `₱${Math.round(n)}`;
}

export function mountEmployerAnalyticsChart(container, data) {
  if (!container) return;
  const palette = readThemePalette();
  const buckets = Array.isArray(data?.buckets) ? data.buckets : [];
  const totals = data?.totals || {};
  const phpFmt = new Intl.NumberFormat("en-PH");

  if (!buckets.length) {
    container.innerHTML = `<div class="analytics-empty"><p class="note" style="margin:0">No completed gigs recorded yet. Once you confirm a completed shift, completed gig counts and wage expenditure over time will appear here.</p></div>`;
    return;
  }

  const W = 680;
  const H = 264;
  const pad = { top: 20, right: 62, bottom: 38, left: 42 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const maxGigs = niceMax(Math.max(...buckets.map((b) => Number(b.completedGigs) || 0), 1), 2);
  const maxWage = niceMax(Math.max(...buckets.map((b) => Number(b.wageExpenditure) || 0), 100), 100);
  const stepX = plotW / Math.max(1, buckets.length);
  const barW = Math.min(34, Math.max(12, stepX * 0.44));
  const ticks = 4;

  const points = buckets.map((b, i) => {
    const cx = pad.left + stepX * i + stepX / 2;
    const gigs = Math.max(0, Number(b.completedGigs) || 0);
    const wage = Math.max(0, Number(b.wageExpenditure) || 0);
    const gigH = (gigs / maxGigs) * plotH;
    const gigY = pad.top + plotH - gigH;
    const wageY = pad.top + plotH - (wage / maxWage) * plotH;
    return { ...b, cx, gigs, wage, gigH, gigY, wageY, i };
  });

  const linePath = points.map((p, idx) => `${idx === 0 ? "M" : "L"}${p.cx.toFixed(1)},${p.wageY.toFixed(1)}`).join(" ");
  const areaPath = points.length
    ? `${linePath} L${points[points.length - 1].cx.toFixed(1)},${(pad.top + plotH).toFixed(1)} L${points[0].cx.toFixed(1)},${(pad.top + plotH).toFixed(1)} Z`
    : "";

  const labelStep = buckets.length > 9 ? Math.ceil(buckets.length / 8) : 1;

  let gridSvg = "";
  for (let t = 0; t <= ticks; t++) {
    const frac = t / ticks;
    const y = pad.top + plotH - frac * plotH;
    const leftVal = Math.round(frac * maxGigs);
    const rightVal = Math.round(frac * maxWage);
    gridSvg += `
      <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" stroke="${palette.bd}" stroke-dasharray="${t === 0 ? "0" : "3 3"}" stroke-width="1"/>
      <text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="${palette.mute}" font-size="11" font-weight="600">${leftVal}</text>
      <text x="${W - pad.right + 8}" y="${(y + 4).toFixed(1)}" text-anchor="start" fill="${palette.mute}" font-size="11" font-weight="600">${escHtml(fmtPhpCompact(rightVal))}</text>
    `;
  }

  const barsSvg = points
    .map(
      (p) => `
      <g class="ea-pt" tabindex="0" role="listitem" data-idx="${p.i}" aria-label="${escHtml(p.label)}: ${p.gigs} completed gigs, ₱${phpFmt.format(p.wage)} wage spend">
        <rect x="${(p.cx - stepX / 2).toFixed(1)}" y="${pad.top}" width="${stepX.toFixed(1)}" height="${plotH}" fill="transparent"/>
        <rect class="ea-bar" x="${(p.cx - barW / 2).toFixed(1)}" y="${p.gigY.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(2, p.gigH).toFixed(1)}" rx="6" fill="${palette.forest}"/>
        <circle class="ea-dot" cx="${p.cx.toFixed(1)}" cy="${p.wageY.toFixed(1)}" r="4.5" fill="${palette.sun}" stroke="${palette.card}" stroke-width="2"/>
        ${p.i % labelStep === 0 || p.i === points.length - 1 ? `<text x="${p.cx.toFixed(1)}" y="${H - 12}" text-anchor="middle" fill="${palette.mute}" font-size="11" font-weight="700">${escHtml(p.label)}</text>` : ""}
      </g>`
    )
    .join("");

  container.innerHTML = `
    <div class="analytics-kpis">
      <div class="analytics-kpi"><span>Completed Shifts</span><b>${totals.completedShifts || 0}</b></div>
      <div class="analytics-kpi"><span>Total Wage Spend</span><b>₱${phpFmt.format(totals.totalWagePhp || 0)}</b></div>
      <div class="analytics-kpi"><span>Avg Wage / Shift</span><b>₱${phpFmt.format(totals.avgWagePerShiftPhp || 0)}</b></div>
      <div class="analytics-kpi"><span>Escrow Released</span><b>₱${phpFmt.format(totals.escrowReleasedPhp || 0)}</b></div>
    </div>
    <div class="analytics-chart-canvas" style="position:relative">
      <div class="ea-tip" hidden style="position:absolute;top:8px;right:12px;z-index:3;background:${palette.card};border:2px solid ${palette.bd};border-radius:12px;padding:8px 12px;box-shadow:0 8px 20px rgba(0,0,0,0.12);font-size:0.8rem;pointer-events:none;min-width:170px"></div>
      <svg viewBox="0 0 ${W} ${H}" width="100%" height="264" role="img" aria-label="Completed gigs and total wage expenditure chart" style="display:block;overflow:visible">
        <defs>
          <linearGradient id="gigletSvgWageGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stop-color="${palette.sun}" stop-opacity="0.38"/>
            <stop offset="95%" stop-color="${palette.sun}" stop-opacity="0.03"/>
          </linearGradient>
        </defs>
        ${gridSvg}
        ${areaPath ? `<path d="${areaPath}" fill="url(#gigletSvgWageGrad)"/>` : ""}
        ${linePath ? `<path d="${linePath}" fill="none" stroke="${palette.sun}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` : ""}
        <g role="list">${barsSvg}</g>
      </svg>
      <div style="display:flex;justify-content:center;gap:18px;flex-wrap:wrap;font-size:0.78rem;color:${palette.mute};margin-top:4px;font-weight:700">
        <span style="display:inline-flex;align-items:center;gap:6px"><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${palette.forest}"></i>Completed Gigs</span>
        <span style="display:inline-flex;align-items:center;gap:6px"><i style="display:inline-block;width:10px;height:10px;border-radius:999px;background:${palette.sun}"></i>Wage Expenditure (₱)</span>
      </div>
    </div>
  `;

  const tip = container.querySelector(".ea-tip");
  const showIdx = (idx) => {
    const b = points[idx];
    if (!b || !tip) return;
    tip.hidden = false;
    tip.innerHTML = `<div style="font-weight:800;margin-bottom:4px">${escHtml(b.label)}</div>
      <div style="display:flex;justify-content:space-between;gap:12px"><span>Completed shifts</span><b>${b.gigs}</b></div>
      <div style="display:flex;justify-content:space-between;gap:12px"><span>Wage spend</span><b>₱${phpFmt.format(b.wage)}</b></div>
      ${b.platformFees > 0 ? `<div style="display:flex;justify-content:space-between;gap:12px;opacity:.8"><span>Platform fees</span><span>₱${phpFmt.format(b.platformFees)}</span></div>` : ""}`;
  };
  const hideTip = () => {
    if (tip) tip.hidden = true;
  };
  container.querySelectorAll(".ea-pt").forEach((el) => {
    const idx = Number(el.dataset.idx);
    el.addEventListener("mouseenter", () => showIdx(idx));
    el.addEventListener("focus", () => showIdx(idx));
    el.addEventListener("mouseleave", hideTip);
    el.addEventListener("blur", hideTip);
  });
}

export function unmountEmployerAnalyticsChart(container) {
  if (!container) return;
  container.innerHTML = "";
}
