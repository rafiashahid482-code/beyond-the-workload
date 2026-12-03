import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
export const fmt = (n: number | null | undefined, d = 2) =>
  n === null || n === undefined || Number.isNaN(n) ? "—" : n.toFixed(d);
export const fmtP = (p: number | null | undefined) =>
  p === null || p === undefined || Number.isNaN(p) ? "—" : p < 0.001 ? "< .001" : p.toFixed(3).replace(/^0/, "");
