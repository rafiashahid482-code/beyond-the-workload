import type { Metadata } from "next";
import { FindingsView } from "@/components/results/findings-view";

export const metadata: Metadata = { title: "Findings and conclusion" };

export default function FindingsPage() {
  return <FindingsView />;
}
