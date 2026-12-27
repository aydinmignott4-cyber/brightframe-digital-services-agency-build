import { Head } from "@/components/admin-ui";
import { Empty } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { dateTime } from "@/lib/util";
export const metadata = { title: "Emails" };
const L: Record<string, [string, string]> = { sent: ["Sent", "bg-[#cfe8dc]"], failed: ["Failed", "bg-alert-bg text-alert"], not_configured: ["Not sent, email isn't connected", "bg-[#fbeec2]"] };
export default async function Emails() {
  await requireAdmin();
  const rows = await sql<{ id: string; to_email: string; subject: string; body: string; status: string; error: string; created_at: Date }[]>`select * from emails order by id desc limit 100`;
  return <><Head title="Emails">The last 100 emails the website tried to send, and what really happened to each.</Head>{rows.length ? <div className="space-y-2">{rows.map((e) => <details key={e.id} className="panel py-3"><summary><span className="font-semibold">{e.subject}</span> <span className={`tag ${L[e.status][1]}`}>{L[e.status][0]}</span><span className="hint block">{e.to_email}, {dateTime(e.created_at)}</span></summary>{e.error && <p className="mt-3 text-alert [overflow-wrap:anywhere]">{e.error}</p>}<p className="prose-text mt-3">{e.body}</p></details>)}</div> : <Empty title="No emails yet" />}</>;
}
