/**
 * A day's visible schedule (solid blocks) surrounded by the thoughts that
 * never make it onto the calendar. They drift in once, then stay still.
 */
const SCHEDULE = [
  { time: "9:50", what: "Lecture", h: 3 },
  { time: "12:10", what: "Lab section", h: 4 },
  { time: "3:00", what: "Shift at work", h: 3 },
  { time: "7:30", what: "Club meeting", h: 2 },
];

const FRAGMENTS: { t: string; side: "l" | "r"; y: string; o: number; size: string }[] = [
  { t: "did I submit that form?", side: "l", y: "3%", o: 0.75, size: "text-lg" },
  { t: "rent is due on the 1st", side: "r", y: "1%", o: 0.5, size: "text-base" },
  { t: "reply to the group chat", side: "r", y: "15%", o: 0.8, size: "text-xl" },
  { t: "swap Saturday’s shift", side: "l", y: "24%", o: 0.45, size: "text-base" },
  { t: "renew the bus pass", side: "r", y: "34%", o: 0.38, size: "text-sm" },
  { t: "email my advisor back", side: "l", y: "44%", o: 0.65, size: "text-lg" },
  { t: "start the lab writeup", side: "r", y: "50%", o: 0.7, size: "text-lg" },
  { t: "call home this week", side: "l", y: "66%", o: 0.42, size: "text-base" },
  { t: "what was I doing before this?", side: "r", y: "71%", o: 0.55, size: "text-base" },
  { t: "pick up the prescription", side: "l", y: "86%", o: 0.32, size: "text-sm" },
  { t: "finish chapter six tonight", side: "r", y: "90%", o: 0.6, size: "text-base" },
];

export function HeroLoad() {
  return (
    <div className="relative mx-auto aspect-[4/5] w-full max-w-[30rem] select-none" aria-hidden="true">
      {FRAGMENTS.map((f, i) => (
        <span
          key={f.t}
          className={`absolute w-[30%] animate-drift font-serif italic leading-snug text-ink-soft ${f.side === "r" ? "text-right" : ""} ${f.size}`}
          style={{ [f.side === "l" ? "left" : "right"]: 0, top: f.y, ["--o" as string]: f.o, animationDelay: `${700 + i * 140}ms` } as React.CSSProperties}
        >
          {f.t}
        </span>
      ))}
      <div className="absolute left-1/2 top-[14%] flex w-[34%] -translate-x-1/2 flex-col gap-2">
        {SCHEDULE.map((s, i) => (
          <div key={s.what} className="animate-rise bg-burgundy px-3 py-2 text-cream" style={{ minHeight: `${s.h * 0.95}rem`, animationDelay: `${i * 90}ms` }}>
            <p className="text-[0.6875rem] tabular-nums opacity-70">{s.time}</p>
            <p className="text-sm leading-tight">{s.what}</p>
          </div>
        ))}
        <p className="mt-2 text-center text-[0.75rem] text-ink-faint">what the calendar shows</p>
      </div>
    </div>
  );
}
