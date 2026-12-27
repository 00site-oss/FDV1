import React from "react";

/** Heading of a page: the FlyDollar mark on lit red glass, the title and a line of light under it. */
export default function PageTitle({ children }: { children: React.ReactNode }) {
  return (
    <header className="relative mb-5 flex items-center gap-3.5 pb-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <span className="h-[42px] w-[45px] fd-mark"><img src="/mark.svg" alt="" className="h-[22px] w-auto" /></span>
      <h1 className="min-w-0 flex-1 break-words text-[20px] leading-tight tracking-[-0.01em] md:text-[25px]">{children}</h1>
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-glow-red via-glow-blue/60 to-transparent" />
    </header>
  );
}
