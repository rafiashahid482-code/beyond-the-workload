"use client";
import { useEffect, useState } from "react";

/**
 * Results stay hidden until this browser has submitted the survey, so existing
 * findings can't influence anyone's answers. Research team members can open
 * results from the admin page, which sets the same flag.
 */
export const COMPLETED_KEY = "btw_completed_v4";

export function hasCompleted() {
  try { return window.localStorage.getItem(COMPLETED_KEY) === "1"; } catch { return false; }
}
export function markCompleted() {
  try { window.localStorage.setItem(COMPLETED_KEY, "1"); } catch { /* storage blocked: results stay gated */ }
  window.dispatchEvent(new Event("btw-completed"));
}

/** null while checking (first render), then true or false. */
export function useCompleted() {
  const [done, setDone] = useState<boolean | null>(null);
  useEffect(() => {
    const f = () => setDone(hasCompleted());
    f();
    window.addEventListener("btw-completed", f);
    window.addEventListener("storage", f);
    return () => { window.removeEventListener("btw-completed", f); window.removeEventListener("storage", f); };
  }, []);
  return done;
}
