import { PageHead } from "@/components/page";
import { RichText } from "@/components/ui";
import { getContent } from "@/lib/content";

export const metadata = { title: "Privacy policy" };
export default async function Page() {
  const c = await getContent();
  return <><PageHead title="Privacy policy" /><div className="wrap"><RichText text={c("privacy")} /></div></>;
}
