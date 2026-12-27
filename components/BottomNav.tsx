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
  const admin = user?.role === "admin";
  const items = !user ? GUEST : admin ? ADMIN_NAV : userNav(gameOpen);
  const look = (on: boolean) => `flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-[9px] border px-1 py-1.5 text-[12px] font-semibold ${on ? "fd-on text-ink [&>svg]:text-glow-red" : "border-transparent text-gray-600"}`;
  const icon = (name: string) => <NavIcon name={name} className="h-[21px] w-[21px]" />;

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bar md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex gap-0.5 p-1">
        {items.map((it, i) => {
          const active = isActive(it.href, pathname) && !chat;
          return (
            <React.Fragment key={it.href}>
              <Link href={it.href} onClick={closeDock} aria-current={active ? "page" : undefined} className={look(active)}>
                {icon(it.icon)}
                <span className="w-full truncate text-center">{it.label}</span>
              </Link>
              {user && i === (admin ? 0 : 1) && (
                <button type="button" onClick={toggleDock} aria-expanded={chat} className={look(chat)}>
                  {icon("chat")}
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
