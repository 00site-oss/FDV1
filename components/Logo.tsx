import React from "react";

/** The FlyDollar logo (public/logo.png). */
export default function Logo({ className = "w-[140px] sm:w-[176px]" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/logo.png" alt="FlyDollar" width={1402} height={230} className={`h-auto select-none ${className}`} draggable={false} />
  );
}
