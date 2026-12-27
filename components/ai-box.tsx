"use client";
import { useState } from "react";
import { runAi } from "@/app/actions/admin";
import { AI_SYSTEM, AI_TOOLS, buildPrompt } from "@/lib/ai-tools";
import { CopyButton } from "./client";

/** Runs a writing tool and shows an editable draft. Never sends anything to a customer. */
export function AiBox({ ready, tools, notes = "", order, fillTarget }: { ready: boolean; tools?: string[]; notes?: string; order?: string; fillTarget?: string }) {
  const list = tools ? tools.flatMap((id) => AI_TOOLS.find((t) => t.id === id) ?? []) : AI_TOOLS;
  const [id, setId] = useState(list[0].id);
  const [input, setInput] = useState(notes);
  const [out, setOut] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const tool = list.find((t) => t.id === id)!;
  return <div className="space-y-4">
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{list.map((t) => <button key={t.id} type="button" aria-pressed={t.id === id} onClick={() => setId(t.id)} className={`rounded-lg px-3 py-2 text-left leading-tight ${t.id === id ? "bg-ink text-white" : "border border-line bg-white hover:bg-mist"}`}><span className="block font-semibold">{t.name}</span><span className={`text-[.8125rem] ${t.id === id ? "text-[#cfded7]" : "text-muted"}`}>{t.hint}</span></button>)}</div>
    <div><label className="label" htmlFor="ai-notes">Your notes</label><textarea id="ai-notes" className="field" rows={6} value={input} maxLength={20000} placeholder={tool.placeholder} onChange={(e) => setInput(e.target.value)} /></div>
    <div className="flex flex-wrap gap-3"><button type="button" className="btn" disabled={busy || !ready || !input.trim()} onClick={async () => { setBusy(true); setMsg(""); try { const r = await runAi(id, input, order); if ("error" in r) setMsg(r.error); else setOut(r.text); } catch { setMsg("That didn't work. Check your connection and try again."); } setBusy(false); }}>{busy ? "Writing..." : `Write ${tool.name.toLowerCase()}`}</button><CopyButton text={`${AI_SYSTEM}\n\n${buildPrompt(tool, input)}`} label="Copy prompt" className="btn btn-line" /></div>
    {!ready && <p className="hint">AI isn&rsquo;t connected. Until you add a key in Setup, use Copy prompt and paste it into any AI chat app you already use.</p>}
    <p role="status" className="text-alert empty:hidden">{msg}</p>
    {out && <div className="space-y-3"><label className="label" htmlFor="ai-out">Draft. Check every fact before you use it.</label><textarea id="ai-out" className="field" rows={14} value={out} onChange={(e) => setOut(e.target.value)} /><div className="flex flex-wrap gap-3"><CopyButton text={out} label="Copy draft" />{fillTarget && <button type="button" className="btn btn-line btn-sm" onClick={() => { const el = document.getElementById(fillTarget) as HTMLTextAreaElement | null; if (el) { el.value = out; el.scrollIntoView({ block: "center" }); el.focus(); } }}>Put in reply box</button>}</div></div>}
  </div>;
}
