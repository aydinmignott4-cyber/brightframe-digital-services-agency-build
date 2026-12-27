"use client";
import { useState } from "react";
import { saveFaqs } from "@/app/actions/admin";
import { ActionForm } from "./client";
export function FaqEditor({ initial }: { initial: { q: string; a: string }[] }) {
  const [rows, setRows] = useState(initial.map((f, i) => ({ ...f, k: i })));
  return <ActionForm action={saveFaqs} submit="Save questions">{rows.map((r) => <div key={r.k} className="space-y-2 border-b border-line pb-4"><input name="q" aria-label="Question" className="field font-semibold" defaultValue={r.q} placeholder="Question" /><textarea name="a" aria-label="Answer" className="field" rows={3} defaultValue={r.a} placeholder="Answer" /><button type="button" className="link text-alert" onClick={() => setRows(rows.filter((x) => x.k !== r.k))}>Remove</button></div>)}<p><button type="button" className="link" onClick={() => setRows([...rows, { q: "", a: "", k: Date.now() }])}>Add a question</button></p></ActionForm>;
}
