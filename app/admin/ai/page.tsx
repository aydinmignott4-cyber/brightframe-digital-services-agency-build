import { deleteDraft, saveDraft } from "@/app/actions/admin";
import { Filters, Head } from "@/components/admin-ui";
import { AiBox } from "@/components/ai-box";
import { ActionForm, CopyButton } from "@/components/client";
import { Area, Check, Empty } from "@/components/ui";
import { aiReady } from "@/lib/ai";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { dateTime } from "@/lib/util";

export const metadata = { title: "AI writing" };
export default async function Ai({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requireAdmin();
  const { show = "" } = await searchParams;
  const drafts = await sql<{ id: number; tool: string; input: string; output: string; status: string; created_at: Date }[]>`select * from ai_drafts where ${show} = '' or status = ${show} order by id desc limit 50`;
  return <><Head title="AI writing">Pick a task, add your notes and get a draft to edit. Nothing is sent to anyone from this page.</Head><section className="panel"><AiBox ready={aiReady()} /></section>
    <h2 className="mt-10 mb-4 text-2xl">Saved drafts</h2><Filters base="/admin/ai" current={show} items={[["", "All"], ["draft", "To review"], ["approved", "Approved"]]} />
    {drafts.length ? <div className="space-y-3">{drafts.map((d) => <details key={d.id} className="panel"><summary className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className="font-semibold">{d.tool}</span><span className={`tag ${d.status === "approved" ? "bg-[#cfe8dc]" : ""}`}>{d.status === "approved" ? "Approved" : "To review"}</span><span className="hint">{dateTime(d.created_at)}</span><span className="block w-full truncate text-muted">{d.output.slice(0, 160)}</span></summary><div className="mt-4 space-y-3"><ActionForm action={saveDraft} hidden={{ id: d.id }}><Area label="Draft" name="output" id={`out-${d.id}`} defaultValue={d.output} rows={12} /><Check label="Approved to use" name="approve" defaultChecked={d.status === "approved"} /></ActionForm><div className="flex items-center gap-5"><CopyButton text={d.output} label="Copy saved text" /><ActionForm action={deleteDraft} submit="Delete" button="link text-alert" className="" hidden={{ id: d.id }} confirm="Delete this draft?" /></div></div></details>)}</div> : <Empty title="No drafts here">Everything the AI writes is saved here so you can review it.</Empty>}</>;
}
