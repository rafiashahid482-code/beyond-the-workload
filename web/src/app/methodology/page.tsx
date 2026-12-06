import type { Metadata } from "next";
import { MethodologyView } from "@/components/research/methodology-view";

export const metadata: Metadata = { title: "Research methodology" };

export default function MethodologyPage() {
  return <MethodologyView />;
}
