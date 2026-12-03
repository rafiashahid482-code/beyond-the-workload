"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useCompleted } from "@/lib/completion";

export function SiteHeader() {
  const path = usePathname();
  const onSurvey = path.startsWith("/survey");
  const done = useCompleted();
  return (
    <header className="border-b border-rule">
      <div className="page flex h-16 items-center justify-between gap-4">
        <Link href="/" className="font-serif text-[1.3rem] leading-none tracking-[-0.01em] text-ink">Beyond the Workload</Link>
        <nav aria-label="Main" className="flex items-center gap-5">
          {done && <Link href="/results" aria-current={path.startsWith("/results") ? "page" : undefined}
            className={cn("text-sm", path.startsWith("/results") ? "text-ink underline decoration-burgundy decoration-2 underline-offset-[6px]" : "text-ink-soft hover:text-ink")}>
            What we’ve found
          </Link>}
          {!onSurvey && <Button asChild size="sm"><Link href="/survey">Take the survey</Link></Button>}
        </nav>
      </div>
    </header>
  );
}
