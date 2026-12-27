"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./ui";

export const GROUPS: [string, [string, string][]][] = [
  ["Business", [["/admin", "Overview"], ["/admin/orders", "Orders"], ["/admin/customers", "Customers"]]],
  ["Get customers", [["/admin/leads", "Leads"], ["/admin/finder", "Find businesses"], ["/admin/templates", "Templates"], ["/admin/discounts", "Discounts"], ["/admin/growth", "Growth"], ["/admin/launch", "30-day plan"]]],
  ["Create", [["/admin/ai", "AI writing"]]],
  ["Website", [["/admin/services", "Services and prices"], ["/admin/portfolio", "Portfolio"], ["/admin/content", "Website content"]]],
  ["System", [["/admin/setup", "Setup"], ["/admin/emails", "Emails"], ["/account/settings", "Password"]]],
];
const TABS: [string, string, string][] = [
  ["/admin", "Home", "M4 11l8-7 8 7v9h-5v-6H9v6H4z"], ["/admin/orders", "Orders", "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"],
  ["/admin/leads", "Leads", "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-5 3.500-7 8-7s8 2 8 7"], ["/admin/ai", "AI", "M4 20l1-5L16 4l4 4L9 19zM13 7l4 4"], ["/admin/more", "More", "M4 7h16M4 12h16M4 17h16"],
];
const on = (path: string, h: string) => (h === "/admin" ? path === h : path.startsWith(h));

export function AdminNav() {
  const path = usePathname();
  return <>
    <nav aria-label="Dashboard" className="fixed inset-y-0 left-0 hidden w-60 overflow-y-auto bg-ink px-4 py-6 text-[#cfded7] lg:block"><Link href="/admin" className="px-2 text-white"><Logo light /></Link>
      {GROUPS.map(([g, links]) => <div key={g} className="mt-6"><p className="px-2 text-sm text-[#8fa99f]">{g}</p>{links.map(([h, l]) => <Link key={h} href={h} aria-current={on(path, h) ? "page" : undefined} className={`mt-0.5 block rounded-md px-2 py-1.5 ${on(path, h) ? "bg-sun font-semibold text-ink" : "hover:bg-ink-2 hover:text-white"}`}>{l}</Link>)}</div>)}
      <Link href="/" className="mt-6 block px-2 underline underline-offset-4">View website</Link></nav>
    <nav aria-label="Dashboard" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">{TABS.map(([h, l, d]) => { const a = on(path, h); return <Link key={h} href={h} aria-current={a ? "page" : undefined} className={`flex min-h-15 flex-col items-center justify-center gap-0.5 text-[.8125rem] ${a ? "font-bold" : "text-muted"}`}><svg viewBox="0 0 24 24" className={`h-7 w-11 rounded-full p-0.5 ${a ? "bg-sun" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>{l}</Link>; })}</nav></>;
}
