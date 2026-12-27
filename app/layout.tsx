import type { Metadata, Viewport } from "next";
import "./globals.css";
import { siteUrl } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Brightframe Digital: websites, logos and graphics for small businesses", template: "%s | Brightframe Digital" },
  description: "Fixed-price websites, logos, flyers and social media graphics for small businesses. Order online and follow the work as it happens.",
  openGraph: { siteName: "Brightframe Digital", type: "website" },
};
export const viewport: Viewport = { themeColor: "#0f2b26" };

export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
