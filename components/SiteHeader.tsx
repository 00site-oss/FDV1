"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Logo from "./Logo";
import PointsBadge from "./PointsBadge";
import { useAuth } from "./providers/AuthProvider";
import { ADMIN_NAV, GUEST_NAV, USER_NAV } from "./nav";
import { useStats, usd } from "./useStats";

/** Classic header: logo + real stats pill + small links, then the glossy blue menu bar. */
export default function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, points, loading, logout } = useAuth();
  const stats = useStats();
  const items = !user ? GUEST_NAV : user.role === "admin" ? ADMIN_NAV : USER_NAV;

  return (
    <header>
      <div className="flex flex-wrap items-end justify-between gap-3 px-4 pb-4 pt-4 sm:px-7 sm:pt-5">
        <Link href={user ? (user.role === "admin" ? "/admin" : "/home") : "/"} aria-label="FlyDollar home" className="pb-1">
          <Logo size="sm" className="sm:hidden" />
          <Logo size="header" className="hidden sm:block" />
        </Link>

        <div className="flex flex-col items-end gap-2.5">
          {stats && (
            <div className="hidden items-center gap-2 rounded-md border border-[#c9d7ea] bg-gradient-to-b from-white to-[#e9f0f9] px-3.5 py-1.5 text-[13px] font-semibold text-ink shadow-sm sm:flex">
              <span className="text-orange">★</span>
              {stats.members.toLocaleString()} Members
              <span className="text-gray-300">|</span>
              {usd(stats.paidCents)} Paid Out
            </div>
          )}
          {loading ? (
            <div className="h-6" />
          ) : user ? (
            <div className="flex items-center gap-2 text-[13px] sm:gap-3">
              <span className="hidden max-w-[180px] truncate text-gray-600 md:inline">{user.name || user.email}</span>
              {user.role === "user" && <PointsBadge points={points} />}
              <button
                onClick={async () => {
                  await logout();
                  router.push("/");
                }}
                className="whitespace-nowrap text-brand-700 hover:underline"
              >
                Log Out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-[13px] text-gray-400">
              <Link href="/#faq" className="text-brand-700 hover:underline">FAQ</Link>|
              <Link href="/login" className="text-brand-700 hover:underline">Member Login</Link>
            </div>
          )}
        </div>
      </div>

      <nav aria-label="Main" className="fd-navbar flex items-stretch border-y border-[#1f5aa8] shadow-[inset_0_1px_0_rgba(255,255,255,.25)]">
        <div className="no-scrollbar flex flex-1 overflow-x-auto sm:pl-5">
          {items.map(({ href, label }) => {
            const path = href.split("?")[0];
            const active = href === "/" ? pathname === "/" : !href.includes("#") && !href.includes("?") && (pathname === path || pathname.startsWith(path + "/") || (path === "/home" && pathname.startsWith("/earn/")));
            return (
              <Link
                key={href}
                href={href}
                className={`whitespace-nowrap border-r border-[#1f5aa8]/60 px-3 py-3 text-[13.5px] font-semibold text-white shadow-[1px_0_0_rgba(255,255,255,.15)] transition sm:px-5 sm:text-[15px] ${
                  active ? "fd-tab-on" : "hover:bg-white/10"
                }`}
                style={{ textShadow: active ? "0 1px 0 rgba(0,0,0,.2)" : "0 1px 1px rgba(0,0,0,.35)" }}
              >
                {label}
              </Link>
            );
          })}
        </div>
        {!loading && !user && pathname !== "/signup" && (
          <div className="hidden items-center px-2 sm:flex sm:px-5">
            <Link href="/signup" className="fd-orange whitespace-nowrap rounded-md px-3.5 py-1.5 text-[14px] font-bold shadow-sm sm:px-5 sm:text-[15px]" style={{ textShadow: "0 1px 0 rgba(0,0,0,.15)" }}>
              Join Free
            </Link>
          </div>
        )}
      </nav>
    </header>
  );
}
