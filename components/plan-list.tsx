"use client";
import { useState } from "react";
import { toggleTask } from "@/app/actions/admin";
import type { WEEKS } from "@/lib/launch-plan";
export function PlanList({ weeks, initial }: { weeks: typeof WEEKS; initial: string[] }) {
  const [done, setDone] = useState(new Set(initial));
  const [error, setError] = useState("");
  const total = weeks.flatMap((w) => w.days).reduce((n, d) => n + d.tasks.length, 0);
  const isDone = (d: { day: number; tasks: string[] }) => d.tasks.every((_, i) => done.has(`d${d.day}-${i + 1}`));
  const next = weeks.flatMap((w) => w.days).find((d) => !isDone(d))?.day;
  const flip = (k: string) => setDone((s) => { const n = new Set(s); if (!n.delete(k)) n.add(k); return n; });
  async function toggle(k: string) { const on = !done.has(k); flip(k); setError(""); try { await toggleTask(k, on); } catch { flip(k); setError("That didn't save. Check your connection."); } }
  return <div><p className="mb-2 font-semibold">{done.size} of {total} tasks done</p><progress value={done.size} max={total} aria-label="Plan progress" className="mb-6 h-2.5 w-full appearance-none [&::-moz-progress-bar]:bg-leaf [&::-webkit-progress-bar]:bg-mist [&::-webkit-progress-value]:bg-leaf" /><p role="alert" className="text-alert">{error}</p>
    <div className="space-y-10">{weeks.map((w) => <section key={w.title}><h2 className="text-2xl">{w.title}</h2><p className="mt-1 mb-4 text-muted">Goal: {w.goal}</p><div className="space-y-2">{w.days.map((d) => <details key={d.day} open={d.day === next} className="panel py-3"><summary className={isDone(d) ? "text-muted" : "font-semibold"}>Day {d.day}: {d.title}{isDone(d) && " (done)"}</summary><ul className="mt-2">{d.tasks.map((t, i) => { const k = `d${d.day}-${i + 1}`; return <li key={k}><label className="flex cursor-pointer gap-3 py-2"><input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-leaf" checked={done.has(k)} onChange={() => toggle(k)} /><span className={done.has(k) ? "text-muted line-through" : ""}>{t}</span></label></li>; })}</ul></details>)}</div></section>)}</div></div>;
}
