"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePath } from "@/components/usePath";
import NavIcon from "@/components/NavIcon";
import { useAuth } from "@/components/providers/AuthProvider";
import ChatPanel from "./ChatPanel";
import SupportPanel from "./SupportPanel";
import { closeDock, setDock, toggleDock, useDock } from "./dock";

/**
 * Chat and support on the right side of every page. On computers a tab sits on the edge of the screen: hovering it slides
 * the chat out and moving away hides it, unless something in it was clicked. On phones the Chat button of the bottom menu opens it.
 */
export default function ChatDock() {
  const { user } = useAuth();
  const { open, pinned, side } = useDock();
  const pathname = usePath();
  const [used, setUsed] = useState(false); // nothing is loaded until it's opened the first time
  const leave = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => { if (open) setUsed(true); }, [open]);
  useEffect(() => { if (window.matchMedia("(max-width: 767px)").matches) closeDock(); }, [pathname]);
  useEffect(() => { if (!user) { closeDock(); setUsed(false); } }, [user]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && closeDock();
    window.addEventListener("keydown", esc);
    document.documentElement.classList.add("fd-chat-open"); // phones: the page behind doesn't scroll
    return () => { window.removeEventListener("keydown", esc); document.documentElement.classList.remove("fd-chat-open"); };
  }, [open]);
  useEffect(() => () => clearTimeout(leave.current), []);

  if (!user) return null;
  const member = user.role === "user"; // the admin answers members in Admin → Support
  const shown = member ? side : "chat";
  const tab = (on: boolean) => `-mb-px border-b-2 py-2.5 font-head text-[14px] font-bold transition-colors ${on ? "border-brand-500 text-ink" : "border-transparent text-gray-600 hover:text-ink"}`;
  const tabs = member ? (
    <div className="flex flex-1 gap-4">
      <button type="button" aria-pressed={shown === "chat"} onClick={() => setDock({ side: "chat" })} className={tab(shown === "chat")}>Chat</button>
      <button type="button" aria-pressed={shown === "support"} onClick={() => setDock({ side: "support" })} className={tab(shown === "support")}>Support</button>
    </div>
  ) : <h2 className="flex-1 py-2.5 text-[14px] font-bold">Chat</h2>;
  const close = (
    <button type="button" onClick={(e) => { e.stopPropagation(); closeDock(); }} aria-label="Close chat" className="-mr-1.5 p-1.5 text-gray-600 hover:text-gold">
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
    </button>
  );

  return (
    <div
      onPointerEnter={(e) => { if (e.pointerType === "mouse") clearTimeout(leave.current); }}
      onPointerLeave={(e) => { if (e.pointerType !== "mouse" || pinned) return; clearTimeout(leave.current); leave.current = setTimeout(closeDock, 300); }}
      className="pointer-events-none fixed right-0 top-[80px] z-[25] flex items-center max-md:bottom-[calc(56px+env(safe-area-inset-bottom))] md:bottom-7 md:top-[88px]"
    >
      <button
        type="button" onClick={toggleDock} aria-expanded={open} aria-label="Chat"
        onPointerEnter={(e) => { if (e.pointerType === "mouse" && !open) setDock({ open: true }); }}
        className={`pointer-events-auto hidden flex-col items-center gap-2 rounded-l-[12px] border border-r-0 border-seam px-2 py-3 font-head text-[13px] font-semibold transition-colors md:flex ${open ? "bg-[#2A4076]" : "bg-[#1246E0] hover:bg-panel-on"}`}
      >
        <NavIcon name="chat" className="h-[18px] w-[18px]" />
        <span className="[writing-mode:vertical-rl]">Chat</span>
      </button>
      <div className={`pointer-events-auto h-full max-h-[680px] overflow-hidden transition-[width,visibility] duration-200 motion-reduce:transition-none max-md:max-h-none ${open ? "visible w-screen md:w-[360px]" : "invisible w-0"}`}>
        <section
          aria-label={member ? "Chat and support" : "Chat"}
          onPointerDown={() => { clearTimeout(leave.current); setDock({ open: true, pinned: true }); }}
          className="flex h-full w-screen flex-col overflow-hidden border-seam bg-[#111930] text-[14px] md:w-[360px] md:rounded-l-[16px] md:border-y md:border-l"
        >
          {used && (shown === "support"
            ? <SupportPanel key={user.id} active={open} tabs={tabs} close={close} />
            : <ChatPanel key={user.id} active={open} tabs={tabs} close={close} />)}
        </section>
      </div>
    </div>
  );
}
