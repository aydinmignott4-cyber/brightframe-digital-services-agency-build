import type { Metadata } from "next";
import { AdminNav } from "@/components/admin-nav";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s | Dashboard" }, robots: { index: false, follow: false } };
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <div className="min-h-dvh pb-24 lg:pb-12 lg:pl-60"><AdminNav /><main className="mx-auto max-w-6xl px-4 py-7 text-base sm:px-8">{children}</main></div>;
}
