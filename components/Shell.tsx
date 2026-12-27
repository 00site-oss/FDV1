"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePath } from "./usePath";
import ActivityLog from "./ActivityLog";
import BottomNav from "./BottomNav";
import Footer from "./Footer";
import Logo from "./Logo";
import NavIcon from "./NavIcon";
import NotificationBell from "./NotificationBell";
import { COMPLETION_MIN, COMPLETION_WARN } from "@/lib/rank";
import { openSupport, toggleDock, useDock } from "./chat/dock";
import { useAuth } from "./providers/AuthProvider";
import { GUEST_NAV, isActive, userNav } from "./nav";

const PUBLIC_NAV = GUEST_NAV.filter((n) => !n.href.includes("?") && n.icon !== "home"); // the logo leads home
const tool = "flex h-10 w-10 items-center justify-center rounded-lg text-navy-text transition-colors hover:bg-navy-2 hover:text-white";

type Props = {
  title?: string; // heading on the navy top of the page
  sub?: React.ReactNode; // one line under it
  back?: React.ReactNode; // link above it
  hero?: React.ReactNode; // homepage: what stands on the navy top instead of a title
  side?: React.ReactNode; // admin: menu down the left side
  children: React.ReactNode;
};

/**
 * Frame for every page of the site: a navy header with the logo, menu, notifications, log out and balance, the LIVE line,
 * a navy top with the page's title, the page itself as white cards that start on the navy, and a navy footer. On phones the menu
 * is at the bottom of the screen. The chat is separate (chat/ChatDock). Admins have no LIVE line and footer and their own menu (`side`).
 */
export default function Shell({ title, sub, back, hero, side, children }: Props) {
  const path = usePath();
  const router = useRouter();
  const chat = useDock().open;
  const { user, loading, points, logout, gameOpen, banned, flag, completion } = useAuth();
  const admin = user?.role === "admin";
  const member = user?.role === "user";
  const nav = admin ? [] : member ? userNav(gameOpen) : PUBLIC_NAV;
  const wrap = `mx-auto w-full px-4 md:px-7 ${side ? "max-w-[1240px]" : "max-w-[1080px]"} ${user ? "md:max-[1190px]:pr-14" : ""}`; // room for the chat tab
  const item = (on: boolean) => `flex items-center whitespace-nowrap px-2 lg:px-3 text-[15px] font-semibold transition-colors ${on ? "text-white shadow-[inset_0_-3px_0_#DB1B33]" : "text-navy-text hover:text-white"}`;

  return (
    <div className="flex min-h-screen flex-col max-md:pb-[58px]">
      {/* on computers the header and the LIVE line stay put while the page scrolls; on phones the header does */}
      <div className="max-md:contents md:sticky md:top-0 md:z-30">
        <header className="sticky top-0 z-30 bg-navy text-white">
          <div className={`relative flex h-[56px] items-stretch gap-1 md:h-[64px] ${wrap}`}>
            <Link href={!user ? "/index.cgi" : admin ? "/admin.cgi" : "/home.cgi"} aria-label="FlyDollar home" className="flex shrink-0 items-center pr-3 max-md:mr-auto lg:pr-6">
              <Logo className="w-[112px] min-[400px]:w-[128px] md:w-[142px]" />
            </Link>
            <nav aria-label="Main" className="mr-auto hidden min-w-0 md:flex">
              {nav.map((it, i) => {
                const on = isActive(it.href, path);
                return (
                  <React.Fragment key={it.href}>
                    <Link href={it.href} aria-current={on ? "page" : undefined} className={item(on)}>{it.label}</Link>
                    {member && i === 1 && <button type="button" onClick={toggleDock} aria-expanded={chat} className={item(false)}>Chat</button>}
                  </React.Fragment>
                );
              })}
            </nav>
            {user ? (
              <div className="flex items-center gap-1">
                {member && <NotificationBell className={tool} />}
                <button type="button" onClick={async () => { await logout(); router.push("/index.cgi"); }} title="Log out" aria-label="Log out" className={tool}><NavIcon name="logout" /></button>
                {member && (
                  <Link href="/wallet.cgi" title="Your points" className="ml-1 whitespace-nowrap rounded-lg bg-white px-3 py-1.5 text-[16px] font-bold tabular-nums text-ink transition-colors hover:bg-gray-100">
                    {Math.floor(points).toLocaleString()} <span className="text-[13px] font-semibold text-gray-600">pts</span>
                  </Link>
                )}
              </div>
            ) : !loading && (
              <div className="flex items-center gap-2">
                {path !== "/login" && <Link href="/login.cgi" className="px-2.5 py-2 font-bold hover:underline">Log in</Link>}
                {path !== "/" && path !== "/signup" && <Link href="/signup.cgi" className="fd-btn px-4 py-2">Sign up</Link>}
              </div>
            )}
          </div>
        </header>
        {!admin && !hero && <ActivityLog wrap={wrap} />}
      </div>

      {banned && (
        <div role="alert" className="bg-[#FBE3E6] py-3 text-bad">
          <p className={wrap}>
            <b>Your account is suspended.</b>{" "}
            {flag === "vpn" ? "We noticed a VPN or proxy when you logged in. " : flag === "household" ? "Another account already uses your home internet connection. " : ""}
            You can&apos;t earn, chat or cash out. If this is a mistake,{" "}
            <button type="button" onClick={openSupport} className="font-semibold underline">write to Support</button>.
          </p>
        </div>
      )}
      {member && !banned && completion <= COMPLETION_WARN && (
        <div role="alert" className={`py-2.5 text-[14px] ${completion < COMPLETION_MIN ? "bg-[#FBE3E6] text-bad" : "bg-[#FFF1D2] text-warn"}`}>
          <p className={wrap}>
            <b>Your Completion rate is {completion}%.</b>{" "}
            {completion < COMPLETION_MIN ? `It is below ${COMPLETION_MIN}%, so your account can be deactivated.` : `Below ${COMPLETION_MIN}% your account can be deactivated.`}{" "}
            Stay in the offerwall until you&apos;re credited to raise it.
          </p>
        </div>
      )}

      {(hero || title) && (
        <div className="bg-navy pb-[84px] text-white">
          <div className={wrap}>
            {hero ?? (
              <div className="pt-6 md:pt-8">
                {back}
                <h1 className="break-words text-[27px] leading-tight md:text-[32px]">{title}</h1>
                {sub && <p className="mt-1 max-w-[70ch] text-navy-text md:text-[16px]">{sub}</p>}
              </div>
            )}
          </div>
        </div>
      )}
      <div className={`relative flex-1 pb-10 ${hero || title ? "-mt-[60px]" : "pt-5"} ${wrap}`}>
        {side ? (
          <div className="gap-6 md:grid md:grid-cols-[200px_minmax(0,1fr)]">
            <nav aria-label="Main" className="no-scrollbar sticky top-[84px] hidden max-h-[calc(100dvh-104px)] self-start overflow-y-auto fd-card p-2 md:block">{side}</nav>
            <main className="min-w-0">{children}</main>
          </div>
        ) : <main>{children}</main>}
      </div>
      {!admin && <Footer wrap={wrap} payouts={!hero} />}
      <BottomNav />
    </div>
  );
}
