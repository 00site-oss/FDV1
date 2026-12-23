"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import ChatPanel from "./ChatPanel";

const KEY = "fd-chat-dock";

/** Whether the right-hand chat panel is showing (big screens, signed in, not on the Chat page). */
export function useChatDock() {
  const { user } = useAuth();
  const path = usePathname();
  const [open, setOpen] = useState(true);
  useEffect(() => {
    try { setOpen(localStorage.getItem(KEY) !== "closed"); } catch { /* storage blocked */ }
  }, []);
  const set = (v: boolean) => {
    setOpen(v);
    try { localStorage.setItem(KEY, v ? "open" : "closed"); } catch { /* storage blocked */ }
  };
  const available = !!user && path !== "/chat";
  return { available, open: available && open, setOpen: set };
}

/** Chat docked to the right edge on large screens (xl+). Phones use the Chat tab instead. */
export default function ChatDock({ dock }: { dock: ReturnType<typeof useChatDock> }) {
  if (!dock.available) return null;
  if (!dock.open)
    return (
      <button
        type="button"
        onClick={() => dock.setOpen(true)}
        className="fixed bottom-6 right-6 z-40 hidden items-center gap-2 fd-btn px-5 py-3 text-[16px] xl:flex"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16v11H9l-5 4z" /></svg>
        Chat
      </button>
    );
  return (
    <aside className="fixed bottom-0 right-0 top-0 z-30 hidden w-[340px] xl:block">
      <ChatPanel variant="dock" onClose={() => dock.setOpen(false)} />
    </aside>
  );
}
