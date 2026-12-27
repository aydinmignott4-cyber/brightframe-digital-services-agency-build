import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { CopyButton } from "@/components/client";
import { Empty, PayTag, StatusTag } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import type { Order } from "@/lib/types";
import { date, money, siteUrl } from "@/lib/util";

export const metadata = { title: "My orders" };
export default async function Account() {
  const user = await requireUser();
  const orders = await sql<(Order & { unread: number })[]>`select o.*, (select count(*)::int from messages m where m.order_id = o.id and m.from_admin and m.read_at is null) as unread from orders o where user_id = ${user.id} order by created_at desc`;
  const link = `${siteUrl()}/?ref=${user.referral_code}`;
  return <div className="wrap pt-14"><div className="flex flex-wrap items-end justify-between gap-4"><h1 className="text-4xl sm:text-5xl">Hello, {user.name.split(" ")[0]}</h1><div className="flex items-center gap-5"><Link href="/account/settings" className="link">Settings</Link><form action={logout}><button className="link">Sign out</button></form></div></div>
    <h2 className="mt-10 mb-4 text-2xl">Your orders</h2>
    {orders.length ? <ul className="border-t-2 border-ink">{orders.map((o) => <li key={o.id} className="border-b border-line"><Link href={o.status === "awaiting_payment" && o.payment_status !== "pending" ? `/checkout/${o.id}` : `/account/orders/${o.id}`} className="grid gap-x-6 gap-y-2 py-4 hover:bg-mist sm:grid-cols-[1fr_auto_6rem] sm:items-center sm:px-3"><span><span className="block font-display text-xl font-bold">{o.service_name}, {o.package_name}</span><span className="hint">{o.number}, {date(o.created_at)}{o.due_at && o.status !== "completed" ? `, expected by ${date(o.due_at)}` : ""}</span></span><span className="flex flex-wrap gap-2">{o.unread > 0 && <span className="tag bg-leaf text-white">{o.unread} new</span>}<StatusTag status={o.status} />{o.payment_status !== "paid" && o.status !== "awaiting_payment" && <PayTag status={o.payment_status} />}</span><span className="font-semibold sm:text-right">{money(o.total_cents)}</span></Link></li>)}</ul>
      : <Empty title="No orders yet">Choose a service and your order will show up here, with its progress, files and messages. <Link href="/services" className="link">See services</Link></Empty>}
    {user.role === "customer" && <section className="mt-16 max-w-2xl"><h2 className="text-2xl">Know another business owner?</h2><p className="mt-1 text-muted">Share your link. We&rsquo;ll see that they came from you, and we&rsquo;ll thank you when they order.</p><div className="mt-4 flex flex-wrap items-center gap-3"><code className="rounded-lg bg-mist px-3 py-2 text-[.9375rem] [overflow-wrap:anywhere]">{link}</code><CopyButton text={link} label="Copy link" /></div></section>}</div>;
}
