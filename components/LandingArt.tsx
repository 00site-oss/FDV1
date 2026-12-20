import React from "react";

type P = React.SVGProps<SVGSVGElement>;
const base = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const TasksIcon = (p: P) => (
  <svg viewBox="0 0 48 48" {...base} {...p}>
    <path d="M9 7h20v6H15v28h24V29" />
    <path d="M9 7v34M14 20h9M14 27h9M14 34h13" />
    <path d="M40 10l-4-4-14 14-1 5 5-1z" fill="currentColor" fillOpacity=".12" />
  </svg>
);
export const ScoreIcon = (p: P) => (
  <svg viewBox="0 0 48 48" {...base} {...p}>
    <path d="M6 20h36v8H6zM8 28h32v14H8zM24 20v22" />
    <path d="M24 20c-4-9-12-10-12-5s8 5 12 5zM24 20c4-9 12-10 12-5s-8 5-12 5z" />
    <path d="M30 35l3 3 6-7" />
  </svg>
);
export const CalendarStarIcon = (p: P) => (
  <svg viewBox="0 0 48 48" {...base} {...p}>
    <rect x="7" y="10" width="34" height="32" rx="4" />
    <path d="M7 19h34M16 5v9M32 5v9" />
    <path d="M24 24l2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.7-4.8 2.7 1-5.4-4-3.8 5.4-.7z" fill="currentColor" />
  </svg>
);
export const CashOutIcon = (p: P) => (
  <svg viewBox="0 0 48 48" {...base} {...p}>
    <path d="M7 14c0-3 2-5 5-5h22l-3 6" />
    <path d="M7 14v24c0 3 2 5 5 5h26c2 0 3-1 3-3V19c0-2-1-3-3-3H12c-3 0-5-1-5-2z" />
    <path d="M30 24h12v9H30a4.5 4.5 0 010-9z" />
    <circle cx="31" cy="28.5" r="1.2" fill="currentColor" />
    <path d="M14 9l8-5 5 5" />
  </svg>
);

/** Generic laptop + cash + gift card illustration (no third-party brands). */
export function HeroArt(props: P) {
  return (
    <svg viewBox="0 0 330 190" {...props}>
      <defs>
        <linearGradient id="scr" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7d838c" /><stop offset="1" stopColor="#3b4048" />
        </linearGradient>
        <linearGradient id="base" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9e9e9" /><stop offset="1" stopColor="#a9a9a9" />
        </linearGradient>
        <linearGradient id="bill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#b8d9a5" /><stop offset="1" stopColor="#6fa35c" />
        </linearGradient>
        <linearGradient id="gc" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#e6dede" />
        </linearGradient>
      </defs>
      <ellipse cx="170" cy="176" rx="150" ry="9" fill="#000" opacity=".25" />
      {/* cash */}
      <g transform="rotate(-8 50 120)">
        <rect x="8" y="78" width="104" height="58" rx="3" fill="url(#bill)" stroke="#4d7c3d" />
        <rect x="14" y="84" width="92" height="46" rx="2" fill="none" stroke="#4d7c3d" strokeOpacity=".6" />
        <circle cx="60" cy="107" r="15" fill="#d8ecc9" stroke="#4d7c3d" />
        <text x="60" y="114" textAnchor="middle" fontSize="20" fontWeight="700" fill="#3d6a2e" fontFamily="Arial">$</text>
      </g>
      <g transform="rotate(4 70 150)">
        <rect x="26" y="116" width="104" height="52" rx="3" fill="url(#bill)" stroke="#4d7c3d" />
        <circle cx="78" cy="142" r="13" fill="#d8ecc9" stroke="#4d7c3d" />
        <text x="78" y="148" textAnchor="middle" fontSize="17" fontWeight="700" fill="#3d6a2e" fontFamily="Arial">$</text>
      </g>
      {/* laptop */}
      <path d="M96 24l128-12 22 118-132 6z" fill="#cfcfcf" stroke="#8a8a8a" />
      <path d="M104 31l113-10 18 102-116 5z" fill="url(#scr)" />
      <path d="M104 31l113-10-30 40z" fill="#fff" opacity=".07" />
      <path d="M84 136l132-6 58 18-12 14-138 2z" fill="url(#base)" stroke="#8a8a8a" />
      <path d="M104 146l112-4 8 4-112 4z" fill="#5a5a5a" opacity=".55" />
      <path d="M162 156l40-1 5 4-44 1z" fill="#c4c4c4" stroke="#999" strokeWidth=".6" />
      {/* gift card */}
      <g transform="rotate(5 280 120)">
        <rect x="246" y="86" width="72" height="48" rx="6" fill="url(#gc)" stroke="#cfc3c3" />
        <rect x="246" y="98" width="72" height="9" fill="#a3121f" opacity=".9" />
        <text x="282" y="125" textAnchor="middle" fontSize="11" fontWeight="700" fill="#8c0f1d" fontFamily="Arial">GIFT CARD</text>
      </g>
      {/* coin */}
      <circle cx="262" cy="52" r="20" fill="#e3b04a" stroke="#a37a1c" strokeWidth="2" />
      <circle cx="262" cy="52" r="14" fill="none" stroke="#a37a1c" strokeOpacity=".7" />
      <text x="262" y="60" textAnchor="middle" fontSize="22" fontWeight="700" fill="#7a5810" fontFamily="Arial">$</text>
    </svg>
  );
}
