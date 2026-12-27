"use client";
import Link from "next/link";
import { GROUPS } from "./admin-nav";
export function MoreLinks() {
  return <div className="space-y-7">{GROUPS.map(([g, links]) => <section key={g}><h2 className="mb-2 text-xl">{g}</h2><ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">{links.map(([h, l]) => <li key={h}><Link href={h} className="flex min-h-12 items-center px-4 hover:bg-mist">{l}</Link></li>)}</ul></section>)}</div>;
}
