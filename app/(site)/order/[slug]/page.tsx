import { notFound } from "next/navigation";
import { OrderForm } from "@/components/order-form";
import { Back } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getService } from "@/lib/catalog";

export const metadata = { title: "Place an order", robots: { index: false } };
export default async function OrderPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ package?: string }> }) {
  const { slug } = await params, { package: pkg } = await searchParams;
  const s = await getService(slug);
  if (!s) notFound();
  const chosen = s.packages.find((p) => String(p.id) === pkg) ?? s.packages[0];
  const user = await requireUser(`/order/${s.slug}?package=${chosen.id}`);
  return <div className="wrap pt-8"><Back href={`/services/${s.slug}`}>{s.name.toLowerCase()}</Back><h1 className="mt-5 text-4xl sm:text-5xl">{s.name}</h1><p className="mt-2 text-lg text-muted">Tell us about the job. You can review everything before you pay.</p>
    <OrderForm packages={s.packages} initial={chosen.id} business={user.business_name} /></div>;
}
