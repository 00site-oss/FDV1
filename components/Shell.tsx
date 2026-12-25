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
// one box of the header row
const cell = "flex items-center justify-center font-head text-[14px] font-semibold transition-colors hover:bg-panel-on";
const EDGE = "border-seam md:border-x-2"; // the sides of the page frame

/** Log in / Sign up: the word on a line that ends in a slash. */
const GuestLink = ({ href, on, className = "", children }: { href: string; on: boolean; className?: string; children: string }) => (
  <Link href={href} aria-current={on ? "page" : undefined} className={`group flex shrink-0 items-center font-head text-[13px] font-semibold uppercase tracking-[.02em] transition-colors hover:text-mint min-[400px]:text-[14px] ${on ? "text-mint" : ""} ${className}`}>
    <span className="relative flex h-[30px] items-center whitespace-nowrap border-b-[3px] border-seam pl-4 pr-1.5">
      {children}
      <svg viewBox="0 0 14 30" aria-hidden className="absolute -bottom-[3px] left-full h-[30px] w-[14px] overflow-visible text-seam"><path d="M0 28.5L13 3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
    </span>
  </Link>
);

/** Bottom of a frame: three lines with a dot between them. */
const DotLine = () => (
  <div aria-hidden className="flex items-center gap-5 md:gap-8">
    {[0, 1, 2].map((i) => (
      <React.Fragment key={i}>
        {i > 0 && <span className="h-1 w-1 shrink-0 rounded-full bg-seam" />}
        <span className="h-0.5 flex-1 bg-seam" />
      </React.Fragment>
    ))}
  </div>
);

/**
 * Frame for every page of the site: logo and a row of joined boxes (menu, avatar, log out, balance), the LIVE line,
 * the page, and the footer in its own box. On phones the menu moves to the bottom of the screen.
 * Admins get the header and the page only. `below` adds more to the page of the homepage.
 */
export default function Shell({ children, below }: { children: React.ReactNode; below?: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, points, logout, gameOpen, banned, flag } = useAuth();
  const admin = user?.role === "admin";
  const guest = !user;
  const member = user?.role === "user";
  const onChat = pathname === "/chat";
  // members always have four: the avatar opens the profile too, so Game takes its place while it's open
  const nav = guest ? PUBLIC_NAV : admin ? ADMIN_NAV : userNav(gameOpen).filter((n) => !gameOpen || n.icon !== "profile");
  const out = async () => {
    await logout();
    router.push("/");
  };

  return (
    <div className={`fd-app min-h-screen pb-[64px] md:px-5 md:py-7 ${onChat ? "max-md:h-[100dvh] max-md:overflow-hidden" : ""}`}>
      <div className="fd-backdrop" aria-hidden />
      <div className={`mx-auto flex flex-col ${admin ? "max-w-[1120px]" : "max-w-[920px]"} ${onChat ? "max-md:h-full" : ""}`}>
        <header className="fd-bar sticky top-0 z-30 flex h-[52px] border-b-2 border-seam">
          <Link href={guest ? "/" : admin ? "/admin" : "/home"} aria-label="FlyDollar home" className="flex min-w-0 flex-1 items-center px-3 min-[400px]:px-4 md:flex-none md:pl-1 md:pr-5">
            <Logo className="w-[104px] min-[400px]:w-[128px] lg:w-[140px]" />
          </Link>
          <div className="flex divide-x-2 divide-seam border-seam bg-[#041A1F]/70 md:flex-1 md:border-x-2 md:border-t-2">
            <nav aria-label="Main" className="hidden flex-1 divide-x-2 divide-seam md:flex">
              {nav.map((n) => {
                const on = isActive(n.href, pathname);
                return (
                  <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={`${cell} flex-1 whitespace-nowrap px-2 ${on ? "!bg-[#1B6A72]" : ""}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {!admin && <img src="/mark.svg" alt="" className="mr-2 hidden h-[15px] w-auto shrink-0 min-[960px]:block" />}
                    {n.label}
                  </Link>
                );
              })}
            </nav>
            {member && (
              <>
                <NotificationBell className={`${cell} w-11 md:w-12`} />
                <Link href="/profile" title="Your profile" aria-label="Your profile" className={`${cell} hidden w-[52px] md:flex ${isActive("/profile", pathname) ? "!bg-[#1B6A72]" : ""}`}>
                  <span aria-hidden className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-brand-600 text-[15px] font-bold text-white">{(user.name || user.email).trim().charAt(0).toUpperCase()}</span>
                </Link>
              </>
            )}
            {guest ? (
              <div className="flex pl-1 pr-[22px] md:pr-6">
                <GuestLink href="/login" on={pathname === "/login"}>Log in</GuestLink>
                <GuestLink href="/signup" on={pathname === "/signup"}>Sign up</GuestLink>
              </div>
            ) : (
              <button type="button" onClick={out} title="Log out" aria-label="Log out" className={`${cell} w-11 md:w-12`}><NavIcon name="logout" className="h-[21px] w-[21px]" /></button>
            )}
            {member && (
              <Link href="/wallet" title="Your points" className="flex items-center gap-1.5 whitespace-nowrap bg-mint-note px-3 font-head text-[16px] font-bold text-mint-ink transition-colors hover:bg-white md:px-4">
                {Math.floor(points).toLocaleString()} <span className="text-[13px] font-semibold">pts</span>
              </Link>
            )}
          </div>
        </header>

        {!admin && <div className={onChat ? "max-md:hidden" : ""}><ActivityLog /></div>}

        {banned && (
          <div role="alert" className="bg-[#FFD9DD] px-4 py-3 text-[#5A0A16] md:px-5">
            <b>Your account is suspended.</b>{" "}
            {flag === "vpn" ? "We noticed a VPN or proxy when you logged in. " : flag === "household" ? "Another account already uses your home internet connection. " : ""}
            You can&apos;t earn, chat or cash out. If this is a mistake,{" "}
            <button type="button" onClick={() => { openSupport(); router.push("/chat"); }} className="font-semibold underline">write to Support</button>.
          </div>
        )}

        {onChat ? (
          <main aria-label={admin ? "Chat" : "Chat and support"} className={`flex min-h-0 flex-1 flex-col bg-panel-dark md:h-[560px] md:flex-none ${EDGE}`}><SidePanel /></main>
        ) : (
          <div className={`bg-panel ${EDGE}`}>
            <main className="p-4 md:min-h-[380px] md:p-6">{children}</main>
            {below}
          </div>
        )}
        <div className={onChat ? "max-md:hidden" : ""}><DotLine /></div>

        {!admin && (
          <div className={onChat ? "max-md:hidden" : ""}>
            <div className={`px-3 pt-6 md:px-5 md:pt-8 ${EDGE}`}><Footer payouts={!below} /></div>
            <DotLine />
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
