"use client";

import React from "react";
import Link from "next/link";
import { usePath } from "./usePath";
import { useAuth } from "./providers/AuthProvider";
import NavIcon from "./NavIcon";
import { closeDock, toggleDock, useDock } from "./chat/dock";
import { ADMIN_NAV, GUEST_NAV, isActive, userNav } from "./nav";

// Phones show at most 5 items, so "Rewards" and "Authenticity" (in the footer) are left out here and labels stay short.
const GUEST = GUEST_NAV.filter((i) => i.icon !== "rewards" && i.icon !== "admin").map((i) => (i.icon === "how" ? { ...i, label: "How" } : i));

/** Phone-only menu fixed to the bottom of the screen (the top menu bar is hidden on phones). */
export default function BottomNav() {
  const pathname = usePath();
  const { user, loading, gameOpen } = useAuth();
  const chat = useDock().open;
  if (loading) return null;
  const admin = user?.role === "admin"; // everyone else gets the FlyDollar mark on every tab, like in the top bar
  const items = !user ? GUEST : admin ? ADMIN_NAV : userNav(gameOpen);
  const look = (on: boolean) => `flex min-w-0 flex-1 flex-col items-center gap-0.5 border-t-[3px] px-1 pb-1.5 pt-2 text-[12px] font-semibold ${on ? "border-brand-500 text-ink" : "border-transparent text-gray-600"}`;
  const icon = (name: string, on: boolean) => admin ? <NavIcon name={name} className="h-[22px] w-[22px]" /> : (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/mark.svg" alt="" className={`h-[20px] w-auto ${on ? "" : "opacity-60"}`} />
  );

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-pop md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex">
        {items.map((it, i) => {
          const active = isActive(it.href, pathname) && !chat;
          return (
            <React.Fragment key={it.href}>
              <Link href={it.href} onClick={closeDock} aria-current={active ? "page" : undefined} className={look(active)}>
                {icon(it.icon, active)}
                <span className="w-full truncate text-center">{it.label}</span>
              </Link>
              {user && i === (admin ? 0 : 1) && (
                <button type="button" onClick={toggleDock} aria-expanded={chat} className={look(chat)}>
                  {icon("chat", chat)}
                  <span className="w-full truncate text-center">Chat</span>
                </button>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </nav>
  );
}
