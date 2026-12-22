"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Logo from "./Logo";
import PointsBadge from "./PointsBadge";
import { useAuth } from "./providers/AuthProvider";
import { ADMIN_NAV, GUEST_NAV, userNav } from "./nav";
import NavIcon from "./NavIcon";
import { useStats, usd } from "./useStats";

/** Classic header: logo + real stats pill + small links, then the glossy blue menu bar. */
export default function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, points, loading, logout, gameOpen } = useAuth();
  const stats = useStats();
  const items = !user ? GUEST_NAV : user.role === "admin" ? ADMIN_NAV : userNav(gameOpen);

  return (
    <header className="pt-3">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
        <Link href={user ? (user.role === "admin" ? "/admin" : "/home") : "/"} aria-label="FlyDollar home">
          <Logo size="sm" className="sm:hidden" />
          <Logo size="header" className="hidden sm:block" />
        </Link>

        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-2 text-[12px] text-gray-400">
            {loading ? null : user ? (
              <>
                <span className="hidden max-w-[200px] truncate sm:inline">{user.name || user.email}</span>
                <span className="hidden sm:inline">|</span>
                <button
                  onClick={async () => {
                    await logout();
                    router.push("/");
                  }}
                  className="hover:text-ink"
                >
                  Log Out
                </button>
              </>
            ) : (
              <>
                <Link href="/#faq" className="hover:text-ink">FAQ</Link>|
                <Link href="/login" className="hover:text-ink">Member Login</Link>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            {stats && (
              <div className="hidden items-center gap-2 rounded-md border border-white/10 fd-glass px-3 py-1.5 text-[13px] text-gray-700 shadow-[inset_0_1px_0_rgba(255,255,255,.08)] sm:flex">
                <span className="text-[15px] text-[#f5b82e]">★</span>
                <b className="text-ink">{stats.members.toLocaleString()}</b> Members
                <span className="text-gray-300">|</span>
                <b className="text-ink">{usd(stats.paidCents)}</b> Paid Out
              </div>
            )}
            {!loading && user?.role === "user" && <PointsBadge points={points} />}
            {!loading && !user && pathname !== "/signup" && (
              <Link href="/signup" className="fd-orange whitespace-nowrap rounded-md px-4 py-1.5 text-[14px] font-bold uppercase tracking-wide shadow-sm sm:px-5 sm:text-[15px]" style={{ textShadow: "0 1px 0 rgba(0,0,0,.2)" }}>
                Join Free
              </Link>
            )}
          </div>
        </div>
      </div>

      <nav aria-label="Main" className="fd-navbar hidden overflow-hidden rounded-lg sm:block border border-white/15 shadow-[0_4px_14px_rgba(0,0,0,.45),inset_0_1px_0_rgba(255,255,255,.18)]">
        <div className="no-scrollbar flex overflow-x-auto">
          {items.map(({ href, label, icon }) => {
            const path = href.split("?")[0];
            const active = href === "/" ? pathname === "/" : !href.includes("#") && !href.includes("?") && (pathname === path || pathname.startsWith(path + "/") || (path === "/home" && pathname.startsWith("/earn/")));
            return (
              <Link
                key={href}
                href={href}
                className={`inline-flex items-center gap-2 whitespace-nowrap border-r border-black/25 px-4 py-2.5 text-[13.5px] font-semibold text-ink shadow-[1px_0_0_rgba(255,255,255,.08)] transition sm:px-5 sm:text-[14.5px] ${
                  active ? "fd-tab-on" : "hover:bg-white/10"
                }`}
                style={{ textShadow: "0 1px 1px rgba(0,0,0,.4)" }}
              >
                <NavIcon name={icon} className="h-[17px] w-[17px] opacity-90" />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
