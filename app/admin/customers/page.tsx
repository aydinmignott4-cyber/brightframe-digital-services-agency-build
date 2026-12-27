import Link from "next/link";
import { Head, List, Search } from "@/components/admin-ui";
import { Empty } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import type { User } from "@/lib/types";
import { date, money } from "@/lib/util";

export const metadata = { title: "Customers" };
export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin();
  const { q = "" } = await searchParams, like = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
  const rows = await sql<(User & { orders: number; spent: number })[]>`select u.id, u.name, u.email, u.business_name, u.disabled, u.created_at, count(o.id) filter (where o.paid_at is not null)::int as orders, coalesce(sum(o.total_cents - o.refunded_cents) filter (where o.paid_at is not null), 0)::int as spent
    from users u left join orders o on o.user_id = u.id where u.role = 'customer' and (${q} = '' or u.name ilike ${like} or u.email ilike ${like} or u.business_name ilike ${like}) group by u.id order by u.created_at desc limit 300`;
  return <><Head title="Customers" /><Search placeholder="Name, email or business" q={q} />{rows.length ? <List>{rows.map((u) => <li key={u.id}><Link href={`/admin/customers/${u.id}`} className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-mist"><span className="min-w-0"><span className="block truncate font-semibold">{u.name}{u.business_name && `, ${u.business_name}`}</span><span className="hint block truncate">{u.email}, joined {date(u.created_at)}</span></span><span className="shrink-0 text-right"><span className="block font-semibold">{money(u.spent)}</span><span className="hint">{u.disabled ? "Blocked" : `${u.orders} paid`}</span></span></Link></li>)}</List> : <Empty title={q ? "No customers match" : "No customers yet"}>{!q && "People appear here when they create an account."}</Empty>}</>;
}
