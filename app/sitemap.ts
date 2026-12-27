import { getCatalog } from "@/lib/catalog";
import { siteUrl } from "@/lib/util";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  return ["", "/services", "/pricing", "/portfolio", "/about", "/faq", "/contact", "/privacy", "/terms", ...(await getCatalog()).map((s) => `/services/${s.slug}`)].map((p) => ({ url: siteUrl() + p }));
}
