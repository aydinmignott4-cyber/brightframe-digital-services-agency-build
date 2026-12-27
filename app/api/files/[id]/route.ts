import { sql } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { uuid } from "@/lib/form";

const missing = () => new Response("Not found", { status: 404 });

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = uuid.safeParse((await params).id);
  if (!id.success) return missing();
  const [f] = await sql`
    select f.kind, f.name, f.mime, f.url, o.user_id, exists(select 1 from portfolio p where p.file_id = f.id) as public
    from files f left join orders o on o.id = f.order_id where f.id = ${id.data}`;
  if (!f) return missing();
  const shown = f.kind === "portfolio" && f.public;
  if (!shown) {
    const user = await currentUser();
    if (!user || (user.role !== "admin" && f.user_id !== user.id)) return missing();
  }
  if (f.url) return Response.redirect(f.url, 302);
  const [{ data }] = await sql`select data from files where id = ${id.data}`;
  return new Response(data, {
    headers: {
      "Content-Type": f.mime,
      // Customer files are always downloads, so an uploaded file can never run as a page on this site.
      "Content-Disposition": shown ? "inline" : `attachment; filename*=UTF-8''${encodeURIComponent(f.name).replace(/['()*]/g, (c) => "%" + c.charCodeAt(0).toString(16))}`,
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": shown ? "public, max-age=86400" : "private, no-store",
    },
  });
}
