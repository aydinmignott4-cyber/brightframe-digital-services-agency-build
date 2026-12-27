import "server-only";
import { cache } from "react";
import { sql } from "./db";
import { money } from "./util";
import type { Package, PortfolioItem, Service } from "./types";

export type FullService = Service & { packages: Package[] };
/** Everything customers can buy right now. */
export const getCatalog = cache(async (): Promise<FullService[]> => {
  const [services, packages] = await Promise.all([
    sql<Service[]>`select * from services where active order by sort, id`,
    sql<Package[]>`select * from packages where active order by sort, price_cents`,
  ]);
  return services.map((s) => ({ ...s, packages: packages.filter((p) => p.service_id === s.id) })).filter((s) => s.packages.length);
});
export const getService = async (slug: string) => (await getCatalog()).find((s) => s.slug === slug) ?? null;
export const from = (s: FullService) => Math.min(...s.packages.map((p) => p.price_cents));
/** Current starting prices for message templates, so they never quote an old price. */
export async function priceVars() {
  const c = await getCatalog();
  const p = (slug: string) => { const s = c.find((x) => x.slug === slug); return s ? money(from(s)) : "[PRICE]"; };
  return { website_price: p("website-creation"), social_price: p("social-media-graphics"), logo_price: p("logo-design") };
}
export const getPortfolio = () => sql<PortfolioItem[]>`select * from portfolio where active order by sort, id`;
