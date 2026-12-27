"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sql } from "@/lib/db";
import { hashToken, newToken, requireAdmin } from "@/lib/auth";
import { logEvent, markPaid, notifyCustomer, recordRefund } from "@/lib/orders";
import { paymentsReady, stripe } from "@/lib/stripe";
import { emailReady, sendEmail } from "@/lib/email";
import { readUpload } from "@/lib/files";
import { generate } from "@/lib/ai";
import { AI_TOOLS, buildPrompt } from "@/lib/ai-tools";
import { check, dollars, email, int, optional, optionalUrl, parse, text, uuid } from "@/lib/form";
import { date, money, siteUrl } from "@/lib/util";
import { ORDER_STATUS, type ActionState, type Order } from "@/lib/types";

const id = int(1, 2 ** 31 - 1, "Item");
const MISSING = { error: "That item could not be found." };
const emailNote = (s: string) => (s === "sent" ? "Customer emailed." : s === "failed" ? "The email failed; see Emails." : "Email isn't connected, so the customer will only see this in their account.");

async function getOrder(form: FormData) {
  const p = uuid.safeParse(form.get("id"));
  if (!p.success) return null;
  return (await sql<Order[]>`select * from orders where id = ${p.data}`)[0] ?? null;
}

// ---------- Orders ----------
const NOTES: Partial<Record<Order["status"], string>> = {
  accepted: "Good news: we've accepted your order and it's in our schedule.",
  in_progress: "We've started work on your order.",
  in_review: "Your work is ready. Open your order to download it, then approve it or ask for changes.",
  completed: "Your order is complete. Thank you for choosing Brightframe Digital. If you have a minute, we'd love to hear how it went. Just reply in your order.",
  rejected: "We're sorry, but we can't take on this order.",
  cancelled: "Your order has been cancelled.",
};
export async function setStatus(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const order = await getOrder(form);
  if (!order) return MISSING;
  const { data, error } = parse(z.object({ status: z.enum(["new", "accepted", "in_progress", "in_review", "completed", "rejected", "cancelled"], "Choose a status."), note: optional(2000) }), form);
  if (!data) return { error };
  const { status, note } = data;
  if (!order.paid_at && !["rejected", "cancelled"].includes(status)) return { error: "This order hasn't been paid yet. Record a payment first." };
  if (status === order.status) return { error: `The order is already marked ${ORDER_STATUS[status].toLowerCase()}.` };
  if (!order.paid_at && order.stripe_session_id && paymentsReady()) {
    try { await stripe().checkout.sessions.expire(order.stripe_session_id); } catch { /* already closed */ }
  }
  const due = status === "accepted" ? new Date(Date.now() + order.delivery_days * 86400_000) : order.due_at;
  await sql`update orders set status = ${status}, due_at = ${due}, completed_at = ${status === "completed" ? new Date() : null} where id = ${order.id}`;
  await logEvent(order.id, `${ORDER_STATUS[status]}.${note ? " " + note : ""}`);
  const sent = NOTES[status]
    ? await notifyCustomer(order, `Order update: ${ORDER_STATUS[status].toLowerCase()}`, NOTES[status] + (status === "accepted" ? ` Expected by ${date(due)}.` : "") + (note ? `\n\n${note}` : ""))
    : null;
  revalidatePath("/admin", "layout");
  const refundHint = ["rejected", "cancelled"].includes(status) && order.paid_at && order.payment_status !== "refunded" ? " This order was paid: issue the refund below." : "";
  return { ok: `Updated. ${sent ? emailNote(sent) : ""}${refundHint}` };
}

export async function saveNotes(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const order = await getOrder(form);
  const { data, error } = parse(z.object({ admin_notes: optional(10000) }), form);
  if (!order || !data) return error ? { error } : MISSING;
  await sql`update orders set admin_notes = ${data.admin_notes} where id = ${order.id}`;
  return { ok: "Notes saved." };
}

export async function replyToCustomer(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const order = await getOrder(form);
  const { data, error } = parse(z.object({ body: text(5000, "Your message") }), form);
  if (!order || !data) return error ? { error } : MISSING;
  await sql`insert into messages (order_id, from_admin, body) values (${order.id}, true, ${data.body})`;
  const s = await notifyCustomer(order, "New message about your order", data.body);
  revalidatePath(`/admin/orders/${order.id}`);
  return { ok: `Sent. ${emailNote(s)}` };
}

export async function addDeliveryLink(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const order = await getOrder(form);
  const { data, error } = parse(z.object({ name: text(120, "A label"), url: optionalUrl.pipe(z.string().min(1, "A link is required.")) }), form);
  if (!order || !data) return error ? { error } : MISSING;
  await sql`insert into files (order_id, kind, name, url) values (${order.id}, 'deliverable', ${data.name}, ${data.url})`;
  revalidatePath(`/admin/orders/${order.id}`);
  return { ok: "Link added." };
}

export async function deleteFile(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = uuid.safeParse(form.get("file"));
  if (!p.success) return MISSING;
  await sql`delete from files where id = ${p.data}`;
  revalidatePath("/admin", "layout");
  return { ok: "Deleted." };
}

/** For money received outside Stripe (cash, bank transfer, PayPal). */
export async function recordManualPayment(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const order = await getOrder(form);
  const { data, error } = parse(z.object({ method: text(40, "Payment method") }), form);
  if (!order || !data) return error ? { error } : MISSING;
  if (order.paid_at) return { error: "This order is already paid." };
  if (order.stripe_session_id && paymentsReady()) {
    try {
      const s = await stripe().checkout.sessions.retrieve(order.stripe_session_id);
      if (s.status === "complete") return { error: "The customer has already checked out with Stripe. Wait for that payment to clear." };
      if (s.status === "open") await stripe().checkout.sessions.expire(s.id);
    } catch { return { error: "Couldn't close the open card checkout, so nothing was recorded. Try again in a minute." }; }
  }
  const done = await markPaid(order.id, { amount: order.total_cents, method: data.method, reference: null });
  revalidatePath("/admin", "layout");
  return done ? { ok: `Recorded ${money(order.total_cents)} by ${data.method}.` } : { error: "This order is already paid." };
}

export async function refund(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const order = await getOrder(form);
  const { data, error } = parse(z.object({ amount: dollars("Refund amount") }), form);
  if (!order || !data) return error ? { error } : MISSING;
  const left = order.total_cents - order.refunded_cents;
  if (!order.paid_at || left <= 0) return { error: "There's nothing left to refund on this order." };
  if (data.amount < 1 || data.amount > left) return { error: `You can refund up to ${money(left)}.` };
  if (order.stripe_payment_intent) {
    if (!paymentsReady()) return { error: "Stripe isn't connected, so this refund can't be sent." };
    try {
      const r = await stripe().refunds.create(
        { payment_intent: order.stripe_payment_intent, amount: data.amount, metadata: { order_id: order.id } },
        { idempotencyKey: `refund-${order.id}-${order.refunded_cents}-${data.amount}` },
      );
      if (r.status === "failed" || r.status === "canceled") return { error: "Stripe couldn't process this refund. Check your Stripe dashboard." };
      await recordRefund(order.id, { amount: data.amount, reference: r.id, method: "stripe" });
    } catch (e) {
      console.error("Stripe refund error:", e instanceof Error ? e.message : e);
      return { error: "Stripe didn't accept this refund. Check your Stripe dashboard before trying again." };
    }
  } else {
    await recordRefund(order.id, { amount: data.amount, reference: null, method: "manual" });
  }
  await notifyCustomer(order, "Refund issued", `We've issued a refund of ${money(data.amount)}. Card refunds usually take 5 to 10 business days to appear.`);
  revalidatePath("/admin", "layout");
  return { ok: order.stripe_payment_intent ? `Refunded ${money(data.amount)} through Stripe.` : `Recorded a ${money(data.amount)} refund. Send the money back yourself: this order wasn't paid through Stripe.` };
}

// ---------- Customers ----------
export async function toggleCustomer(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = uuid.safeParse(form.get("id"));
  if (!p.success) return MISSING;
  const [u] = await sql`update users set disabled = not disabled where id = ${p.data} and role = 'customer' returning disabled`;
  if (!u) return MISSING;
  if (u.disabled) await sql`delete from sessions where user_id = ${p.data}`;
  revalidatePath("/admin/customers", "layout");
  return { ok: u.disabled ? "Account blocked and signed out." : "Account restored." };
}
export async function makeResetLink(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = uuid.safeParse(form.get("id"));
  const [u] = p.success ? await sql`select id from users where id = ${p.data} and role = 'customer'` : [];
  if (!u) return MISSING;
  const token = newToken();
  await sql`insert into password_resets (token_hash, user_id, expires_at) values (${hashToken(token)}, ${u.id}, now() + interval '24 hours')`;
  return { ok: `Send this link only to the customer, at the email on their account. It works once, for 24 hours: ${siteUrl()}/reset?token=${token}` };
}
export async function deleteCustomer(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = uuid.safeParse(form.get("id"));
  if (!p.success) return MISSING;
  const [u] = await sql`select email from users where id = ${p.data} and role = 'customer'`;
  if (!u) return MISSING;
  if (String(form.get("confirm") ?? "").trim().toLowerCase() !== u.email) return { error: "Type the customer's email address to confirm." };
  const [{ n }] = await sql`select count(*)::int as n from orders where user_id = ${p.data} and paid_at is not null`;
  if (n) {
    // Payment records must be kept for tax purposes, so remove the personal details instead.
    await sql.begin(async (tx) => {
      await tx`delete from orders where user_id = ${p.data} and paid_at is null`;
      await tx`delete from files where order_id in (select id from orders where user_id = ${p.data})`;
      await tx`delete from messages where order_id in (select id from orders where user_id = ${p.data})`;
      await tx`delete from ai_drafts where order_id in (select id from orders where user_id = ${p.data})`;
      await tx`update orders set brief = '{"business_name":"Deleted customer","industry":"","about":"","needs":"","audience":"","style":"","links":"","deadline":""}', admin_notes = '' where user_id = ${p.data}`;
      await tx`update users set email = ${`deleted-${p.data}@invalid`}, name = 'Deleted customer', business_name = '', phone = '', disabled = true, password_hash = 'scrypt$00$00' where id = ${p.data}`;
      await tx`delete from sessions where user_id = ${p.data}`;
      await tx`delete from emails where to_email = ${u.email}`;
    });
  } else {
    await sql.begin(async (tx) => {
      await tx`delete from orders where user_id = ${p.data}`;
      await tx`delete from emails where to_email = ${u.email}`;
      await tx`delete from users where id = ${p.data}`;
    });
  }
  revalidatePath("/admin", "layout");
  redirect("/admin/customers");
}

// ---------- Services and prices ----------
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
const lines = (max: number) => z.string().max(max).default("").transform((v) => v.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 20));
const ART = z.enum(["social", "flyer", "logo", "site", "redesign", "content", "brand"], "Choose a picture.");

export async function saveService(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, error } = parse(z.object({ name: text(100, "Name"), tagline: text(200, "Tagline"), description: text(1000, "Description"), art: ART, sort: int(0, 9999, "Position"), active: check }), form);
  if (!data) return { error };
  const sid = form.get("id") ? id.safeParse(form.get("id")) : null;
  if (sid) {
    if (!sid.success) return MISSING;
    await sql`update services set ${sql(data)} where id = ${sid.data}`;
  } else {
    let slug = slugify(data.name) || "service";
    if ((await sql`select 1 from services where slug = ${slug}`).length) slug += "-" + Date.now().toString(36);
    await sql`insert into services ${sql({ ...data, slug })}`;
  }
  revalidatePath("/", "layout");
  return { ok: sid ? "Saved. The website is updated." : "Service added. Now add a package so customers can order it." };
}
export async function savePackage(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, error } = parse(z.object({
    name: text(80, "Package name"), price: dollars("Price"), delivery_days: int(1, 120, "Delivery days"), revisions: int(0, 50, "Change rounds"),
    features: lines(3000), featured: check, active: check, sort: int(0, 9999, "Position"),
  }), form);
  if (!data) return { error };
  const { price, ...rest } = data;
  if (price < 100) return { error: "The lowest price you can charge is $1." };
  if (price > 5_000_000) return { error: "The highest price you can set is $50,000." };
  const row = { ...rest, price_cents: price };
  const pid = id.safeParse(form.get("id"));
  const sid = id.safeParse(form.get("service_id"));
  if (pid.success) await sql`update packages set ${sql(row)} where id = ${pid.data}`;
  else if (sid.success) await sql`insert into packages ${sql({ ...row, service_id: sid.data })}`;
  else return MISSING;
  revalidatePath("/", "layout");
  return { ok: pid.success ? `Saved. New orders will be charged ${money(price)}.` : "Package added." };
}

// ---------- Discounts ----------
export async function saveDiscount(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, error } = parse(z.object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, "Codes use 3 to 20 letters and numbers, with no spaces."),
    kind: z.enum(["percent", "fixed"]), amount: dollars("Amount"), campaign: optional(100),
    max_uses: z.union([z.literal("").transform(() => null), int(1, 100000, "Maximum uses")]).default(null),
    expires: z.union([z.literal("").transform(() => null), z.iso.date("Choose a valid end date.")]).default(null),
  }), form);
  if (!data) return { error };
  const amount = data.kind === "percent" ? Math.round(data.amount / 100) : data.amount;
  if (amount < 1 || (data.kind === "percent" && amount > 90)) return { error: "Choose a discount between 1% and 90%, or an amount above zero." };
  const r = await sql`insert into discount_codes (code, kind, amount, campaign, max_uses, expires_at)
    values (${data.code}, ${data.kind}, ${amount}, ${data.campaign}, ${data.max_uses}, ${data.expires ? new Date(data.expires + "T23:59:59Z") : null}) on conflict do nothing returning id`;
  if (!r.length) return { error: "That code already exists." };
  revalidatePath("/admin/discounts");
  return { ok: `${data.code} is live.` };
}
export async function toggleDiscount(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = id.safeParse(form.get("id"));
  if (!p.success) return MISSING;
  await sql`update discount_codes set active = not active where id = ${p.data}`;
  revalidatePath("/admin/discounts");
  return { ok: "Updated." };
}

// ---------- Website content ----------
export async function saveContent(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, error } = parse(z.object({
    announcement: optional(200), hero_title: text(120, "Headline"), hero_text: text(400, "Intro"), about_title: text(120, "About headline"), about_text: text(6000, "About text"),
    contact_email: z.union([z.literal(""), email]), contact_phone: optional(40), postal_address: optional(300), sender_name: optional(100),
    privacy: text(30000, "Privacy policy"), terms: text(30000, "Terms"),
  }).partial(), form);
  if (!data) return { error };
  for (const [key, value] of Object.entries(data)) if (form.has(key)) await sql`insert into content (key, value) values (${key}, ${value ?? ""}) on conflict (key) do update set value = excluded.value`;
  revalidatePath("/", "layout");
  return { ok: "Saved. The website is updated." };
}
export async function saveFaqs(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const q = form.getAll("q").map(String), a = form.getAll("a").map(String);
  const faqs = q.map((v, i) => ({ q: v.trim().slice(0, 200), a: (a[i] ?? "").trim().slice(0, 2000) })).filter((f) => f.q && f.a).slice(0, 40);
  await sql`update content set value = ${JSON.stringify(faqs)} where key = 'faqs'`;
  revalidatePath("/", "layout");
  return { ok: `Saved ${faqs.length} questions.` };
}
export async function savePortfolio(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, error } = parse(z.object({ title: text(100, "Title"), category: text(80, "Category"), description: text(600, "Description"), link: optionalUrl, is_concept: check, active: check, sort: int(0, 9999, "Position") }), form);
  if (!data) return { error };
  const image = form.get("image");
  let file_id: string | undefined;
  if (image instanceof File && image.size) {
    const up = await readUpload(image, { admin: true, imageOnly: true });
    if ("error" in up) return { error: up.error };
    [{ id: file_id }] = await sql<{ id: string }[]>`insert into files (kind, name, mime, size, data) values ('portfolio', ${up.name}, ${up.mime}, ${up.data.length}, ${up.data}) returning id`;
  }
  const pid = form.get("id") ? id.safeParse(form.get("id")) : null;
  if (pid && !pid.success) return MISSING;
  if (!pid && !file_id) return { error: "Add an image of the project." };
  const row = file_id ? { ...data, file_id } : data;
  if (pid?.success) {
    const [old] = await sql`select file_id from portfolio where id = ${pid.data}`;
    await sql`update portfolio set ${sql(row)} where id = ${pid.data}`;
    if (file_id && old?.file_id) await sql`delete from files where id = ${old.file_id}`;
  } else await sql`insert into portfolio ${sql(row)}`;
  revalidatePath("/", "layout");
  return { ok: "Saved. The portfolio is updated." };
}
export async function deletePortfolio(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = id.safeParse(form.get("id"));
  if (!p.success) return MISSING;
  const [row] = await sql`delete from portfolio where id = ${p.data} returning file_id`;
  if (row?.file_id) await sql`delete from files where id = ${row.file_id}`;
  revalidatePath("/", "layout");
  return { ok: "Deleted." };
}

// ---------- AI ----------
export async function runAi(tool: string, notes: string, orderId?: string): Promise<{ id: number; text: string } | { error: string }> {
  await requireAdmin();
  const t = AI_TOOLS.find((x) => x.id === tool);
  if (!t || typeof notes !== "string") return { error: "Choose a tool." };
  const input = notes.trim();
  if (!input) return { error: "Add a few notes first." };
  if (input.length > 20000) return { error: "Those notes are too long. Keep them under 20,000 characters." };
  const order = orderId ? uuid.safeParse(orderId) : null;
  const r = await generate(buildPrompt(t, input));
  if ("error" in r) return r;
  const [d] = await sql<{ id: number }[]>`insert into ai_drafts (tool, input, output, order_id) values (${t.name}, ${input}, ${r.text}, ${order?.success ? order.data : null}) returning id`;
  return { id: d.id, text: r.text };
}
export async function saveDraft(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, error } = parse(z.object({ id, output: text(50000, "The draft"), approve: check }), form);
  if (!data) return { error };
  await sql`update ai_drafts set output = ${data.output}, status = ${data.approve ? "approved" : "draft"} where id = ${data.id}`;
  revalidatePath("/admin/ai");
  return { ok: data.approve ? "Approved. Copy it wherever you need it." : "Saved." };
}
export async function deleteDraft(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = id.safeParse(form.get("id"));
  if (!p.success) return MISSING;
  await sql`delete from ai_drafts where id = ${p.data}`;
  revalidatePath("/admin/ai");
  return { ok: "Deleted." };
}

// ---------- Launch plan and setup ----------
export async function toggleTask(task: string, done: boolean) {
  await requireAdmin();
  if (typeof task !== "string" || !/^d\d{1,2}-\d{1,2}$/.test(task)) return;
  if (done) await sql`insert into launch_done (task) values (${task}) on conflict do nothing`;
  else await sql`delete from launch_done where task = ${task}`;
}
export async function testService(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  switch (form.get("service")) {
    case "stripe":
      try {
        await stripe().checkout.sessions.list({ limit: 1 });
        return { ok: "Stripe accepted your secret key. Now place a test order to check the webhook." };
      } catch (e) { return { error: `Stripe rejected the request: ${e instanceof Error ? e.message : "unknown error"}` }; }
    case "email": {
      if (!emailReady()) return { error: "Add RESEND_API_KEY and EMAIL_FROM first." };
      const s = await sendEmail(admin.email, "Test email from your website", "Email is working.\n\nBrightframe Digital");
      return s === "sent" ? { ok: `Sent to ${admin.email}. Check that it arrived.` } : { error: "Resend rejected the email. The reason is in Emails." };
    }
    case "ai": {
      const r = await generate("Reply with exactly: AI is working.");
      return "error" in r ? r : { ok: r.text.slice(0, 200) };
    }
  }
  return { error: "Unknown service." };
}
