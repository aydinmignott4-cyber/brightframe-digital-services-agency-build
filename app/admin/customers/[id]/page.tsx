import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteCustomer, makeResetLink, toggleCustomer } from "@/app/actions/admin";
import { List } from "@/components/admin-ui";
import { ActionForm } from "@/components/client";
import { Back, Field, StatusTag } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { uuid } from "@/lib/form";
import type { Order, User } from "@/lib/types";
import { date, money } from "@/lib/util";

export const metadata = { title: "Customer" };
export default async function Customer({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const [u] = await sql<(User & { referrer: string | null })[]>`select u.*, r.name as referrer from users u left join users r on r.id = u.referred_by where u.id = ${id} and u.role = 'customer'`;
  if (!u) notFound();
  const [orders, referred] = await Promise.all([sql<Order[]>`select * from orders where user_id = ${id} order by created_at desc`, sql<{ id: string; name: string }[]>`select id, name from users where referred_by = ${id}`]);
  return <><Back href="/admin/customers">customers</Back><h1 className="mt-4 text-3xl sm:text-4xl">{u.name}</h1>{u.disabled && <p className="tag mt-2 bg-alert-bg text-alert">Blocked</p>}
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]"><section><h2 className="mb-3 text-xl">Orders</h2>{orders.length ? <List>{orders.map((o) => <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-mist"><span><span className="block font-semibold">{o.service_name}</span><span className="hint">{o.number}, {date(o.created_at)}</span></span><span className="flex items-center gap-3"><StatusTag status={o.status} />{money(o.total_cents)}</span></Link></li>)}</List> : <p className="text-muted">No orders yet.</p>}</section>
      <div className="space-y-6"><section className="panel space-y-1"><h2 className="mb-2 text-xl">Contact</h2><p><a className="link [overflow-wrap:anywhere]" href={`mailto:${u.email}`}>{u.email}</a></p>{u.phone && <p><a className="link" href={`tel:${u.phone.replace(/[^\d+]/g, "")}`}>{u.phone}</a></p>}{u.business_name && <p>{u.business_name}</p>}<p className="hint">Joined {date(u.created_at)}. Found you through: {u.referrer ? `a referral from ${u.referrer}` : u.source}.</p>{referred.length > 0 && <p className="hint">Referred {referred.map((r) => r.name).join(", ")}.</p>}</section>
        <section className="panel space-y-5"><h2 className="text-xl">Account</h2><ActionForm action={makeResetLink} submit="Create a password reset link" button="btn btn-line btn-sm" className="space-y-3" hidden={{ id }} /><ActionForm action={toggleCustomer} submit={u.disabled ? "Restore account" : "Block account"} button="btn btn-line btn-sm" className="space-y-3" hidden={{ id }} confirm={u.disabled ? undefined : "Block this customer? They'll be signed out and won't be able to sign in."} /><details><summary className="link">Delete customer data</summary><div className="mt-3"><p className="mb-3 text-muted">Removes their personal details, files and messages. Records of payments are kept without their name, for your taxes.</p><ActionForm action={deleteCustomer} submit="Delete permanently" button="btn btn-danger btn-sm" hidden={{ id }}><Field label="Type their email to confirm" name="confirm" autoComplete="off" required /></ActionForm></div></details></section></div></div></>;
}
