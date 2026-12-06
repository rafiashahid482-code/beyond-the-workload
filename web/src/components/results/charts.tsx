"use client";
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Box } from "@/lib/results";
import { AXIS, RED, TOOLTIP, f } from "./shared";

/** Histogram: adjacent bars of response counts per range. */
export function Histogram({ bins, axis, color = RED, height = 230 }: { bins: { label: string; n: number }[]; axis: string; color?: string; height?: number }) {
  return (
    <>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={bins} margin={{ top: 22, left: -18, right: 6 }} barCategoryGap={1}>
          <CartesianGrid vertical={false} stroke="#3A3230" />
          <XAxis dataKey="label" {...AXIS} tickLine={false} interval={0} tick={{ ...AXIS.tick, fontSize: 13 }} />
          <YAxis allowDecimals={false} {...AXIS} tickLine={false} axisLine={false} />
          <Tooltip {...TOOLTIP} formatter={(v) => [v, "Responses"]} />
          <Bar dataKey="n" fill={color} isAnimationActive={false}><LabelList dataKey="n" position="top" fontSize={14} fill="#C7BBAE" /></Bar>
        </BarChart>
      </ResponsiveContainer>
      <p className="text-center text-sm text-ink-faint">{axis}</p>
    </>
  );
}

/**
 * Horizontal box plots on one shared axis. Box = middle 50% (Q1 to Q3), line = median,
 * whiskers = furthest values within 1.5 × IQR, dots = outliers.
 */
export function BoxPlots({ items, domain, ticks, decimals = 1 }: { items: { label: string; sub?: string; box: Box | null; color?: string; note?: string }[]; domain: [number, number]; ticks: number[]; decimals?: number }) {
  const [lo, hi] = domain;
  const at = (v: number) => `${Math.max(0, Math.min(100, ((v - lo) / (hi - lo || 1)) * 100))}%`;
  const cols = "grid grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]";
  return (
    <div className="space-y-3">
      {items.map((it) => (
        <div key={it.label} className={cols}>
          <div className="text-base leading-tight">{it.label}{it.sub && <span className="block text-[0.8125rem] text-ink-faint">{it.sub}</span>}</div>
          {!it.box ? <span className="text-sm text-ink-faint">{it.note ?? "Not enough responses yet"}</span> : (
            <div className="relative h-9" title={`Min ${f(it.box.min, decimals)}, Q1 ${f(it.box.q1, decimals)}, median ${f(it.box.median, decimals)}, Q3 ${f(it.box.q3, decimals)}, max ${f(it.box.max, decimals)}`}>
              <div className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-ink-soft" style={{ left: at(it.box.whisker_low), width: `calc(${at(it.box.whisker_high)} - ${at(it.box.whisker_low)})` }} />
              <div className="absolute top-2 bottom-2 w-0.5 bg-ink-soft" style={{ left: at(it.box.whisker_low) }} />
              <div className="absolute top-2 bottom-2 w-0.5 bg-ink-soft" style={{ left: at(it.box.whisker_high) }} />
              <div className="absolute inset-y-0.5 rounded-[2px] border-2" style={{ left: at(it.box.q1), width: `max(3px, calc(${at(it.box.q3)} - ${at(it.box.q1)}))`, borderColor: it.color ?? RED, background: `${it.color ?? RED}40` }} />
              <div className="absolute inset-y-0 w-[3px] bg-ink" style={{ left: `calc(${at(it.box.median)} - 1px)` }} />
              {it.box.outliers.map((o, i) => <span key={i} className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink-soft" style={{ left: at(o) }} />)}
            </div>
          )}
        </div>
      ))}
      <div className={cols}>
        <span />
        <div className="relative h-5 border-t border-rule text-[0.8125rem] text-ink-faint">
          {ticks.map((t) => <span key={t} className="absolute top-1 -translate-x-1/2 tabular-nums" style={{ left: at(t) }}>{t}</span>)}
        </div>
      </div>
    </div>
  );
}

/** Nice axis ticks covering 0..max. */
export function niceTicks(max: number, count = 5) {
  if (!(max > 0)) return [0, 1];
  const raw = max / count, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const top = Math.ceil(max / step) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => +(i * step).toFixed(6));
}
