import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cancelOrder, pay } from "@/app/actions/orders";
import { ActionForm, Uploader } from "@/components/client";
import { BriefList, FileList } from "@/components/order-parts";
import { Notice } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { uuid } from "@/lib/form";
import { paymentMode, paymentsReady } from "@/lib/stripe";
import type { FileRow, Order } from "@/lib/types";
import { money } from "@/lib/util";

export const metadata = { title: "Checkout", robots: { index: false } };
export default async function Checkout({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ cancelled?: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/checkout/${id}`);
  if (!uuid.safeParse(id).success) notFound();
  const [o] = await sql<Order[]>`select * from orders where id = ${id} and user_id = ${user.id}`;
  if (!o) notFound();
  if (o.status !== "awaiting_payment" || o.payment_status === "pending") redirect(`/account/orders/${o.id}`);
  const files = await sql<FileRow[]>`select id, order_id, kind, name, mime, size, url, created_at from files where order_id = ${o.id} order by created_at`;
  const ready = paymentsReady();
  return <div className="wrap pt-14"><h1 className="text-4xl sm:text-5xl">Review and pay</h1>
    <div className="mt-9 grid items-start gap-10 lg:grid-cols-[1.7fr_1fr]">
      <div className="space-y-8">{(await searchParams).cancelled && <Notice>You left the payment page, and nothing was charged. Your order is saved here.</Notice>}
        <section><h2 className="mb-4 text-2xl">Your brief</h2><BriefList brief={o.brief} /></section>
        <section><h2 className="mb-4 text-2xl">Your files</h2>{files.length > 0 && <div className="mb-4"><FileList files={files} /></div>}<Uploader order={o.id} label={files.length ? "Add more files" : "Add files"} /></section></div>
      <aside className="panel space-y-4 lg:sticky lg:top-6"><p className="text-muted">Order {o.number}</p><h2 className="text-2xl">{o.service_name}, {o.package_name}</h2>
        <dl className="space-y-1.5"><div className="flex justify-between"><dt>Price</dt><dd>{money(o.subtotal_cents)}</dd></div>{o.discount_cents > 0 && <div className="flex justify-between text-leaf"><dt>Discount {o.discount_code}</dt><dd>-{money(o.discount_cents)}</dd></div>}<div className="flex justify-between border-t border-line pt-2 text-xl font-bold"><dt>Total</dt><dd>{money(o.total_cents)}</dd></div></dl>
        {ready ? <><ActionForm action={pay} submit={`Pay ${money(o.total_cents)}`} hidden={{ id: o.id }} wide /><p className="hint">You&rsquo;ll pay on Stripe&rsquo;s secure page. We never see your card number.</p>{paymentMode() === "test" && <Notice>Test mode: no real money moves. Use card 4242 4242 4242 4242 with any future date.</Notice>}</> : <Notice>Online payment isn&rsquo;t switched on yet. Your order is saved, and we&rsquo;ll contact you about payment. <Link className="link" href={`/account/orders/${o.id}`}>View your order</Link></Notice>}
        <p className="hint">By paying you agree to our <Link className="link" href="/terms">terms</Link>.</p>
        <ActionForm action={cancelOrder} submit="Cancel this order" button="link text-[.9375rem]" hidden={{ id: o.id }} confirm="Cancel this order? Nothing has been charged." /></aside></div></div>;
}
