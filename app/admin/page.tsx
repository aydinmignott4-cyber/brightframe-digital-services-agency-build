import Link from "next/link";
import { Head, List, RevenueChart, Stat, Stats } from "@/components/admin-ui";
import { Notice, StatusTag } from "@/components/ui";
import { aiReady } from "@/lib/ai";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { emailReady } from "@/lib/email";
import { paymentMode, paymentsReady } from "@/lib/stripe";
import type { Lead, Order } from "@/lib/types";
import { date, money } from "@/lib/util";

export default async function Overview() {
  await requireAdmin();
  const [months, [s], attention, due, unread] = await Promise.all([
    sql<{ m: Date; cents: number }[]>`select m, coalesce(sum(case when p.kind = 'charge' then amount_cents else -amount_cents end), 0)::int as cents
      from generate_series(date_trunc('month', now()) - interval '11 months', date_trunc('month', now()), interval '1 month') m
      left join payments p on date_trunc('month', p.created_at) = m group by m order by m`,
    sql<{ total: number; pending: number; pending_n: number; done: number; open: number }[]>`select
      (select coalesce(sum(case when kind = 'charge' then amount_cents else -amount_cents end), 0)::int from payments) as total,
      coalesce(sum(total_cents) filter (where status = 'awaiting_payment'), 0)::int as pending, count(*) filter (where status = 'awaiting_payment')::int as pending_n,
      count(*) filter (where status = 'completed')::int as done, count(*) filter (where status in ('new','accepted','in_progress','in_review'))::int as open from orders`,
    sql<Order[]>`select * from orders where status in ('new','accepted','in_progress') order by status = 'new' desc, due_at nulls last limit 8`,
    sql<Lead[]>`select * from leads where follow_up <= current_date and not opted_out and status not in ('won','lost') order by follow_up limit 8`,
    sql<{ order_id: string; number: string; name: string; body: string }[]>`select distinct on (m.order_id) m.order_id, o.number, u.name, m.body from messages m join orders o on o.id = m.order_id join users u on u.id = o.user_id where not m.from_admin and m.read_at is null order by m.order_id, m.id desc`,
  ]);
  const data = months.map((r) => ({ month: new Date(r.m).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }), label: new Date(r.m).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }), cents: r.cents }));
  const now = data[data.length - 1].cents;
  const goal = now < 50000 ? 50000 : 100000;
  const missing = [!paymentsReady() && "payments", !emailReady() && "email", !aiReady() && "AI writing"].filter(Boolean);
  return <><Head title="Overview" />
    <div className="mb-5 space-y-3">{missing.length > 0 && <Notice>Not connected yet: {missing.join(", ")}. <Link className="link" href="/admin/setup">Open Setup</Link></Notice>}{paymentsReady() && paymentMode() === "test" && <Notice>Stripe is in test mode, so the payments shown here aren&rsquo;t real money.</Notice>}</div>
    <Stats><Stat label="This month" value={money(now)} note={now >= 100000 ? "Past your $1,000 goal" : `${Math.max(0, Math.round((now / goal) * 100))}% of your ${money(goal)} goal`} /><Stat label="All time" value={money(s.total)} note="After refunds" /><Stat label="Waiting for payment" value={money(s.pending)} note={`${s.pending_n} ${s.pending_n === 1 ? "order" : "orders"}`} href="/admin/orders?show=awaiting_payment" /><Stat label="Completed orders" value={s.done} note={`${s.open} open now`} href="/admin/orders?show=completed" /></Stats>
    <div className="mt-8 grid items-start gap-8 lg:grid-cols-2">
      <section><h2 className="mb-3 text-xl">Orders to work on</h2>{attention.length ? <List>{attention.map((o) => <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-mist"><span className="min-w-0"><span className="block truncate font-semibold">{o.brief.business_name}</span><span className="hint block truncate">{o.service_name}{o.due_at ? `, due ${date(o.due_at)}` : ""}</span></span><StatusTag status={o.status} /></Link></li>)}</List> : <p className="text-muted">Nothing waiting. A good time to contact a few leads.</p>}</section>
      <section><h2 className="mb-3 text-xl">Follow-ups due</h2>{due.length ? <List>{due.map((l) => <li key={l.id}><Link href={`/admin/leads/${l.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-mist"><span className="min-w-0"><span className="block truncate font-semibold">{l.business}</span><span className="hint block truncate">{[l.contact_name, l.city].filter(Boolean).join(", ") || "No contact name"}</span></span><span className="hint shrink-0">{date(l.follow_up)}</span></Link></li>)}</List> : <p className="text-muted">None due today. <Link href="/admin/finder" className="link">Find businesses</Link></p>}</section>
      {unread.length > 0 && <section><h2 className="mb-3 text-xl">Unread messages</h2><List>{unread.map((m) => <li key={m.order_id}><Link href={`/admin/orders/${m.order_id}#messages`} className="block px-4 py-3 hover:bg-mist"><span className="font-semibold">{m.name}</span> <span className="hint">{m.number}</span><span className="block truncate text-muted">{m.body}</span></Link></li>)}</List></section>}
      <section className="panel lg:col-span-2"><h2 className="mb-6 text-xl">Revenue by month</h2><RevenueChart data={data} /><p className="hint mt-2">After refunds. Refunds count in the month they were made.</p></section></div></>;
}
