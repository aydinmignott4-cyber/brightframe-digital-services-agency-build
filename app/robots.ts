import { siteUrl } from "@/lib/util";
export default function robots() {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/checkout", "/order", "/api"] }, sitemap: `${siteUrl()}/sitemap.xml` };
}
