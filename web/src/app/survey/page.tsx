import type { Metadata } from "next";
import { SurveyFlow } from "@/components/survey/survey-flow";

export const metadata: Metadata = { title: "Take the survey" };

export default function SurveyPage() {
  return <SurveyFlow />;
}
