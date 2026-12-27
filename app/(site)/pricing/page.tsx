import Link from "next/link";
import { PageHead } from "@/components/page";
import { getCatalog } from "@/lib/catalog";
import { money } from "@/lib/util";

export const metadata = { title: "Pricing" };
export default async function Pricing() {
  const services = await getCatalog();
  return <><PageHead title="Every price, on one page">Pay once per project. No subscription, and no quote to wait for.</PageHead>
    <div className="wrap space-y-12">{services.map((s) => <section key={s.id} className="grid gap-x-10 gap-y-4 border-t-2 border-ink pt-5 lg:grid-cols-[1fr_2fr]">
      <div><h2 className="text-2xl"><Link href={`/services/${s.slug}`} className="underline-offset-4 hover:underline">{s.name}</Link></h2><p className="mt-1 text-muted">{s.tagline}</p></div>
      <ul>{s.packages.map((p) => <li key={p.id} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 border-b border-line py-4 first:pt-0 sm:grid-cols-[1fr_6rem_auto]">
        <div><h3 className="text-lg">{p.name}</h3><p className="text-[.9375rem] text-muted">{p.features.join(". ")}. About {p.delivery_days} days.</p></div>
        <p className="font-display text-2xl font-bold sm:text-right">{money(p.price_cents)}</p>
        <Link href={`/order/${s.slug}?package=${p.id}`} className="btn btn-sm btn-line col-span-2 sm:col-span-1" aria-label={`Order ${s.name}, ${p.name}`}>Order</Link></li>)}</ul></section>)}
      <p className="max-w-prose text-muted">Domains and hosting are bought in your own name and aren&rsquo;t included. Need something that isn&rsquo;t listed? <Link className="link" href="/contact">Ask us for a price</Link>.</p></div></>;
}
