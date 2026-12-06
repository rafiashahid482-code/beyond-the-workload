"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** The four presentation sections, in speaking order. */
export const SECTIONS = [
  { href: "/methodology", label: "Methodology" },
  { href: "/results", label: "Results" },
  { href: "/analysis", label: "Statistical analysis" },
  { href: "/findings", label: "Findings & conclusion" },
] as const;

/** Numbered tabs at the top of each section, so each presenter can jump straight to theirs. */
export function SectionNav() {
  const path = usePathname();
  return (
    <nav aria-label="Research sections" className="-mx-5 overflow-x-auto border-b border-rule px-5 sm:mx-0 sm:px-0">
      <ol className="flex min-w-max gap-6 sm:gap-8">
        {SECTIONS.map((s, i) => {
          const active = path.startsWith(s.href);
          return (
            <li key={s.href}>
              <Link href={s.href} aria-current={active ? "page" : undefined}
                className={cn("-mb-px flex items-baseline gap-2 border-b-2 py-3 text-[0.9375rem] sm:text-base", active ? "border-burgundy text-ink" : "border-transparent text-ink-soft hover:text-ink")}>
                <span className={cn("font-serif text-lg", active ? "text-burgundy-light" : "text-ink-faint")}>{i + 1}</span>{s.label}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** "Previous / Next" at the end of a section, for handing over to the next presenter. */
export function SectionPager() {
  const path = usePathname();
  const i = SECTIONS.findIndex((s) => path.startsWith(s.href));
  if (i < 0) return null;
  const prev = SECTIONS[i - 1], next = SECTIONS[i + 1];
  return (
    <div className="mt-12 flex flex-wrap justify-between gap-4 border-t border-rule pt-6">
      {prev ? <Link href={prev.href} className="text-ink-soft hover:text-ink">← {i}. {prev.label}</Link> : <span />}
      {next && <Link href={next.href} className="font-serif text-xl text-ink hover:text-burgundy-light">Next: {i + 2}. {next.label} →</Link>}
    </div>
  );
}
