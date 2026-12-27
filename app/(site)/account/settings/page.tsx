import { changePassword, updateProfile } from "@/app/actions/auth";
import { ActionForm } from "@/components/client";
import { Back, Field } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Settings" };
export default async function Settings() {
  const u = await requireUser("/account/settings");
  return <div className="wrap pt-8"><Back href={u.role === "admin" ? "/admin" : "/account"}>{u.role === "admin" ? "dashboard" : "my orders"}</Back><h1 className="mt-5 text-4xl">Settings</h1><div className="mt-8 grid items-start gap-8 lg:grid-cols-2">
    <section className="panel"><h2 className="mb-4 text-2xl">Your details</h2><ActionForm action={updateProfile}><p>Email: {u.email}</p><Field label="Name" name="name" defaultValue={u.name} required /><Field label="Business name" name="business_name" defaultValue={u.business_name} optional /><Field label="Phone" name="phone" type="tel" defaultValue={u.phone} optional /></ActionForm></section>
    <section className="panel"><h2 className="mb-4 text-2xl">Password</h2><ActionForm action={changePassword} submit="Change password" reset><Field label="Current password" name="current" type="password" autoComplete="current-password" required /><Field label="New password" name="password" type="password" autoComplete="new-password" minLength={10} required hint="At least 10 characters." /></ActionForm></section></div></div>;
}
