import { sql } from "@/lib/db";
import { allow, currentUser } from "@/lib/auth";
import { MAX_BYTES, MAX_FILES, readUpload } from "@/lib/files";
import { uuid } from "@/lib/form";
import { siteUrl } from "@/lib/util";

const fail = (error: string, status = 400) => Response.json({ error }, { status });

/** One file per request. Customers can only add files to their own orders. */
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || (origin !== new URL(siteUrl()).origin && new URL(origin).host !== req.headers.get("host"))) return fail("Request blocked.", 403);
  const user = await currentUser();
  if (!user) return fail("Please sign in again.", 401);
  if (Number(req.headers.get("content-length") ?? Infinity) > MAX_BYTES + 100_000) return fail("Files can be up to 10 MB each.", 413);
  if (!(await allow(`upload:${user.id}`, 60, 60))) return fail("Too many uploads. Please wait a while.", 429);

  let form: FormData;
  try { form = await req.formData(); } catch { return fail("That upload didn't finish. Please try again."); }
  const id = uuid.safeParse(form.get("order"));
  const file = form.get("file");
  if (!id.success || !(file instanceof File)) return fail("Choose a file.");
  const admin = user.role === "admin";
  const [order] = admin ? await sql`select id, status from orders where id = ${id.data}` : await sql`select id, status from orders where id = ${id.data} and user_id = ${user.id}`;
  if (!order) return fail("That order could not be found.", 404);
  if (!admin && ["completed", "rejected", "cancelled"].includes(order.status)) return fail("This order is closed.");
  const kind = admin ? "deliverable" : "customer";
  const [{ n }] = await sql`select count(*)::int as n from files where order_id = ${id.data} and kind = ${kind}`;
  if (n >= MAX_FILES * (admin ? 3 : 1)) return fail(`You can add up to ${MAX_FILES * (admin ? 3 : 1)} files to an order.`);
  const up = await readUpload(file, { admin });
  if ("error" in up) return fail(up.error!);
  await sql`insert into files (order_id, kind, name, mime, size, data) values (${id.data}, ${kind}, ${up.name}, ${up.mime}, ${up.data.length}, ${up.data})`;
  return Response.json({ ok: true });
}
