"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import ActivityLog from "./ActivityLog";
import BottomNav from "./BottomNav";
import { LegalLinks } from "./Legal";
import Logo from "./Logo";
import NavIcon from "./NavIcon";
import NotificationBell from "./NotificationBell";
import PayoutRow from "./PayoutRow";
import SidePanel from "./chat/SidePanel";
import { openSupport } from "./chat/openSupport";
import { useAuth } from "./providers/AuthProvider";
import { ADMIN_NAV, GUEST_NAV, isActive, userNav } from "./nav";

const PUBLIC_NAV = GUEST_NAV.filter((n) => /#/.test(n.href));
const cell = "flex min-h-[52px] items-center justify-center bg-panel px-3 font-head text-[14px] font-semibold transition-colors hover:bg-panel-on";

/**
 * Frame for every page of the site. Members: top bar, page + chat/support side by side, activity log,
 * cash-out options. On phones the menu moves to the bottom of the screen and chat gets its own page (/chat).
 * Admins get the bar and the page only. Guests get the public menu; `aside` and `below` fill the side panel
 * and the bands under the page (homepage).
 */
export default function Shell({ children, aside, below }: { children: React.ReactNode; aside?: React.ReactNode; below?: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, points, logout, gameOpen, banned, flag } = useAuth();
  const admin = user?.role === "admin";
  const guest = !user;
  const onChat = pathname === "/chat";
  const nav = guest ? PUBLIC_NAV : admin ? ADMIN_NAV : userNav(gameOpen).filter((n) => n.icon !== "chat"); // chat is always beside the page
  const out = async () => {
    await logout();
    router.push("/");
  };

  return (
    <div className={`fd-app min-h-screen pb-[64px] md:px-5 md:py-6 ${onChat ? "max-md:h-[100dvh] max-md:overflow-hidden" : ""}`}>
      <div className="fd-backdrop" aria-hidden />
      <div
        className={`mx-auto flex flex-col gap-px [&>header]:-mb-px md:border md:border-line ${
          guest ? "max-w-[920px]" : "max-w-[1440px]"
        } ${onChat ? "max-md:h-full" : ""}`}
      >
        <header className="sticky top-0 z-30 flex gap-px fd-bar border-b border-line shadow-[0_2px_8px_rgba(0,0,0,.25)]">
          <Link href={guest ? "/" : admin ? "/admin" : "/home"} aria-label="FlyDollar home" className="flex min-h-[52px] min-w-0 flex-1 items-center bg-[#041A1F]/70 px-3 min-[400px]:px-4 md:flex-none md:pr-8">
            <Logo className="w-[104px] min-[400px]:w-[128px]" />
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
          {user?.role === "user" && (
            <>
              <Link href="/wallet" title="Your points" className="flex items-center gap-1.5 whitespace-nowrap bg-mint-note px-3 font-head md:px-3.5 text-[18px] font-bold text-mint-ink transition-colors hover:bg-white">
                {Math.floor(points).toLocaleString()} <span className="text-[13px] font-semibold"><span className="md:hidden">pts</span><span className="hidden md:inline">points</span></span>
              </Link>
              <NotificationBell className={`${cell} w-12 !px-0 md:w-[52px]`} />
            </>
          )}
          {guest ? (
            <>
              <Link href="/login" aria-current={pathname === "/login" ? "page" : undefined} className={`${cell} whitespace-nowrap px-4`}>Log in</Link>
              <Link href="/signup" aria-current={pathname === "/signup" ? "page" : undefined} className={`${cell} whitespace-nowrap !bg-brand-600 px-4 hover:!bg-brand-700`}>Join free</Link>
            </>
          ) : (
            <button type="button" onClick={out} className={`${cell} whitespace-nowrap ${admin ? "" : "w-12 !px-0 md:w-auto md:!px-3"}`}>
              {/* members on phones get the icon: the bar also holds their points and the bell */}
              {!admin && <NavIcon name="logout" className="h-[21px] w-[21px] md:hidden" />}
              <span className={admin ? "" : "sr-only md:not-sr-only"}>Log out</span>
            </button>
          )}
        </header>

        {banned && (
          <div role="alert" className="bg-[#FFD9DD] px-4 py-3 text-[#5A0A16] md:px-5">
            <b>Your account is suspended.</b>{" "}
            {flag === "vpn" ? "We noticed a VPN or proxy when you logged in. " : flag === "household" ? "Another account already uses your home internet connection. " : ""}
            You can&apos;t earn, chat or cash out. If this is a mistake,{" "}
            <button type="button" onClick={() => { openSupport(); if (window.innerWidth < 768) router.push("/chat"); }} className="font-semibold underline">write to Support</button>.
          </div>
        )}

        <div className={`flex gap-px ${onChat ? "min-h-0 flex-1" : ""}`}>
          {!onChat && <main className="min-w-0 flex-1 bg-panel p-4 md:min-h-[434px] md:p-5">{children}</main>}
          {guest && aside && <aside aria-label="Join" className="hidden w-[290px] shrink-0 bg-panel-dark md:block">{aside}</aside>}
          {!guest && (onChat || !admin) && (
            <aside aria-label={admin ? "Chat" : "Chat and support"} className={`min-w-0 flex-col bg-panel-dark ${onChat ? "flex flex-1 md:h-[calc(100vh-240px)] md:min-h-[520px]" : "hidden w-[260px] shrink-0 md:flex lg:w-[300px] xl:w-[340px]"}`}>
              <SidePanel wide={onChat} />
            </aside>
          )}
        </div>

        {!admin && (
          <div className={`flex-col gap-px ${onChat ? "hidden md:flex" : "flex"}`}>
            {guest ? below : <ActivityLog />}
            <PayoutRow />
            <footer className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 bg-panel-dark px-4 py-2 text-[13px] text-gray-600 max-md:[&>a]:py-2.5 max-md:[&>span]:w-full max-md:[&>span]:text-center">
              <span>&copy; {new Date().getFullYear()} FlyDollar</span>
              <LegalLinks className="py-1 hover:text-ink hover:underline" />
            </footer>
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
