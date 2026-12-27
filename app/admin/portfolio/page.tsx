import { deletePortfolio, savePortfolio } from "@/app/actions/admin";
import { Head } from "@/components/admin-ui";
import { ActionForm } from "@/components/client";
import { Area, Check, Field } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import type { PortfolioItem } from "@/lib/types";
export const metadata = { title: "Portfolio" };
function Form({ p }: { p?: PortfolioItem }) {
  const k = p ? `i${p.id}` : "new";
  return <ActionForm action={savePortfolio} submit={p ? "Save" : "Add project"} hidden={p ? { id: p.id } : {}} reset={!p}><div className="grid gap-4 sm:grid-cols-2"><Field id={k + "t"} label="Title" name="title" defaultValue={p?.title} required /><Field id={k + "c"} label="Category" name="category" defaultValue={p?.category} placeholder="Logo design" required /></div><Area id={k + "d"} label="Description" name="description" defaultValue={p?.description} rows={3} required /><Field id={k + "i"} label={p ? "Replace the image" : "Image"} name="image" type="file" accept="image/png,image/jpeg,image/webp" optional={!!p} hint="PNG, JPG or WebP, under 5 MB. Wide 4:3 images look best." /><div className="grid gap-4 sm:grid-cols-2"><Field id={k + "l"} label="Link" name="link" type="url" placeholder="https://" defaultValue={p?.link} optional /><Field id={k + "s"} label="Position" name="sort" type="number" min={0} max={9999} defaultValue={p?.sort ?? 5} /></div><div><Check label="This is a concept, not client work" name="is_concept" defaultChecked={p?.is_concept} /><Check label="Show on the website" name="active" defaultChecked={p?.active ?? true} /></div></ActionForm>;
}
export default async function Portfolio() {
  await requireAdmin();
  const items = await sql<PortfolioItem[]>`select * from portfolio order by sort, id`;
  return <><Head title="Portfolio">The six starter pieces are concepts for invented businesses, and the site labels them that way. Replace them with your own work when you can.</Head><div className="space-y-3">{items.map((p) => <details key={p.id} className="panel"><summary><span className="font-semibold">{p.title}</span> <span className="hint">{p.category}</span>{!p.active && <span className="tag ml-2">Hidden</span>}</summary><div className="mt-4 space-y-4"><Form p={p} /><ActionForm action={deletePortfolio} submit="Delete project" button="link text-alert" hidden={{ id: p.id }} confirm={`Delete ${p.title}?`} /></div></details>)}<section className="panel"><h2 className="mb-4 text-xl">Add a project</h2><Form /></section></div></>;
}
