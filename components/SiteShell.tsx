"use client";

import React from "react";
import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";
import BottomNav from "./BottomNav";
import ChatDock, { useChatDock } from "./chat/ChatDock";

/** Page frame shared by every screen: header + menu bar, content, footer, and (signed in, big screens) the chat panel. */
export default function SiteShell({
  children,
  wide,
  flush,
}: {
  children: React.ReactNode;
  wide?: boolean;
  flush?: boolean; // content handles its own spacing (homepage)
}) {
  const dock = useChatDock();
  return (
    <div className={`fd-page min-h-screen overflow-x-hidden pb-[68px] text-ink sm:pb-0 ${dock.open ? "xl:pr-[340px]" : ""}`}>
      <div className="mx-auto flex min-h-screen max-w-[1000px] flex-col px-3 sm:px-5">
        <SiteHeader />
        <main className={`w-full flex-1 ${flush ? "pt-4" : `mx-auto pt-6 sm:pt-7 ${wide ? "" : "max-w-[920px]"}`}`}>{children}</main>
        <SiteFooter />
      </div>
      <BottomNav />
      <ChatDock dock={dock} />
    </div>
  );
}
