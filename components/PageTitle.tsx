import React from "react";

/** Heading of a page: the FlyDollar mark, then a line that comes down and runs along under the title. */
export default function PageTitle({ children }: { children: React.ReactNode }) {
  return (
    <header className="mb-5 flex items-end gap-3 md:gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/mark.svg" alt="" className="h-[30px] w-auto shrink-0 md:h-[34px]" />
      <h1 className="min-w-0 flex-1 break-words border-b-2 border-l-2 border-seam pb-2.5 pl-3 pt-1.5 text-[14px] uppercase leading-snug tracking-[.02em] md:pl-4 md:text-[18px]">{children}</h1>
    </header>
  );
}
