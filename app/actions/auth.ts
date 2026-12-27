"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { sql } from "@/lib/db";
import { allow, clientIp, endSession, hashPassword, hashToken, newToken, requireUser, startSession, TOO_MANY, verifyPassword } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { email, optional, parse, password, text } from "@/lib/form";
import { safeNext, siteUrl } from "@/lib/util";
import type { ActionState } from "@/lib/types";

export async function register(_: ActionState, form: FormData): Promise<ActionState> {
  const { data, error } = parse(z.object({ name: text(100, "Your name"), email, password, business_name: optional(150), phone: optional(40) }), form);
  if (!data) return { error };
  if (!(await allow(`register:${await clientIp()}`, 10, 60))) return { error: TOO_MANY };

  let ref: { ref?: string; source?: string } = {};
  try { ref = JSON.parse((await cookies()).get("bf_src")?.value ?? "{}"); } catch {}
  const [referrer] = typeof ref?.ref === "string" ? await sql`select id from users where referral_code = ${ref.ref.toUpperCase()} and role = 'customer'` : [];
  const source = referrer ? "referral" : typeof ref?.source === "string" && ref.source ? ref.source.slice(0, 40).toLowerCase() : "direct";

  const [user] = await sql`
    insert into users (email, password_hash, name, business_name, phone, referral_code, referred_by, source)
    values (${data.email}, ${await hashPassword(data.password)}, ${data.name}, ${data.business_name}, ${data.phone},
      ${randomBytes(4).toString("hex").toUpperCase()}, ${referrer?.id ?? null}, ${source})
    on conflict (email) do nothing returning id`;
  if (!user) return { error: "There's already an account with that email. Try signing in instead." };
  await startSession(user.id);
  redirect(safeNext(form.get("next")));
}

export async function login(_: ActionState, form: FormData): Promise<ActionState> {
  const { data, error } = parse(z.object({ email, password: z.string().min(1, "Enter your password.").max(200) }), form);
  if (!data) return { error };
  const ip = await clientIp();
  if (!(await allow(`login:${ip}`, 30, 15)) || !(await allow(`login:${data.email}`, 10, 15))) return { error: TOO_MANY };
  const [user] = await sql`select id, password_hash, role, disabled from users where email = ${data.email}`;
  if (!(await verifyPassword(data.password, user?.password_hash)) || user.disabled) return { error: "That email and password don't match." };
  await startSession(user.id);
  redirect(safeNext(form.get("next"), user.role === "admin" ? "/admin" : "/account"));
}

export async function logout() {
  await endSession();
  redirect("/");
}

export async function forgot(_: ActionState, form: FormData): Promise<ActionState> {
  const { data, error } = parse(z.object({ email }), form);
  if (!data) return { error };
  if (!(await allow(`forgot:${await clientIp()}`, 10, 60)) || !(await allow(`forgot:${data.email}`, 3, 60))) return { error: TOO_MANY };
  const [user] = await sql`select id, name from users where email = ${data.email} and not disabled`;
  if (user) {
    const token = newToken();
    await sql`insert into password_resets (token_hash, user_id, expires_at) values (${hashToken(token)}, ${user.id}, now() + interval '1 hour')`;
    const body = (link: string) => `Hi ${user.name},\n\nUse this link within the next hour to choose a new password:\n\n${link}\n\nIf you didn't ask for this, you can ignore this email.\n\nBrightframe Digital`;
    await sendEmail(data.email, "Reset your password", body(`${siteUrl()}/reset?token=${token}`), body("[link hidden]"));
  }
  return { ok: "If that email has an account, a reset link is on its way. If it doesn't arrive, use the contact page and we'll help." };
}

export async function resetPassword(_: ActionState, form: FormData): Promise<ActionState> {
  const { data, error } = parse(z.object({ token: text(200), password }), form);
  if (!data) return { error };
  if (!(await allow(`reset:${await clientIp()}`, 20, 60))) return { error: TOO_MANY };
  const [row] = await sql`delete from password_resets where token_hash = ${hashToken(data.token)} and expires_at > now() returning user_id`;
  if (!row) return { error: "This link has expired or was already used. Ask for a new one." };
  await sql`update users set password_hash = ${await hashPassword(data.password)} where id = ${row.user_id}`;
  await sql`delete from sessions where user_id = ${row.user_id}`;
  await sql`delete from password_resets where user_id = ${row.user_id}`;
  await startSession(row.user_id);
  redirect("/account");
}

export async function updateProfile(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const { data, error } = parse(z.object({ name: text(100, "Your name"), business_name: optional(150), phone: optional(40) }), form);
  if (!data) return { error };
  await sql`update users set ${sql(data)} where id = ${user.id}`;
  return { ok: "Saved." };
}

export async function changePassword(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const { data, error } = parse(z.object({ current: z.string().max(200), password }), form);
  if (!data) return { error };
  if (!(await allow(`pw:${user.id}`, 10, 15))) return { error: TOO_MANY };
  const [row] = await sql`select password_hash from users where id = ${user.id}`;
  if (!(await verifyPassword(data.current, row.password_hash))) return { error: "Your current password isn't right." };
  await sql`update users set password_hash = ${await hashPassword(data.password)} where id = ${user.id}`;
  await sql`delete from sessions where user_id = ${user.id}`;
  await startSession(user.id);
  return { ok: "Password changed. Other devices have been signed out." };
}
