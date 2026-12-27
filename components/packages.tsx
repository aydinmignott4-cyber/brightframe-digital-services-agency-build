import Link from "next/link";
import type { FullService } from "@/lib/catalog";
import { money } from "@/lib/util";

export function Packages({ service }: { service: FullService }) {
  return (
    <div className="grid gap-9 md:grid-cols-2">
      {service.packages.map((p) => (
        <div key={p.id} className={`flex flex-col bg-white p-6 sm:p-8 ${p.featured && service.packages.length > 1 ? "frame" : "border border-line"}`} style={{ "--frame-gap": "0px", "--frame-w": "5px" } as React.CSSProperties}>
          <h3 className="text-2xl">{p.name}</h3>
          <p className="mt-2 font-display text-5xl font-extrabold tracking-tight">{money(p.price_cents)}</p>
          <p className="mt-2 text-muted">Ready in about {p.delivery_days} days, with {p.revisions} {p.revisions === 1 ? "round" : "rounds"} of changes</p>
          <ul className="mt-5 mb-7 space-y-2">{p.features.map((f) => <li key={f} className="grid grid-cols-[1.25rem_1fr] gap-2.5"><svg viewBox="0 0 20 20" className="mt-1 size-5 text-leaf" aria-hidden="true"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.5" /></svg>{f}</li>)}</ul>
          <Link href={`/order/${service.slug}?package=${p.id}`} className={`btn mt-auto ${p.featured ? "" : "btn-line"}`}>Order {p.name}</Link>
        </div>
      ))}
    </div>
  );
}
