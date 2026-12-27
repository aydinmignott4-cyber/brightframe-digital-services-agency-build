import "server-only";
import type Stripe from "stripe";
import { randomInt } from "node:crypto";
import { sql } from "./db";
import { sendEmail } from "./email";
import { ownerEmail } from "./content";
import { money, siteUrl } from "./util";
import type { Order } from "./types";

export function orderNumber() {
  const abc = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return "BF-" + Array.from({ length: 8 }, () => abc[randomInt(abc.length)]).join("");
}

export async function logEvent(orderId: string, message: string, internal = false) {
  await sql`insert into order_events (order_id, message, internal) values (${orderId}, ${message}, ${internal})`;
}

export async function customerOf(order: Pick<Order, "user_id">) {
  const [u] = await sql<{ email: string; name: string }[]>`select email, name from users where id = ${order.user_id}`;
  return u;
}
/** Emails the customer about their order, with a link to it. */
export async function notifyCustomer(order: Pick<Order, "id" | "user_id" | "number">, subject: string, body: string) {
  const u = await customerOf(order);
  return sendEmail(u.email, `${subject} (${order.number})`,
    `Hi ${u.name},\n\n${body}\n\nView your order: ${siteUrl()}/account/orders/${order.id}\n\nBrightframe Digital`);
}

type Discount = { code: string; kind: "percent" | "fixed"; amount: number };
export async function findDiscount(code: string): Promise<Discount | null> {
  const [d] = await sql<Discount[]>`
    select code, kind, amount from discount_codes d
    where code = ${code.trim().toUpperCase()} and active and (expires_at is null or expires_at > now())
      and (max_uses is null or max_uses > (select count(*) from orders o where o.discount_code = d.code and o.paid_at is not null))`;
  return d ?? null;
}
/** Card payments have a 50 cent minimum, so a discount never takes the total below $1. */
export function discountFor(subtotal: number, d: Discount) {
  const off = d.kind === "percent" ? Math.round((subtotal * d.amount) / 100) : d.amount;
  return Math.max(0, Math.min(off, subtotal - 100));
}

/**
 * Marks an order paid. Safe to call more than once: the webhook and the customer's
 * return page can both arrive, and only the first one has any effect.
 */
export async function markPaid(orderId: string, p: { amount: number; method: string; reference: string | null; paymentIntent?: string | null }) {
  const order = await sql.begin(async (tx) => {
    const [o] = await tx<Order[]>`select * from orders where id = ${orderId} for update`;
    if (!o || o.paid_at) return null;
    if (o.total_cents !== p.amount) throw new Error(`Amount mismatch on ${o.number}: expected ${o.total_cents}, got ${p.amount}`);
    await tx`update orders set status = 'new', payment_status = 'paid', paid_at = now(), stripe_payment_intent = ${p.paymentIntent ?? null} where id = ${o.id}`;
    await tx`insert into payments (order_id, kind, method, amount_cents, reference) values (${o.id}, 'charge', ${p.method}, ${p.amount}, ${p.reference})`;
    await tx`insert into order_events (order_id, message) values (${o.id}, 'Payment received. We are reviewing your order.')`;
    // If this customer was a lead, record the conversion.
    await tx`update leads l set status = 'won', won_at = coalesce(won_at, now()), user_id = ${o.user_id}, value_cents = value_cents + ${o.total_cents}, follow_up = null
      from users u where u.id = ${o.user_id} and lower(l.email) = u.email`;
    return o;
  });
  if (!order) return false;
  await notifyCustomer(order, "Order confirmed",
    `Thank you. We received your payment of ${money(order.total_cents)} for ${order.service_name}, ${order.package_name}.\n\nWe'll review your order next and let you know when work starts.`);
  await sendEmail(await ownerEmail(), `New paid order ${order.number}: ${money(order.total_cents)}`,
    `${order.brief.business_name} ordered ${order.service_name}, ${order.package_name}.\n\n${siteUrl()}/admin/orders/${order.id}`);
  return true;
}

/** Applies a Stripe Checkout Session to its order, using only data that came from Stripe. */
export async function syncSession(s: Stripe.Checkout.Session) {
  const orderId = s.metadata?.order_id;
  if (!orderId) return;
  if (s.payment_status === "paid") {
    const pi = typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id ?? null;
    if (s.currency !== "usd") throw new Error("Unexpected currency");
    await markPaid(orderId, { amount: s.amount_total ?? 0, method: "stripe", reference: pi ?? s.id, paymentIntent: pi });
  } else if (s.status === "complete") {
    await sql`update orders set payment_status = 'pending' where id = ${orderId} and paid_at is null`;
  }
}

/** Records (or removes) a refund and recalculates the order's refund totals. */
export async function recordRefund(orderId: string, r: { amount: number; reference: string | null; method: string; failed?: boolean }) {
  return sql.begin(async (tx) => {
    const [o] = await tx<Order[]>`select * from orders where id = ${orderId} for update`;
    if (!o || !o.paid_at) return;
    if (r.failed) {
      const gone = await tx`delete from payments where reference = ${r.reference} and kind = 'refund' returning id`;
      if (gone.length) await tx`insert into order_events (order_id, message) values (${o.id}, ${`The ${money(r.amount)} refund didn't go through. We're sorting it out.`})`;
      if (gone.length) await tx`insert into order_events (order_id, message, internal) values (${o.id}, 'A refund failed at Stripe. Check your Stripe dashboard.', true)`;
    } else {
      const added = await tx`insert into payments (order_id, kind, method, amount_cents, reference)
        values (${o.id}, 'refund', ${r.method}, ${r.amount}, ${r.reference}) on conflict (reference) do nothing returning id`;
      if (added.length) await tx`insert into order_events (order_id, message) values (${o.id}, ${`Refund of ${money(r.amount)} issued.`})`;
    }
    const [{ total }] = await tx<{ total: number }[]>`select coalesce(sum(amount_cents), 0)::int as total from payments where order_id = ${o.id} and kind = 'refund'`;
    const status = total === 0 ? "paid" : total >= o.total_cents ? "refunded" : "partially_refunded";
    await tx`update orders set refunded_cents = ${total}, payment_status = ${status} where id = ${o.id}`;
  });
}
