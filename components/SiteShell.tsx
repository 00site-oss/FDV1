import React from "react";
import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";

/**
 * Classic boxed layout shared by every screen: a white page with a soft border and shadow,
 * header + blue menu bar on top and the stats footer at the bottom.
 */
export default function SiteShell({
  children,
  wide,
  flush,
}: {
  children: React.ReactNode;
  wide?: boolean;
  flush?: boolean; // content handles its own padding (landing page)
}) {
  return (
    <div className="fd-page min-h-screen overflow-x-hidden py-0 sm:py-6">
      <div className="mx-auto flex min-h-screen max-w-[1060px] flex-col overflow-hidden border-[#c9d7ea] bg-white shadow-[0_4px_24px_rgba(31,52,94,.15)] sm:min-h-0 sm:rounded-md sm:border">
        <SiteHeader />
        <main className={`w-full flex-1 ${flush ? "" : `mx-auto px-4 pt-6 sm:px-7 sm:pt-8 ${wide ? "" : "max-w-[920px]"}`}`}>
          {children}
        </main>
        <SiteFooter />
      </div>
    </div>
  );
}
