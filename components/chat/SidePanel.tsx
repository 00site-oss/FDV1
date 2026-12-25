"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import ChatPanel from "./ChatPanel";
import SupportPanel from "./SupportPanel";

type Side = "chat" | "support";
let remembered: Side = "chat"; // keeps the side while moving between pages
const EVENT = "fd-open-support";

/** Switch the panel to Support from anywhere (used by the notification list). */
export function openSupport() {
  remembered = "support";
  window.dispatchEvent(new Event(EVENT));
}

/** Beside every member page: the chat room, or a private conversation with the site team. */
export default function SidePanel({ wide }: { wide: boolean }) {
  const { user } = useAuth();
  const [side, setSide] = useState<Side>(remembered);
  const pick = (s: Side) => { remembered = s; setSide(s); };
  useEffect(() => {
    const on = () => setSide("support");
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  const member = user?.role === "user"; // the admin answers members in Admin → Support
  const tab = "min-h-[44px] font-head text-[14px] font-bold transition-colors";

  return (
    <div className={`flex min-h-0 flex-1 flex-col ${wide ? "" : "sticky top-[60px] max-h-[min(calc(100vh-60px),640px)]"}`}>
      {member && side === "support" ? <SupportPanel /> : <ChatPanel />}
      {member && (
        <div className="grid grid-cols-2 gap-px border-t border-line bg-line">
          <button type="button" aria-pressed={side === "chat"} onClick={() => pick("chat")} className={`${tab} ${side === "chat" ? "bg-brand-600" : "bg-panel hover:bg-panel-on"}`}>Chat</button>
          <button type="button" aria-pressed={side === "support"} onClick={() => pick("support")} className={`${tab} ${side === "support" ? "bg-mint-note text-mint-ink" : "bg-panel hover:bg-panel-on"}`}>Support</button>
        </div>
      )}
    </div>
  );
}
