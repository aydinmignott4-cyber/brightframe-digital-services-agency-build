import { Head, Stat, Stats } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { money } from "@/lib/util";
export const metadata = { title: "Growth" };
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "0%");
export default async function Growth() {
  await requireAdmin();
  const [[f], sources, leadSources, referrers] = await Promise.all([
    sql<{ total: number; contacted: number; replied: number; won: number; accounts: number; buyers: number; repeat: number }[]>`with p as (select user_id, count(*) as n from orders where paid_at is not null group by user_id)
      select (select count(*)::int from leads) as total, (select count(*)::int from leads where first_contacted_at is not null) as contacted,
      (select count(*)::int from leads where first_contacted_at is not null and status in ('replied','quoted','won')) as replied, (select count(*)::int from leads where status = 'won') as won,
      (select count(*)::int from users where role = 'customer') as accounts, (select count(*)::int from p) as buyers, (select count(*)::int from p where n > 1) as repeat`,
    sql<{ source: string; accounts: number; buyers: number; cents: number }[]>`select u.source, count(distinct u.id)::int as accounts, count(distinct o.user_id)::int as buyers, coalesce(sum(o.total_cents - o.refunded_cents), 0)::int as cents from users u left join orders o on o.user_id = u.id and o.paid_at is not null where u.role = 'customer' group by u.source order by cents desc, accounts desc`,
    sql<{ source: string; n: number; won: number }[]>`select source, count(*)::int as n, count(*) filter (where status = 'won')::int as won from leads group by source order by n desc`,
    sql<{ id: string; name: string; referred: number; buyers: number; cents: number }[]>`select r.id, r.name, count(distinct u.id)::int as referred, count(distinct o.user_id)::int as buyers, coalesce(sum(o.total_cents - o.refunded_cents), 0)::int as cents from users u join users r on r.id = u.referred_by left join orders o on o.user_id = u.id and o.paid_at is not null group by r.id order by cents desc, referred desc`,
  ]);
  const T = ({ head, rows }: { head: string[]; rows: (string | number)[][] }) => <div className="overflow-x-auto"><table className="w-full text-left"><thead><tr>{head.map((h, i) => <th key={h} className={`pb-2 font-semibold ${i ? "pl-4 text-right" : ""}`}>{h}</th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r[0]} className="border-t border-line">{r.map((c, i) => <td key={i} className={`py-2 ${i ? "pl-4 text-right tabular-nums" : ""}`}>{c}</td>)}</tr>)}</tbody></table></div>;
  return <><Head title="Growth">What&rsquo;s bringing in customers, so you know where to spend your time.</Head>
    <Stats><Stat label="Businesses contacted" value={f.contacted} note={`of ${f.total} leads`} /><Stat label="Reply rate" value={pct(f.replied, f.contacted)} note={`${f.replied} replied`} /><Stat label="Leads won" value={f.won} note={`${pct(f.won, f.total)} of all leads`} /><Stat label="Accounts that bought" value={pct(f.buyers, f.accounts)} note={`${f.buyers} of ${f.accounts}, ${f.repeat} more than once`} /></Stats>
    <div className="mt-8 grid items-start gap-6 lg:grid-cols-2"><section className="panel"><h2 className="mb-3 text-xl">Where customers came from</h2>{sources.length ? <T head={["Source", "Accounts", "Bought", "Revenue"]} rows={sources.map((s) => [s.source, s.accounts, s.buyers, money(s.cents)])} /> : <p className="text-muted">No accounts yet.</p>}<p className="hint mt-3">To track a post, add <code>?utm_source=facebook</code> to the end of your website link.</p></section>
      <section className="panel"><h2 className="mb-3 text-xl">Where leads came from</h2>{leadSources.length ? <T head={["Source", "Leads", "Won"]} rows={leadSources.map((s) => [s.source, s.n, s.won])} /> : <p className="text-muted">No leads yet.</p>}</section>
      <section className="panel lg:col-span-2"><h2 className="mb-3 text-xl">Referrals</h2>{referrers.length ? <T head={["Customer", "Referred", "Bought", "Revenue"]} rows={referrers.map((s) => [s.name, s.referred, s.buyers, money(s.cents)])} /> : <p className="text-muted">None yet. Every customer has a referral link on their account page.</p>}<p className="hint mt-3">To thank someone, create a one-use code in Discounts and message it to them.</p></section></div></>;
}
