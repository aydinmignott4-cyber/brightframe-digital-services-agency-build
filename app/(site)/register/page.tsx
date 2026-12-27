import Link from "next/link";
import { redirect } from "next/navigation";
import { register } from "@/app/actions/auth";
import { ActionForm } from "@/components/client";
import { Single } from "@/components/page";
import { Field } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { safeNext } from "@/lib/util";

export const metadata = { title: "Create an account" };
export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "" } = await searchParams;
  if (await currentUser()) redirect(safeNext(next));
  return <Single title="Create an account" intro={next.startsWith("/order") ? "It takes a minute. Your order, files and messages will all be kept here." : "Follow your orders, share files and message us in one place."}>
    <ActionForm action={register} submit="Create account" hidden={{ next: String(next) }} wide><Field label="Your name" name="name" autoComplete="name" required maxLength={100} /><Field label="Email" name="email" type="email" autoComplete="email" required /><Field label="Password" name="password" type="password" autoComplete="new-password" required minLength={10} hint="At least 10 characters." /><Field label="Business name" name="business_name" optional autoComplete="organization" maxLength={150} /><Field label="Phone" name="phone" type="tel" optional autoComplete="tel" maxLength={40} />
      <p className="hint">By creating an account you agree to our <Link className="link" href="/terms">terms</Link> and <Link className="link" href="/privacy">privacy policy</Link>.</p></ActionForm>
    <p className="mt-6"><Link className="link" href={`/login${next ? `?next=${encodeURIComponent(String(next))}` : ""}`}>Already have an account? Sign in</Link></p></Single>;
}
