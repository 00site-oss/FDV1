import React, { useId } from "react";

/** Glossy icons in orange, blue and steel: the menu and the notifications. */
type Paint = { gold: string; orange: string; blue: string; steel: string };
const EDGE = "#E9EFF6"; // light rim
const DARK = "#8A4300";

const coin = (p: Paint, x: number, y: number) => (
  <g key={`${x}${y}`} transform={`translate(${x} ${y})`}>
    <path d="M0 3v3.200c0 1.700 3.100 3 7 3s7-1.300 7-3V3z" fill={p.orange} stroke={DARK} strokeWidth=".7" />
    <ellipse cx="7" cy="3" rx="7" ry="3" fill={p.gold} stroke={DARK} strokeWidth=".7" />
  </g>
);
const wallet = (p: Paint) => (
  <>
    <path d="M4 12.500C4 10.800 5.200 10 6.500 10H24c1.700 0 3 1.200 3 2.800V25c0 1.700-1.300 3-3 3H7c-1.700 0-3-1.300-3-3z" fill={p.orange} stroke={EDGE} strokeWidth="1.500" />
    <path d="M20.500 16.500H28.500v5.500h-8a2.750 2.750 0 0 1 0-5.500z" fill={p.steel} stroke="#6D819B" strokeWidth=".7" />
    <circle cx="21.300" cy="19.250" r="1.200" fill="#F07A12" />
  </>
);

const ICONS: Record<string, (p: Paint) => React.ReactNode> = {
  earn: (p) => (
    <>
      <circle cx="16" cy="16" r="13" fill={p.orange} stroke={DARK} strokeWidth=".8" />
      <circle cx="16" cy="16" r="10.300" fill={p.gold} stroke="#FFE9A8" strokeWidth=".9" />
      <path d="M20 12.200c-.6-1.500-2.100-2.300-4-2.300-2.300 0-4 1.100-4 2.900 0 4.200 8.200 2.200 8.200 6.400 0 1.900-1.800 3-4.200 3-2.200 0-3.800-.9-4.300-2.500M16 7.800v16.400" fill="none" stroke="#9A4E05" strokeWidth="2.200" strokeLinecap="round" />
    </>
  ),
  cash: (p) => <>{wallet(p)}<path d="M9.500 11c.6-4.200 4-6.300 8.500-6.300V2l6.500 5-6.500 5V9c-3.500-.2-6 .3-8.500 2z" fill={p.steel} stroke="#6D819B" strokeWidth=".7" /></>,
  paid: (p) => <>{wallet(p)}<path d="m8 18.500 3 3 6-6.500" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" /></>,
  rejected: (p) => <>{wallet(p)}<path d="m8.500 15.500 6.500 6.500M15 15.500 8.500 22" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" /></>,
  chat: (p) => (
    <>
      <path d="M22 12c4.500.7 7.500 3.600 7.500 7 0 2.200-1.200 4.200-3.200 5.500l1.200 4-5-2.500c-4.700.4-8.700-1.800-9.700-5z" fill={p.steel} stroke="#6D819B" strokeWidth=".7" />
      <path d="M13 4C7 4 2.500 7.600 2.500 12.200c0 2.700 1.500 5 3.900 6.500L5 23.500l5.700-3.200c.7.100 1.500.2 2.300.2 6 0 10.500-3.700 10.500-8.300S19 4 13 4z" fill={p.blue} stroke={EDGE} strokeWidth="1.500" />
      {[8.5, 13, 17.5].map((x) => <circle key={x} cx={x} cy="12.300" r="1.500" fill="#fff" />)}
    </>
  ),
  profile: (p) => (
    <>
      <path d="M4 28.500c0-6.500 4-9.500 12-9.500s12 3 12 9.500z" fill={p.orange} stroke={EDGE} strokeWidth="1.500" strokeLinejoin="round" />
      <ellipse cx="16" cy="10.500" rx="6" ry="7" fill={p.gold} stroke={EDGE} strokeWidth="1.500" />
    </>
  ),
  game: (p) => (
    <>
      <path d="M9 9h14c4 0 6.500 5 6.500 11 0 4-1.500 6-3.700 6-2.600 0-3.600-4-5.800-4h-8c-2.200 0-3.200 4-5.800 4-2.200 0-3.700-2-3.700-6C2.500 14 5 9 9 9z" fill={p.orange} stroke={EDGE} strokeWidth="1.500" />
      <path d="M10.500 12.500v6M7.500 15.500h6" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" />
      <circle cx="20.500" cy="17" r="1.600" fill={p.blue} stroke="#fff" strokeWidth=".6" /><circle cx="23.500" cy="13.800" r="1.600" fill={p.gold} stroke="#fff" strokeWidth=".6" />
    </>
  ),
  home: (p) => (
    <>
      <path d="M6.500 15v13h19V15L16 7z" fill={p.orange} stroke={EDGE} strokeWidth="1.500" strokeLinejoin="round" />
      <path d="M13 28v-7.500h6V28" fill={p.steel} stroke="#6D819B" strokeWidth=".7" />
      <path d="M2.500 16.500 16 4.500l13.500 12" fill="none" stroke="#3F9FE0" strokeWidth="3.600" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  how: (p) => (
    <>
      <path d="M16 3a9 9 0 0 0-5.200 16.300c1 .8 1.700 1.700 1.700 3.200h7c0-1.500.7-2.400 1.700-3.200A9 9 0 0 0 16 3z" fill={p.gold} stroke={EDGE} strokeWidth="1.500" />
      <path d="M12.500 24h7v2.500c0 1.500-1.500 2.500-3.500 2.500s-3.500-1-3.500-2.500z" fill={p.steel} stroke="#6D819B" strokeWidth=".7" />
    </>
  ),
  surveys: (p) => (
    <>
      <rect x="5.500" y="5" width="21" height="24" rx="3" fill={p.blue} stroke={EDGE} strokeWidth="1.500" />
      <rect x="11" y="2.500" width="10" height="5" rx="1.600" fill={p.orange} stroke={EDGE} strokeWidth="1" />
      <path d="m9.500 13.500 1.600 1.600 2.700-3M9.500 21l1.600 1.600 2.700-3M17 14h5.500M17 21.500h5.500" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  offers: (p) => (
    <>
      <path d="M16 9c-2-5-8-6.500-8-3 0 2.500 4 3 8 3zM16 9c2-5 8-6.500 8-3 0 2.500-4 3-8 3z" fill={p.steel} stroke="#6D819B" strokeWidth=".8" />
      <rect x="5" y="14" width="22" height="14.500" rx="2" fill={p.orange} stroke={EDGE} strokeWidth="1.500" />
      <rect x="3" y="9" width="26" height="6" rx="1.800" fill={p.gold} stroke={EDGE} strokeWidth="1.300" />
      <path d="M13.800 9.500h4.400V28h-4.400z" fill={p.blue} />
    </>
  ),
  rewards: (p) => (
    <>
      <path d="M9 7H4c0 6 2 9 6.500 9M23 7h5c0 6-2 9-6.500 9" fill="none" stroke={EDGE} strokeWidth="2.400" strokeLinecap="round" />
      <path d="M8.500 4h15v7.500c0 5-3 8-7.500 8s-7.500-3-7.500-8z" fill={p.gold} stroke={EDGE} strokeWidth="1.300" strokeLinejoin="round" />
      <path d="M14 19.500h4V24h-4z" fill={p.orange} />
      <path d="M9.500 24h13v4.500h-13z" fill={p.blue} stroke={EDGE} strokeWidth="1.300" strokeLinejoin="round" />
    </>
  ),
  faq: (p) => (
    <>
      <circle cx="16" cy="16" r="13" fill={p.blue} stroke={EDGE} strokeWidth="1.500" />
      <path d="M12 12.800c0-2.300 1.700-3.800 4.100-3.800s4 1.400 4 3.500c0 2.900-4 3-4 6" fill="none" stroke="#fff" strokeWidth="2.700" strokeLinecap="round" />
      <circle cx="16.100" cy="22.800" r="1.700" fill="#fff" />
    </>
  ),
  admin: (p) => (
    <>
      <path d="M16 2.500 27.500 6.500V15c0 7-4.700 12-11.500 14.500C9.200 27 4.500 22 4.500 15V6.500z" fill={p.blue} stroke={EDGE} strokeWidth="1.500" strokeLinejoin="round" />
      <path d="m16 8.500 2.200 4.500 4.900.7-3.500 3.400.8 4.900-4.400-2.300L11.600 22l.8-4.900-3.500-3.400 4.900-.7z" fill={p.gold} stroke="#fff" strokeWidth=".5" />
    </>
  ),
  coins: (p) => <>{[[14, 18.5], [14, 13.5], [14, 8.5], [3, 20], [3, 15]].map(([x, y]) => coin(p, x, y))}</>,
  badge: (p) => (
    <>
      <path d="m10 18-3 10 5-1.500L16 30l4-3.500 5 1.500-3-10z" fill={p.blue} stroke={EDGE} strokeWidth="1" strokeLinejoin="round" />
      <path d="M16 2.500 25.500 8v10L16 23.500 6.500 18V8z" fill={p.steel} stroke="#6D819B" strokeWidth="1" strokeLinejoin="round" />
      <path d="m16 7 1.800 3.700 4 .6-2.900 2.800.7 4-3.600-1.900-3.600 1.900.7-4-2.900-2.800 4-.6z" fill="#3D5F8C" />
    </>
  ),
  back: (p) => (
    <>
      {[[9, 18], [9, 13], [9, 8]].map(([x, y]) => coin(p, x, y))}
      <circle cx="24" cy="23" r="6" fill="#D9364A" stroke={EDGE} strokeWidth="1.300" /><path d="M21 23h6" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" />
    </>
  ),
};

const STOPS: [keyof Paint, string[]][] = [
  ["gold", ["#FFE58A", "#FFC23A", "#F39A14"]],
  ["orange", ["#FFC05A", "#FA8A1E", "#E25F06"]],
  ["blue", ["#9BE4F7", "#35A9DC", "#1672B4"]],
  ["steel", ["#FFFFFF", "#D3DDE8", "#9FB0C4"]],
];

export default function GlossIcon({ name, className = "h-7 w-7" }: { name: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  const paint = Object.fromEntries(STOPS.map(([k]) => [k, `url(#${id}${k})`])) as Paint;
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={`shrink-0 ${className}`}>
      <defs>
        {STOPS.map(([k, c]) => (
          <linearGradient key={k} id={`${id}${k}`} x1="0" y1="0" x2="0" y2="1">{c.map((x, i) => <stop key={x} offset={i / 2} stopColor={x} />)}</linearGradient>
        ))}
      </defs>
      {ICONS[name]?.(paint)}
    </svg>
  );
}
