import Link from "next/link";
import { Logo } from "@/components/ui";
import { SourceTracker } from "@/components/client";
import { SiteNav } from "@/components/nav";
import { currentUser } from "@/lib/auth";
import { getContent } from "@/lib/content";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [user, c] = await Promise.all([currentUser(), getContent()]);
  const col = "space-y-2.5 [&_a:hover]:underline [&_a]:underline-offset-4 [&_h2]:mb-3 [&_h2]:text-base [&_h2]:tracking-normal [&_h2]:text-white";
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="btn btn-sm sr-only z-50 focus:not-sr-only focus:absolute focus:top-3 focus:left-3">Skip to content</a>
      {c("announcement") && <p className="bg-sun px-5 py-2 text-center text-[.9375rem] font-semibold">{c("announcement")}</p>}
      <SiteNav account={user ? { href: user.role === "admin" ? "/admin" : "/account", label: user.role === "admin" ? "Dashboard" : "My orders" } : null} />
      <main id="main" className="flex-1">{children}</main>
      <footer className="mt-24 bg-ink py-14 text-[#b9cbc3]">
        <div className="wrap grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.2fr]">
          <div><span className="text-white"><Logo light /></span><p className="mt-3 max-w-xs">Websites, logos and graphics for small businesses, ordered and delivered online.</p></div>
          <nav aria-label="Studio" className={col}><h2>Studio</h2>{[["/services", "Services"], ["/pricing", "Pricing"], ["/portfolio", "Portfolio"], ["/about", "About"]].map(([h, l]) => <Link key={h} href={h} className="block">{l}</Link>)}</nav>
          <nav aria-label="Help" className={col}><h2>Help</h2>{[["/track", "Track an order"], ["/faq", "Questions"], ["/privacy", "Privacy policy"], ["/terms", "Terms and conditions"]].map(([h, l]) => <Link key={h} href={h} className="block">{l}</Link>)}</nav>
          <div className={col}><h2>Contact</h2><Link href="/contact" className="block">Send a message</Link>{c("contact_email") && <a className="block" href={`mailto:${c("contact_email")}`}>{c("contact_email")}</a>}{c("contact_phone") && <a className="block" href={`tel:${c("contact_phone").replace(/[^\d+]/g, "")}`}>{c("contact_phone")}</a>}{c("postal_address") && <p>{c("postal_address")}</p>}</div>
        </div>
        <p className="wrap mt-12 text-sm">&copy; {new Date().getFullYear()} Brightframe Digital</p>
      </footer>
      <SourceTracker />
    </div>
  );
}
