"use client";
import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { addProspects, findProspects } from "@/app/actions/leads";
import type { Prospect } from "@/lib/prospects";
import { Field } from "./ui";

export function Finder({ types }: { types: string[][] }) {
  const [state, dispatch, busy] = useActionState(findProspects, {});
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [done, setDone] = useState("");
  const [saving, setSaving] = useState(false);
  const rows: Prospect[] = state.results ?? [];
  const toggle = (r: string) => setPicked((s) => { const n = new Set(s); if (!n.delete(r)) n.add(r); return n; });
  return <div className="space-y-6"><form className="panel grid items-end gap-4 sm:grid-cols-[1.4fr_1.2fr_auto]" action={dispatch} onSubmit={(e) => { e.preventDefault(); setPicked(new Set()); setDone(""); const f = new FormData(e.currentTarget); startTransition(() => dispatch(f)); }}><Field label="Town, city or neighborhood" name="place" placeholder="Dayton, Ohio" required /><Field label="Type of business" name="kind"><select id="f-kind" name="kind" className="field">{types.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field><button className="btn" disabled={busy}>{busy ? "Searching..." : "Search"}</button></form>
    <div role="status">{state.error && <p className="rounded-lg bg-alert-bg px-3 py-2 text-alert">{state.error}</p>}{state.results && <p>{rows.length ? `${rows.length} businesses with no website listed in ${state.place}.` : `Nothing found in ${state.place}. Try another type of business.`}</p>}{done && <p className="mt-2 rounded-lg bg-[#cfe8dc] px-3 py-2">{done} <Link className="link" href="/admin/leads?show=prospect">See your leads</Link></p>}</div>
    {rows.length > 0 && <><div className="sticky top-2 z-10 flex flex-wrap items-center gap-3 rounded-lg bg-paper py-2"><button className="btn" disabled={!picked.size || saving} onClick={async () => { setSaving(true); try { const r = await addProspects(rows.filter((p) => picked.has(p.ref))); setDone("error" in r ? r.error : `Added ${r.added}${r.added < picked.size ? `; ${picked.size - r.added} were already on your list` : ""}.`); setPicked(new Set()); } catch { setDone("That didn't save. Please try again."); } setSaving(false); }}>Add {picked.size || ""} to leads</button><button className="link min-h-10" onClick={() => setPicked(picked.size === rows.length ? new Set() : new Set(rows.map((r) => r.ref)))}>{picked.size === rows.length ? "Clear all" : "Select all"}</button></div>
      <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">{rows.map((p) => <li key={p.ref}><label className="flex cursor-pointer items-center gap-4 px-4 py-3 hover:bg-mist"><input type="checkbox" className="size-5 accent-leaf" checked={picked.has(p.ref)} onChange={() => toggle(p.ref)} /><span className="min-w-0"><span className="block font-semibold">{p.business}</span><span className="hint">{[p.industry, p.address, p.phone, p.email].filter(Boolean).join(" / ")}</span></span></label></li>)}</ul><p className="hint">Data from OpenStreetMap contributors, available under the Open Database License.</p></>}</div>;
}
