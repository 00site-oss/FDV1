"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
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
  const pathname = usePathname();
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
  const tab = (on: boolean) => `px-3 py-2.5 font-head text-[15px] transition-colors ${on ? "gl-head text-white" : "text-gray-700 hover:text-white"}`;
  const tabs = member ? (
    <div className="-ml-3 flex flex-1">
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
      className={`pointer-events-none fixed right-0 top-[48px] z-[25] flex items-center max-md:bottom-[calc(55px+env(safe-area-inset-bottom))] md:bottom-0 ${member ? "md:top-[98px]" : "md:top-[52px]"}`}
    >
      <button
        type="button" onClick={toggleDock} aria-expanded={open} aria-label="Chat"
        onPointerEnter={(e) => { if (e.pointerType === "mouse" && !open) setDock({ open: true }); }}
        className="pointer-events-auto hidden flex-col items-center gap-2 rounded-l-[2px] border-2 border-r-0 border-[#C9D8EA] px-2 py-3 font-head text-[13px] font-semibold gl-orange transition-[filter] hover:brightness-110 md:flex"
      >
        <NavIcon name="chat" className="h-[18px] w-[18px]" />
        <span className="[writing-mode:vertical-rl]">Chat</span>
      </button>
      <div className={`pointer-events-auto h-full overflow-hidden transition-[width,visibility] duration-200 motion-reduce:transition-none ${open ? "visible w-screen md:w-[360px]" : "invisible w-0"}`}>
        <section
          aria-label={member ? "Chat and support" : "Chat"}
          onPointerDown={() => { clearTimeout(leave.current); setDock({ open: true, pinned: true }); }}
          className="flex h-full w-screen flex-col gl-line gl-dock text-[14px] md:w-[360px] md:border-l-2"
        >
          {used && (shown === "support"
            ? <SupportPanel key={user.id} active={open} tabs={tabs} close={close} />
            : <ChatPanel key={user.id} active={open} tabs={tabs} close={close} />)}
        </section>
      </div>
    </div>
  );
}
