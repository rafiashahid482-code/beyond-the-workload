import type { Metadata } from "next";
import { LiveResults } from "@/components/results/live-results";

export const metadata: Metadata = { title: "Live results" };

export default function ResultsPage() {
  return <LiveResults />;
}
