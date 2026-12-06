import type { Metadata } from "next";
import { SummaryView } from "@/components/research/summary-view";

export const metadata: Metadata = { title: "Research summary" };

export default function SummaryPage() {
  return <SummaryView />;
}
