"use client";

import React from "react";
import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";
import BottomNav from "./BottomNav";

/** Page frame for log in, sign up and "not found". Signed-in pages use MemberShell. */
export default function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden pb-[68px] md:pb-0">
      <div className="mx-auto w-full max-w-[1280px] flex-1 px-5 sm:px-6">
        <SiteHeader />
        <main className="pb-16 pt-6 sm:pt-10">{children}</main>
      </div>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
