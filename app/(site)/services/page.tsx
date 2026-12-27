import Link from "next/link";
import { Art } from "@/components/art";
import { PageHead } from "@/components/page";
import { from, getCatalog } from "@/lib/catalog";
import { money } from "@/lib/util";

export const metadata = { title: "Services" };
export default async function Services() {
  const services = await getCatalog();
  return <><PageHead title="Pick what your business needs next">Every service has a fixed price and a delivery time. Start with one and add the rest later.</PageHead>
    <div className="wrap grid gap-x-10 gap-y-14 md:grid-cols-2">
      {services.map((s) => <Link key={s.id} href={`/services/${s.slug}`} className="group block"><div className="zoom aspect-[4/3] overflow-hidden"><Art name={s.art} /></div>
        <div className="mt-4 flex items-baseline justify-between gap-4"><h2 className="text-2xl underline-offset-4 group-hover:underline">{s.name}</h2><span className="shrink-0 font-semibold">From {money(from(s))}</span></div><p className="mt-1.5 text-muted">{s.description}</p></Link>)}
    </div></>;
}
