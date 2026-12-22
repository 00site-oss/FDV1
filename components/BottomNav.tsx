"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./providers/AuthProvider";
import NavIcon from "./NavIcon";
import { ADMIN_NAV, GUEST_NAV, userNav } from "./nav";

// Phones show at most 5 items, so the public "Rewards" tab is left out here.
const GUEST = GUEST_NAV.filter((i) => i.icon !== "rewards");

/** Phone-only menu fixed to the bottom of the screen (the top menu bar is hidden on phones). */
export default function BottomNav() {
  const pathname = usePathname();
  const { user, loading, gameOpen } = useAuth();
  if (loading) return null;
  const items = !user ? GUEST : user.role === "admin" ? ADMIN_NAV : userNav(gameOpen);

  return (
    <nav
      aria-label="Main"
      className="fd-navbar fixed inset-x-0 bottom-0 z-40 border-t border-white/15 shadow-[0_-4px_18px_rgba(0,0,0,.5)] sm:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex">
        {items.map((it) => {
          const path = it.href.split("?")[0];
          const active =
            it.href === "/" ? pathname === "/" : !it.href.includes("#") && !it.href.includes("?") &&
              (pathname === path || pathname.startsWith(path + "/") || (path === "/home" && pathname.startsWith("/earn/")));
          return (
            <Link
              key={it.href}
              href={it.href}
              className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 px-1 pb-1.5 pt-2 text-[10.5px] font-semibold transition ${
                active ? "fd-tab-on text-ink" : "text-ink/75 active:bg-white/10"
              }`}
            >
              <NavIcon name={it.icon} className="h-[22px] w-[22px]" />
              <span className="w-full truncate text-center">{it.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
