import Link from "next/link";
import { Filters, Head, List, Search } from "@/components/admin-ui";
import { Empty, PayTag, StatusTag } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { ORDER_STATUS, type Order, type OrderStatus } from "@/lib/types";
import { date, money } from "@/lib/util";

export const metadata = { title: "Orders" };
export default async function Orders({ searchParams }: { searchParams: Promise<{ show?: string; q?: string }> }) {
  await requireAdmin();
  const { show = "", q = "" } = await searchParams;
  const like = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
  const [rows, counts] = await Promise.all([
    sql<(Order & { name: string; email: string })[]>`select o.*, u.name, u.email from orders o join users u on u.id = o.user_id
      where (${show} = '' or o.status = ${show}) and (${q} = '' or o.number ilike ${like} or u.name ilike ${like} or u.email ilike ${like} or o.brief->>'business_name' ilike ${like}) order by o.created_at desc limit 200`,
    sql<{ status: OrderStatus; n: number }[]>`select status, count(*)::int as n from orders group by status`,
  ]);
  const n = Object.fromEntries(counts.map((c) => [c.status, c.n]));
  return <><Head title="Orders" /><Filters base="/admin/orders" current={show} items={[["", "All"], ...(Object.keys(ORDER_STATUS) as OrderStatus[]).filter((s) => n[s]).map((s) => [s, s === "in_review" ? "With customer" : ORDER_STATUS[s], n[s]] as [string, string, number])]} /><Search placeholder="Number, name, email or business" q={q} show={show} />
    {rows.length ? <List>{rows.map((o) => <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="grid gap-x-5 gap-y-1.5 px-4 py-3 hover:bg-mist sm:grid-cols-[1fr_auto_6rem] sm:items-center"><span className="min-w-0"><span className="block truncate font-semibold">{o.brief.business_name}, {o.service_name}</span><span className="hint">{o.number}, {o.name}, {date(o.created_at)}</span></span><span className="flex flex-wrap gap-2"><StatusTag status={o.status} />{o.status !== "awaiting_payment" && <PayTag status={o.payment_status} />}</span><span className="font-semibold sm:text-right">{money(o.total_cents)}</span></Link></li>)}</List> : <Empty title={show || q ? "No orders match" : "No orders yet"}>{!show && !q && "Orders appear here as soon as a customer places one."}</Empty>}</>;
}
