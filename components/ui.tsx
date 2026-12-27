import Link from "next/link";
import type { ReactNode } from "react";
import { ORDER_STATUS, PAYMENT_STATUS, type OrderStatus, type PaymentStatus } from "@/lib/types";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 font-display text-[1.3rem] font-bold tracking-tight">
      <svg viewBox="0 0 24 24" className="size-7" aria-hidden="true">
        <path d="M2 9V2h7M15 2h7v7M22 15v7h-7M9 22H2v-7" fill="none" stroke={light ? "#ffd23f" : "#0f2b26"} strokeWidth="3" />
        <circle cx="12" cy="12" r="4" fill="#ffd23f" />
      </svg>
      Brightframe
    </span>
  );
}

export function Field({ label, name, hint, optional, children, ...rest }: { label: string; name: string; hint?: string; optional?: boolean; children?: ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = rest.id ?? `f-${name}`;
  return (
    <div>
      <label htmlFor={id} className="label">{label}{optional && <span className="font-normal text-muted"> (optional)</span>}</label>
      {children ?? <input {...rest} id={id} name={name} className="field" aria-describedby={hint ? id + "-h" : undefined} />}
      {hint && <p id={id + "-h"} className="hint mt-1">{hint}</p>}
    </div>
  );
}
export function Area({ label, name, hint, optional, ...rest }: { label: string; name: string; hint?: string; optional?: boolean } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = rest.id ?? `f-${name}`;
  return (
    <Field label={label} name={name} id={id} hint={hint} optional={optional}>
      <textarea rows={4} {...rest} id={id} name={name} className="field" aria-describedby={hint ? id + "-h" : undefined} />
    </Field>
  );
}
export function Check({ label, name, defaultChecked }: { label: string; name: string; defaultChecked?: boolean }) {
  return <label className="flex min-h-10 cursor-pointer items-center gap-2.5"><input type="checkbox" name={name} defaultChecked={defaultChecked} className="size-5 accent-leaf" />{label}</label>;
}

const TONE: Record<string, string> = {
  new: "bg-sun", in_review: "bg-sun", awaiting_payment: "bg-[#fbeec2]", pending: "bg-[#fbeec2]", unpaid: "bg-[#fbeec2]",
  completed: "bg-[#cfe8dc]", paid: "bg-[#cfe8dc]", rejected: "bg-alert-bg text-alert", failed: "bg-alert-bg text-alert",
};
export const StatusTag = ({ status }: { status: OrderStatus }) => <span className={`tag ${TONE[status] ?? ""}`}>{ORDER_STATUS[status]}</span>;
export const PayTag = ({ status }: { status: PaymentStatus }) => <span className={`tag ${TONE[status] ?? ""}`}>{PAYMENT_STATUS[status]}</span>;

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "alert" }) {
  return <div className={`rounded-lg px-4 py-3 ${tone === "alert" ? "bg-alert-bg text-alert" : "bg-mist"}`}>{children}</div>;
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-[#8ba096] px-6 py-10 text-center"><p className="font-display text-lg font-bold">{title}</p>{children && <div className="mx-auto mt-1 max-w-prose text-muted">{children}</div>}</div>;
}

/** Renders the simple "## heading / - list / paragraph" text used for the legal pages. */
export function RichText({ text }: { text: string }) {
  return (
    <div className="max-w-[42rem] space-y-4">
      {text.split(/\n(?=## )|\n{2,}/).map((b, i) => {
        const block = b.trim();
        if (block.startsWith("## ")) {
          const [h, ...rest] = block.slice(3).split("\n");
          return <section key={i} className="space-y-3 pt-4"><h2 className="text-2xl">{h}</h2>{rest.length > 0 && <Block text={rest.join("\n")} />}</section>;
        }
        return block ? <Block key={i} text={block} /> : null;
      })}
    </div>
  );
}
function Block({ text }: { text: string }) {
  const lines = text.split("\n");
  if (lines.every((l) => l.startsWith("- "))) return <ul className="list-disc space-y-1 pl-5">{lines.map((l) => <li key={l}>{l.slice(2)}</li>)}</ul>;
  return <p className="whitespace-pre-line">{text}</p>;
}
export const Back = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className="link text-[.9375rem]">Back to {children}</Link>;
