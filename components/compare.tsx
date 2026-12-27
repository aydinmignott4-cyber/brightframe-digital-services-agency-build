"use client";
import { useState } from "react";

/** The hero: drag the bar to see the same bakery page before and after design. */
export function Compare() {
  const [cut, setCut] = useState<number | null>(null);
  return (
    <figure>
      <div className={`compare frame ${cut === null ? "intro" : ""}`} style={{ "--frame-len": "2.75rem", "--frame-w": "6px", "--frame-gap": "-1rem", ...(cut === null ? {} : { "--cut": `${cut}%` }) } as React.CSSProperties}>
        <div className="relative aspect-[5/6] overflow-hidden bg-white text-black select-none sm:aspect-square" aria-hidden="true">
          <div className="absolute inset-0 p-5 sm:p-7" style={{ fontFamily: "Times New Roman, Times, serif" }}>
            <p className="text-3xl font-bold">Marrow &amp; Rye Bakery</p>
            <p className="mt-3 text-base text-[#0000ee] underline">Home | About | Menu | Contact Us</p>
            <p className="mt-4 text-base leading-snug">Welcome to our website!! We are a bakery. We bake bread, rolls and pastries. We open at 7 AM and close at 2 PM and are closed Mondays.</p>
            <p className="mt-4 text-base leading-snug">Sourdough $8<br />Seeded rye $7<br />Cinnamon bun $4</p>
            <p className="mt-4 text-base leading-snug">Please call us for orders or come by the shop at 14 Mill Street. Thank you for visiting our website.</p>
          </div>
          <div className="after absolute inset-0 flex flex-col bg-[#5b2a17] text-[#fff3dc]">
            <div className="flex items-center justify-between px-5 pt-5 font-display font-bold sm:px-7"><span className="text-xl">Marrow &amp; Rye</span><span className="rounded-full bg-[#e9b872] px-3 py-1 text-sm text-[#5b2a17]">Order ahead</span></div>
            <p className="px-5 pt-5 text-right font-display text-[2.6rem] leading-[.95] font-extrabold tracking-tight sm:px-7 sm:text-6xl">Out of the<br />oven at 7.<br /><span className="text-[#e9b872]">Gone by 2.</span></p>
            <svg viewBox="0 0 400 150" className="mt-auto w-full"><ellipse cx="225" cy="120" rx="150" ry="86" fill="#c57f3a" /><ellipse cx="225" cy="110" rx="150" ry="86" fill="#dd9c50" />{[140, 190, 240, 290].map((x) => <path key={x} d={`M${x} 140q30-46 26-96`} stroke="#fff1d6" strokeWidth="11" fill="none" strokeLinecap="round" />)}</svg>
            <div className="grid grid-cols-3 bg-[#fff3dc] text-[#5b2a17]">{[["Sourdough", "$8"], ["Seeded rye", "$7"], ["Cinnamon bun", "$4"]].map(([n, p]) => <p key={n} className="border-l border-[#e6cfa4] px-3 py-3 text-right text-sm leading-tight font-semibold">{n}<br /><span className="font-display text-lg text-[#c8472b]">{p}</span></p>)}</div>
          </div>
          <div className="bar absolute inset-y-0 w-1 -translate-x-1/2 bg-sun"><span className="absolute top-1/2 left-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-sun text-ink shadow-md"><svg viewBox="0 0 24 24" className="size-6"><path d="M9 6l-5 6 5 6M15 6l5 6-5 6" fill="none" stroke="currentColor" strokeWidth="2.5" /></svg></span></div>
        </div>
        <input type="range" min={0} max={100} value={cut ?? 45} onChange={(e) => setCut(+e.target.value)} aria-label="Drag to compare a bakery web page before and after our design" />
      </div>
      <figcaption className="mt-7 text-[.9375rem] text-[#b9cbc3]">Drag to compare. A concept page for an invented bakery.</figcaption>
    </figure>
  );
}
