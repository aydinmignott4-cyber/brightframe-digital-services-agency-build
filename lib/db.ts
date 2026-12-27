import "server-only";
import postgres from "postgres";

const g = globalThis as unknown as { _sql?: ReturnType<typeof connect> };

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  // prepare:false keeps this compatible with pooled connection strings (Neon, Supabase).
  // Calendar dates stay as plain "2026-01-31" strings, so time zones can't shift them.
  const types = { day: { to: 1082, from: [1082], serialize: (x: string) => x, parse: (x: string) => x } };
  return postgres(url, { types, max: 5, idle_timeout: 20, prepare: false, onnotice: () => {} });
}
export const sql = (g._sql ??= connect());
