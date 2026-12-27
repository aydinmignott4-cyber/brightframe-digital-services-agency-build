import { notFound } from "next/navigation";
import { deleteLead, setOptOut, updateLead } from "@/app/actions/leads";
import { ActionForm } from "@/components/client";
import { LeadForm } from "@/components/lead-form";
import { Outreach } from "@/components/outreach";
import { Area, Back, Field, Notice } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { getContent } from "@/lib/content";
import { priceVars } from "@/lib/catalog";
import { sql } from "@/lib/db";
import { emailReady } from "@/lib/email";
import { LEAD_STATUS, type Lead, type Template } from "@/lib/types";
import { dateTime, siteUrl } from "@/lib/util";

export const metadata = { title: "Lead" };
export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1 || id > 2 ** 31 - 1) notFound();
  const [l] = await sql<Lead[]>`select * from leads where id = ${id}`;
  if (!l) notFound();
  const [log, templates, c] = await Promise.all([sql<{ id: string; kind: string; body: string; created_at: Date }[]>`select * from lead_activities where lead_id = ${id} order by id desc`, sql<Template[]>`select * from templates where kind = 'outreach' order by id`, getContent()]);
  const vars = { ...(await priceVars()), business: l.business, contact: l.contact_name.split(" ")[0] || "there", site: siteUrl(), sender: c("sender_name") || "[YOUR NAME]" };
  return <><Back href="/admin/leads">leads</Back><div className="mt-4 flex flex-wrap items-center gap-3"><h1 className="text-3xl sm:text-4xl">{l.business}</h1><span className="tag">{LEAD_STATUS[l.status]}</span>{l.warm && <span className="tag bg-sun">They know you</span>}</div>
    <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1">{l.phone && <a className="link" href={`tel:${l.phone.replace(/[^\d+]/g, "")}`}>{l.phone}</a>}{l.email && <a className="link" href={`mailto:${l.email}`}>{l.email}</a>}{l.website && <a className="link" href={l.website} target="_blank" rel="noopener noreferrer">Website</a>}<a className="link" href={`https://www.google.com/search?q=${encodeURIComponent(`${l.business} ${l.city}`)}`} target="_blank" rel="noopener noreferrer">Look up on Google</a></p>
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]"><div className="space-y-6">
      <section className="panel"><h2 className="mb-4 text-xl">Contact them</h2>{l.opted_out ? <Notice tone="alert">This business asked not to be contacted, so outreach is switched off.</Notice> : <Outreach lead={{ id: l.id, email: l.email, warm: l.warm }} templates={templates} vars={vars} canSend={emailReady()} address={c("postal_address")} />}</section>
      <details className="panel"><summary className="font-display text-xl font-bold">Edit details</summary><div className="mt-4"><LeadForm lead={l} /></div></details></div>
      <div className="space-y-6"><section className="panel"><h2 className="mb-4 text-xl">Progress</h2><ActionForm action={updateLead} key={`${l.status}-${l.follow_up}`} hidden={{ id: l.id }}><Field label="Stage" name="status"><select id="f-status" name="status" className="field" defaultValue={l.status}>{Object.entries(LEAD_STATUS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Field><Field label="Follow up on" name="follow_up" type="date" defaultValue={l.follow_up ?? ""} optional /><Area label="Add a note" name="note" rows={3} optional /></ActionForm>{l.follow_up && <a href={`/api/leads/${l.id}/calendar`} className="link mt-4 inline-block">Add follow-up to my calendar</a>}</section>
        <section className="panel"><h2 className="mb-4 text-xl">History</h2>{log.length ? <ol className="space-y-4">{log.map((a) => <li key={a.id}><p className="hint">{a.kind}, {dateTime(a.created_at)}</p><p className="prose-text">{a.body}</p></li>)}</ol> : <p className="text-muted">No contact yet.</p>}</section>
        <section className="flex flex-wrap gap-6"><ActionForm action={setOptOut} submit={l.opted_out ? "Allow contact again" : "Mark do not contact"} button="link" hidden={{ id: l.id }} className="space-y-2" /><ActionForm action={deleteLead} submit="Delete lead" button="link text-alert" hidden={{ id: l.id }} className="space-y-2" confirm={`Delete ${l.business} and its history?`} /></section></div></div></>;
}
