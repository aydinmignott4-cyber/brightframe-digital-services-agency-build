import Link from "next/link";
import { PageHead } from "@/components/page";
import { PortfolioCard } from "@/components/portfolio-card";
import { Empty } from "@/components/ui";
import { getPortfolio } from "@/lib/catalog";

export const metadata = { title: "Portfolio" };
export default async function Portfolio() {
  const work = await getPortfolio();
  return <><PageHead title="Portfolio">{work.length && work.every((w) => w.is_concept) ? "These are concept projects: we invented the businesses to show how we would approach the job." : work.some((w) => w.is_concept) ? "Pieces marked \"Concept project\" were designed for invented businesses, to show how we think. Everything else is client work." : "Work we've made for clients."}</PageHead>
    <div className="wrap">{work.length ? <div className="grid gap-x-10 gap-y-14 md:grid-cols-2">{work.map((w) => <PortfolioCard key={w.id} item={w} />)}</div> : <Empty title="New work is on its way" />}
      <Link href="/services" className="btn mt-14">Start your project</Link></div></>;
}
