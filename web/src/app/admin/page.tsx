import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin-auth";
import { AdminApp } from "@/components/admin/admin-app";

export const metadata: Metadata = { title: "Research team", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const email = await requireAdmin();
  if (!email) redirect("/admin/login");
  return <AdminApp email={email} />;
}
