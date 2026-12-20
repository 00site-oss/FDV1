import React from "react";
import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";

/** Page frame shared by every screen: red header + tab bar, content, red footer. */
export default function SiteShell({
  children,
  wide,
}: {
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <SiteHeader />
      <main className={`mx-auto w-full flex-1 px-4 pt-10 ${wide ? "max-w-5xl" : "max-w-[920px]"}`}>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
