import Link from "next/link";
import type { Results } from "@/lib/results";

const pct = (v: number) => `${Math.round(v * 100)}%`;

/** "What we've collected so far" summary. Only shows figures once there is enough data. */
export function SoFar({ r, full = true }: { r: Results; full?: boolean }) {
  const top = r.sources?.filter((s) => s.n !== null).sort((a, b) => (b.n ?? 0) - (a.n ?? 0))[0];
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
      <div>
        <h2>What we’ve collected so far</h2>
        <p className="lede mt-4">{!full ? `${r.n} ${r.n === 1 ? "student has" : "students have"} taken the survey so far. We’re aiming for ${r.target}. You’ll see what everyone said right after you finish.` : r.n === 0 ? "Nobody yet. You could be the very first response." : `${r.n} ${r.n === 1 ? "student has" : "students have"} taken the survey. We’re aiming for ${r.target}.`}</p>
        {full && <Link href="/results" className="link mt-6 inline-block">See everything we’ve found</Link>}
      </div>
      <div className="panel p-6 sm:p-8">
        <div className="flex items-baseline justify-between gap-4">
          <p className="font-serif text-5xl tabular-nums">{r.n}</p>
          <p className="text-sm text-ink-soft">of {r.target} responses</p>
        </div>
        <div className="mt-4 h-2 bg-rule"><div className="h-full origin-left animate-grow bg-burgundy" style={{ width: `${Math.min(100, (r.n / r.target) * 100)}%` }} /></div>
        {full && <><dl className="mt-8 grid gap-6 sm:grid-cols-3">
          <div><dt className="text-sm text-ink-soft">Average stress</dt><dd className="mt-1 font-serif text-3xl">{r.overall ? `${r.overall.mean.toFixed(1)}/5` : "—"}</dd></div>
          <div><dt className="text-sm text-ink-soft">Elevated stress</dt><dd className="mt-1 font-serif text-3xl">{r.levels ? pct(r.levels[2].p) : "—"}</dd></div>
          <div><dt className="text-sm text-ink-soft">Top stressor</dt><dd className="mt-1 font-serif text-xl leading-tight">{top && r.n >= 10 ? top.label : "—"}</dd></div>
        </dl>
        {r.n < 10 && <p className="mt-6 text-sm text-ink-faint">Numbers appear after 10 responses, so no one’s answers can be picked out.</p>}</>}
      </div>
    </div>
  );
}
