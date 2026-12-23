"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Logo from "./Logo";
import PointsBadge from "./PointsBadge";
import { useAuth } from "./providers/AuthProvider";
import { ADMIN_NAV, GUEST_NAV, isActive, userNav } from "./nav";

/** Logo, menu (from tablet size up; phones use BottomNav), and the balance or the join button. */
export default function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, points, loading, logout, gameOpen } = useAuth();
  const items = !user ? GUEST_NAV.slice(1) : user.role === "admin" ? ADMIN_NAV : userNav(gameOpen);

  return (
    <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-5">
      <Link href={user ? (user.role === "admin" ? "/admin" : "/home") : "/"} aria-label="FlyDollar home" className="shrink-0">
        <Logo />
      </Link>

      {!loading && (
        <>
          <nav aria-label="Main" className={`hidden gap-x-7 text-[17px] font-medium ${user ? "md:flex" : "lg:flex"}`}>
            {items.map(({ href, label }) => {
              const active = isActive(href, pathname);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`whitespace-nowrap border-b-[3px] py-2 transition-colors hover:text-mint ${active ? "border-brand-500" : "border-transparent"}`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-4 text-[16px] font-medium sm:gap-5">
            {user ? (
              <>
                {user.role === "user" && <PointsBadge points={points} />}
                <button
                  onClick={async () => {
                    await logout();
                    router.push("/");
                  }}
                  className="whitespace-nowrap py-2 text-gray-700 hover:text-mint"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                {pathname !== "/login" && <Link href="/login" className="whitespace-nowrap py-2 hover:text-mint">Log in</Link>}
                {pathname !== "/signup" && <Link href="/signup" className="fd-btn whitespace-nowrap px-5 py-2.5">Join free</Link>}
              </>
            )}
          </div>
        </>
      )}
    </header>
  );
}
