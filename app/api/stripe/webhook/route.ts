import type Stripe from "stripe";
import { sql } from "@/lib/db";
import { paymentsReady, stripe } from "@/lib/stripe";
import { logEvent, recordRefund, syncSession } from "@/lib/orders";

export async function POST(req: Request) {
  if (!paymentsReady()) return new Response("Payments are not configured", { status: 503 });
  let event: Stripe.Event;
  try {
    event = await stripe().webhooks.constructEventAsync(await req.text(), req.headers.get("stripe-signature") ?? "", process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }
  if ((await sql`select 1 from stripe_events where id = ${event.id}`).length) return Response.json({ received: true, duplicate: true });

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await syncSession(event.data.object);
      break;
    case "checkout.session.async_payment_failed": {
      const id = event.data.object.metadata?.order_id;
      if (id) {
        await sql`update orders set payment_status = 'failed', stripe_session_id = null where id = ${id} and paid_at is null`;
        await logEvent(id, "Payment failed. You can try again from this page.");
      }
      break;
    }
    case "refund.created":
    case "refund.updated":
    case "refund.failed": {
      const r = event.data.object;
      const pi = typeof r.payment_intent === "string" ? r.payment_intent : r.payment_intent?.id;
      const [order] = pi ? await sql`select id from orders where stripe_payment_intent = ${pi}` : [];
      if (order) await recordRefund(order.id, { amount: r.amount, reference: r.id, method: "stripe", failed: r.status === "failed" || r.status === "canceled" });
      break;
    }
  }
  // Recorded only after success, so Stripe retries anything that failed above.
  await sql`insert into stripe_events (id) values (${event.id}) on conflict do nothing`;
  return Response.json({ received: true });
}
