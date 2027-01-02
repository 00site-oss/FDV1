"use client";

import React from "react";
import Link from "next/link";
import { usePath } from "./usePath";
import { useAuth } from "./providers/AuthProvider";
import NavIcon from "./NavIcon";
import { closeDock, toggleDock, useDock } from "./chat/dock";
import { ADMIN_NAV, GUEST_NAV, isActive, userNav } from "./nav";

/** Phone-only menu fixed to the bottom of the screen (the top menu bar is hidden on phones). */
export default function BottomNav() {
  const pathname = usePath();
  const { user, loading, gameOpen } = useAuth();
  const chat = useDock().open;
  if (loading) return null;
  const admin = user?.role === "admin";
  const items = (!user ? GUEST_NAV : admin ? ADMIN_NAV : userNav(gameOpen)).filter((n) => !user || n.icon !== "offers"); // members: room for Chat
  const look = (on: boolean) => `flex min-w-0 flex-1 flex-col items-center gap-0.5 border-t-[3px] px-1 pb-1.5 pt-2 text-[12px] font-semibold ${on ? "border-brand-500 text-brand-400" : "border-transparent text-gray-600"}`;
  const icon = (name: string) => <NavIcon name={name} className="h-[22px] w-[22px]" />;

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
