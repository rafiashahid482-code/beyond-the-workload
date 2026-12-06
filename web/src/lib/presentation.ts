"use client";
import { useEffect, useState } from "react";

/* ---------- presentation mode: larger text, charts and tables for a projector ---------- */
export const PRESENT_KEY = "btw_present";
export function setPresentation(on: boolean) {
  document.documentElement.dataset.present = on ? "1" : "";
  try { localStorage.setItem(PRESENT_KEY, on ? "1" : ""); } catch { /* storage blocked: mode lasts for this page only */ }
  window.dispatchEvent(new Event("btw-present"));
}
export function restorePresentation() {
  try { if (localStorage.getItem(PRESENT_KEY) === "1") setPresentation(true); } catch { /* ignore */ }
}
export function usePresentation() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const f = () => setOn(document.documentElement.dataset.present === "1");
    f();
    window.addEventListener("btw-present", f);
    return () => window.removeEventListener("btw-present", f);
  }, []);
  return on;
}
