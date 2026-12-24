"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./providers/AuthProvider";
import NavIcon from "./NavIcon";
import { ADMIN_NAV, GUEST_NAV, isActive, userNav } from "./nav";

// Phones show at most 5 items, so the public "Rewards" tab is left out here and labels stay short.
const GUEST = GUEST_NAV.filter((i) => i.icon !== "rewards").map((i) => (i.icon === "how" ? { ...i, label: "How" } : i));

/** Phone-only menu fixed to the bottom of the screen (the top menu bar is hidden on phones). */
export default function BottomNav() {
  const pathname = usePathname();
  const { user, loading, gameOpen } = useAuth();
  if (loading) return null;
  const member = user?.role === "user"; // members get the FlyDollar mark on every tab, like in the top bar
  const items = !user ? GUEST : user.role === "admin" ? ADMIN_NAV : userNav(gameOpen);

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-pop md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex">
        {items.map((it) => {
          const active = isActive(it.href, pathname);
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 border-t-[3px] px-1 pb-1.5 pt-2 text-[12px] font-semibold ${
                active ? "border-brand-500 text-ink" : "border-transparent text-gray-600"
              }`}
            >
              {member ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src="/mark.svg" alt="" className={`h-[20px] w-auto ${active ? "" : "opacity-60"}`} />
              ) : <NavIcon name={it.icon} className="h-[22px] w-[22px]" />}
              <span className="w-full truncate text-center">{it.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
