import { deleteTemplate, saveTemplate } from "@/app/actions/leads";
import { Head } from "@/components/admin-ui";
import { ActionForm, CopyButton } from "@/components/client";
import { Area, Field } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { priceVars } from "@/lib/catalog";
import { sql } from "@/lib/db";
import type { Template } from "@/lib/types";
import { fill, siteUrl } from "@/lib/util";
export const metadata = { title: "Templates" };
function Form({ t, kind }: { t?: Template; kind: string }) {
  const k = t ? `t${t.id}` : `new-${kind}`;
  return <ActionForm action={saveTemplate} submit={t ? "Save" : "Add template"} hidden={{ kind, ...(t ? { id: t.id } : {}) }} reset={!t}><Field id={k + "n"} label="Name" name="name" defaultValue={t?.name} required />{kind === "outreach" && <Field id={k + "s"} label="Subject" name="subject" defaultValue={t?.subject} />}<Area id={k + "b"} label="Text" name="body" defaultValue={t?.body} rows={9} required /></ActionForm>;
}
export default async function Templates() {
  await requireAdmin();
  const prices = await priceVars();
  const all = await sql<Template[]>`select * from templates order by id`;
  return <><Head title="Templates">Starting points, to be edited each time. <code>{"{{business}}"}</code>, <code>{"{{contact}}"}</code>, <code>{"{{sender}}"}</code> <code>{"{{site}}"}</code> and your current prices fill in automatically when you open a template from a lead.</Head>
    {[["outreach", "Messages to businesses"], ["social", "Social media posts"]].map(([kind, title]) => <section key={kind} className="mb-10"><h2 className="mb-3 text-2xl">{title}</h2><div className="space-y-3">{all.filter((t) => t.kind === kind).map((t) => <details key={t.id} className="panel"><summary className="font-semibold">{t.name}</summary><div className="mt-4 space-y-4"><Form t={t} kind={kind} /><div className="flex items-center gap-5"><CopyButton text={fill(t.body, { site: siteUrl(), ...prices })} label="Copy text" /><ActionForm action={deleteTemplate} submit="Delete" button="link text-alert" className="" hidden={{ id: t.id }} confirm={`Delete "${t.name}"?`} /></div></div></details>)}<details className="panel"><summary className="link">Add a template</summary><div className="mt-4"><Form kind={kind} /></div></details></div></section>)}</>;
}
