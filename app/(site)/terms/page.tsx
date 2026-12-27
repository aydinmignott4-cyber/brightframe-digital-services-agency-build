import { PageHead } from "@/components/page";
import { RichText } from "@/components/ui";
import { getContent } from "@/lib/content";

export const metadata = { title: "Terms and conditions" };
export default async function Page() {
  const c = await getContent();
  return <><PageHead title="Terms and conditions" /><div className="wrap"><RichText text={c("terms")} /></div></>;
}
