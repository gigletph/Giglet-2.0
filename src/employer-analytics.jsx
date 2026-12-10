import React from "react";
import { createRoot } from "react-dom/client";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

const ROOTS = new WeakMap();

function readThemePalette() {
  if (typeof window === "undefined" || !window.getComputedStyle) {
    return {
      forest: "#2F6844",
      sun: "#F6C453",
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

function CustomTooltip({ active, payload, label, palette }) {
  if (!active || !Array.isArray(payload) || !payload.length) return null;
  const row = payload[0]?.payload || {};
  const phpFmt = new Intl.NumberFormat("en-PH");
  return (
    <div
      style={{
        background: palette.card,
        border: `2px solid ${palette.bd}`,
        borderRadius: 12,
        padding: "10px 12px",
        color: palette.ink,
        boxShadow: "0 8px 20px rgba(0,0,0,0.12)",
        fontSize: "0.82rem",
        fontVariantNumeric: "tabular-nums",
        minWidth: 180,
      }}
    >
      <div style={{ fontWeight: 800, marginBottom: 6 }}>{label || row.label}</div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 14, marginBottom: 3 }}>
        <span style={{ color: palette.mute }}>Completed shifts</span>
        <b>{row.completedGigs || 0}</b>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 14, marginBottom: 3 }}>
        <span style={{ color: palette.mute }}>Wage expenditure</span>
        <b>₱{phpFmt.format(row.wageExpenditure || 0)}</b>
      </div>
      {row.platformFees > 0 ? (
        <div style={{ display: "flex", justifyContent: "space-between", gap: 14, fontSize: "0.76rem", color: palette.mute }}>
          <span>Platform fees</span>
          <span>₱{phpFmt.format(row.platformFees)}</span>
        </div>
      ) : null}
    </div>
  );
}

function EmployerAnalyticsChart({ data }) {
  const palette = readThemePalette();
  const buckets = Array.isArray(data?.buckets) ? data.buckets : [];
  const totals = data?.totals || {};
  const phpFmt = new Intl.NumberFormat("en-PH");

  if (!buckets.length) {
    return (
      <div className="analytics-empty">
        <p className="note" style={{ margin: 0 }}>
          No completed gigs recorded yet. Once you confirm a completed shift, completed gig counts and wage expenditure over time will appear here.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="analytics-kpis">
        <div className="analytics-kpi">
          <span>Completed Shifts</span>
          <b>{totals.completedShifts || 0}</b>
        </div>
        <div className="analytics-kpi">
          <span>Total Wage Spend</span>
          <b>₱{phpFmt.format(totals.totalWagePhp || 0)}</b>
        </div>
        <div className="analytics-kpi">
          <span>Avg Wage / Shift</span>
          <b>₱{phpFmt.format(totals.avgWagePerShiftPhp || 0)}</b>
        </div>
        <div className="analytics-kpi">
          <span>Escrow Released</span>
          <b>₱{phpFmt.format(totals.escrowReleasedPhp || 0)}</b>
        </div>
      </div>
      <div className="analytics-chart-canvas">
        <ResponsiveContainer width="100%" height={270}>
          <ComposedChart data={buckets} margin={{ top: 10, right: 10, left: 0, bottom: 4 }}>
            <defs>
              <linearGradient id="gigletWageGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={palette.sun} stopOpacity={0.42} />
                <stop offset="95%" stopColor={palette.sun} stopOpacity={0.04} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={palette.bd} vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: palette.mute, fontSize: 12, fontWeight: 600 }}
              axisLine={{ stroke: palette.bd }}
              tickLine={false}
            />
            <YAxis
              yAxisId="left"
              allowDecimals={false}
              tick={{ fill: palette.mute, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              width={32}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tickFormatter={(v) => `₱${v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : v}`}
              tick={{ fill: palette.mute, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              width={56}
            />
            <Tooltip content={<CustomTooltip palette={palette} />} />
            <Legend
              wrapperStyle={{ fontSize: "12px", paddingTop: "6px", color: palette.ink }}
              iconType="circle"
            />
            <Bar
              yAxisId="left"
              dataKey="completedGigs"
              name="Completed Gigs"
              fill={palette.forest}
              radius={[6, 6, 0, 0]}
              barSize={26}
            />
            <Area
              yAxisId="right"
              type="monotone"
              dataKey="wageExpenditure"
              name="Wage Expenditure (₱)"
              stroke={palette.sun}
              strokeWidth={2.5}
              fill="url(#gigletWageGrad)"
              activeDot={{ r: 5, fill: palette.sun, stroke: palette.card, strokeWidth: 2 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function mountEmployerAnalyticsChart(container, data) {
  if (!container) return;
  let root = ROOTS.get(container);
  if (!root) {
    root = createRoot(container);
    ROOTS.set(container, root);
  }
  root.render(React.createElement(EmployerAnalyticsChart, { data }));
}

export function unmountEmployerAnalyticsChart(container) {
  if (!container) return;
  const root = ROOTS.get(container);
  if (root) {
    try {
      root.unmount();
    } catch {}
    ROOTS.delete(container);
  }
}
