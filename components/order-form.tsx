"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { checkCode, createOrder } from "@/app/actions/orders";
import type { Package } from "@/lib/types";
import { fileSize, money } from "@/lib/util";
import { uploadFile } from "./client";
import { Area, Field } from "./ui";

export function OrderForm({ packages, initial, business }: { packages: Package[]; initial: number; business: string }) {
  const router = useRouter();
  const [pkg, setPkg] = useState(initial);
  const [files, setFiles] = useState<File[]>([]);
  const [code, setCode] = useState("");
  const [off, setOff] = useState<{ amount: number; code: string } | null>(null);
  const [codeError, setCodeError] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const p = packages.find((x) => x.id === pkg)!;

  async function apply() {
    setCodeError(""); setOff(null);
    const r = await checkCode(code, pkg);
    if ("error" in r) setCodeError(r.error); else setOff({ amount: r.off, code: code.trim().toUpperCase() });
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(""); setBusy("Saving your order...");
    const form = new FormData(e.currentTarget);
    form.set("code", off?.code ?? "");
    let id: string | undefined;
    try {
      const r = await createOrder({}, form);
      if (r.error || !r.id) { setError(r.error ?? "Something went wrong. Please try again."); setBusy(""); return; }
      id = r.id;
    } catch { setError("We couldn't save your order. Check your connection and try again."); setBusy(""); return; }
    const failed: string[] = [];
    for (const [i, f] of files.entries()) { setBusy(`Uploading file ${i + 1} of ${files.length}...`); const err = await uploadFile(id, f); if (err) failed.push(`${f.name}: ${err}`); }
    if (failed.length) { setSaved(id); setBusy(""); setError(`Your order is saved, but some files didn't upload. ${failed.join(" ")} You can add them again on the next page.`); return; }
    router.push(`/checkout/${id}`);
  }

  return (
    <form onSubmit={submit} className="mt-10 grid items-start gap-10 lg:grid-cols-[1.7fr_1fr]">
      <div className="space-y-11">
        <fieldset><legend className="font-display text-2xl font-bold">Package</legend>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">{packages.map((x) => <label key={x.id} className="flex cursor-pointer gap-3 rounded-xl border border-[#8ba096] bg-white p-4 has-checked:border-ink has-checked:shadow-[inset_0_0_0_1.5px_var(--color-ink)] has-focus-visible:outline-3 has-focus-visible:outline-leaf"><input type="radio" name="package_id" value={x.id} checked={pkg === x.id} onChange={() => { setPkg(x.id); setOff(null); }} className="mt-1 size-5 accent-leaf" /><span><span className="block font-semibold">{x.name}, {money(x.price_cents)}</span><span className="hint block">{x.features.join(", ")}</span></span></label>)}</div></fieldset>
        <fieldset className="space-y-4"><legend className="mb-4 font-display text-2xl font-bold">Your business</legend>
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Business name" name="business_name" defaultValue={business} required maxLength={150} autoComplete="organization" /><Field label="Type of business" name="industry" optional placeholder="Bakery, salon, landscaper" maxLength={100} /></div>
          <Area label="What does your business do?" name="about" required maxLength={3000} hint="What you sell, where you are, and who your customers are." /></fieldset>
        <fieldset className="space-y-4"><legend className="mb-4 font-display text-2xl font-bold">The job</legend>
          <Area label="What do you need?" name="needs" required rows={6} maxLength={5000} hint="Include any wording, prices, dates or contact details that must appear." />
          <Area label="Look and feel" name="style" optional rows={3} maxLength={2000} hint="Colors, styles you like, anything to avoid." />
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Links" name="links" optional maxLength={1000} hint="Your current site, social pages, or examples." /><Field label="Needed by" name="deadline" optional maxLength={100} hint="Only if there's a fixed date." /></div></fieldset>
        <fieldset><legend className="font-display text-2xl font-bold">Files</legend><p className="hint mt-1">Logos, photos, documents. Up to 10 files, 10 MB each. You can add more later.</p>
          <label className="btn btn-line btn-sm mt-4 cursor-pointer focus-within:outline-3 focus-within:outline-leaf">Choose files<input type="file" multiple className="sr-only" onChange={(e) => { const add = [...(e.target.files ?? [])]; e.target.value = ""; setFiles((f) => [...f, ...add].slice(0, 10)); }} /></label>
          {files.length > 0 && <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-white">{files.map((f, i) => <li key={i} className="flex items-center justify-between gap-3 px-4 py-2"><span className="min-w-0 truncate">{f.name} <span className="hint">{fileSize(f.size)}</span></span><button type="button" className="link min-h-10" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}>Remove</button></li>)}</ul>}</fieldset>
      </div>
      <aside className="panel space-y-4 lg:sticky lg:top-6"><h2 className="text-2xl">Summary</h2><dl className="space-y-1.5"><div className="flex justify-between gap-4"><dt>{p.name}</dt><dd>{money(p.price_cents)}</dd></div>{off && <div className="flex justify-between gap-4 text-leaf"><dt>Discount {off.code}</dt><dd>-{money(off.amount)}</dd></div>}<div className="flex justify-between gap-4 border-t border-line pt-2 text-xl font-bold"><dt>Total</dt><dd>{money(p.price_cents - (off?.amount ?? 0))}</dd></div></dl>
        <p className="hint">Ready about {p.delivery_days} days after we accept your order.</p>
        <div><label className="label" htmlFor="code">Discount code</label><div className="flex gap-2"><input id="code" className="field uppercase" value={code} maxLength={40} autoComplete="off" onChange={(e) => { setCode(e.target.value); setOff(null); setCodeError(""); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (code) apply(); } }} /><button type="button" className="btn btn-line" disabled={!code} onClick={apply}>Apply</button></div><p role="status" className="mt-1 text-sm text-alert">{codeError}</p></div>
        {saved ? <button type="button" className="btn w-full" onClick={() => router.push(`/checkout/${saved}`)}>Continue to payment</button> : <button className="btn w-full" disabled={!!busy}>{busy || "Review and pay"}</button>}
        <p role="alert" className="text-alert empty:hidden">{error}</p></aside>
    </form>
  );
}
