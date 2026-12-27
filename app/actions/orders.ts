"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sql } from "@/lib/db";
import { allow, clientIp, currentUser, requireUser, TOO_MANY } from "@/lib/auth";
import { discountFor, findDiscount, logEvent, orderNumber } from "@/lib/orders";
import { paymentsReady, stripe } from "@/lib/stripe";
import { sendEmail } from "@/lib/email";
import { ownerEmail } from "@/lib/content";
import { email, int, optional, parse, text, uuid } from "@/lib/form";
import { money, siteUrl } from "@/lib/util";
import { ORDER_STATUS, type ActionState, type Order, type Package } from "@/lib/types";

async function myOrder(id: unknown): Promise<{ order: Order; user: { id: string; email: string; name: string } } | null> {
  const user = await requireUser();
  const parsed = uuid.safeParse(id);
  if (!parsed.success) return null;
  const [order] = await sql<Order[]>`select * from orders where id = ${parsed.data} and user_id = ${user.id}`;
  return order ? { order, user } : null;
}
const NOT_FOUND = { error: "That order could not be found." };

export async function checkCode(code: string, packageId: number): Promise<{ off: number } | { error: string }> {
  if (!(await allow(`code:${await clientIp()}`, 30, 15))) return { error: TOO_MANY };
  if (typeof code !== "string" || !Number.isInteger(packageId)) return { error: "That code isn't valid." };
  const d = await findDiscount(code.slice(0, 40));
  const [p] = await sql<Package[]>`select price_cents from packages where id = ${packageId} and active`;
  return d && p ? { off: discountFor(p.price_cents, d) } : { error: "That code isn't valid or has expired." };
}

/** Saves the order as "awaiting payment". It becomes a live order only when payment is confirmed. */
export async function createOrder(_: ActionState & { id?: string }, form: FormData): Promise<ActionState & { id?: string }> {
  const user = await currentUser();
  if (!user) return { error: "Your session has ended. Please sign in again." };
  const { data, error } = parse(z.object({
    package_id: int(1, 2 ** 31 - 1, "Package"), business_name: text(150, "Business name"), industry: optional(100),
    about: text(3000, "A description of your business"), needs: text(5000, "What you need"),
    audience: optional(1000), style: optional(2000), links: optional(1000), deadline: optional(100), code: optional(40),
  }), form);
  if (!data) return { error };
  if (!(await allow(`order:${user.id}`, 15, 60))) return { error: TOO_MANY };
  const [pkg] = await sql<(Package & { service: string })[]>`
    select p.*, s.name as service from packages p join services s on s.id = p.service_id where p.id = ${data.package_id} and p.active and s.active`;
  if (!pkg) return { error: "That package is no longer available. Please choose another." };
  const { package_id, code, ...brief } = data;
  const d = code ? await findDiscount(code) : null;
  if (code && !d) return { error: "That discount code isn't valid or has expired. Remove it to continue." };
  const off = d ? discountFor(pkg.price_cents, d) : 0;
  const [o] = await sql<{ id: string }[]>`
    insert into orders (number, user_id, package_id, service_name, package_name, delivery_days, revisions, subtotal_cents, discount_cents, total_cents, discount_code, brief)
    values (${orderNumber()}, ${user.id}, ${package_id}, ${pkg.service}, ${pkg.name}, ${pkg.delivery_days}, ${pkg.revisions},
      ${pkg.price_cents}, ${off}, ${pkg.price_cents - off}, ${d?.code ?? null}, ${sql.json(brief)}) returning id`;
  await logEvent(o.id, "Order created. Waiting for payment.");
  if (!user.business_name) await sql`update users set business_name = ${brief.business_name} where id = ${user.id}`;
  return { ok: "Saved", id: o.id };
}

/** Sends the customer to Stripe's hosted payment page. Card details never touch this website. */
export async function pay(_: ActionState, form: FormData): Promise<ActionState> {
  const found = await myOrder(form.get("id"));
  if (!found) return NOT_FOUND;
  const { order, user } = found;
  if (order.status !== "awaiting_payment" || order.paid_at) return { error: "This order isn't waiting for payment." };
  if (order.payment_status === "pending") return { error: "Your last payment is still processing. We'll email you when it clears." };
  if (!paymentsReady()) return { error: "Online payment isn't switched on yet. Your order is saved, and we'll contact you about payment." };

  if (order.discount_code && !(await findDiscount(order.discount_code))) {
    await sql`update orders set discount_cents = 0, discount_code = null, total_cents = subtotal_cents where id = ${order.id}`;
    revalidatePath(`/checkout/${order.id}`);
    return { error: "Your discount code has expired, so the total has been updated. Check it and pay again if you're happy to continue." };
  }

  let url: string | null = null;
  try {
    if (order.stripe_session_id) {
      const old = await stripe().checkout.sessions.retrieve(order.stripe_session_id);
      if (old.status === "open" && old.amount_total === order.total_cents) url = old.url;
      else if (old.status === "open") await stripe().checkout.sessions.expire(old.id);
      else if (old.status === "complete") return { error: "We've already received a payment for this order. Refresh the page in a moment." };
    }
    if (!url) {
      const s = await stripe().checkout.sessions.create({
        mode: "payment",
        customer_email: user.email,
        client_reference_id: order.number,
        metadata: { order_id: order.id },
        payment_intent_data: { metadata: { order_id: order.id }, description: `${order.number}: ${order.service_name}, ${order.package_name}` },
        line_items: [{
          quantity: 1,
          price_data: { currency: "usd", unit_amount: order.total_cents, product_data: { name: `${order.service_name}: ${order.package_name}`, description: `Order ${order.number}` } },
        }],
        success_url: `${siteUrl()}/account/orders/${order.id}?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${siteUrl()}/checkout/${order.id}?cancelled=1`,
      });
      await sql`update orders set stripe_session_id = ${s.id} where id = ${order.id}`;
      url = s.url;
    }
  } catch (e) {
    console.error("Stripe checkout error:", e instanceof Error ? e.message : e);
    return { error: "We couldn't open the payment page. Nothing was charged. Please try again in a minute." };
  }
  redirect(url!);
}

export async function cancelOrder(_: ActionState, form: FormData): Promise<ActionState> {
  const found = await myOrder(form.get("id"));
  if (!found) return NOT_FOUND;
  const { order } = found;
  if (order.status !== "awaiting_payment" || order.payment_status === "pending") return { error: "Paid orders can't be cancelled here. Send us a message and we'll sort it out." };
  if (order.stripe_session_id && paymentsReady()) {
    try { await stripe().checkout.sessions.expire(order.stripe_session_id); } catch { /* already expired or paid; the webhook settles it */ }
  }
  await sql`update orders set status = 'cancelled' where id = ${order.id} and paid_at is null`;
  await logEvent(order.id, "Order cancelled before payment.");
  redirect("/account");
}

export async function sendMessage(_: ActionState, form: FormData): Promise<ActionState> {
  const found = await myOrder(form.get("id"));
  if (!found) return NOT_FOUND;
  const { data, error } = parse(z.object({ body: text(5000, "Your message") }), form);
  if (!data) return { error };
  if (!(await allow(`msg:${found.user.id}`, 30, 60))) return { error: TOO_MANY };
  await sql`insert into messages (order_id, from_admin, body) values (${found.order.id}, false, ${data.body})`;
  await sendEmail(await ownerEmail(), `Message about ${found.order.number}`, `${found.user.name} wrote:\n\n${data.body}\n\nReply: ${siteUrl()}/admin/orders/${found.order.id}`);
  revalidatePath(`/account/orders/${found.order.id}`);
  return { ok: "Message sent." };
}

export async function reviewDelivery(_: ActionState, form: FormData): Promise<ActionState> {
  const found = await myOrder(form.get("id"));
  if (!found) return NOT_FOUND;
  const { order, user } = found;
  if (order.status !== "in_review") return { error: "This order isn't waiting for your review." };
  if (form.get("decision") === "approve") {
    await sql`update orders set status = 'completed', completed_at = now() where id = ${order.id}`;
    await logEvent(order.id, "You approved the finished work. Order complete.");
    await sendEmail(await ownerEmail(), `${order.number} approved`, `${user.name} approved ${order.service_name} (${money(order.total_cents)}).\n\n${siteUrl()}/admin/orders/${order.id}`);
  } else {
    const { data, error } = parse(z.object({ body: text(5000, "A note about what to change") }), form);
    if (!data) return { error };
    await sql`insert into messages (order_id, from_admin, body) values (${order.id}, false, ${data.body})`;
    await sql`update orders set status = 'in_progress' where id = ${order.id}`;
    await logEvent(order.id, "Changes requested.");
    await sendEmail(await ownerEmail(), `Changes requested on ${order.number}`, `${user.name} wrote:\n\n${data.body}\n\n${siteUrl()}/admin/orders/${order.id}`);
  }
  revalidatePath(`/account/orders/${order.id}`);
  return { ok: "Thank you. We've been notified." };
}

type Tracked = ActionState & { found?: { number: string; service: string; status: string; due: Date | null } };
export async function trackOrder(_: Tracked, form: FormData): Promise<Tracked> {
  const { data, error } = parse(z.object({ number: text(20, "Order number"), email }), form);
  if (!data) return { error };
  if (!(await allow(`track:${await clientIp()}`, 15, 15))) return { error: TOO_MANY };
  const [o] = await sql<(Order & { email: string })[]>`
    select o.* from orders o join users u on u.id = o.user_id where o.number = ${data.number.toUpperCase()} and u.email = ${data.email}`;
  if (!o) return { error: "We couldn't find an order with that number and email. Check both and try again." };
  return { found: { number: o.number, service: `${o.service_name}, ${o.package_name}`, status: ORDER_STATUS[o.status], due: o.due_at } };
}

/** Contact form. Every inquiry becomes a warm lead in the admin dashboard. */
export async function contact(_: ActionState, form: FormData): Promise<ActionState> {
  if (form.get("company_url")) return { ok: "Thanks. Your message is on its way." }; // hidden field only bots fill in
  const { data, error } = parse(z.object({ name: text(100, "Your name"), email, business: optional(150), body: text(5000, "Your message") }), form);
  if (!data) return { error };
  if (!(await allow(`contact:${await clientIp()}`, 5, 60))) return { error: TOO_MANY };
  const [existing] = await sql<{ id: number }[]>`select id from leads where lower(email) = ${data.email} limit 1`;
  const id = existing?.id ?? (await sql<{ id: number }[]>`
    insert into leads (business, contact_name, email, source, status, warm, follow_up)
    values (${data.business || data.name}, ${data.name}, ${data.email}, 'contact form', 'replied', true, current_date) returning id`)[0].id;
  if (existing) await sql`update leads set warm = true, follow_up = current_date, status = case when status in ('won','quoted') then status else 'replied' end where id = ${id}`;
  await sql`insert into lead_activities (lead_id, kind, body) values (${id}, 'Contact form', ${data.body})`;
  await sendEmail(await ownerEmail(), `New inquiry from ${data.name}`, `${data.name} (${data.email})\n\n${data.body}\n\n${siteUrl()}/admin/leads/${id}`);
  return { ok: "Thanks. We've got your message and will reply by email." };
}
