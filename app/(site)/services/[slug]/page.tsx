import { notFound } from "next/navigation";
import { Art } from "@/components/art";
import { Packages } from "@/components/packages";
import { Back } from "@/components/ui";
import { getService } from "@/lib/catalog";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) {
  const s = await getService((await params).slug);
  return s ? { title: s.name, description: s.description } : {};
}
export default async function ServicePage({ params }: P) {
  const s = await getService((await params).slug);
  if (!s) notFound();
  return <div className="wrap pt-8"><Back href="/services">services</Back>
    <div className="mt-6 grid items-center gap-10 lg:grid-cols-2"><div><h1 className="text-[clamp(2.4rem,5.5vw,3.75rem)] font-extrabold">{s.name}</h1><p className="mt-4 font-display text-2xl leading-snug">{s.tagline}</p><p className="mt-4 max-w-prose text-lg text-muted">{s.description}</p></div>
      <figure><div className="aspect-[4/3] overflow-hidden"><Art name={s.art} /></div><figcaption className="hint mt-2">Concept work for an invented business.</figcaption></figure></div>
    <h2 className="mt-16 mb-8 text-3xl">Choose a package</h2><Packages service={s} /></div>;
}
