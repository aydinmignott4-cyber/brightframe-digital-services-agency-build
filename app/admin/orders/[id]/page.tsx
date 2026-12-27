import Link from "next/link";
import { notFound } from "next/navigation";
import { addDeliveryLink, deleteFile, recordManualPayment, refund, replyToCustomer, saveNotes, setStatus } from "@/app/actions/admin";
import { AiBox } from "@/components/ai-box";
import { ActionForm, Uploader } from "@/components/client";
import { BriefList, FileList, Thread, Timeline } from "@/components/order-parts";
import { Area, Back, Field, Notice, PayTag, StatusTag } from "@/components/ui";
import { aiReady } from "@/lib/ai";
import { requireAdmin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { uuid } from "@/lib/form";
import { ORDER_STATUS, type FileRow, type Message, type Order } from "@/lib/types";
import { date, money } from "@/lib/util";

export const metadata = { title: "Order" };
export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const [o] = await sql<(Order & { name: string; email: string; phone: string })[]>`select o.*, u.name, u.email, u.phone from orders o join users u on u.id = o.user_id where o.id = ${id}`;
  if (!o) notFound();
  const [files, messages, events, payments] = await Promise.all([
    sql<FileRow[]>`select id, order_id, kind, name, mime, size, url, created_at from files where order_id = ${id} order by created_at`,
    sql<Message[]>`select * from messages where order_id = ${id} order by id`,
    sql<{ id: string; message: string; internal: boolean; created_at: Date }[]>`select * from order_events where order_id = ${id} order by id desc`,
    sql<{ id: string; kind: string; method: string; amount_cents: number; reference: string | null; created_at: Date }[]>`select * from payments where order_id = ${id} order by id`,
    sql`update messages set read_at = now() where order_id = ${id} and not from_admin and read_at is null`,
  ]);
  const done = files.filter((f) => f.kind === "deliverable"), sent = files.filter((f) => f.kind === "customer");
  const left = o.total_cents - o.refunded_cents;
  const b = o.brief;
  const context = [`Order: ${o.service_name}, ${o.package_name}`, `Business: ${b.business_name}${b.industry ? ` (${b.industry})` : ""}`, `About: ${b.about}`, `Needs: ${b.needs}`, b.style && `Style: ${b.style}`, b.deadline && `Deadline: ${b.deadline}`, `Customer's first name: ${o.name.split(" ")[0]}`, `Order status: ${ORDER_STATUS[o.status]}${o.due_at ? `, due ${date(o.due_at)}` : ""}`, ...(messages.length ? ["Recent messages:", ...messages.slice(-6).map((m) => `${m.from_admin ? "Me" : "Customer"}: ${m.body}`)] : [])].filter(Boolean).join("\n");
  const del = (f: FileRow) => <ActionForm action={deleteFile} submit="Delete" button="link min-h-10 text-alert" className="" hidden={{ file: f.id }} confirm={`Delete ${f.name}?`} />;
  return <><Back href="/admin/orders">orders</Back>
    <div className="mt-4 flex flex-wrap items-center gap-3"><h1 className="text-3xl sm:text-4xl">{b.business_name}</h1><StatusTag status={o.status} /><PayTag status={o.payment_status} /></div><p className="mt-1.5 text-muted">{o.number}, {o.service_name}, {o.package_name}, {money(o.total_cents)}{o.due_at ? `, due ${date(o.due_at)}` : ""}</p>
    <div className="mt-7 grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]"><div className="space-y-6">
      {o.status === "new" ? <section className="panel frame" style={{ "--frame-gap": "-3px" } as React.CSSProperties}><h2 className="text-xl">Take this order?</h2><p className="mt-1 mb-4 text-muted">Accepting starts the {o.delivery_days}-day delivery clock. The customer is told either way.</p><div className="grid gap-4 sm:grid-cols-2"><ActionForm action={setStatus} submit="Accept order" hidden={{ id: o.id, status: "accepted" }} wide /><ActionForm action={setStatus} submit="Decline order" button="btn btn-danger" hidden={{ id: o.id, status: "rejected" }} confirm="Decline this order? You'll then need to refund the customer." wide /></div></section>
        : <section className="panel"><h2 className="mb-4 text-xl">Update status</h2>{o.paid_at ? <ActionForm action={setStatus} submit="Update and notify customer" hidden={{ id: o.id }}><Field label="Status" name="status"><select id="f-status" name="status" className="field" defaultValue={o.status}>{(["new", "accepted", "in_progress", "in_review", "completed", "rejected", "cancelled"] as const).map((s) => <option key={s} value={s}>{ORDER_STATUS[s]}{s === "in_review" ? " (sends the finished work)" : ""}</option>)}</select></Field><Area label="Note to the customer" name="note" optional rows={2} maxLength={2000} /></ActionForm> : <div className="space-y-4">{o.status === "awaiting_payment" ? <><p className="text-muted">Waiting for payment. If you were paid another way, record it here.</p><ActionForm action={recordManualPayment} submit={`Record ${money(o.total_cents)} payment`} hidden={{ id: o.id }} confirm="Only do this if you've received the money. Continue?"><Field label="How were you paid?" name="method" placeholder="Cash, bank transfer, PayPal" required maxLength={40} /></ActionForm><ActionForm action={setStatus} submit="Cancel order" button="btn btn-danger btn-sm" hidden={{ id: o.id, status: "cancelled" }} confirm="Cancel this unpaid order?" /></> : <p className="text-muted">This order was closed without payment.</p>}</div>}</section>}
      <section className="panel"><h2 className="mb-4 text-xl">Brief</h2><BriefList brief={b} />{sent.length > 0 && <div className="mt-5"><h3 className="mb-2 text-base">Files from the customer</h3><FileList files={sent} action={del} /></div>}</section>
      <section className="panel"><h2 className="mb-1 text-xl">Finished work</h2><p className="mb-4 text-muted">The customer sees these once you set the status to &ldquo;{ORDER_STATUS.in_review}&rdquo;.</p>{done.length > 0 && <div className="mb-4"><FileList files={done} action={del} /></div>}<Uploader order={o.id} label="Upload finished files" /><details className="mt-4"><summary className="link">Add a link instead</summary><div className="mt-3"><ActionForm action={addDeliveryLink} submit="Add link" reset hidden={{ id: o.id }}><Field label="Label" name="name" placeholder="Your new website" required /><Field label="Link" name="url" type="url" placeholder="https://" required hint="For live websites, or files over 10 MB kept in Google Drive or Dropbox." /></ActionForm></div></details></section>
      <section className="panel" id="messages"><h2 className="mb-4 text-xl">Messages</h2>{messages.length > 0 && <div className="mb-5"><Thread messages={messages} mine="admin" /></div>}<ActionForm action={replyToCustomer} submit="Send to customer" reset hidden={{ id: o.id }}><Area label="Reply" name="body" id="reply" required rows={5} maxLength={5000} /></ActionForm></section>
      <section className="panel"><h2 className="mb-1 text-xl">AI help with this order</h2><p className="mb-4 text-muted">Drafts are only for you. Nothing is sent until you put it in the reply box and send it.</p><AiBox ready={aiReady()} tools={["reply", "organize", "ideas", "captions", "webcopy", "description"]} notes={context} order={o.id} fillTarget="reply" /></section></div>
      <div className="space-y-6"><section className="panel"><h2 className="mb-2 text-xl">Customer</h2><p><Link href={`/admin/customers/${o.user_id}`} className="link">{o.name}</Link></p><p><a className="link [overflow-wrap:anywhere]" href={`mailto:${o.email}`}>{o.email}</a></p>{o.phone && <p><a className="link" href={`tel:${o.phone.replace(/[^\d+]/g, "")}`}>{o.phone}</a></p>}</section>
        <section className="panel"><h2 className="mb-3 text-xl">Payment</h2><dl className="space-y-1"><div className="flex justify-between"><dt>Price</dt><dd>{money(o.subtotal_cents)}</dd></div>{o.discount_cents > 0 && <div className="flex justify-between"><dt>Discount {o.discount_code}</dt><dd>-{money(o.discount_cents)}</dd></div>}<div className="flex justify-between font-bold"><dt>Total</dt><dd>{money(o.total_cents)}</dd></div>{payments.map((p) => <div key={p.id} className="border-t border-line pt-1"><div className="flex justify-between"><dt>{p.kind === "refund" ? "Refund" : "Paid"} by {p.method}, {date(p.created_at)}</dt><dd>{p.kind === "refund" ? "-" : ""}{money(p.amount_cents)}</dd></div>{p.reference && <p className="hint [overflow-wrap:anywhere]">{p.reference}</p>}</div>)}</dl>
          {o.paid_at && left > 0 && <details className="mt-4"><summary className="link">Refund this customer</summary><div className="mt-3">{!o.stripe_payment_intent && <Notice>This wasn&rsquo;t paid through Stripe. Recording a refund here doesn&rsquo;t move any money.</Notice>}<ActionForm action={refund} submit="Refund" button="btn btn-danger" className="mt-3 space-y-3" hidden={{ id: o.id }} confirm="Refund this amount to the customer? This can't be undone."><Field label="Amount" name="amount" inputMode="decimal" defaultValue={(left / 100).toFixed(2)} required hint={`Up to ${money(left)}`} /></ActionForm></div></details>}</section>
        <section className="panel"><h2 className="mb-3 text-xl">Private notes</h2><ActionForm action={saveNotes} submit="Save notes" button="btn btn-line btn-sm" hidden={{ id: o.id }}><Area label="Only you can see these" name="admin_notes" defaultValue={o.admin_notes} rows={4} /></ActionForm></section>
        <section className="panel"><h2 className="mb-4 text-xl">History</h2><Timeline events={events} /></section></div></div></>;
}
