import { testService } from "@/app/actions/admin";
import { Head } from "@/components/admin-ui";
import { ActionForm, CopyButton } from "@/components/client";
import { aiModel, aiReady } from "@/lib/ai";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { emailReady } from "@/lib/email";
import { paymentMode, paymentsReady } from "@/lib/stripe";
import { dateTime, siteUrl } from "@/lib/util";
export const metadata = { title: "Setup" };
export default async function Setup() {
  await requireAdmin();
  const [[hook], [size]] = await Promise.all([sql<{ created_at: Date }[]>`select created_at from stripe_events order by created_at desc limit 1`, sql<{ mb: number }[]>`select (pg_database_size(current_database()) / 1048576)::int as mb`]);
  const Row = ({ title, on, status, keys, children, service }: { title: string; on: boolean; status: string; keys: string[]; children: React.ReactNode; service?: string }) => <section className="panel"><div className="flex flex-wrap items-center gap-3"><h2 className="text-xl">{title}</h2><span className={`tag ${on ? "bg-[#cfe8dc]" : "bg-[#fbeec2]"}`}>{status}</span></div><div className="mt-2 max-w-prose space-y-2 text-muted [overflow-wrap:anywhere]">{children}</div>{keys.length > 0 && <ul className="mt-3 space-y-1">{keys.map((k) => <li key={k}><code>{k}</code> <span className="hint">{process.env[k] ? "is set" : "is missing"}</span></li>)}</ul>}{service && on && <div className="mt-4"><ActionForm action={testService} submit="Test connection" button="btn btn-line btn-sm" className="space-y-3" hidden={{ service }} /></div>}</section>;
  const url = `${siteUrl()}/api/stripe/webhook`;
  return <><Head title="Setup">Keys are added in your hosting account, under Environment, and never shown here. After adding one, let the site redeploy and come back to test it.</Head><div className="space-y-5">
    <Row title="Payments (Stripe)" on={paymentsReady()} status={!paymentsReady() ? "Not connected" : paymentMode() === "live" ? "Live payments" : "Test mode"} keys={["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"]} service="stripe"><p>In Stripe, add a webhook endpoint with this address:</p><p className="flex flex-wrap items-center gap-3"><code className="rounded bg-mist px-2 py-1 text-ink [overflow-wrap:anywhere]">{url}</code><CopyButton text={url} /></p><p>Choose these events: checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed, refund.created, refund.updated, refund.failed.</p><p>{hook ? `Last message from Stripe: ${dateTime(hook.created_at)}.` : "No message from Stripe received yet."}</p></Row>
    <Row title="Email (Resend)" on={emailReady()} status={emailReady() ? "Key added" : "Not connected"} keys={["RESEND_API_KEY", "EMAIL_FROM"]} service="email"><p>Sends order confirmations, updates and password resets. You need your own domain, verified in Resend. Until then, customers see updates in their account, and you can create password reset links from a customer&rsquo;s page.</p></Row>
    <Row title="AI writing (Anthropic)" on={aiReady()} status={aiReady() ? "Key added" : "Not connected"} keys={["ANTHROPIC_API_KEY"]} service="ai"><p>Create a key at platform.claude.com and add a small amount of credit. Current model: {aiModel()}. Text you submit, including customer briefs, is sent to Anthropic to write the draft.</p></Row>
    <Row title="Storage" on={size.mb < 800} status={`${size.mb} MB used`} keys={[]}><p>Orders and uploaded files share your database. Check your provider&rsquo;s free limit, and delete old project files from finished orders if you get close.</p></Row></div></>;
}
