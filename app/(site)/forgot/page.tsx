import { forgot } from "@/app/actions/auth";
import { ActionForm } from "@/components/client";
import { Single } from "@/components/page";
import { Field } from "@/components/ui";

export const metadata = { title: "Reset your password" };
export default function Forgot() {
  return <Single title="Reset your password" intro="Enter your email and we'll send a link to choose a new one."><ActionForm action={forgot} submit="Send reset link" wide><Field label="Email" name="email" type="email" autoComplete="email" required /></ActionForm></Single>;
}
