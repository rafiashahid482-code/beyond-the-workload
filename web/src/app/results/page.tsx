import type { Metadata } from "next";
import { LiveResults } from "@/components/results/live-results";

export const metadata: Metadata = { title: "Results" };

export default function ResultsPage() {
  return <LiveResults />;
}
