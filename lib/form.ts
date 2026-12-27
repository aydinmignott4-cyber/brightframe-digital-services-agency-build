import { z } from "zod";

export const text = (max: number, label = "This field") => z.string().trim().min(1, `${label} is required.`).max(max, `${label} is too long.`);
export const optional = (max: number) => z.string().trim().max(max, "One of the fields is too long.").default("");
export const email = z.string().trim().toLowerCase().max(200).pipe(z.email("Enter a valid email address."));
export const optionalEmail = z.string().trim().toLowerCase().max(200).refine((v) => !v || z.email().safeParse(v).success, "Enter a valid email address.").default("");
export const optionalUrl = z.string().trim().max(500).refine((v) => !v || /^https?:\/\/\S+$/i.test(v), "Links must start with http:// or https://").default("");
export const password = z.string().min(10, "Use at least 10 characters for your password.").max(200);
/** "49" or "49.50" -> 4950 */
export const dollars = (label = "Amount") => z.string().trim().regex(/^\$?\d{1,6}(\.\d{1,2})?$/, `${label} must be a number like 49 or 49.50.`)
  .transform((v) => Math.round(parseFloat(v.replace("$", "")) * 100));
export const int = (min: number, max: number, label: string) => z.coerce.number(`${label} must be a number.`).int().min(min, `${label} must be at least ${min}.`).max(max, `${label} must be ${max} or less.`);
export const uuid = z.uuid("That item could not be found.");
export const check = z.string().optional().transform((v) => v === "on" || v === "true");

export function parse<T extends z.ZodType>(schema: T, form: FormData): { data: z.infer<T>; error?: undefined } | { data?: undefined; error: string } {
  const r = schema.safeParse(Object.fromEntries([...form.entries()].filter(([k, v]) => typeof v === "string" && !k.startsWith("$"))));
  return r.success ? { data: r.data } : { error: r.error.issues[0].message };
}
