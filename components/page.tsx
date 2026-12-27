export function PageHead({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="wrap pt-14 pb-10 sm:pt-20"><h1 className="max-w-4xl text-[clamp(2.4rem,6vw,4rem)] font-extrabold">{title}</h1>{children && <div className="mt-4 max-w-2xl text-xl text-muted">{children}</div>}</div>;
}
/** Narrow page used for sign-in and similar single-task screens. */
export function Single({ title, intro, children }: { title: string; intro?: React.ReactNode; children: React.ReactNode }) {
  return <div className="mx-auto w-[min(100%-2.5rem,28rem)] pt-14 sm:pt-20"><h1 className="text-4xl">{title}</h1>{intro && <div className="mt-2 text-muted">{intro}</div>}<div className="mt-7">{children}</div></div>;
}
