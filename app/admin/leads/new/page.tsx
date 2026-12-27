import { LeadForm } from "@/components/lead-form";
import { Back } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
export const metadata = { title: "Add a lead" };
export default async function NewLead() {
  await requireAdmin();
  return <><Back href="/admin/leads">leads</Back><h1 className="mt-4 mb-6 text-3xl">Add a lead</h1><section className="panel max-w-3xl"><LeadForm /></section></>;
}
