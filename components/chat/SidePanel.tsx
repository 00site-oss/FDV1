"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import ChatPanel from "./ChatPanel";
import SupportPanel from "./SupportPanel";
import { SUPPORT_EVENT, panel, type Side } from "./openSupport";

/** Beside every member page: the chat room, or a private conversation with the site team. The switch is in the title bar. */
export default function SidePanel({ wide }: { wide: boolean }) {
  const { user } = useAuth();
  const [side, setSide] = useState<Side>(panel.side);
  useEffect(() => {
    const on = () => setSide("support");
    window.addEventListener(SUPPORT_EVENT, on);
    return () => window.removeEventListener(SUPPORT_EVENT, on);
  }, []);
  const member = user?.role === "user"; // the admin answers members in Admin → Support
  const head = member ? (
    <div className="flex w-fit rounded-full bg-deep p-0.5">
      {(["chat", "support"] as const).map((s) => (
        <button key={s} type="button" aria-pressed={side === s} onClick={() => { panel.side = s; setSide(s); }} className={`rounded-full px-3.5 py-1 max-md:min-h-[34px] font-head text-[13px] font-bold transition-colors ${side === s ? "bg-mint-note text-mint-ink" : "text-gray-700 hover:text-ink"}`}>
          {s === "chat" ? "Chat" : "Support"}
        </button>
      ))}
    </div>
  ) : <h2 className="text-[15px]">Chat</h2>;

  return (
    <div className={`flex min-h-0 flex-1 flex-col ${wide ? "" : "sticky top-[53px] max-h-[min(calc(100vh-53px),760px)]"}`}>
      {member && side === "support" ? <SupportPanel head={head} /> : <ChatPanel head={head} />}
    </div>
  );
}
