import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { requireAdmin } from "@/lib/auth";
import { MoreLinks } from "@/components/more-links";
export const metadata = { title: "More" };
export default async function More() {
  await requireAdmin();
  return <><MoreLinks /><div className="mt-8 flex gap-6"><Link href="/" className="link">View website</Link><form action={logout}><button className="link">Sign out</button></form></div></>;
}
