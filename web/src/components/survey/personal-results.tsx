"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CLASSIFICATION_LABEL, RULE_TEXT, type Classification } from "@/lib/scoring";
import { FREQUENCY, NO_RESPONSIBILITIES, SOURCES, STRESS_LABELS } from "@/lib/survey";
import type { Results } from "@/lib/results";
import { SoFar } from "@/components/so-far";

type Answers = Record<string, string | number | string[] | undefined>;

/** What each comparison row shows, its scale, and how to say "more" or "less". */
const COMPARE = [
  { key: "stress", label: "Stress", max: 5, fmt: (v: number) => `${v.toFixed(1)} of 5`, more: "You’re feeling more stressed than the average student.", less: "You’re feeling less stressed than the average student." },
  { key: "class_hours", label: "Class and lab hours this week", max: 40, fmt: (v: number) => `${v.toFixed(1)} h`, more: "You spent more time in class than the average student.", less: "You spent less time in class than the average student." },
  { key: "study_hours", label: "Study hours this week", max: 60, fmt: (v: number) => `${v.toFixed(1)} h`, more: "You studied more than the average student this week.", less: "You studied less than the average student this week." },
  { key: "work_hours", label: "Paid work hours this week", max: 40, fmt: (v: number) => `${v.toFixed(1)} h`, more: "You worked more paid hours than the average student.", less: "You worked fewer paid hours than the average student." },
  { key: "responsibilities", label: "Types of outside responsibilities", max: 8, fmt: (v: number) => v.toFixed(1), more: "You’re juggling more than the average student.", less: "You’re juggling less than the average student." },
  { key: "task_switching", label: "Task switching", max: 5, fmt: (v: number) => FREQUENCY[Math.round(v) - 1] ?? v.toFixed(1), more: "You switch between tasks more than most.", less: "You switch between tasks less than most." },
  { key: "deadline_worry", label: "Deadline worry", max: 5, fmt: (v: number) => FREQUENCY[Math.round(v) - 1] ?? v.toFixed(1), more: "Deadlines are on your mind more than most.", less: "Deadlines are on your mind less than most." },
  { key: "planning_minutes", label: "Planning time per day", max: 120, fmt: (v: number) => `${Math.round(v)} min`, more: "You spend more time planning than most.", less: "You spend less time planning than most." },
  { key: "sleep_hours", label: "Sleep per night", max: 10, fmt: (v: number) => `${v.toFixed(1)} h`, more: "You’re sleeping more than the average student.", less: "You’re sleeping less than the average student." },
] as const;

export function PersonalResults({ classification, id, answers }: { classification: Classification; id: string; answers: Answers }) {
  const [r, setR] = useState<Results | null>(null);
  useEffect(() => { fetch("/api/results", { cache: "no-store" }).then((x) => (x.ok ? x.json() : null)).then(setR).catch(() => setR(null)); }, []);
  const under = classification === "elevated";
  const values: Record<string, number> = {
    ...Object.fromEntries(Object.entries(answers).map(([k, v]) => [k, Number(v)])),
    responsibilities: ((answers.responsibility_categories as string[] | undefined) ?? []).filter((c) => c !== NO_RESPONSIBILITIES).length,
  };
  const stress = Number(answers.stress);
  const avg = (k: string) => r?.descriptives.find((d) => d.key === k)?.stats.mean;
  const canCompare = !!r && r.descriptives.length > 0;
  const mine = SOURCES.find((s) => s.value === answers.biggest_source);
  const share = r?.sources?.find((s) => s.value === answers.biggest_source)?.n;

  return (
    <div className="page max-w-3xl py-12 sm:py-16">
      <p className="animate-rise font-serif text-lg italic text-burgundy-light">Done! Thank you for taking part.</p>
      <h1 className="mt-2 animate-rise text-title" style={{ animationDelay: "80ms" }}>Here’s your week</h1>

      <div className="mt-8 grid animate-rise gap-px overflow-hidden border border-rule bg-rule sm:grid-cols-[1.2fr_1fr]" style={{ animationDelay: "160ms" }}>
        <div className={under ? "bg-burgundy p-7 text-cream" : "bg-card p-7"}>
          <p className={under ? "text-sm text-cream/75" : "text-sm text-ink-soft"}>How you described your week</p>
          <p className={`mt-2 font-serif text-4xl leading-[1.05] ${under ? "text-cream" : "text-ink"}`}>{CLASSIFICATION_LABEL[classification]}</p>
        </div>
        <div className="bg-card p-7">
          <p className="text-sm text-ink-soft">Your stress rating</p>
          <p className="mt-2 font-serif text-5xl leading-none tabular-nums">{stress}<span className="text-2xl text-ink-faint"> / 5</span></p>
          <p className="mt-1 text-sm text-ink-soft">{STRESS_LABELS[stress - 1]}</p>
        </div>
      </div>
      <p className="mt-4 text-[0.9375rem] leading-relaxed text-ink-soft">{RULE_TEXT}</p>

      <section className="mt-16">
        <h2>You vs. everyone so far</h2>
        {!r ? (
          <p className="mt-4 text-ink-faint">Loading everyone’s answers…</p>
        ) : !canCompare ? (
          <p className="lede mt-4">You’re one of the first {r.n} {r.n === 1 ? "person" : "people"} to take this! Comparisons show up once 10 people have answered, so check back soon.</p>
        ) : (
          <>
            <p className="mt-3 text-ink-soft">Compared with the average of {r.n} students who have taken the survey. <span className="whitespace-nowrap"><span className="mr-1 inline-block h-3 w-3 rounded-full bg-burgundy align-middle" />you</span> <span className="ml-3 whitespace-nowrap"><span className="mr-1 inline-block h-3 w-0.5 bg-ink align-middle" />average</span></p>
            <ul className="mt-8 space-y-6">
              {COMPARE.map((c, i) => {
                const you = values[c.key], a = avg(c.key);
                if (a === undefined || !Number.isFinite(you)) return null;
                const pos = (v: number) => `${Math.max(1, Math.min(99, (v / c.max) * 100))}%`;
                const diff = you - a, close = Math.abs(diff) < c.max * 0.04;
                return (
                  <li key={c.key} className="animate-rise" style={{ animationDelay: `${i * 70}ms` }}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <span className="font-serif text-xl">{c.label}</span>
                      <span className="text-sm text-ink-soft">You: <b className="text-ink">{c.fmt(you)}</b> · Average: {c.fmt(a)}</span>
                    </div>
                    <div className="relative mt-3 h-2 bg-rule">
                      <div className="absolute inset-y-0 left-0 origin-left animate-grow bg-burgundy/25" style={{ width: pos(you) }} />
                      <span className="absolute -top-1.5 h-5 w-0.5 bg-ink" style={{ left: pos(a) }} title="Average" />
                      <span className="absolute -top-[5px] h-[18px] w-[18px] -translate-x-1/2 rounded-full border-2 border-paper bg-burgundy" style={{ left: pos(you) }} title="You" />
                    </div>
                    <p className="mt-2 text-sm text-ink-faint">{close ? "Right around the average." : diff > 0 ? c.more : c.less}</p>
                  </li>
                );
              })}
            </ul>
            {mine && share !== null && share !== undefined && r.n >= 10 && (
              <p className="mt-10 font-serif text-2xl leading-snug">
                {Math.round((share / r.n) * 100)}% of students also said their biggest stressor this week was <span className="text-burgundy-light">{mine.label.toLowerCase()}</span>.
              </p>
            )}
          </>
        )}
      </section>

      {r && <section className="mt-16 border-t border-rule pt-12"><SoFar r={r} /></section>}

      <div className="mt-12 rounded-[3px] border border-rule bg-card p-5 text-sm">
        <p className="text-ink-soft">Your anonymous response ID</p>
        <p className="mt-1 break-all font-mono text-[0.9375rem]">{id}</p>
        <p className="mt-1 text-ink-faint">Not linked to you in any way. Only needed if you ever want your answers removed.</p>
      </div>
      <p className="mt-6 text-sm leading-relaxed text-ink-faint">If stress is affecting your sleep, classes or daily life, Rutgers Counseling, ADAP and Psychiatric Services (CAPS) is a great place to start. In the U.S. you can call or text 988 any time.</p>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild size="lg"><Link href="/results">See everything we’ve found</Link></Button>
        <Button asChild size="lg" variant="outline"><Link href="/">Back to home</Link></Button>
      </div>
    </div>
  );
}
