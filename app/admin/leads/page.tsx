import Link from "next/link";
import { Filters, Head, List, Search } from "@/components/admin-ui";
import { Empty } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { LEAD_STATUS, type Lead, type LeadStatus } from "@/lib/types";
import { date } from "@/lib/util";

export const metadata = { title: "Leads" };
export default async function Leads({ searchParams }: { searchParams: Promise<{ show?: string; q?: string }> }) {
  await requireAdmin();
  const { show = "", q = "" } = await searchParams, like = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
  const [rows, counts] = await Promise.all([
    sql<(Lead & { due: boolean })[]>`select *, (follow_up <= current_date and status not in ('won','lost')) as due from leads where (${show} = '' or status = ${show} or (${show} = 'due' and follow_up <= current_date and not opted_out and status not in ('won','lost'))) and (${q} = '' or business ilike ${like} or contact_name ilike ${like} or city ilike ${like} or industry ilike ${like} or email ilike ${like}) order by due desc nulls last, warm desc, id desc limit 300`,
    sql<{ status: LeadStatus; n: number }[]>`select status, count(*)::int as n from leads group by status`,
  ]);
  const n = Object.fromEntries(counts.map((c) => [c.status, c.n]));
  return <><Head title="Leads" action={<div className="flex gap-3"><Link href="/admin/finder" className="btn btn-line">Find businesses</Link><Link href="/admin/leads/new" className="btn">Add a lead</Link></div>}>Every business you might work with, and where each conversation stands.</Head>
    <Filters base="/admin/leads" current={show} items={[["", "All"], ["due", "Follow up now"], ...(Object.keys(LEAD_STATUS) as LeadStatus[]).map((s) => [s, LEAD_STATUS[s], n[s] ?? 0] as [string, string, number])]} /><Search placeholder="Business, city or industry" q={q} show={show} />
    {rows.length ? <List>{rows.map((l) => <li key={l.id}><Link href={`/admin/leads/${l.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-mist"><span className="min-w-0"><span className="block truncate font-semibold">{l.business}</span><span className="hint block truncate">{[l.industry, l.city, l.needs.join(", ")].filter(Boolean).join(" / ") || l.source}</span></span><span className="flex shrink-0 flex-col items-end gap-1"><span className={`tag ${l.status === "won" ? "bg-[#cfe8dc]" : l.status === "replied" || l.status === "quoted" ? "bg-sun" : ""}`}>{l.opted_out ? "Do not contact" : LEAD_STATUS[l.status]}</span>{l.follow_up && <span className={`text-[.8125rem] ${l.due ? "font-bold text-alert" : "text-muted"}`}>{l.due ? "Due " : ""}{date(l.follow_up)}</span>}</span></Link></li>)}</List> : <Empty title={show || q ? "No leads match" : "No leads yet"}>{!show && !q && "Search your town for businesses without a website, or add someone you know."}</Empty>}</>;
}
