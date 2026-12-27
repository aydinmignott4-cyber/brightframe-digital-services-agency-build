import { saveDiscount, toggleDiscount } from "@/app/actions/admin";
import { Head, List } from "@/components/admin-ui";
import { ActionForm } from "@/components/client";
import { Empty, Field } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { date, money } from "@/lib/util";

export const metadata = { title: "Discounts" };
export default async function Discounts() {
  await requireAdmin();
  const rows = await sql<{ id: number; code: string; kind: string; amount: number; campaign: string; max_uses: number | null; expires_at: Date | null; active: boolean; uses: number; revenue: number }[]>`
    select d.*, count(o.id)::int as uses, coalesce(sum(o.total_cents - o.refunded_cents), 0)::int as revenue from discount_codes d left join orders o on o.discount_code = d.code and o.paid_at is not null group by d.id order by d.id desc`;
  return <><Head title="Discounts">Give each campaign its own code, and you&rsquo;ll see which one brings in orders.</Head><div className="grid items-start gap-8 lg:grid-cols-[1.5fr_1fr]">
    <section>{rows.length ? <List>{rows.map((d) => { const over = d.expires_at && d.expires_at < new Date(); return <li key={d.id} className="flex items-center justify-between gap-4 px-4 py-3"><div><p className="font-semibold">{d.code}, {d.kind === "percent" ? `${d.amount}%` : money(d.amount)} off {(!d.active || over) && <span className="tag ml-1">{over ? "Expired" : "Off"}</span>}</p><p className="hint">{d.campaign && `${d.campaign}. `}Used {d.uses}{d.max_uses ? ` of ${d.max_uses}` : ""} {d.uses === 1 && !d.max_uses ? "time" : "times"}, {money(d.revenue)} in orders{d.expires_at ? `, ends ${date(d.expires_at)}` : ""}</p></div><ActionForm action={toggleDiscount} submit={d.active ? "Turn off" : "Turn on"} button="btn btn-line btn-sm" className="" hidden={{ id: d.id }} /></li>; })}</List> : <Empty title="No discount codes yet">Try FIRST5 for your first five customers.</Empty>}</section>
    <section className="panel"><h2 className="mb-4 text-xl">New code</h2><ActionForm action={saveDiscount} submit="Create code" reset><Field label="Code" name="code" placeholder="FIRST5" required maxLength={20} autoCapitalize="characters" /><div className="grid grid-cols-2 gap-4"><Field label="Type" name="kind"><select id="f-kind" name="kind" className="field"><option value="percent">Percent off</option><option value="fixed">Dollars off</option></select></Field><Field label="Amount" name="amount" inputMode="decimal" placeholder="20" required /></div><Field label="Campaign" name="campaign" optional placeholder="Facebook group, October" /><div className="grid grid-cols-2 gap-4"><Field label="Maximum uses" name="max_uses" type="number" min={1} optional /><Field label="Last day" name="expires" type="date" optional /></div></ActionForm></section></div></>;
}
