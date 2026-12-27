import Link from "next/link";
import { notFound } from "next/navigation";
import { reviewDelivery, sendMessage } from "@/app/actions/orders";
import { ActionForm, Uploader } from "@/components/client";
import { BriefList, FileList, Progress, Thread, Timeline } from "@/components/order-parts";
import { Area, Back, Notice, PayTag, StatusTag } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { uuid } from "@/lib/form";
import { syncSession } from "@/lib/orders";
import { paymentsReady, stripe } from "@/lib/stripe";
import type { FileRow, Message, Order } from "@/lib/types";
import { date, money } from "@/lib/util";

export const metadata = { title: "Your order", robots: { index: false } };
export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ session_id?: string }> }) {
  const { id } = await params, { session_id } = await searchParams;
  const user = await requireUser(`/account/orders/${id}`);
  if (!uuid.safeParse(id).success) notFound();
  const load = async () => (await sql<Order[]>`select * from orders where id = ${id} and user_id = ${user.id}`)[0];
  let o = await load();
  if (!o) notFound();
  // Back from Stripe before the webhook arrived? Ask Stripe directly. The address bar alone never marks an order paid.
  if (session_id && !o.paid_at && o.stripe_session_id === session_id && paymentsReady()) {
    try { await syncSession(await stripe().checkout.sessions.retrieve(session_id)); o = await load(); } catch (e) { console.error("Payment check failed:", e instanceof Error ? e.message : e); }
  }
  const [files, messages, events, payments] = await Promise.all([
    sql<FileRow[]>`select id, order_id, kind, name, mime, size, url, created_at from files where order_id = ${o.id} order by created_at`,
    sql<Message[]>`select * from messages where order_id = ${o.id} order by id`,
    sql<{ id: string; message: string; internal: boolean; created_at: Date }[]>`select * from order_events where order_id = ${o.id} and not internal order by id desc`,
    sql<{ id: string; kind: string; method: string; amount_cents: number; created_at: Date }[]>`select * from payments where order_id = ${o.id} order by id`,
    sql`update messages set read_at = now() where order_id = ${o.id} and from_admin and read_at is null`,
  ]);
  const done = files.filter((f) => f.kind === "deliverable"), sent = files.filter((f) => f.kind === "customer");
  const showDone = done.length > 0 && ["in_review", "completed"].includes(o.status);
  const closed = ["completed", "rejected", "cancelled"].includes(o.status);
  return <div className="wrap pt-8"><Back href="/account">my orders</Back>
    <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2"><h1 className="text-4xl sm:text-5xl">{o.service_name}</h1><StatusTag status={o.status} /></div><p className="mt-2 text-muted">{o.package_name}, order {o.number}, placed {date(o.created_at)}</p>
    <div className="mt-8 space-y-6">
      {session_id && o.paid_at && <Notice><strong>Thank you, your payment went through.</strong> Your order number is {o.number}. We&rsquo;ll review it and let you know when work starts.</Notice>}
      {!o.paid_at && o.status === "awaiting_payment" && (o.payment_status === "pending" || session_id ? <Notice>Your payment is processing. This page will update when it clears.</Notice> : <Notice>This order is waiting for payment. <Link href={`/checkout/${o.id}`} className="link">Review and pay</Link></Notice>)}
      <Progress status={o.status} due={o.due_at} /></div>
    <div className="mt-12 grid items-start gap-12 lg:grid-cols-[1.6fr_1fr]"><div className="space-y-12">
      {showDone && <section className="bg-white p-6 ring-2 ring-ink"><h2 className="text-2xl">Your finished work</h2><div className="mt-4"><FileList files={done} /></div>
        {o.status === "in_review" && <div className="mt-6 space-y-6"><ActionForm action={reviewDelivery} submit="Approve the work" hidden={{ id: o.id, decision: "approve" }} confirm="Approve this work and complete the order?" /><details><summary className="link">Request changes</summary><div className="mt-4"><ActionForm action={reviewDelivery} submit="Send change request" button="btn btn-line" hidden={{ id: o.id, decision: "changes" }}><Area label="What should we change?" name="body" required maxLength={5000} hint={`Your package includes ${o.revisions} rounds of changes.`} /></ActionForm></div></details></div>}</section>}
      <section><h2 className="mb-4 text-2xl">Messages</h2>{messages.length > 0 && <div className="mb-5"><Thread messages={messages} mine="customer" /></div>}<ActionForm action={sendMessage} submit="Send message" reset hidden={{ id: o.id }}><Area label="Write to us" name="body" required maxLength={5000} rows={3} /></ActionForm></section>
      <section><h2 className="mb-4 text-2xl">Your brief</h2><BriefList brief={o.brief} /></section></div>
      <div className="space-y-10"><section><h2 className="mb-4 text-2xl">Updates</h2><Timeline events={events} /></section>
        <section><h2 className="mb-4 text-2xl">Files you sent</h2>{sent.length ? <div className="mb-4"><FileList files={sent} /></div> : <p className="mb-3 text-muted">None yet.</p>}{!closed && <Uploader order={o.id} />}</section>
        <section><h2 className="mb-3 text-2xl">Payment</h2><p className="mb-3"><PayTag status={o.payment_status} /></p><dl className="space-y-1">{payments.map((p) => <div key={p.id} className="flex justify-between gap-4"><dt>{p.kind === "refund" ? "Refund" : "Payment"}, {date(p.created_at)}</dt><dd>{p.kind === "refund" ? "-" : ""}{money(p.amount_cents)}</dd></div>)}{!payments.length && <div className="flex justify-between"><dt>Total</dt><dd>{money(o.total_cents)}</dd></div>}</dl></section></div></div></div>;
}
