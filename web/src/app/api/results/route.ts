import { NextResponse } from "next/server";
import { getResponses } from "@/lib/data";
import { buildResults } from "@/lib/results";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await getResponses();
    if (rows === null) return NextResponse.json({ error: "The database is not connected yet." }, { status: 503 });
    return NextResponse.json({ updatedAt: new Date().toISOString(), ...buildResults(rows) }, { headers: { "Cache-Control": "s-maxage=10, stale-while-revalidate=20" } });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Could not load results." }, { status: 500 });
  }
}
