import { resetPassword } from "@/app/actions/auth";
import { ActionForm } from "@/components/client";
import { Single } from "@/components/page";
import { Field } from "@/components/ui";

export const metadata = { title: "Choose a new password", referrer: "no-referrer" as const };
export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return <Single title="Choose a new password"><ActionForm action={resetPassword} submit="Save password" hidden={{ token: String(token) }} wide><Field label="New password" name="password" type="password" autoComplete="new-password" required minLength={10} hint="At least 10 characters." /></ActionForm></Single>;
}
