import React from "react";

/** Heading of a page. */
export default function PageTitle({ children }: { children: React.ReactNode }) {
  return <h1 className="mb-4 break-words text-[24px] leading-tight text-[#9DB9FF]">{children}</h1>;
}
