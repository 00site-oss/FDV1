import React from "react";
import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";

/** Page frame shared by every screen: dark header + tabs, content, footer (same look as the landing page). */
export default function SiteShell({
  children,
  wide,
}: {
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-bg text-ink">
      <div className="fd-glow pointer-events-none fixed inset-0" aria-hidden />
      <SiteHeader />
      <main className={`relative z-10 mx-auto w-full flex-1 px-4 pt-6 sm:pt-8 ${wide ? "max-w-6xl" : "max-w-[920px]"}`}>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
