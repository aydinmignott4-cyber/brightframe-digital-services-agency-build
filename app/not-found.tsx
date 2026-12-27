import Link from "next/link";
export default function NotFound() {
  return <main className="wrap grid min-h-dvh content-center gap-4"><h1 className="text-5xl">We can&rsquo;t find that page</h1><p className="text-lg text-muted">The link may be old, or it may belong to a different account.</p><p><Link href="/" className="btn">Go to the homepage</Link></p></main>;
}
