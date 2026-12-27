import React from "react";

/** Heading of a page: the FlyDollar mark and the title on a glossy bar. */
export default function PageTitle({ children }: { children: React.ReactNode }) {
  return (
    <header className="mb-5 flex items-center gap-3 md:gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/mark.svg" alt="" className="h-[32px] w-auto shrink-0 md:h-[38px]" />
      <h1 className="gl-title min-w-0 flex-1 break-words rounded-[8px] px-3.5 py-2.5 text-[14px] uppercase leading-snug tracking-[.02em] md:px-5 md:text-[18px]">{children}</h1>
    </header>
  );
}
