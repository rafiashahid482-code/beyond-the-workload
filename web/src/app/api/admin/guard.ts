import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";

export async function adminOr401() {
  const email = await requireAdmin();
  if (!email) return { email: null, res: NextResponse.json({ error: "Sign in with a researcher account." }, { status: 401 }) };
  return { email, res: null };
}
