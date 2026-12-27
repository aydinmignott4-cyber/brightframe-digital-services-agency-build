"use client";
import Link from "next/link";
import { startTransition, useActionState } from "react";
import { trackOrder } from "@/app/actions/orders";
import { Field } from "./ui";
import { date } from "@/lib/util";

export function TrackForm() {
  const [state, dispatch, busy] = useActionState(trackOrder, {});
  return <form className="space-y-4" action={dispatch} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startTransition(() => dispatch(f)); }}>
    <Field label="Order number" name="number" required placeholder="BF-" autoCapitalize="characters" autoComplete="off" /><Field label="Email used for the order" name="email" type="email" autoComplete="email" required />
    <button className="btn w-full" disabled={busy}>{busy ? "Looking..." : "Find order"}</button>
    <div role="status">{state.error && <p className="rounded-lg bg-alert-bg px-3 py-2 text-alert">{state.error}</p>}
      {state.found && <div className="panel"><p className="text-muted">{state.found.number}</p><p className="font-display text-2xl font-bold">{state.found.status}</p><p>{state.found.service}</p>{state.found.due && <p className="text-muted">Expected by {date(state.found.due)}</p>}<Link href="/account" className="link mt-3 inline-block">Sign in for files and messages</Link></div>}</div></form>;
}
