import { getResponses } from "@/lib/data";
import { buildResults } from "@/lib/results";
import { HomeView } from "@/components/home-view";

export const revalidate = 30;

export default async function Home() {
  const rows = await getResponses().catch(() => null);
  return <HomeView results={buildResults(rows ?? [])} />;
}
