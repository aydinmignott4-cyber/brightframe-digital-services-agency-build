import { sql } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { siteUrl } from "@/lib/util";

const esc = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");

/** A calendar event for a follow-up, so your phone reminds you. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  const [l] = Number.isInteger(id) ? await sql`select id, business, phone, email, to_char(follow_up, 'YYYYMMDD') as day from leads where id = ${id}` : [];
  if (!l?.day) return new Response("No follow-up date set", { status: 404 });
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Brightframe Digital//EN", "BEGIN:VEVENT", `UID:lead-${l.id}-${l.day}@brightframe`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART:${l.day}T100000`, `DTEND:${l.day}T101500`,
    `SUMMARY:${esc(`Follow up with ${l.business}`)}`, `DESCRIPTION:${esc([l.phone, l.email, `${siteUrl()}/admin/leads/${l.id}`].filter(Boolean).join("\n"))}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Follow up", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  return new Response(ics, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="follow-up-${l.id}.ics"` } });
}
