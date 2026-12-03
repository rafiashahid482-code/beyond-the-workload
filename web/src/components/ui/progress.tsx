"use client";
import * as ProgressPrimitive from "@radix-ui/react-progress";
import { cn } from "@/lib/utils";

export function Progress({ value, className, label }: { value: number; className?: string; label: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <ProgressPrimitive.Root aria-label={label} value={v} className={cn("relative h-[3px] w-full overflow-hidden bg-rule", className)}>
      <ProgressPrimitive.Indicator className="h-full bg-burgundy transition-transform duration-500 ease-out" style={{ transform: `translateX(-${100 - v}%)` }} />
    </ProgressPrimitive.Root>
  );
}
