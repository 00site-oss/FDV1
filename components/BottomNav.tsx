"use client";

import React from "react";
import Link from "next/link";
import { usePath } from "./usePath";
import NavIcon from "./NavIcon";
import { useAuth } from "./providers/AuthProvider";
import { closeDock, toggleDock, useDock } from "./chat/dock";
import { ADMIN_NAV, GUEST_NAV, isActive, userNav } from "./nav";

// Phones show at most 5 items, so "Rewards" and "Authenticity" (in the footer) are left out here and labels stay short.
const GUEST = GUEST_NAV.filter((i) => i.icon !== "rewards" && i.icon !== "admin").map((i) => (i.icon === "how" ? { ...i, label: "How" } : i));

/** Phone-only menu fixed to the bottom of the screen (the menu in the header is hidden on phones). */
export default function BottomNav() {
  const { user, loading, gameOpen } = useAuth();
  const path = usePath();
  const chat = useDock().open; // covers the page on phones
  if (loading) return null;
  const items = !user ? GUEST : user.role === "admin" ? ADMIN_NAV : userNav(gameOpen);
  const look = (on: boolean) => `flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 pt-1 text-[12px] font-semibold ${on ? "text-red shadow-[inset_0_3px_0_#DB1B33]" : "text-gray-600"}`;
  const inside = (icon: string, label: string) => <><NavIcon name={icon} className="h-6 w-6" /><span className="w-full truncate text-center leading-4">{label}</span></>;
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-300 bg-white md:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className="flex h-[58px]">
        {items.map((it, i) => {
          const on = isActive(it.href, path) && !chat;
          return (
            <React.Fragment key={it.href}>
              <Link href={it.href} onClick={closeDock} aria-current={on ? "page" : undefined} className={look(on)}>{inside(it.icon, it.label)}</Link>
              {user && i === Math.min(1, items.length - 1) && <button type="button" onClick={toggleDock} aria-expanded={chat} className={look(chat)}>{inside("chat", "Chat")}</button>}
            </React.Fragment>
          );
        })}
      </div>
    </nav>
  );
}
