import Link from "next/link";
import { money } from "@/lib/util";

export function Head({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3"><div><h1 className="text-3xl sm:text-4xl">{title}</h1>{children && <p className="mt-1.5 max-w-2xl text-muted">{children}</p>}</div>{action}</div>;
}
export function Stat({ label, value, note, href }: { label: string; value: string | number; note?: string; href?: string }) {
  const body = <><p className="text-[.9375rem] text-muted">{label}</p><p className="mt-0.5 font-display text-3xl font-bold tracking-tight">{value}</p>{note && <p className="hint">{note}</p>}</>;
  return href ? <Link href={href} className="block bg-white p-4 hover:bg-mist">{body}</Link> : <div className="bg-white p-4">{body}</div>;
}
export const Stats = ({ children }: { children: React.ReactNode }) => <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line lg:grid-cols-4">{children}</div>;
export function Filters({ base, current, items }: { base: string; current: string; items: [string, string, number?][] }) {
  return <nav aria-label="Filter" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">{items.map(([v, l, n]) => <Link key={v} href={v ? `${base}?show=${v}` : base} aria-current={current === v ? "true" : undefined} className={`flex min-h-10 shrink-0 items-center rounded-lg px-3.5 ${current === v ? "bg-ink font-semibold text-white" : "border border-line bg-white hover:bg-mist"}`}>{l}{n !== undefined && <span className="ml-1.5 opacity-75">{n}</span>}</Link>)}</nav>;
}
export function Search({ placeholder, q, show }: { placeholder: string; q: string; show?: string }) {
  return <form className="mb-4 flex max-w-md gap-2">{show && <input type="hidden" name="show" value={show} />}<input className="field" type="search" name="q" defaultValue={q} placeholder={placeholder} aria-label={placeholder} /><button className="btn btn-line">Search</button></form>;
}
export const List = ({ children }: { children: React.ReactNode }) => <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">{children}</ul>;

export function RevenueChart({ data }: { data: { month: string; label: string; cents: number }[] }) {
  const max = Math.max(...data.map((d) => d.cents), 0);
  const step = [5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000, 2500000].find((s) => s * 4 >= max) ?? Math.ceil(max / 4);
  const top = step * 4;
  return <figure><div className="relative h-52 pl-14" role="img" aria-label="Bar chart of revenue after refunds for each of the last 12 months. The same figures are in the table below.">
    {[0, 1, 2, 3, 4].map((i) => <div key={i} className={`absolute right-0 left-14 border-t ${i ? "border-mist" : "border-[#8ba096]"}`} style={{ bottom: `${i * 25}%` }}><span className="absolute -top-2.5 right-full pr-2 text-[.8125rem] text-muted">{money(i * step)}</span></div>)}
    <div className="absolute inset-0 left-14 grid grid-cols-12">{data.map((d) => <div key={d.month} tabIndex={0} className="group relative flex h-full items-end justify-center outline-none hover:bg-mist/50 focus-visible:bg-mist/50"><span className="w-[58%] max-w-6 rounded-t bg-leaf" style={{ height: `${Math.max(0, (d.cents / top) * 100)}%` }} /><span className="pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-md bg-ink px-2.5 py-1.5 text-sm whitespace-nowrap text-white group-hover:block group-focus-visible:block group-last:right-0"><strong>{money(d.cents)}</strong> {d.month}</span></div>)}</div></div>
    <div className="mt-1.5 grid grid-cols-12 pl-14 text-center text-[.8125rem] text-muted">{data.map((d, i) => <span key={d.month} className={i % 2 ? "" : "invisible sm:visible"}>{d.label}</span>)}</div>
    <details className="mt-3"><summary className="link text-[.9375rem]">Show as a table</summary><table className="mt-2 w-full max-w-sm text-left"><thead><tr><th>Month</th><th className="text-right">Revenue</th></tr></thead><tbody>{[...data].reverse().map((d) => <tr key={d.month} className="border-t border-line"><td className="py-1">{d.month}</td><td className="text-right tabular-nums">{money(d.cents)}</td></tr>)}</tbody></table></details></figure>;
}
