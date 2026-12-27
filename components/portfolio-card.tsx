import { Art } from "./art";
import type { PortfolioItem } from "@/lib/types";

export function PortfolioCard({ item }: { item: PortfolioItem }) {
  return (
    <figure>
      <div className="zoom aspect-[4/3] overflow-hidden bg-mist">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {item.file_id ? <img src={`/api/files/${item.file_id}`} alt={`${item.title}: ${item.category}`} loading="lazy" className="h-full w-full object-cover" /> : <Art name={item.art ?? "site"} />}
      </div>
      <figcaption className="mt-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h3 className="text-xl">{item.title}</h3>{item.is_concept && <span className="tag">Concept project</span>}</div>
        <p className="text-muted">{item.category}</p>
        <p className="mt-1.5 max-w-prose">{item.description}</p>
        {item.link && <a href={item.link} className="link mt-1 inline-block" target="_blank" rel="noopener noreferrer">Visit {item.title}</a>}
      </figcaption>
    </figure>
  );
}
