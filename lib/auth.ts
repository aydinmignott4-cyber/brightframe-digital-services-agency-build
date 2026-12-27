import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { sql } from "./db";
import type { User } from "./types";

const COOKIE = "bf_session";
const DAYS = 30;
const OPTS = { N: 32768, r: 8, p: 1, maxmem: 96 * 1024 * 1024 };

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((res, rej) => scrypt(password, salt, 64, OPTS, (e, k) => (e ? rej(e) : res(k))));

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("hex")}$${(await derive(password, salt)).toString("hex")}`;
}
const DUMMY = `scrypt$${"00".repeat(16)}$${"00".repeat(64)}`;
export async function verifyPassword(password: string, stored: string | undefined) {
  // Always do the work, so response time doesn't reveal whether an email is registered.
  const [, salt, key] = (stored ?? DUMMY).split("$");
  const got = await derive(password, Buffer.from(salt, "hex"));
  return timingSafeEqual(got, Buffer.from(key, "hex")) && !!stored;
}

export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

export async function startSession(userId: string) {
  const token = newToken();
  const expires = new Date(Date.now() + DAYS * 86400_000);
  await sql`delete from sessions where expires_at < now()`;
  await sql`insert into sessions (token_hash, user_id, expires_at) values (${hashToken(token)}, ${userId}, ${expires})`;
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", expires, secure: (process.env.SITE_URL ?? "").startsWith("https://"),
  });
}
export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await sql`delete from sessions where token_hash = ${hashToken(token)}`;
  jar.delete(COOKIE);
}

export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [user] = await sql<User[]>`
    select u.id, u.email, u.name, u.business_name, u.phone, u.role, u.disabled, u.referral_code, u.referred_by, u.source, u.created_at
    from sessions s join users u on u.id = s.user_id
    where s.token_hash = ${hashToken(token)} and s.expires_at > now() and not u.disabled`;
  return user ?? null;
});
export async function requireUser(next = "/account") {
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}
/** Every admin page and every admin action calls this. Non-admins get a plain 404. */
export async function requireAdmin() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") notFound();
  return user;
}

/** Best-effort visitor address. Sensitive limits are also counted per account, so a forged header can't bypass them. */
export async function clientIp() {
  const h = await headers();
  return h.get("cf-connecting-ip") ?? h.get("x-nf-client-connection-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
}
/** Returns false once `max` hits are reached within the window. */
export async function allow(key: string, max: number, minutes: number) {
  const start = new Date(Math.floor(Date.now() / (minutes * 60_000)) * minutes * 60_000);
  const [{ hits }] = await sql<{ hits: number }[]>`
    insert into rate_limits (key, window_start) values (${key}, ${start})
    on conflict (key, window_start) do update set hits = rate_limits.hits + 1 returning hits`;
  if (hits === 1) await sql`delete from rate_limits where window_start < now() - interval '1 day'`;
  return hits <= max;
}
export const TOO_MANY = "Too many attempts. Please wait a few minutes and try again.";
