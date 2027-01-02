import React from "react";

/** The BNDBUX logo (public/logo.svg). */
export default function Logo({ className = "w-[140px] sm:w-[176px]" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/logo.svg" alt="BNDBUX" width={1290} height={290} className={`h-auto select-none ${className}`} draggable={false} />
  );
}
