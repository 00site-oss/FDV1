"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePath } from "./usePath";
import ActivityLog from "./ActivityLog";
import BottomNav from "./BottomNav";
import Footer from "./Footer";
import Logo from "./Logo";
import NavIcon from "./NavIcon";
import NavTabs from "./NavTabs";
import NotificationBell from "./NotificationBell";
import { COMPLETION_MIN, COMPLETION_WARN } from "@/lib/rank";
import { openSupport } from "./chat/dock";
import { useAuth } from "./providers/AuthProvider";
import { GUEST_NAV, isActive, userNav } from "./nav";

const PUBLIC_NAV = GUEST_NAV.filter((n) => !n.href.includes("?"));
// a button in the header row
const cell = "gl-tool flex items-center justify-center";
const EDGE = "gl-line md:border-x-2"; // the sides of the page frame

/**
 * Log in and Sign up as two icons on one stepped line. The first press shows the word to the right of the icon,
 * the next one opens the page. With the keyboard the word shows on focus.
 */
function GuestButtons() {
  const pathname = usePath();
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => setOpen(`${pathname}.cgi`), [pathname]); // on the page itself its word stays visible
  return (
    <div className="flex items-center px-3 md:px-4">
      {[["/login.cgi", "Log in", "login", "border-x-2 border-t-2"], ["/signup.cgi", "Sign up", "signup", "border-b-2 border-r-2"]].map(([href, label, icon, line]) => {
        const on = open === href;
        return (
          <Link
            key={href} href={href} aria-label={label} title={label} aria-current={isActive(href, pathname) ? "page" : undefined}
            onClick={(e) => { if (!on) { e.preventDefault(); setOpen(href); } }}
            onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setOpen(href); }}
            className={`flex h-[36px] items-center gl-line px-3 font-head text-[13px] font-semibold uppercase tracking-[.02em] transition-colors hover:text-gold ${line} ${on ? "text-gold" : ""}`}
          >
            <NavIcon name={icon} className="h-[21px] w-[21px] shrink-0" />
            <span aria-hidden className={`overflow-hidden whitespace-nowrap transition-[max-width,padding] duration-200 motion-reduce:transition-none ${on ? "max-w-[80px] pl-2" : "max-w-0"}`}>{label}</span>
          </Link>
        );
      })}
    </div>
  );
}

/**
 * Frame for every page of the site: a bar with the logo, notifications, log out and balance, the LIVE line, then the menu down the
 * left side with the page beside it, and the footer. One column in the middle, as tall as the screen. On phones the menu moves to
 * the bottom of the screen. The chat is separate (chat/ChatDock). Admins have no LIVE line and footer and their own menu (`side`).
 * `below` adds more to the page of the homepage.
 */
export default function Shell({ children, below, side }: { children: React.ReactNode; below?: React.ReactNode; side?: React.ReactNode }) {
  const pathname = usePath();
  const router = useRouter();
  const { user, points, logout, gameOpen, banned, flag, completion } = useAuth();
  const admin = user?.role === "admin";
  const guest = !user;
  const member = user?.role === "user";
  const nav = guest ? PUBLIC_NAV : userNav(gameOpen);
  const out = async () => {
    await logout();
    router.push("/index.cgi");
  };

  return (
    <div className={`fd-app min-h-screen pb-[55px] md:px-5 md:pb-0 ${guest ? "" : admin ? "md:max-[1220px]:pr-12" : "md:max-[1060px]:pr-12"}`}>
      <div className="fd-backdrop" aria-hidden />
      <div className={`mx-auto flex flex-col md:min-h-screen ${admin ? "max-w-[1120px]" : "max-w-[960px]"}`}>
        {/* on computers the bar, the LIVE line and the menu stay put while the page scrolls; on phones the bar does */}
        <div className="max-md:contents md:sticky md:top-0 md:z-30">
          <header className="gl-bar gl-line sticky top-0 z-30 flex h-[48px] border-b-2 md:h-[52px] md:border-x-2">
            <Link href={guest ? "/index.cgi" : admin ? "/admin.cgi" : "/home.cgi"} aria-label="FlyDollar home" className="flex min-w-0 flex-1 items-center px-3 min-[400px]:px-4">
              <Logo className="w-[104px] min-[400px]:w-[128px] lg:w-[140px]" />
            </Link>
            <div className="flex divide-x-2 divide-[#365270]/70 gl-line border-l-2">
              {member && <NotificationBell className={`${cell} w-11 md:w-12`} />}
              {guest ? (
                <GuestButtons />
              ) : (
                <button type="button" onClick={out} title="Log out" aria-label="Log out" className={`${cell} w-11 md:w-12`}><NavIcon name="logout" className="h-[21px] w-[21px]" /></button>
              )}
              {member && (
                <Link href="/wallet.cgi" title="Your points" className="flex items-center gap-1.5 whitespace-nowrap gl-money px-3 font-head text-[16px] font-bold md:px-4">
                  {Math.floor(points).toLocaleString()} <span className="text-[13px] font-semibold">pts</span>
                </Link>
              )}
            </div>
          </header>
          {!admin && <ActivityLog />}
        </div>

        {banned && (
          <div role="alert" className="bg-[#FFD9DD] px-4 py-3 text-[#5A0A16] md:px-5">
            <b>Your account is suspended.</b>{" "}
            {flag === "vpn" ? "We noticed a VPN or proxy when you logged in. " : flag === "household" ? "Another account already uses your home internet connection. " : ""}
            You can&apos;t earn, chat or cash out. If this is a mistake,{" "}
            <button type="button" onClick={openSupport} className="font-semibold underline">write to Support</button>.
          </div>
        )}

        {member && !banned && completion <= COMPLETION_WARN && (
          <div role="alert" className={`gl-line border-b-2 px-4 py-2.5 text-[14px] md:border-x-2 md:px-5 ${completion < COMPLETION_MIN ? "bg-[#5A1020]" : "bg-[#3A2C0C]"}`}>
            <b className={completion < COMPLETION_MIN ? "text-[#FFB3BC]" : "text-gold"}>Your Completion rate is {completion}%.</b>{" "}
            {completion < COMPLETION_MIN ? `It is below ${COMPLETION_MIN}%, so your account can be deactivated.` : `Below ${COMPLETION_MIN}% your account can be deactivated.`}{" "}
            Stay in the offerwall until you&apos;re credited to raise it.
          </div>
        )}

        <div className={`flex flex-1 ${EDGE}`}>
          <div className="gl-foot gl-line hidden w-[190px] shrink-0 border-r-2 md:block">
            <nav aria-label="Main" className={`no-scrollbar sticky overflow-y-auto ${admin ? "top-[52px] max-h-[calc(100dvh-52px)]" : "top-[98px] max-h-[calc(100dvh-98px)]"}`}>{side ?? <NavTabs items={nav} />}</nav>
          </div>
          <div className={`min-w-0 flex-1 ${member ? "gl-page" : "gl-see"}`}>
            <main className="p-3 md:p-4">{children}</main>
            {below}
          </div>
        </div>
        {!admin && <div className={`gl-foot border-t-2 max-md:border-b-2 ${EDGE}`}><Footer payouts={!below} /></div>}
      </div>
      <BottomNav />
    </div>
  );
}
