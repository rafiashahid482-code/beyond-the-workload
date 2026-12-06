import Link from "next/link";
import { Button } from "@/components/ui/button";
import { HeroLoad } from "@/components/hero-load";
import type { Results } from "@/lib/results";
import { SoFar } from "@/components/so-far";


const WHY = [
  ["The to-do list in your head", "Remembering to email your TA, swap a shift and reply to the group chat. None of it is on your schedule, but all of it takes space."],
  ["The constant switching", "Class, then work, then a club meeting, then back to the problem set you started this morning. Every switch costs something."],
  ["The 2 a.m. “did I submit that?”", "Worrying about deadlines and planning tomorrow when you are supposed to be resting."],
];

const MEASURED = ["Your major and academic year", "Hours in classes and labs", "Hours studying outside class", "Hours at a paid job", "Types of responsibilities outside class", "How often you switch tasks", "How often you worry about deadlines", "Time spent planning", "Sleep", "Your biggest source of stress"];

export function HomeView({ results }: { results: Results }) {
  return (
    <>
      <section className="page grid items-center gap-12 pb-16 pt-12 lg:grid-cols-[1.15fr_1fr] lg:pt-20">
        <div>
          <h1 className="text-display animate-rise">Beyond the<br />Workload</h1>
          <p className="mt-7 max-w-[28rem] animate-rise font-serif text-[1.6rem] italic leading-snug text-ink-soft" style={{ animationDelay: "120ms" }}>
            Is it the work itself, or everything we carry in our heads?
          </p>
          <div className="mt-9 flex animate-rise flex-wrap gap-3" style={{ animationDelay: "220ms" }}>
            <Button asChild size="lg"><Link href="/survey">Take the survey</Link></Button>
          </div>
          <p className="mt-5 text-sm text-ink-faint">12 questions, about 3 minutes, completely anonymous. For current Rutgers students.</p>
          <p className="mt-8 max-w-[30rem] border-t border-rule pt-5 text-[0.9375rem] leading-relaxed text-ink-soft">
            A student research project at <span className="text-ink">Rutgers University–New Brunswick</span> by <span className="text-ink">Syeda Rafia Shahid, Joshua Kim, Sami Karvan and Nitza Quezada</span>.
          </p>
        </div>
        <HeroLoad />
      </section>

      <section className="border-t border-rule">
        <div className="page py-20">
          <div className="grid gap-10 lg:grid-cols-[22rem_1fr]">
            <h2>Why we’re asking</h2>
            <div className="prose-serif">
              <p>Your planner says “Study, 2 to 4 pm.” It doesn’t say “email your TA, swap your Saturday shift, reply to the group chat and figure out dinner.” That second list is what we call the invisible workload.</p>
              <p>Two students can have the same classes and completely different weeks. We want to find out if the stress comes from how much work you have, or from how much you’re juggling.</p>
            </div>
          </div>
          <ol className="mt-14 grid gap-px overflow-hidden border border-rule bg-rule md:grid-cols-3">
            {WHY.map(([t, d], i) => (
              <li key={t} className="bg-card p-7">
                <span className="font-serif text-4xl text-burgundy-light/80">{i + 1}</span>
                <h3 className="mt-3">{t}</h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-soft">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-y border-rule bg-night">
        <div className="page grid gap-10 py-20 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div>
            <h2>What the survey asks about</h2>
            <p className="mt-5 max-w-md font-serif text-lg leading-relaxed text-ink-soft">Everything is about the past seven days. When you finish, you’ll see how your week compares to everyone who has taken it so far.</p>
          </div>
          <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {MEASURED.map((m) => (
              <li key={m} className="border-t border-rule pt-3 font-serif text-lg text-ink">{m}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="page py-20">
        <SoFar r={results} full={false} />
      </section>

      <section className="page">
        <div className="grid gap-8 bg-burgundy px-7 py-14 text-cream sm:px-12 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <h2 className="text-cream">Three minutes, for science</h2>
            <p className="mt-4 max-w-xl font-serif text-lg leading-relaxed text-cream/80">No name, no NetID, no account. Just your honest week, and you get to see how it compares the second you’re done.</p>
          </div>
          <Button asChild size="lg" className="bg-cream text-burgundy-deep hover:bg-cream/90"><Link href="/survey">Take the survey</Link></Button>
        </div>
      </section>
    </>
  );
}
