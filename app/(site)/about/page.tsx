import Link from "next/link";
import { Art } from "@/components/art";
import { getContent } from "@/lib/content";

export const metadata = { title: "About" };
export default async function About() {
  const c = await getContent();
  return <div className="wrap grid gap-12 pt-14 sm:pt-20 lg:grid-cols-[1.3fr_1fr]"><div><h1 className="text-[clamp(2.4rem,6vw,4rem)] font-extrabold">{c("about_title")}</h1><p className="mt-7 max-w-prose text-lg whitespace-pre-line">{c("about_text")}</p>
    <div className="mt-9 flex flex-wrap gap-3"><Link href="/services" className="btn">See services</Link><Link href="/contact" className="btn btn-line">Send a message</Link></div></div>
    <div className="grid content-start gap-5"><div className="aspect-[4/3] overflow-hidden"><Art name="brand" /></div><div className="aspect-[4/3] overflow-hidden"><Art name="logo" /></div><p className="hint">Concept work for invented businesses.</p></div></div>;
}
