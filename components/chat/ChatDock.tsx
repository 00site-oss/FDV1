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
 * the chat out and moving away hides it, unless something in it was clicked. The Chat button of the menu opens it too, and is the only way on phones.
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
  const tab = (on: boolean) => `px-3 py-3.5 text-[16px] font-bold transition-colors ${on ? "text-white shadow-[inset_0_-3px_0_#DB1B33]" : "text-navy-text hover:text-white"}`;
  const tabs = member ? (
    <div className="-ml-3 flex flex-1">
      <button type="button" aria-pressed={shown === "chat"} onClick={() => setDock({ side: "chat" })} className={tab(shown === "chat")}>Chat</button>
      <button type="button" aria-pressed={shown === "support"} onClick={() => setDock({ side: "support" })} className={tab(shown === "support")}>Support</button>
    </div>
  ) : <h2 className="flex-1 py-3.5 text-[16px] font-bold">Chat</h2>;
  const close = (
    <button type="button" onClick={(e) => { e.stopPropagation(); closeDock(); }} aria-label="Close chat" className="-mr-1.5 p-1.5 text-navy-text hover:text-white">
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
    </button>
  );

  return (
    <div
      onPointerEnter={(e) => { if (e.pointerType === "mouse") clearTimeout(leave.current); }}
      onPointerLeave={(e) => { if (e.pointerType !== "mouse" || pinned) return; clearTimeout(leave.current); leave.current = setTimeout(closeDock, 300); }}
      className={`pointer-events-none fixed right-0 top-[56px] z-[25] flex items-center max-md:bottom-[calc(59px+env(safe-area-inset-bottom))] md:bottom-0 ${member ? "md:top-[104px]" : "md:top-[64px]"}`}
    >
      <button
        type="button" onClick={toggleDock} aria-expanded={open} aria-label="Chat"
        onPointerEnter={(e) => { if (e.pointerType === "mouse" && !open) setDock({ open: true }); }}
        className="pointer-events-auto hidden flex-col items-center gap-2 rounded-l-[10px] bg-red px-2 py-3.5 text-[14px] font-bold text-white shadow-[0_4px_14px_rgba(12,22,50,.3)] transition-colors hover:bg-red-dark md:flex"
      >
        <NavIcon name="chat" className="h-[18px] w-[18px]" />
        <span className="[writing-mode:vertical-rl]">Chat</span>
      </button>
      <div className={`pointer-events-auto h-full overflow-hidden transition-[width,visibility] duration-200 motion-reduce:transition-none ${open ? "visible w-screen md:w-[360px]" : "invisible w-0"}`}>
        <section
          aria-label={member ? "Chat and support" : "Chat"}
          onPointerDown={() => { clearTimeout(leave.current); setDock({ open: true, pinned: true }); }}
          className="flex h-full w-screen flex-col bg-white text-[14px] text-ink shadow-[0_8px_30px_rgba(12,22,50,.28)] md:w-[360px]"
        >
          {used && (shown === "support"
            ? <SupportPanel key={user.id} active={open} tabs={tabs} close={close} />
            : <ChatPanel key={user.id} active={open} tabs={tabs} close={close} />)}
        </section>
      </div>
    </div>
  );
}
