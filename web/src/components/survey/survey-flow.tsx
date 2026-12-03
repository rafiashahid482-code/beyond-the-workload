"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ACADEMIC_YEARS, DEPARTMENTS, ENGINEERING_MAJORS, FREQUENCY, NO_RESPONSIBILITIES, QUESTIONS, RESPONSIBILITY_CATEGORIES, SOURCES, STRESS_LABELS, SURVEY_VERSION, type NumberSpec } from "@/lib/survey";
import type { Classification } from "@/lib/scoring";
import { cn } from "@/lib/utils";
import { PersonalResults } from "./personal-results";
import { markCompleted } from "@/lib/completion";

type Answers = Record<string, string | number | string[] | undefined>;

/** Survey opened with ?test=1 (research-team testing). Those records are kept out of the study. */
const isTestRun = () => { try { return new URLSearchParams(window.location.search || window.location.hash.split("?")[1] || "").get("test") === "1"; } catch { return false; } };

function clientToken() {
  try {
    const k = "btw_client_token";
    const existing = window.localStorage.getItem(k);
    if (existing) return existing;
    const t = crypto.randomUUID();
    window.localStorage.setItem(k, t);
    return t;
  } catch {
    return crypto.randomUUID();
  }
}

function checkNumber(raw: string | number | undefined, spec: NumberSpec): string | null {
  if (raw === undefined || String(raw).trim() === "") return "Please enter a number. Enter 0 if none.";
  const v = Number(raw);
  if (!Number.isFinite(v)) return "Please enter a number.";
  if (v < spec.min || v > spec.max) return `Please enter a number from ${spec.min} to ${spec.max}.`;
  if (spec.integer && !Number.isInteger(v)) return "Please enter a whole number.";
  if (!spec.integer && Math.round(v * 2) !== v * 2) return "Please round to the nearest half hour (for example 7 or 7.5).";
  return null;
}

const optionClass = (on: boolean) =>
  cn("flex cursor-pointer items-center gap-3 rounded-[3px] border px-4 py-3 text-[0.9875rem] transition-colors", on ? "border-burgundy bg-rose-pale" : "border-rule bg-card hover:border-ink-faint");

export function SurveyFlow() {
  const [step, setStep] = useState(-1);
  const [enrolled, setEnrolled] = useState(false);
  const [a, setA] = useState<Answers>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ classification: Classification; id: string; answers: Answers } | null>(null);
  const started = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const honeypot = useRef<HTMLInputElement>(null);

  useEffect(() => { if (step >= 0) heading.current?.focus(); }, [step]);

  const total = QUESTIONS.length;
  const q = step >= 0 ? QUESTIONS[step] : null;
  const set = (k: string, v: string | number | string[] | undefined) => { setA((s) => ({ ...s, [k]: v })); setError(null); };

  function problem(): string | null {
    if (!q) return null;
    if (q.kind === "department") {
      if (!a.department) return "Please choose your department or major.";
      if (a.department === "eng_other" && !a.department_detail) return "Please choose your engineering major.";
      if (a.department === "other" && String(a.department_detail ?? "").trim().length < 2) return "Please type your major.";
      return null;
    }
    if (q.kind === "number") return checkNumber(a[q.key] as string | number | undefined, q.spec);
    if (q.kind === "multi") return ((a[q.key] as string[] | undefined) ?? []).length ? null : "Select at least one option, or “None of these.”";
    return a[q.key] === undefined ? "Please choose an answer to continue." : null;
  }

  function next() {
    const p = problem();
    if (p) return setError(p);
    if (step < total - 1) setStep(step + 1);
    else submit();
  }

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      const detail = a.department === "eng_other" || a.department === "other" ? String(a.department_detail ?? "").trim() : null;
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          survey_version: SURVEY_VERSION,
          enrolled_confirmed: true,
          department: a.department,
          department_detail: detail,
          academic_year: a.academic_year,
          stress: a.stress,
          class_hours: Number(a.class_hours),
          study_hours: Number(a.study_hours),
          work_hours: Number(a.work_hours),
          responsibility_categories: a.responsibility_categories,
          task_switching: a.task_switching,
          deadline_worry: a.deadline_worry,
          planning_minutes: Number(a.planning_minutes),
          sleep_hours: Number(a.sleep_hours),
          biggest_source: a.biggest_source,
          client_token: clientToken(),
          completion_seconds: Math.round((Date.now() - started.current) / 1000),
          is_test: isTestRun(),
          website: honeypot.current?.value ?? "",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Your response could not be submitted.");
      markCompleted();
      setResult({ classification: data.classification, id: data.id, answers: a });
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Your response could not be submitted. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) return <PersonalResults classification={result.classification} id={result.id} answers={result.answers} />;

  if (step === -1) {
    return (
      <div className="page max-w-2xl animate-rise py-12 sm:py-20">
        <p className="font-serif text-lg italic text-burgundy-light">About three minutes, twelve questions, zero names.</p>
        <h1 className="mt-2 text-title">Before you start</h1>
        <div className="mt-5 space-y-3 text-[1.0625rem] leading-relaxed">
          <p>We’re a group of Rutgers students looking at the invisible workload: everything you keep track of on top of your classes. There are 12 quick questions about your past seven days, and at the end you’ll see how your week compares to everyone else’s. You’ll only see other students’ answers after you finish, so they can’t sway yours.</p>
          <p><b>Participation is voluntary.</b> You can stop at any time by closing the page, and nothing is saved until you submit.</p>
          <p><b>Your answers are anonymous.</b> We do not ask for your name, email, NetID or RUID, and you do not need an account. Results are only shared as group totals, and small groups are never shown.</p>
        </div>
        <label className="mt-8 flex cursor-pointer items-start gap-3 rounded-[3px] border border-rule bg-card p-4">
          <input type="checkbox" checked={enrolled} onChange={(e) => setEnrolled(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-burgundy" />
          <span className="text-[0.9875rem] leading-relaxed">I confirm that I am currently enrolled at Rutgers, I am 18 or older, and I agree to take part.</span>
        </label>
        <Button size="lg" className="mt-6" disabled={!enrolled} onClick={() => { started.current = Date.now(); setStep(0); }}>
          Start the survey
        </Button>
      </div>
    );
  }

  const value = q ? a[q.key] : undefined;
  return (
    <div className="page max-w-2xl py-10 sm:py-16">
      <div className="flex items-center justify-between text-sm text-ink-faint">
        <span>Question {step + 1} of {total}</span>
        <span className="tabular-nums">{Math.round((step / total) * 100)}%</span>
      </div>
      <div className="mt-3 h-[3px] bg-rule" role="progressbar" aria-label="Survey progress" aria-valuenow={step} aria-valuemin={0} aria-valuemax={total}>
        <div className="h-full bg-burgundy transition-[width] duration-500 ease-out" style={{ width: `${(step / total) * 100}%` }} />
      </div>

      <form key={step} className="mt-10 animate-rise" noValidate onSubmit={(e) => { e.preventDefault(); next(); }}>
        <fieldset>
          <legend className="sr-only">{q!.prompt}</legend>
          <h1 ref={heading} tabIndex={-1} className="text-[1.75rem] leading-[1.2] outline-none sm:text-[2.25rem]">{q!.prompt}</h1>
          {"help" in q! && q!.help && <p className="mt-2 text-[0.9375rem] text-ink-faint">{q!.help}</p>}

          <div className="mt-6">
            {q!.kind === "department" && (
              <div className="flex flex-col gap-2" role="radiogroup" aria-label="Department or major">
                {DEPARTMENTS.map((d) => (
                  <label key={d.value} className={optionClass(value === d.value)}>
                    <input type="radio" name="department" checked={value === d.value} onChange={() => { set("department", d.value); set("department_detail", undefined); }} className="h-4 w-4 accent-burgundy" />
                    {d.label}
                  </label>
                ))}
                {a.department === "eng_other" && (
                  <label className="mt-2 block text-sm font-semibold">
                    Which engineering major?
                    <select value={String(a.department_detail ?? "")} onChange={(e) => set("department_detail", e.target.value || undefined)} className="mt-1.5 block h-11 w-full rounded-[3px] border border-rule bg-card px-3 text-base font-normal">
                      <option value="">Choose your major</option>
                      {ENGINEERING_MAJORS.map((m) => <option key={m}>{m}</option>)}
                    </select>
                  </label>
                )}
                {a.department === "other" && (
                  <label className="mt-2 block text-sm font-semibold">
                    Please type your major
                    <input type="text" maxLength={80} autoComplete="off" value={String(a.department_detail ?? "")} onChange={(e) => set("department_detail", e.target.value)} className="mt-1.5 block h-11 w-full rounded-[3px] border border-rule bg-card px-3 text-base font-normal" />
                  </label>
                )}
              </div>
            )}

            {q!.kind === "scale5" && (
              <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="Stress from 1 to 5">
                {STRESS_LABELS.map((l, i) => (
                  <label key={l} className={cn("flex cursor-pointer flex-col items-center gap-1 rounded-[3px] border px-1 py-4 text-center transition-colors", value === i + 1 ? "border-burgundy bg-burgundy text-white" : "border-rule bg-card hover:border-ink-faint")}>
                    <input type="radio" name="stress" className="sr-only" checked={value === i + 1} onChange={() => set("stress", i + 1)} />
                    <span className="font-serif text-3xl tabular-nums">{i + 1}</span>
                    <span className="text-[0.75rem] leading-tight sm:text-[0.8125rem]">{l}</span>
                  </label>
                ))}
              </div>
            )}

            {q!.kind === "number" && (
              <label className="flex flex-wrap items-center gap-3">
                <input
                  type="number" inputMode={q!.spec.integer ? "numeric" : "decimal"} min={q!.spec.min} max={q!.spec.max} step={q!.spec.step}
                  value={value === undefined ? "" : String(value)} onChange={(e) => set(q!.key, e.target.value)}
                  className="h-14 w-36 rounded-[3px] border border-rule bg-card px-3 font-serif text-2xl tabular-nums focus:border-burgundy"
                  aria-describedby="unit"
                />
                <span id="unit" className="text-ink-soft">{q!.spec.unit}</span>
              </label>
            )}

            {q!.kind === "year" && (
              <div className="flex flex-col gap-2" role="radiogroup" aria-label="Academic year">
                {ACADEMIC_YEARS.map((y) => (
                  <label key={y.value} className={optionClass(value === y.value)}>
                    <input type="radio" name="academic_year" checked={value === y.value} onChange={() => set("academic_year", y.value)} className="h-4 w-4 accent-burgundy" />
                    {y.label}
                  </label>
                ))}
              </div>
            )}

            {q!.kind === "multi" && (() => {
              const sel = (a.responsibility_categories as string[] | undefined) ?? [];
              const toggle = (v: string) => {
                if (v === NO_RESPONSIBILITIES) return set("responsibility_categories", sel.includes(v) ? [] : [v]);
                const rest = sel.filter((x) => x !== NO_RESPONSIBILITIES);
                set("responsibility_categories", rest.includes(v) ? rest.filter((x) => x !== v) : [...rest, v]);
              };
              const n = sel.filter((x) => x !== NO_RESPONSIBILITIES).length;
              return (
                <div>
                  <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Responsibilities outside coursework">
                    {RESPONSIBILITY_CATEGORIES.map((r) => (
                      <label key={r.value} className={optionClass(sel.includes(r.value))}>
                        <input type="checkbox" checked={sel.includes(r.value)} onChange={() => toggle(r.value)} className="h-4 w-4 accent-burgundy" />
                        {r.label}
                      </label>
                    ))}
                  </div>
                  <label className={cn(optionClass(sel.includes(NO_RESPONSIBILITIES)), "mt-2")}>
                    <input type="checkbox" checked={sel.includes(NO_RESPONSIBILITIES)} onChange={() => toggle(NO_RESPONSIBILITIES)} className="h-4 w-4 accent-burgundy" />
                    None of these
                  </label>
                  <p className="mt-3 text-sm text-ink-soft" aria-live="polite">{sel.includes(NO_RESPONSIBILITIES) ? "No outside responsibility categories." : `${n} ${n === 1 ? "category" : "categories"} selected.`}</p>
                </div>
              );
            })()}

            {q!.kind === "frequency" && (
              <div className="flex flex-col gap-2" role="radiogroup">
                {FREQUENCY.map((f, i) => (
                  <label key={f} className={optionClass(value === i + 1)}>
                    <input type="radio" name={q!.key} checked={value === i + 1} onChange={() => set(q!.key, i + 1)} className="h-4 w-4 accent-burgundy" />
                    {f}
                  </label>
                ))}
              </div>
            )}

            {q!.kind === "source" && (
              <div className="flex flex-col gap-2" role="radiogroup">
                {SOURCES.map((s) => (
                  <label key={s.value} className={optionClass(value === s.value)}>
                    <input type="radio" name="biggest_source" checked={value === s.value} onChange={() => set("biggest_source", s.value)} className="h-4 w-4 accent-burgundy" />
                    {s.label}
                  </label>
                ))}
              </div>
            )}
          </div>
        </fieldset>

        <input ref={honeypot} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 opacity-0" />
        {error && <p role="alert" className="mt-5 text-[0.9375rem] text-burgundy-light">{error}</p>}

        <div className="mt-8 flex items-center justify-between border-t border-rule pt-5">
          <Button type="button" variant="ghost" onClick={() => { setError(null); setStep(step - 1); }}>{step === 0 ? "Back" : "Previous"}</Button>
          <Button type="submit" size="lg" disabled={submitting}>{step === total - 1 ? (submitting ? "Submitting…" : "Submit") : "Next"}</Button>
        </div>
      </form>
    </div>
  );
}
