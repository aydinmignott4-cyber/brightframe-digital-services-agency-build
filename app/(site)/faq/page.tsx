import Link from "next/link";
import { PageHead } from "@/components/page";
import { getFaqs } from "@/lib/content";

export const metadata = { title: "Questions and answers" };
export default async function Faq() {
  const faqs = await getFaqs();
  return <><PageHead title="Questions and answers" /><div className="wrap"><div className="max-w-3xl border-t-2 border-ink">{faqs.map((f) => <details key={f.q} className="group border-b border-line"><summary className="flex list-none items-center justify-between gap-6 py-5 font-display text-xl font-bold [&::-webkit-details-marker]:hidden">{f.q}<span aria-hidden="true" className="text-3xl leading-none font-normal transition-transform group-open:rotate-45">+</span></summary><p className="max-w-prose pb-6 whitespace-pre-line text-muted">{f.a}</p></details>)}</div>
    <p className="mt-8">Something else? <Link href="/contact" className="link">Send us a message</Link>.</p></div></>;
}
