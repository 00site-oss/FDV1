"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./providers/AuthProvider";
import GlossIcon from "./GlossIcon";
import { closeDock, toggleDock, useDock } from "./chat/dock";
import { ADMIN_NAV, GUEST_NAV, isActive, userNav } from "./nav";

// Phones show at most 5 items, so the public "Rewards" tab is left out here and labels stay short.
const GUEST = GUEST_NAV.filter((i) => i.icon !== "rewards").map((i) => (i.icon === "how" ? { ...i, label: "How" } : i));

/** Phone-only menu fixed to the bottom of the screen (the top menu bar is hidden on phones). */
export default function BottomNav() {
  const pathname = usePathname();
  const { user, loading, gameOpen } = useAuth();
  const chat = useDock().open;
  if (loading) return null;
  const items = !user ? GUEST : user.role === "admin" ? ADMIN_NAV : userNav(gameOpen);
  const look = (on: boolean) => `relative flex min-w-0 flex-1 flex-col items-center gap-0.5 px-1 pb-1.5 pt-2 text-[12px] font-bold text-white ${on ? "gl-tab-on" : "gl-tab"}`;
  const inside = (icon: string, label: string) => <><GlossIcon name={icon} className="h-[27px] w-[27px] drop-shadow-[0_1px_2px_rgba(4,16,42,.5)]" /><span className="w-full truncate text-center">{label}</span></>;

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 gl-bar md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex">
        {items.map((it, i) => {
          const active = isActive(it.href, pathname) && !chat;
          return (
            <React.Fragment key={it.href}>
              <Link href={it.href} onClick={closeDock} aria-current={active ? "page" : undefined} className={look(active)}>
                {inside(it.icon, it.label)}
              </Link>
              {user && i === Math.min(1, items.length - 1) && (
                <button type="button" onClick={toggleDock} aria-expanded={chat} className={look(chat)}>
                  {inside("chat", "Chat")}
                </button>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </nav>
  );
}
