import React from "react";

/** Badge of a rank, in its color. */
export default function Medal({ color, className }: { color: string; className: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`shrink-0 ${className}`} fill="none" stroke={color} strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
      <path d="M12 2.500 20 5.500v6c0 5-3.400 8.400-8 10-4.600-1.600-8-5-8-10v-6z" fill={color} fillOpacity=".16" />
      <path d="m12 7.600 1.350 2.750 3.050.45-2.200 2.150.52 3.030L12 14.550l-2.720 1.430.52-3.030-2.200-2.150 3.050-.45z" fill={color} stroke="none" />
    </svg>
  );
}
