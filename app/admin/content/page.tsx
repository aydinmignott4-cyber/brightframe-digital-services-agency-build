import { saveContent } from "@/app/actions/admin";
import { Head } from "@/components/admin-ui";
import { ActionForm } from "@/components/client";
import { FaqEditor } from "@/components/faq-editor";
import { Area, Field } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { getContent, getFaqs } from "@/lib/content";
export const metadata = { title: "Website content" };
export default async function Content() {
  await requireAdmin();
  const [c, faqs] = await Promise.all([getContent(), getFaqs()]);
  return <><Head title="Website content" /><div className="space-y-6">
    <section className="panel"><h2 className="mb-4 text-xl">Contact details</h2><ActionForm action={saveContent}><div className="grid gap-4 sm:grid-cols-2"><Field label="Public email" name="contact_email" type="email" defaultValue={c("contact_email")} optional hint="Order alerts also go here." /><Field label="Public phone" name="contact_phone" defaultValue={c("contact_phone")} optional /><Field label="Postal address" name="postal_address" defaultValue={c("postal_address")} optional hint="Shown on the site and required in marketing emails. A PO box is fine." /><Field label="Your name in messages" name="sender_name" defaultValue={c("sender_name")} optional /></div></ActionForm></section>
    <section className="panel"><h2 className="mb-4 text-xl">Home page</h2><ActionForm action={saveContent}><Field label="Announcement bar" name="announcement" defaultValue={c("announcement")} optional hint="Leave empty to hide it." maxLength={200} /><Field label="Headline" name="hero_title" defaultValue={c("hero_title")} required maxLength={120} /><Area label="Intro" name="hero_text" defaultValue={c("hero_text")} rows={3} required /></ActionForm></section>
    <section className="panel"><h2 className="mb-4 text-xl">About page</h2><ActionForm action={saveContent}><Field label="Headline" name="about_title" defaultValue={c("about_title")} required /><Area label="Text" name="about_text" defaultValue={c("about_text")} rows={10} required /></ActionForm></section>
    <section className="panel"><h2 className="mb-4 text-xl">Questions and answers</h2><FaqEditor initial={faqs} /></section>
    <section className="panel"><h2 className="mb-1 text-xl">Policies</h2><p className="mb-4 text-muted">These are plain-language starting points, not legal advice. Have a lawyer check them if you can. Start a line with ## for a heading.</p><ActionForm action={saveContent} submit="Save policies"><Area label="Privacy policy" name="privacy" defaultValue={c("privacy")} rows={14} required /><Area label="Terms and conditions" name="terms" defaultValue={c("terms")} rows={14} required /></ActionForm></section></div></>;
}
