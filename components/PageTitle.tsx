import React from "react";

/** Heading of a page: the FlyDollar mark and the title on a glossy bar across the page. */
export default function PageTitle({ children }: { children: React.ReactNode }) {
  return (
    <header className="-mx-3 mb-3 flex items-stretch first:-mt-3 md:-mx-4 md:mb-4 md:first:-mt-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <span className="gl-title flex w-[54px] shrink-0 items-center justify-center !border-x-0 !border-t-0 md:w-[64px]"><img src="/mark.svg" alt="" className="h-[24px] w-auto" /></span>
      <h1 className="gl-title min-w-0 flex-1 break-words !border-r-0 !border-t-0 px-3 py-2 text-[15px] uppercase leading-snug tracking-[.02em] md:px-4 md:text-[18px]">{children}</h1>
    </header>
  );
}
