"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import ActivityLog from "./ActivityLog";
import BottomNav from "./BottomNav";
import Footer from "./Footer";
import Logo from "./Logo";
import NavIcon from "./NavIcon";
import NotificationBell from "./NotificationBell";
import SidePanel, { openSupport } from "./chat/SidePanel";
import { useAuth } from "./providers/AuthProvider";
import { ADMIN_NAV, GUEST_NAV, isActive, userNav } from "./nav";

const PUBLIC_NAV = GUEST_NAV.filter((n) => !n.href.includes("?"));
// phones: filled cells in one bar
const cell = "flex min-h-[52px] items-center justify-center bg-panel px-3 font-head text-[14px] font-semibold transition-colors hover:bg-panel-on md:min-h-0 md:bg-transparent";
// desktop: plain links right of the boxes
const textLink = "md:px-1.5 md:uppercase md:tracking-[.02em] md:hover:!bg-transparent md:hover:text-mint";

/** Log in / Sign up: the word on a red line that ends in a slash. */
const GuestLink = ({ href, on, className = "", children }: { href: string; on: boolean; className?: string; children: string }) => (
  <Link href={href} aria-current={on ? "page" : undefined} className={`group flex shrink-0 items-center font-head text-[13px] font-semibold uppercase tracking-[.02em] transition-colors hover:text-mint min-[400px]:text-[14px] ${on ? "text-mint" : ""} ${className}`}>
    <span className="relative flex h-[30px] items-center whitespace-nowrap border-b-[3px] border-brand-600 pl-4 pr-1.5">
      {children}
      <svg viewBox="0 0 14 30" aria-hidden className="absolute -bottom-[3px] left-full h-[30px] w-[14px] overflow-visible text-brand-600"><path d="M0 28.5L13 3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
    </span>
  </Link>
);

/**
 * Frame for every page of the site. Members: top bar, page + chat/support side by side, activity log,
 * footer with the cash-out options. On phones the menu moves to the bottom of the screen and chat gets its own page (/chat).
 * Admins get the bar and the page only. Guests get the public menu; `below` fills the bands
 * under the page (homepage).
 */
export default function Shell({ children, below }: { children: React.ReactNode; below?: React.ReactNode }) {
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
    <div className={`fd-app min-h-screen pb-[64px] md:px-5 md:py-8 ${onChat ? "max-md:h-[100dvh] max-md:overflow-hidden" : ""}`}>
      <div className="fd-backdrop" aria-hidden />
      <div
        className={`mx-auto flex flex-col gap-px [&>header]:-mb-px md:border md:border-line ${
          admin ? "max-w-[1120px]" : "max-w-[920px]"
        } ${onChat ? "max-md:h-full" : ""}`}
      >
        <header className="sticky top-0 z-30 flex gap-px fd-bar md:h-[60px] md:items-stretch md:gap-0 md:py-2.5 md:pr-3 lg:pr-4 border-b border-line shadow-[0_2px_8px_rgba(0,0,0,.25)]">
          {/* desktop: a red line steps down, runs under the logo and into the row of boxes */}
          <span aria-hidden className="hidden w-5 shrink-0 border-r-2 border-t-2 border-brand-600 md:block lg:w-7" />
          <Link href={guest ? "/" : admin ? "/admin" : "/home"} aria-label="FlyDollar home" className="flex min-h-[52px] min-w-0 flex-1 items-center bg-[#041A1F]/70 px-3 min-[400px]:px-4 md:min-h-0 md:flex-none md:border-b-2 md:border-brand-600 md:px-3.5 lg:px-5">
            <Logo className="w-[104px] min-[400px]:w-[128px]" />
          </Link>
          <nav aria-label="Main" className="hidden flex-1 divide-x-2 divide-brand-600 border-2 border-brand-600 md:mr-3 md:flex lg:mr-4">
            {nav.map((n) => {
              const on = isActive(n.href, pathname);
              return (
                <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={`${cell} flex-auto whitespace-nowrap !px-2 ${on ? "!bg-[#1B6A72]" : "!bg-[#041A1F]/70 hover:!bg-panel-on"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {!admin && <img src="/mark.svg" alt="" className="mr-2 hidden h-[15px] w-auto shrink-0 min-[960px]:block" />}
                  {n.label}
                </Link>
              );
            })}
          </nav>
          {user?.role === "user" && (
            <>
              <Link href="/wallet" title="Your points" className="flex items-center gap-1.5 whitespace-nowrap bg-mint-note px-3 font-head md:px-3.5 text-[18px] font-bold text-mint-ink transition-colors hover:bg-white md:text-[16px]">
                {Math.floor(points).toLocaleString()} <span className="text-[13px] font-semibold"><span className="md:hidden">pts</span><span className="hidden md:inline">points</span></span>
              </Link>
              <NotificationBell className={`${cell} w-12 !px-0 md:w-11 md:hover:!bg-transparent md:hover:text-mint`} />
            </>
          )}
          {guest ? (
            <>
              <GuestLink href="/login" on={pathname === "/login"} className="ml-2.5 md:ml-0">Log in</GuestLink>
              <GuestLink href="/signup" on={pathname === "/signup"} className="mr-[22px] md:mr-2">Sign up</GuestLink>
            </>
          ) : (
            <button type="button" onClick={out} className={`${cell} ${textLink} whitespace-nowrap ${admin ? "" : "w-12 !px-0 md:w-auto md:!px-1.5"}`}>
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
          {!guest && (onChat || !admin) && (
            <aside aria-label={admin ? "Chat" : "Chat and support"} className={`min-w-0 flex-col bg-panel-dark ${onChat ? "flex flex-1 md:h-[560px]" : "hidden w-[250px] shrink-0 md:flex lg:w-[262px]"}`}>
              <SidePanel wide={onChat} />
            </aside>
          )}
        </div>

        {!admin && (
          <div className={`flex-col gap-px ${onChat ? "hidden md:flex" : "flex"}`}>
            {guest ? below : <ActivityLog />}
            <Footer payouts={!below} />
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
