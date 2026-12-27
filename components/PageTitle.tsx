import React from "react";

/** Heading of a page: a dark grey bar across it with the FlyDollar mark and the title on a lighter tab. */
export default function PageTitle({ children }: { children: React.ReactNode }) {
  return (
    <header className="gl-title -mx-3 mb-3 flex items-stretch first:-mt-3 md:-mx-4 md:mb-4 md:first:-mt-4">
      <h1 className="gl-head flex min-w-0 items-center gap-3 px-3 py-2 text-[17px] leading-snug md:px-4 md:pr-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/mark.svg" alt="" className="h-[20px] w-auto shrink-0" />
        <span className="min-w-0 break-words">{children}</span>
      </h1>
    </header>
  );
}
