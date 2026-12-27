import Link from "next/link";
import { Art } from "@/components/art";
import { Compare } from "@/components/compare";
import { PortfolioCard } from "@/components/portfolio-card";
import { getContent, getFaqs } from "@/lib/content";
import { from, getCatalog, getPortfolio } from "@/lib/catalog";
import { money } from "@/lib/util";

export default async function Home() {
  const [c, services, work, faqs] = await Promise.all([getContent(), getCatalog(), getPortfolio(), getFaqs()]);
  return (
    <>
      <section className="overflow-hidden bg-ink text-white">
        <div className="wrap grid items-center gap-x-16 gap-y-14 py-14 lg:grid-cols-[1.1fr_1fr] lg:py-20">
          <div>
            <h1 className="text-[clamp(2.6rem,6.4vw,4.75rem)] font-extrabold">{c("hero_title")}</h1>
            <p className="mt-6 max-w-[34rem] text-xl text-[#d5e2dc]">{c("hero_text")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/services" className="btn">Choose a service</Link>
              <Link href="/contact" className="btn bg-transparent text-white shadow-[inset_0_0_0_1.5px_#fff] hover:bg-ink-2">Ask a question</Link>
            </div>
          </div>
          <div className="px-4 lg:px-2"><Compare /></div>
        </div>
      </section>

      <section className="wrap pt-20">
        <h2 className="text-4xl sm:text-5xl">What we make</h2>
        <ul className="mt-8 border-t-2 border-ink">
          {services.map((s) => (
            <li key={s.id} className="border-b border-line">
              <Link href={`/services/${s.slug}`} className="group grid grid-cols-[5.5rem_1fr] items-center gap-x-5 py-4 transition-colors hover:bg-mist sm:grid-cols-[8rem_1fr_auto] sm:gap-x-8 sm:pr-5">
                <span className="aspect-[4/3] overflow-hidden"><Art name={s.art} /></span>
                <span><span className="block font-display text-xl leading-tight font-bold underline-offset-4 group-hover:underline sm:text-2xl">{s.name}</span><span className="mt-1 block text-muted">{s.tagline}</span><span className="mt-1 block font-semibold sm:hidden">From {money(from(s))}</span></span>
                <span className="hidden font-display text-2xl font-bold sm:block"><span className="font-sans text-base font-normal text-muted">from </span>{money(from(s))}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap pt-24">
        <h2 className="text-4xl sm:text-5xl">How an order goes</h2>
        <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {[["Choose a package", "The price, delivery time and what you get are all listed before you pay."], ["Tell us about it", "Answer a few questions and add your photos, logo or notes."], ["Follow the work", "Your account shows each step. Message us there any time."], ["Approve and download", "Ask for changes if you need them, then take your finished files."]].map(([t, d], i) => (
            <li key={t}><span className="grid size-11 place-items-center bg-sun font-display text-xl font-extrabold">{i + 1}</span><h3 className="mt-4 text-xl">{t}</h3><p className="mt-1.5 text-muted">{d}</p></li>
          ))}
        </ol>
      </section>

      {work.length > 0 && <section className="wrap pt-24">
        <div className="flex flex-wrap items-end justify-between gap-4"><h2 className="text-4xl sm:text-5xl">How we design</h2><Link href="/portfolio" className="link">See the whole portfolio</Link></div>
        <div className="mt-8 grid gap-10 md:grid-cols-2">{work.slice(0, 4).map((w) => <PortfolioCard key={w.id} item={w} />)}</div>
      </section>}

      {faqs.length > 0 && <section className="wrap grid gap-8 pt-24 lg:grid-cols-[1fr_1.6fr]">
        <div><h2 className="text-4xl sm:text-5xl">Before you order</h2><Link href="/faq" className="link mt-4 inline-block">All questions and answers</Link></div>
        <dl className="space-y-7">{faqs.slice(0, 4).map((f) => <div key={f.q}><dt className="font-display text-xl font-bold">{f.q}</dt><dd className="mt-1 max-w-prose text-muted">{f.a}</dd></div>)}</dl>
      </section>}

      <section className="wrap pt-24">
        <div className="bg-sun px-6 py-12 sm:px-12 sm:py-16"><h2 className="max-w-2xl text-4xl sm:text-5xl">Not sure what you need?</h2><p className="mt-4 max-w-xl text-lg">Tell us what your business does and what isn&rsquo;t working. We&rsquo;ll suggest the smallest package that fixes it.</p><Link href="/contact" className="btn btn-dark mt-7">Send a message</Link></div>
      </section>
    </>
  );
}
