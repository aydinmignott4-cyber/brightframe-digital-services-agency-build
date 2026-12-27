"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "./ui";

const LINKS = [["/services", "Services"], ["/pricing", "Pricing"], ["/portfolio", "Portfolio"], ["/about", "About"], ["/faq", "Questions"], ["/contact", "Contact"]];

export function SiteNav({ account }: { account: { href: string; label: string } | null }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const acct = account ?? { href: "/login", label: "Sign in" };
  const cls = (h: string) => `rounded px-1 py-2 underline-offset-[6px] hover:underline ${path.startsWith(h) ? "font-semibold underline decoration-sun-2 decoration-[3px]" : ""}`;
  return (
    <header className="border-b border-line bg-paper">
      <div className="wrap flex h-17 items-center justify-between gap-6">
        <Link href="/" aria-label="Brightframe Digital home" onClick={() => setOpen(false)}><Logo /></Link>
        <nav aria-label="Main" className="hidden items-center gap-5 text-base lg:flex">{LINKS.map(([h, l]) => <Link key={h} href={h} className={cls(h)}>{l}</Link>)}</nav>
        <div className="hidden items-center gap-4 text-base lg:flex"><Link href={acct.href} className={cls(acct.href)}>{acct.label}</Link><Link href="/services" className="btn btn-sm">Start an order</Link></div>
        <button className="btn btn-line btn-sm lg:hidden" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
      </div>
      {open && <nav id="menu" aria-label="Main" className="wrap grid gap-1 pb-6 lg:hidden" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setOpen(false); }}>
        {[...LINKS, [acct.href, acct.label]].map(([h, l]) => <Link key={h} href={h} className="border-b border-line py-3 font-display text-xl font-bold">{l}</Link>)}
        <Link href="/services" className="btn mt-4">Start an order</Link>
      </nav>}
    </header>
  );
}
