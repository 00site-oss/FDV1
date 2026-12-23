import React from "react";

/** Homepage picture: a paper plane folded from a banknote, with a dotted flight path. */
export default function PaperPlane({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 780 470" role="img" aria-label="A paper plane folded from a banknote" className={`block h-auto w-full overflow-visible ${className}`}>
      <defs>
        <clipPath id="plane-left"><path d="M760 40 10 170 262 262Z" /></clipPath>
        <clipPath id="plane-right"><path d="M760 40 352 296 560 420Z" /></clipPath>
      </defs>
      <path d="M-40 452C90 470 190 440 262 372" fill="none" stroke="#FF5468" strokeWidth="5" strokeLinecap="round" strokeDasharray="2 18" />
      <path d="M760 40 262 262 296 400Z" fill="#17686D" />
      <path d="M760 40 296 400 352 296Z" fill="#6FBF9C" />
      <path d="M760 40 10 170 262 262Z" fill="#E4F8EC" />
      <g clipPath="url(#plane-left)" fill="none" stroke="#0B6B5B">
        <path d="M700 60 62 174 266 246Z" strokeWidth="3" />
        <path d="M640 76 104 176 268 234Z" strokeWidth="1.5" />
        <g transform="matrix(1 -.17 .5 .3 300 176)">
          <circle r="66" strokeWidth="3" fill="#BFE8D0" />
          <circle r="54" strokeWidth="2" />
          <path d="M-60 -92H-250M-72 -70H-250M-80 -48H-250M-84 -26H-250M-84 -4H-250M-84 18H-250M-80 40H-250M-72 62H-250M84 -26H250M84 -4H250M84 18H250M80 40H250" strokeWidth="3" opacity=".55" />
          <text y="33" textAnchor="middle" fontWeight="800" fontSize="92" fill="#0B4A4F" stroke="none">$</text>
        </g>
      </g>
      <path d="M760 40 352 296 560 420Z" fill="#C2EBD3" />
      <g clipPath="url(#plane-right)" fill="none" stroke="#0B6B5B">
        <path d="M712 92 384 296 552 396Z" strokeWidth="3" />
        <path d="M676 136 410 298 546 378Z" strokeWidth="1.5" />
        <path d="M650 160 440 300M640 190 460 312M628 222 480 324M614 256 500 336M602 290 520 348" strokeWidth="3" opacity=".55" />
      </g>
    </svg>
  );
}
