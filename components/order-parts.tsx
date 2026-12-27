import type { Brief, FileRow, Message, OrderStatus } from "@/lib/types";
import { date, dateTime, fileSize } from "@/lib/util";

const LABELS: [keyof Brief, string][] = [["business_name", "Business"], ["industry", "Type"], ["about", "What it does"], ["needs", "What's needed"], ["audience", "Audience"], ["style", "Look and feel"], ["links", "Links"], ["deadline", "Needed by"]];
export function BriefList({ brief }: { brief: Brief }) {
  return <dl className="space-y-4">{LABELS.filter(([k]) => brief[k]).map(([k, l]) => <div key={k}><dt className="text-[.9375rem] font-semibold text-muted">{l}</dt><dd className="prose-text max-w-prose">{brief[k]}</dd></div>)}</dl>;
}
export function FileList({ files, action }: { files: FileRow[]; action?: (f: FileRow) => React.ReactNode }) {
  return <ul className="divide-y divide-line rounded-xl border border-line bg-white">{files.map((f) => <li key={f.id} className="flex items-center justify-between gap-3 px-4 py-2.5"><a href={`/api/files/${f.id}`} className="link min-w-0 truncate" {...(f.url ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{f.name}</a><span className="flex shrink-0 items-center gap-3"><span className="hint">{f.url ? "Link" : fileSize(f.size)}</span>{action?.(f)}</span></li>)}</ul>;
}
export function Thread({ messages, mine }: { messages: Message[]; mine: "admin" | "customer" }) {
  return <ol className="space-y-3">{messages.map((m) => { const own = m.from_admin === (mine === "admin"); return <li key={m.id} className={`max-w-[90%] rounded-xl px-4 py-3 ${own ? "ml-auto bg-mist" : "border border-line bg-white"}`}><p className="hint">{own ? "You" : m.from_admin ? "Brightframe" : "Customer"}, {dateTime(m.created_at)}</p><p className="prose-text">{m.body}</p></li>; })}</ol>;
}
export function Timeline({ events }: { events: { id: string; message: string; internal: boolean; created_at: Date }[] }) {
  return <ol className="space-y-3 border-l-2 border-line pl-5">{events.map((e, i) => <li key={e.id} className="relative"><span className={`absolute top-2 -left-[1.65rem] size-3 ${i === 0 ? "bg-sun-2" : "bg-[#8ba096]"}`} /><p>{e.message}{e.internal && <span className="tag ml-2">Only you see this</span>}</p><p className="hint">{dateTime(e.created_at)}</p></li>)}</ol>;
}
const STEPS: [string, OrderStatus[]][] = [["Paid", ["new"]], ["Accepted", ["accepted"]], ["In progress", ["in_progress"]], ["Your review", ["in_review"]], ["Complete", ["completed"]]];
export function Progress({ status, due }: { status: OrderStatus; due: Date | null }) {
  const at = STEPS.findIndex(([, s]) => s.includes(status));
  if (at < 0) return null;
  return <div><ol className="grid grid-cols-5 gap-1.5">{STEPS.map(([l], i) => <li key={l} aria-current={i === at ? "step" : undefined}><span className={`block h-2.5 ${i < at || status === "completed" ? "bg-leaf" : i === at ? "bg-sun" : "bg-mist"}`} /><span className={`mt-2 block text-[.8125rem] leading-tight sm:text-base ${i === at ? "font-bold" : "text-muted"}`}>{l}</span></li>)}</ol>{due && status !== "completed" && <p className="mt-4">Expected by <strong>{date(due)}</strong></p>}</div>;
}
