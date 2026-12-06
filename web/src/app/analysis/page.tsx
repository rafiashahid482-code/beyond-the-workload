import type { Metadata } from "next";
import { AnalysisView } from "@/components/results/analysis-view";

export const metadata: Metadata = { title: "Statistical analysis" };

export default function AnalysisPage() {
  return <AnalysisView />;
}
