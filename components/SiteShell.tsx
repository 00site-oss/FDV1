"use client";

import React from "react";
import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";
import BottomNav from "./BottomNav";
import ChatDock, { useChatDock } from "./chat/ChatDock";

/** Page frame shared by every screen but the homepage: header, content, footer, and (signed in, big screens) the chat panel. */
export default function SiteShell({ children }: { children: React.ReactNode }) {
  const dock = useChatDock();
  return (
    <div className={`flex min-h-screen flex-col overflow-x-hidden pb-[68px] sm:pb-0 ${dock.open ? "xl:pr-[340px]" : ""}`}>
      <div className="mx-auto w-full max-w-[1280px] flex-1 px-5 sm:px-6">
        <SiteHeader />
        <main className="pb-16 pt-6 sm:pt-10">{children}</main>
      </div>
      <SiteFooter />
      <BottomNav />
      <ChatDock dock={dock} />
    </div>
  );
}
