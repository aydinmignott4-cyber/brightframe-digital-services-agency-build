import { Head } from "@/components/admin-ui";
import { Finder } from "@/components/finder";
import { requireAdmin } from "@/lib/auth";
import { BUSINESS_TYPES } from "@/lib/prospects";
export const metadata = { title: "Find businesses" };
export default async function FinderPage() {
  await requireAdmin();
  return <><Head title="Find businesses">Searches OpenStreetMap for real businesses with no website listed. Some will have one that isn&rsquo;t on the map, so look each one up before you write.</Head><Finder types={Object.entries(BUSINESS_TYPES).map(([k, v]) => [k, v.label])} /></>;
}
