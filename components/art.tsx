// Concept artwork drawn for invented businesses. Shown on the site as concept work, never as client work.
const D = "var(--font-display)";
const T = (p: React.SVGProps<SVGTextElement>) => <text fontFamily={D} fontWeight={700} {...p} />;

const pieces: Record<string, { label: string; draw: React.ReactNode }> = {
  site: { label: "Concept website for Marrow & Rye bakery on a computer and phone", draw: <>
    <rect width="600" height="450" fill="#e9b872" />
    <rect x="60" y="70" width="430" height="310" rx="10" fill="#fff8ec" /><rect x="60" y="70" width="430" height="26" rx="10" fill="#5b2a17" /><rect x="60" y="86" width="430" height="10" fill="#5b2a17" />
    <T x="84" y="132" fontSize="17" fill="#5b2a17">Marrow &amp; Rye</T><rect x="396" y="117" width="68" height="22" rx="11" fill="#c8472b" />
    <T x="84" y="196" fontSize="40" fill="#5b2a17">Out of the</T><T x="84" y="236" fontSize="40" fill="#5b2a17">oven at 7.</T>
    <rect x="84" y="256" width="150" height="7" rx="3" fill="#c9a98a" /><rect x="84" y="270" width="118" height="7" rx="3" fill="#c9a98a" />
    <g transform="translate(375 225)"><ellipse rx="88" ry="60" fill="#c57f3a" /><ellipse rx="88" ry="60" cy="-7" fill="#dd9c50" />{[-46, -16, 14, 44].map((x) => <path key={x} d={`M${x - 8} 26Q${x + 14} -8 ${x + 10} -44`} stroke="#fff1d6" strokeWidth="8" fill="none" strokeLinecap="round" />)}</g>
    {[0, 1, 2].map((i) => <g key={i}><rect x={84 + i * 132} y="312" width="118" height="50" rx="6" fill="#f4dfc0" /><rect x={96 + i * 132} y="326" width="60" height="7" rx="3" fill="#5b2a17" /><rect x={96 + i * 132} y="341" width="38" height="7" rx="3" fill="#c8472b" /></g>)}
    <rect x="432" y="180" width="122" height="236" rx="18" fill="#2c130a" /><rect x="439" y="188" width="108" height="220" rx="12" fill="#fff8ec" /><T x="450" y="226" fontSize="19" fill="#5b2a17">Open now</T><rect x="450" y="238" width="78" height="6" rx="3" fill="#c9a98a" /><ellipse cx="493" cy="292" rx="38" ry="27" fill="#dd9c50" /><path d="M478 304q10-14 8-30M496 306q10-14 8-30" stroke="#fff1d6" strokeWidth="5" fill="none" strokeLinecap="round" /><rect x="450" y="346" width="86" height="26" rx="13" fill="#c8472b" /></> },
  logo: { label: "Concept logo for Tidewater Plumbing", draw: <>
    <rect width="600" height="450" fill="#12385f" /><path d="M0 330q50-26 100 0t100 0 100 0 100 0 100 0 100 0V450H0z" fill="#1b4a7a" />
    <g fill="none" stroke="#f3f7fb" strokeWidth="38"><path d="M210 128h180M300 128v80q0 44 44 44h12" /></g><path d="M196 100v56M404 100v56M370 224v56" stroke="#5fd0c5" strokeWidth="16" /><circle cx="410" cy="258" r="13" fill="#5fd0c5" />
    <T x="300" y="352" fontSize="46" fill="#f3f7fb" textAnchor="middle">Tidewater</T><text x="300" y="386" fontSize="20" letterSpacing="3" fill="#5fd0c5" textAnchor="middle" fontWeight="600">Plumbing Co.</text></> },
  flyer: { label: "Concept poster for Saturday Market", draw: <>
    <rect width="600" height="450" fill="#cfe3c4" />
    <g transform="rotate(-4 300 225)"><rect x="162" y="24" width="290" height="402" fill="#21402b" opacity=".25" /><rect x="152" y="14" width="290" height="402" fill="#f6452e" />
      <T x="172" y="86" fontSize="70" fill="#fff4d8" letterSpacing="-4">Satur</T><T x="172" y="146" fontSize="70" fill="#fff4d8" letterSpacing="-4">day.</T>
      <circle cx="330" cy="256" r="78" fill="#ffc531" /><path d="M330 178q-12-24 8-38" stroke="#21402b" strokeWidth="9" fill="none" strokeLinecap="round" /><path d="M340 160q28-18 44 4-24 16-44-4z" fill="#21402b" /><path d="M174 330q40-90 74 0z" fill="#fff4d8" /><path d="M210 288v42M196 306l14 14 14-14" stroke="#21402b" strokeWidth="5" fill="none" />
      <rect x="152" y="346" width="290" height="70" fill="#21402b" /><T x="172" y="376" fontSize="20" fill="#fff4d8">Farmers&#8217; market</T><text x="172" y="400" fontSize="15" fill="#fff4d8">8 to noon, Depot Square</text></g></> },
  social: { label: "Concept set of three social posts for Fern Street Yoga", draw: <>
    <rect width="600" height="450" fill="#f2d9d4" />
    {[["#2f5d50", "#f7e7c6", "Breathe", "in."], ["#f7e7c6", "#d9654f", "New", "6 am"], ["#d9654f", "#2f5d50", "First", "class free"]].map(([bg, shape, a, b], i) => <g key={a} transform={`translate(${32 + i * 184} ${i === 1 ? 105 : 137})`}>
      <rect width="168" height="208" rx="4" fill={bg} /><path d={["M24 200a60 60 0 01120 0z", "M24 104a60 60 0 00120 0z", "M84 84a60 60 0 010 120z"][i]} fill={shape} />
      <T x="16" y="42" fontSize="27" fill={i === 1 ? "#2f5d50" : "#fffaf0"}>{a}</T><T x="16" y="70" fontSize="27" fill={i === 1 ? "#2f5d50" : "#fffaf0"}>{b}</T></g>)}</> },
  brand: { label: "Concept branding for Northlight Coffee: logo, palette, cup and card", draw: <>
    <rect width="600" height="450" fill="#ece8f3" />
    <rect x="36" y="36" width="300" height="236" fill="#3a2a5c" /><path d="M116 170a70 70 0 01140 0z" fill="#ff9d5c" />{[0, 1, 2].map((i) => <rect key={i} x={116 + i * 14} y={180 + i * 14} width={140 - i * 28} height="6" fill="#ff9d5c" />)}<T x="186" y="248" fontSize="26" fill="#ece8f3" textAnchor="middle">Northlight</T>
    {["#3a2a5c", "#ff9d5c", "#ffd9b8", "#7d6bab"].map((c, i) => <rect key={c} x={36 + i * 75} y="290" width="75" height="124" fill={c} />)}
    <g transform="translate(372 56)"><path d="M10 26h172l-20 226H30z" fill="#fffdf9" /><path d="M0 8h192v24H0z" fill="#3a2a5c" /><path d="M17 100h158l-7 80H24z" fill="#ff9d5c" /><path d="M66 150a30 30 0 0160 0z" fill="#3a2a5c" /></g>
    <g transform="rotate(-5 470 370)"><rect x="372" y="326" width="196" height="96" fill="#ffd9b8" /><T x="390" y="364" fontSize="20" fill="#3a2a5c">Northlight</T><rect x="390" y="382" width="90" height="6" fill="#7d6bab" /><rect x="390" y="396" width="62" height="6" fill="#7d6bab" /></g></> },
  redesign: { label: "Concept redesign for Hollis Auto Repair, before and after", draw: <>
    <rect width="300" height="450" fill="#d5d8dc" /><rect x="300" width="300" height="450" fill="#f7c600" />
    <rect x="36" y="64" width="232" height="322" fill="#fff" /><text x="50" y="92" fontSize="15" fontFamily="Times, serif" fill="#1a0dab" textDecoration="underline">HOLLIS AUTO REPAIR HOME</text>{Array.from({ length: 19 }, (_, i) => <rect key={i} x="50" y={108 + i * 14} width={[200, 188, 204, 170, 196][i % 5]} height="5" fill="#a9adb3" />)}
    <rect x="332" y="64" width="232" height="322" fill="#17191d" /><T x="350" y="124" fontSize="35" fill="#fff">Fixed right.</T><T x="350" y="160" fontSize="35" fill="#f7c600">Today.</T>
    {["Brakes", "Tires", "Engine"].map((t, i) => <g key={t}><rect x="350" y={186 + i * 44} width="196" height="36" fill="#2a2e35" /><rect x="350" y={186 + i * 44} width="6" height="36" fill="#f7c600" /><T x="370" y={210 + i * 44} fontSize="17" fill="#fff">{t}</T></g>)}<rect x="350" y="330" width="196" height="38" rx="4" fill="#f7c600" /><T x="448" y="355" fontSize="17" fill="#17191d" textAnchor="middle">Call the shop</T></> },
  content: { label: "Edited draft of website copy", draw: <>
    <rect width="600" height="450" fill="#b9d8e6" /><rect x="118" y="44" width="372" height="406" fill="#fff" />
    <T x="150" y="104" fontSize="27" fill="#8fa3ad" textDecoration="line-through">We provide solutions</T><T x="150" y="150" fontSize="34" fill="#143642">We fix boilers.</T><path d="M150 160q90 9 226 0" stroke="#f2643d" strokeWidth="6" fill="none" strokeLinecap="round" />
    {[300, 276, 306, 210].map((w, i) => <rect key={i} x="150" y={196 + i * 20} width={w} height="8" rx="4" fill="#c9d6dc" />)}<rect x="150" y="298" width="306" height="58" fill="#ffe7a8" /><T x="166" y="334" fontSize="19" fill="#143642">Same day, or it&#8217;s free.</T>{[290, 240].map((w, i) => <rect key={i} x="150" y={380 + i * 20} width={w} height="8" rx="4" fill="#c9d6dc" />)}
    <g transform="rotate(38 500 250)"><rect x="486" y="120" width="28" height="190" fill="#f2643d" /><path d="M486 310h28l-14 40z" fill="#f4d7b5" /><path d="M495 336h10l-5 14z" fill="#143642" /><rect x="486" y="106" width="28" height="18" fill="#143642" /></g></> },
};
export const ART_KEYS = Object.keys(pieces);

export function Art({ name, className = "" }: { name: string; className?: string }) {
  const p = pieces[name] ?? pieces.site;
  return <svg viewBox="0 0 600 450" role="img" aria-label={p.label} className={`block h-full w-full ${className}`} preserveAspectRatio="xMidYMid slice">{p.draw}</svg>;
}
