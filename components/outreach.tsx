"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { logOutreach, sendLeadEmail } from "@/app/actions/leads";
import type { ActionState, Template } from "@/lib/types";
import { fill } from "@/lib/util";
import { CopyButton, Status } from "./client";

export function Outreach({ lead, templates, vars, canSend, address }: { lead: { id: number; email: string; warm: boolean }; templates: Template[]; vars: Record<string, string>; canSend: boolean; address: string }) {
  const start = templates[0];
  const [subject, setSubject] = useState(start ? fill(start.subject, vars) : "");
  const [body, setBody] = useState(start ? fill(start.body, vars) : "");
  const [state, setState] = useState<ActionState>({});
  const [busy, go] = useTransition();
  const gaps = (subject + body).match(/\[[A-Z][^\]]*\]/g) ?? [];
  const run = (fn: typeof logOutreach) => go(async () => { const f = new FormData(); f.set("id", String(lead.id)); f.set("subject", subject || "Message"); f.set("body", body); setState(await fn({}, f)); });
  const footer = address ? `\n\nBrightframe Digital, ${address}\nIf you'd rather not hear from me, just reply and I won't write again.` : "";
  return <div className="space-y-4">
    <div><label className="label" htmlFor="tpl">Start from a template</label><select id="tpl" className="field" onChange={(e) => { const t = templates.find((x) => x.id === +e.target.value); if (t) { setSubject(fill(t.subject, vars)); setBody(fill(t.body, vars)); setState({}); } }}>{templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
    <div><label className="label" htmlFor="subj">Subject</label><input id="subj" className="field" value={subject} onChange={(e) => setSubject(e.target.value)} /></div>
    <div><label className="label" htmlFor="body">Message</label><textarea id="body" className="field" rows={13} value={body} onChange={(e) => setBody(e.target.value)} /></div>
    {gaps.length > 0 && <p className="text-alert">Still to fill in: {gaps.join(", ")}</p>}
    {!address && <p className="hint">Commercial emails in the US must include your postal address. <Link href="/admin/content" className="link">Add it in Website content</Link></p>}
    <div className="flex flex-wrap gap-3">{lead.email && <a className="btn" href={`mailto:${encodeURIComponent(lead.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body + footer)}`}>Open in my email app</a>}<CopyButton text={body} label="Copy message" className="btn btn-line" />{lead.warm && lead.email && canSend && <button type="button" className="btn btn-line" disabled={busy} onClick={() => { if (window.confirm(`Send this email to ${lead.email} now?`)) run(sendLeadEmail); }}>Send from the website</button>}</div>
    <div className="border-t border-line pt-4"><p className="mb-2 text-muted">Sent it yourself, by email, phone or social media?</p><button type="button" className="btn btn-line btn-sm" disabled={busy} onClick={() => run(logOutreach)}>{busy ? "One moment..." : "Mark as contacted"}</button></div><Status state={state} /></div>;
}
