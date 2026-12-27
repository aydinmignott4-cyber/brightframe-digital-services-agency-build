import { savePackage, saveService } from "@/app/actions/admin";
import { Head } from "@/components/admin-ui";
import { ActionForm } from "@/components/client";
import { Area, Check, Field } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import type { Package, Service } from "@/lib/types";
import { money } from "@/lib/util";

export const metadata = { title: "Services and prices" };
const ART = [["site", "Website"], ["redesign", "Redesign"], ["logo", "Logo"], ["social", "Social posts"], ["flyer", "Flyer"], ["brand", "Branding"], ["content", "Writing"]];

function PackageForm({ p, service }: { p?: Package; service: number }) {
  const k = p ? `p${p.id}` : `n${service}`;
  return <ActionForm action={savePackage} submit={p ? "Save package" : "Add package"} hidden={p ? { id: p.id } : { service_id: service }} reset={!p}>
    <div className="grid gap-4 sm:grid-cols-2"><Field id={k + "n"} label="Package name" name="name" defaultValue={p?.name} required /><Field id={k + "p"} label="Price in dollars" name="price" inputMode="decimal" defaultValue={p ? (p.price_cents / 100).toFixed(p.price_cents % 100 ? 2 : 0) : ""} required /><Field id={k + "d"} label="Delivery days" name="delivery_days" type="number" min={1} max={120} defaultValue={p?.delivery_days ?? 5} required /><Field id={k + "r"} label="Rounds of changes" name="revisions" type="number" min={0} max={50} defaultValue={p?.revisions ?? 2} required /></div>
    <Area id={k + "f"} label="What's included, one item per line" name="features" rows={5} defaultValue={p?.features.join("\n")} /><input type="hidden" name="sort" value={p?.sort ?? 100} /><div className="flex flex-wrap gap-x-6"><Check label="Highlight this package" name="featured" defaultChecked={p?.featured} /><Check label="On sale" name="active" defaultChecked={p?.active ?? true} /></div></ActionForm>;
}
function ServiceForm({ s }: { s?: Service }) {
  const k = s ? `s${s.id}` : "new";
  return <ActionForm action={saveService} submit={s ? "Save service" : "Add service"} hidden={s ? { id: s.id } : {}} reset={!s}><Field id={k + "n"} label="Name" name="name" defaultValue={s?.name} required /><Field id={k + "t"} label="One-line summary" name="tagline" defaultValue={s?.tagline} required /><Area id={k + "d"} label="Description" name="description" defaultValue={s?.description} rows={3} required /><div className="grid gap-4 sm:grid-cols-2"><Field id={k + "a"} label="Picture" name="art"><select id={k + "a"} name="art" className="field" defaultValue={s?.art ?? "site"}>{ART.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field><Field id={k + "s"} label="Position" name="sort" type="number" min={0} max={9999} defaultValue={s?.sort ?? 100} hint="Lower numbers come first." /></div><Check label="Show on the website" name="active" defaultChecked={s?.active ?? true} /></ActionForm>;
}
export default async function Services() {
  await requireAdmin();
  const [services, packages] = await Promise.all([sql<Service[]>`select * from services order by sort, id`, sql<Package[]>`select * from packages order by sort, price_cents`]);
  return <><Head title="Services and prices">Changes go live straight away. Orders already placed keep the price they were placed at.</Head>
    <div className="space-y-6">{services.map((s) => <section key={s.id} className="panel"><div className="flex flex-wrap items-center gap-3"><h2 className="text-2xl">{s.name}</h2>{!s.active && <span className="tag">Hidden</span>}</div>
      <div className="mt-3 divide-y divide-line border-y border-line">{packages.filter((p) => p.service_id === s.id).map((p) => <details key={p.id}><summary className="flex min-h-12 items-center justify-between gap-3"><span>{p.name}{!p.active && <span className="tag ml-2">Off sale</span>}</span><span className="font-semibold">{money(p.price_cents)} <span className="link ml-3 font-normal">Edit</span></span></summary><div className="py-4"><PackageForm p={p} service={s.id} /></div></details>)}</div>
      <div className="mt-3 space-y-2"><details><summary className="link py-1">Add a package</summary><div className="py-4"><PackageForm service={s.id} /></div></details><details><summary className="link py-1">Edit service details</summary><div className="py-4"><ServiceForm s={s} /></div></details></div></section>)}
      <section className="panel"><h2 className="mb-4 text-2xl">Add a new service</h2><ServiceForm /></section></div></>;
}
