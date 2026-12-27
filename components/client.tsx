"use client";
import { startTransition, useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { ActionState } from "@/lib/types";

type Action = (prev: ActionState, form: FormData) => Promise<ActionState>;

/** A form that keeps what you typed if something goes wrong, and says plainly what happened. */
export function ActionForm({ action, children, submit = "Save", className = "space-y-4", button = "btn", reset = false, confirm, hidden = {}, wide = false }: {
  action: Action; children?: ReactNode; submit?: string; className?: string; button?: string; reset?: boolean; confirm?: string; hidden?: Record<string, string | number>; wide?: boolean;
}) {
  const [state, dispatch, busy] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok && reset) ref.current?.reset(); }, [state, reset]);
  return (
    <form ref={ref} action={dispatch} className={className} onSubmit={(e) => {
      e.preventDefault();
      if (confirm && !window.confirm(confirm)) return;
      const btn = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
      const data = new FormData(e.currentTarget);
      if (btn?.name) data.set(btn.name, btn.value);
      startTransition(() => dispatch(data));
    }}>
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      <button className={`${button} ${wide ? "w-full" : ""}`} disabled={busy}>{busy ? "One moment..." : submit}</button>
      <Status state={state} />
    </form>
  );
}
export function Status({ state }: { state: ActionState }) {
  return <div role="status" aria-live="polite" className="empty:hidden">
    {state.error && <p className="rounded-lg bg-alert-bg px-3 py-2 text-alert">{state.error}</p>}
    {state.ok && !state.error && <p className="rounded-lg bg-[#cfe8dc] px-3 py-2 [overflow-wrap:anywhere]">{state.ok}</p>}
  </div>;
}

export async function uploadFile(order: string, file: File): Promise<string | null> {
  const body = new FormData();
  body.set("order", order);
  body.set("file", file);
  try {
    const r = await fetch("/api/upload", { method: "POST", body });
    if (r.ok) return null;
    return (await r.json().catch(() => ({}))).error ?? "The upload failed. Please try again.";
  } catch { return "The upload failed. Check your connection and try again."; }
}
export function Uploader({ order, label = "Add files" }: { order: string; label?: string }) {
  const router = useRouter();
  const [state, set] = useState<ActionState>({});
  const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-2">
      <label className={`btn btn-line btn-sm cursor-pointer focus-within:outline-3 focus-within:outline-leaf ${busy ? "opacity-60" : ""}`}>
        {busy ? "Uploading..." : label}
        <input type="file" multiple className="sr-only" disabled={busy} onChange={async (e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (!files.length) return;
          setBusy(true); set({});
          const errors: string[] = [];
          for (const f of files) { const err = await uploadFile(order, f); if (err) errors.push(`${f.name}: ${err}`); }
          setBusy(false);
          set(errors.length ? { error: errors.join(" ") } : { ok: files.length === 1 ? "File uploaded." : `${files.length} files uploaded.` });
          router.refresh();
        }} />
      </label>
      <p className="hint">Images, PDF, Office files or ZIP. Up to 10 MB each.</p>
      <Status state={state} />
    </div>
  );
}

export function CopyButton({ text, label = "Copy", className = "btn btn-line btn-sm" }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState("");
  return <button type="button" className={className} onClick={async () => {
    try { await navigator.clipboard.writeText(text); setDone("Copied"); } catch { setDone("Couldn't copy"); }
    setTimeout(() => setDone(""), 1800);
  }}><span aria-live="polite">{done || label}</span></button>;
}

/** Remembers which referral link or campaign brought a visitor, for 30 days. First visit wins. */
export function SourceTracker() {
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const ref = q.get("ref")?.slice(0, 20), source = q.get("utm_source")?.slice(0, 40);
    if ((ref || source) && !document.cookie.includes("bf_src=")) {
      document.cookie = `bf_src=${encodeURIComponent(JSON.stringify({ ref, source }))}; path=/; max-age=2592000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
    }
  }, []);
  return null;
}
