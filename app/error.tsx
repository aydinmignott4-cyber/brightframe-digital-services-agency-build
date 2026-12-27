"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="wrap grid min-h-[70dvh] content-center gap-4"><h1 className="text-4xl">Something went wrong on our side</h1><p className="text-lg text-muted">Nothing you entered was charged or shared. Try again, and if it keeps happening, wait a few minutes.</p><p><button className="btn" onClick={reset}>Try again</button></p></main>;
}
