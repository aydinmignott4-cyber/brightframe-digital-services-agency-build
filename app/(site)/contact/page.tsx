import { contact } from "@/app/actions/orders";
import { ActionForm } from "@/components/client";
import { Area, Field } from "@/components/ui";
import { getContent } from "@/lib/content";

export const metadata = { title: "Contact" };
export default async function Contact() {
  const c = await getContent();
  return <div className="wrap grid gap-12 pt-14 sm:pt-20 lg:grid-cols-2"><div><h1 className="text-[clamp(2.4rem,6vw,4rem)] font-extrabold">Tell us what you&rsquo;re working on</h1><p className="mt-5 max-w-md text-xl text-muted">A sentence or two is enough. We&rsquo;ll reply by email with a suggestion and a price.</p>
    {(c("contact_email") || c("contact_phone")) && <p className="mt-6 space-y-1">{c("contact_email") && <a className="link block" href={`mailto:${c("contact_email")}`}>{c("contact_email")}</a>}{c("contact_phone") && <a className="link block" href={`tel:${c("contact_phone").replace(/[^\d+]/g, "")}`}>{c("contact_phone")}</a>}</p>}</div>
    <div className="panel sm:p-8"><ActionForm action={contact} submit="Send message" reset>
      <Field label="Your name" name="name" autoComplete="name" required maxLength={100} /><Field label="Email" name="email" type="email" autoComplete="email" required /><Field label="Business name" name="business" optional autoComplete="organization" maxLength={150} />
      <Area label="How can we help?" name="body" required rows={6} maxLength={5000} />
      <div className="hidden" aria-hidden="true"><label>Leave this empty<input name="company_url" tabIndex={-1} autoComplete="off" /></label></div></ActionForm></div></div>;
}
