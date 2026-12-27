import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/app/actions/auth";
import { ActionForm } from "@/components/client";
import { Single } from "@/components/page";
import { Field } from "@/components/ui";
import { currentUser } from "@/lib/auth";

export const metadata = { title: "Sign in" };
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "" } = await searchParams;
  const user = await currentUser();
  if (user) redirect(user.role === "admin" ? "/admin" : "/account");
  return <Single title="Sign in"><ActionForm action={login} submit="Sign in" hidden={{ next: String(next) }} wide><Field label="Email" name="email" type="email" autoComplete="email" required /><Field label="Password" name="password" type="password" autoComplete="current-password" required /></ActionForm>
    <p className="mt-6 space-y-2"><Link className="link block" href="/forgot">Forgot your password?</Link><Link className="link block" href={`/register${next ? `?next=${encodeURIComponent(String(next))}` : ""}`}>New here? Create an account</Link></p></Single>;
}
