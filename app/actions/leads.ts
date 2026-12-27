"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { emailReady, sendEmail } from "@/lib/email";
import { getContent } from "@/lib/content";
import { check, dollars, int, optional, optionalEmail, optionalUrl, parse, text } from "@/lib/form";
import { NEEDS, type ActionState, type Lead } from "@/lib/types";
import { searchBusinesses, type Prospect } from "@/lib/prospects";

const id = int(1, 2 ** 31 - 1, "Lead");
const MISSING = { error: "That lead could not be found." };
const day = z.union([z.literal("").transform(() => null), z.iso.date("Choose a valid date.")]).default(null);
const log = (lead: number, kind: string, body: string) => sql`insert into lead_activities (lead_id, kind, body) values (${lead}, ${kind}, ${body})`;
const getLead = async (form: FormData) => {
  const p = id.safeParse(form.get("id"));
  return p.success ? (await sql<Lead[]>`select * from leads where id = ${p.data}`)[0] ?? null : null;
};

export async function saveLead(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, error } = parse(z.object({
    business: text(150, "Business name"), contact_name: optional(100), email: optionalEmail, phone: optional(40), website: optionalUrl,
    city: optional(100), industry: optional(100), source: optional(60), warm: check, follow_up: day,
    value_cents: z.union([z.literal("").transform(() => 0), dollars("Possible value")]).default(0),
  }), form);
  if (!data) return { error };
  const row = { ...data, source: data.source || "manual", needs: form.getAll("needs").map(String).filter((n) => NEEDS.includes(n)) };
  if (form.get("id")) {
    const lead = await getLead(form);
    if (!lead) return MISSING;
    await sql`update leads set ${sql(row)} where id = ${lead.id}`;
    revalidatePath("/admin/leads", "layout");
    return { ok: "Saved." };
  }
  const [l] = await sql<{ id: number }[]>`insert into leads ${sql(row)} returning id`;
  redirect(`/admin/leads/${l.id}`);
}

export async function updateLead(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const lead = await getLead(form);
  if (!lead) return MISSING;
  const { data, error } = parse(z.object({ status: z.enum(["prospect", "contacted", "replied", "quoted", "won", "lost"]), follow_up: day, note: optional(5000) }), form);
  if (!data) return { error };
  await sql`update leads set status = ${data.status}, follow_up = ${data.follow_up},
    won_at = ${data.status === "won" ? lead.won_at ?? new Date() : null},
    first_contacted_at = ${lead.first_contacted_at ?? (data.status === "prospect" || data.status === "lost" ? null : new Date())} where id = ${lead.id}`;
  if (data.note) await log(lead.id, "Note", data.note);
  if (data.status !== lead.status) await log(lead.id, "Stage", `Moved from ${lead.status} to ${data.status}`);
  revalidatePath("/admin/leads", "layout");
  return { ok: "Saved." };
}

export async function setOptOut(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const lead = await getLead(form);
  if (!lead) return MISSING;
  await sql`update leads set opted_out = not opted_out, follow_up = null where id = ${lead.id}`;
  await log(lead.id, "Stage", lead.opted_out ? "Removed from the do-not-contact list" : "Marked do not contact");
  revalidatePath("/admin/leads", "layout");
  return { ok: lead.opted_out ? "You can contact this business again." : "Marked do not contact." };
}

export async function deleteLead(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const lead = await getLead(form);
  if (!lead) return MISSING;
  await sql`delete from leads where id = ${lead.id}`;
  revalidatePath("/admin/leads");
  redirect("/admin/leads");
}

const outreach = z.object({ subject: text(200, "Subject"), body: text(10000, "Message") });
async function contacted(lead: Lead, how: string, subject: string, body: string) {
  await log(lead.id, how, `${subject}\n\n${body}`);
  await sql`update leads set status = case when status = 'prospect' then 'contacted' else status end,
    first_contacted_at = coalesce(first_contacted_at, now()), follow_up = current_date + 5 where id = ${lead.id}`;
  revalidatePath("/admin/leads", "layout");
}

/** Records a message you sent yourself from your own email app, phone or social account. */
export async function logOutreach(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const lead = await getLead(form);
  if (!lead) return MISSING;
  if (lead.opted_out) return { error: "This business asked not to be contacted." };
  const { data, error } = parse(outreach, form);
  if (!data) return { error };
  await contacted(lead, "You contacted them", data.subject, data.body);
  return { ok: "Logged. A follow-up reminder is set for 5 days from now." };
}

/** Sends one reviewed email through Resend. Only for people who contacted you first or agreed to hear from you. */
export async function sendLeadEmail(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const lead = await getLead(form);
  if (!lead) return MISSING;
  if (lead.opted_out) return { error: "This business asked not to be contacted." };
  if (!lead.warm) return { error: "Resend doesn't allow cold emails. Use \"Open in my email app\" for a first contact." };
  if (!lead.email) return { error: "Add an email address for this lead first." };
  if (!emailReady()) return { error: "Email isn't connected. Use \"Open in my email app\", or connect Resend in Setup." };
  const { data, error } = parse(outreach, form);
  if (!data) return { error };
  if (/\[[A-Z][^\]]*\]|\{\{/.test(data.subject + data.body)) return { error: "Fill in the parts in [BRACKETS] before sending." };
  const address = (await getContent())("postal_address");
  if (!address) return { error: "Add your postal address in Website content first. US law requires it in marketing emails." };
  const s = await sendEmail(lead.email, data.subject, `${data.body}\n\n--\nBrightframe Digital, ${address}\nIf you'd rather not hear from me, reply "stop" and I won't write again.`);
  if (s !== "sent") return { error: "The email didn't go out. The reason is in Emails." };
  await contacted(lead, "Email sent", data.subject, data.body);
  return { ok: "Sent. A follow-up reminder is set for 5 days from now." };
}

export async function findProspects(_: { results?: Prospect[]; error?: string; place?: string }, form: FormData) {
  await requireAdmin();
  const { data, error } = parse(z.object({ place: text(120, "City or area"), kind: text(40, "Business type") }), form);
  if (!data) return { error };
  return searchBusinesses(data.place, data.kind);
}
export async function addProspects(rows: Prospect[]): Promise<{ added: number } | { error: string }> {
  await requireAdmin();
  const r = z.array(z.object({
    ref: z.string().max(60), business: z.string().min(1).max(150), industry: z.string().max(100), city: z.string().max(100),
    phone: z.string().max(60), email: z.string().max(200), address: z.string().max(300),
  })).max(200).safeParse(rows);
  if (!r.success) return { error: "Those results couldn't be saved. Search again." };
  let added = 0;
  for (const p of r.data) {
    const [l] = await sql<{ id: number }[]>`
      insert into leads (business, industry, city, phone, email, needs, source, external_ref)
      values (${p.business}, ${p.industry}, ${p.city}, ${p.phone.slice(0, 40)}, ${p.email.toLowerCase()}, ${["Website"]}, 'finder', ${p.ref})
      on conflict (external_ref) do nothing returning id`;
    if (l) { added++; await log(l.id, "Note", `Found on OpenStreetMap with no website listed.${p.address ? ` Address: ${p.address}` : ""} Check Google before contacting them.`); }
  }
  revalidatePath("/admin/leads");
  return { added };
}

export async function saveTemplate(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, error } = parse(z.object({ kind: z.enum(["outreach", "social"]), name: text(100, "Name"), subject: optional(200), body: text(10000, "Text") }), form);
  if (!data) return { error };
  const p = form.get("id") ? id.safeParse(form.get("id")) : null;
  if (p && !p.success) return { error: "That template could not be found." };
  if (p?.success) await sql`update templates set ${sql(data)} where id = ${p.data}`;
  else await sql`insert into templates ${sql(data)}`;
  revalidatePath("/admin/templates");
  return { ok: "Saved." };
}
export async function deleteTemplate(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = id.safeParse(form.get("id"));
  if (!p.success) return { error: "That template could not be found." };
  await sql`delete from templates where id = ${p.data}`;
  revalidatePath("/admin/templates");
  return { ok: "Deleted." };
}
