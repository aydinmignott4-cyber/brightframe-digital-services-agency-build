import "server-only";
import { sql } from "./db";

export const emailReady = () => !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
export type EmailStatus = "sent" | "failed" | "not_configured";

/** Sends one plain-text email and records the true outcome in the Emails log. `logBody` hides secrets such as reset links. */
export async function sendEmail(to: string, subject: string, body: string, logBody = body): Promise<EmailStatus> {
  if (!to) return "failed";
  let status: EmailStatus = "not_configured";
  let error = "";
  if (emailReady()) {
    try {
      const res = await fetch((process.env.RESEND_API_BASE || "https://api.resend.com") + "/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, text: body }),
        signal: AbortSignal.timeout(10_000),
      });
      status = res.ok ? "sent" : "failed";
      if (!res.ok) error = (await res.text()).slice(0, 500);
    } catch (e) {
      status = "failed";
      error = e instanceof Error ? e.message : "Unknown error";
    }
  }
  await sql`insert into emails (to_email, subject, body, status, error) values (${to}, ${subject}, ${logBody}, ${status}, ${error})`;
  return status;
}
