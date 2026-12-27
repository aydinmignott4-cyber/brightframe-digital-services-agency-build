import "server-only";
import { cache } from "react";
import { sql } from "./db";

export const getContent = cache(async () => {
  const rows = await sql<{ key: string; value: string }[]>`select key, value from content`;
  const c = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return (key: string) => c[key] ?? "";
});
export async function getFaqs(): Promise<{ q: string; a: string }[]> {
  try { return JSON.parse((await getContent())("faqs")); } catch { return []; }
}
/** Where customer questions and new-order alerts go. */
export async function ownerEmail() {
  const c = await getContent();
  if (c("contact_email")) return c("contact_email");
  const [a] = await sql<{ email: string }[]>`select email from users where role = 'admin' limit 1`;
  return a?.email ?? "";
}
