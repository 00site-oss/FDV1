"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import ActivityLog from "./ActivityLog";
import BottomNav from "./BottomNav";
import Logo from "./Logo";
import NotificationBell from "./NotificationBell";
import PayoutRow from "./PayoutRow";
import SidePanel from "./chat/SidePanel";
import { useAuth } from "./providers/AuthProvider";
import { ADMIN_NAV, isActive, userNav } from "./nav";

const cell = "flex min-h-[52px] items-center justify-center bg-panel px-3 font-head text-[14px] font-semibold transition-colors hover:bg-panel-on";

/**
 * Frame for every signed-in page: top bar, page + chat/support side by side, activity log, cash-out options.
 * On phones the menu moves to the bottom of the screen and chat gets its own page (/chat).
 * Admins get the bar and the page only.
 */
export default function MemberShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, points, logout, gameOpen } = useAuth();
  const admin = user?.role === "admin";
  const onChat = pathname === "/chat";
  const nav = admin ? ADMIN_NAV : userNav(gameOpen).filter((n) => n.icon !== "chat"); // chat is always beside the page
  const out = async () => {
    await logout();
    router.push("/");
  };

  return (
    <div className={`fd-app min-h-screen pb-[64px] md:px-5 md:py-8 ${onChat ? "max-md:h-[100dvh] max-md:overflow-hidden" : ""}`}>
      <div className="fd-backdrop" aria-hidden />
      <div
        className={`mx-auto flex flex-col gap-px bg-line md:border md:border-line md:shadow-[0_8px_24px_rgba(0,0,0,.4)] ${
          admin ? "max-w-[1120px]" : "max-w-[920px]"
        } ${onChat ? "max-md:h-full" : ""}`}
      >
        <header className="relative z-20 flex gap-px">
          <Link href={admin ? "/admin" : "/home"} aria-label="FlyDollar home" className="flex min-h-[52px] flex-1 items-center bg-panel-dark px-4 md:flex-none md:pr-8">
            <Logo className="w-[128px]" />
          </Link>
          <nav aria-label="Main" className="hidden flex-1 gap-px md:flex">
            {nav.map((n) => {
              const on = isActive(n.href, pathname);
              return (
                <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={`${cell} flex-1 whitespace-nowrap border-b-[3px] pt-[3px] ${on ? "border-brand-600 !bg-panel-on" : "border-transparent"}`}>
                  {n.label}
                </Link>
              );
            })}
          </nav>
          {!admin && (
            <>
              <Link href="/wallet" title="Your points" className="flex items-center gap-1.5 whitespace-nowrap bg-mint-note px-3.5 font-head text-[18px] font-bold text-mint-ink transition-colors hover:bg-white">
                {Math.floor(points).toLocaleString()} <span className="text-[13px] font-semibold">points</span>
              </Link>
              <NotificationBell className={`${cell} w-[52px] !px-0`} />
            </>
          )}
          <button type="button" onClick={out} className={`${cell} whitespace-nowrap ${admin ? "" : "hidden md:flex"}`}>Log out</button>
        </header>

        <div className={`flex gap-px ${onChat ? "min-h-0 flex-1" : ""}`}>
          {!onChat && <main className="min-w-0 flex-1 bg-panel p-4 md:min-h-[434px] md:p-5">{children}</main>}
          {(onChat || !admin) && (
            <aside aria-label={admin ? "Chat" : "Chat and support"} className={`min-w-0 flex-col bg-panel-dark ${onChat ? "flex flex-1 md:h-[560px]" : "hidden w-[250px] shrink-0 md:flex lg:w-[262px]"}`}>
              <SidePanel wide={onChat} />
            </aside>
          )}
        </div>

        {!admin && (
          <div className={`flex-col gap-px ${onChat ? "hidden md:flex" : "flex"}`}>
            <ActivityLog />
            <PayoutRow />
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
