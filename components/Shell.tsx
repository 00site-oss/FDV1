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
import NotificationBell from "./NotificationBell";
import { COMPLETION_MIN, COMPLETION_WARN } from "@/lib/rank";
import { openSupport } from "./chat/dock";
import { useAuth } from "./providers/AuthProvider";
import { ADMIN_NAV, GUEST_NAV, isActive, userNav } from "./nav";

const PUBLIC_NAV = GUEST_NAV.filter((n) => !n.href.includes("?"));
// one button of the header row
const pill = "flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap font-head text-[13px] font-semibold !rounded-[8px] fd-glass fd-press";

/**
 * Log in and Sign up as two icon buttons. The first press shows the word to the right of the icon,
 * the next one opens the page. With the keyboard the word shows on focus.
 */
function GuestButtons() {
  const pathname = usePath();
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => setOpen(`${pathname}.cgi`), [pathname]); // on the page itself its word stays visible
  return (
    <div className="flex items-center gap-2">
      {[["/login.cgi", "Log in", "login"], ["/signup.cgi", "Sign up", "profile"]].map(([href, label, icon]) => {
        const on = open === href;
        return (
          <Link
            key={href} href={href} aria-label={label} title={label} aria-current={isActive(href, pathname) ? "page" : undefined}
            onClick={(e) => { if (!on) { e.preventDefault(); setOpen(href); } }}
            onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setOpen(href); }}
            className={`${pill} !gap-0 px-2 ${on ? "fd-on" : ""}`}
          >
            <NavIcon name={icon} className="h-[19px] w-[19px]" />
            <span aria-hidden className={`overflow-hidden whitespace-nowrap transition-[max-width,padding] duration-200 motion-reduce:transition-none ${on ? "max-w-[80px] pl-2" : "max-w-0"}`}>{label}</span>
          </Link>
        );
      })}
    </div>
  );
}

/**
 * Frame for every page of the site: one glass frame with the logo and a row of buttons (menu, notifications, avatar, log out,
 * balance), the LIVE line, the page and the footer. The chat is separate (chat/ChatDock). On phones the menu moves to the bottom of the screen.
 * Admins get the header and the page only. `below` adds more to the page of the homepage.
 */
export default function Shell({ children, below }: { children: React.ReactNode; below?: React.ReactNode }) {
  const pathname = usePath();
  const router = useRouter();
  const { user, points, money, logout, gameOpen, banned, flag, completion } = useAuth();
  const admin = user?.role === "admin";
  const guest = !user;
  const member = user?.role === "user";
  // members always have three: the avatar opens the profile too, so Game takes its place while it's open
  const nav = guest ? PUBLIC_NAV : admin ? ADMIN_NAV : userNav(gameOpen).filter((n) => !gameOpen || n.icon !== "profile");
  const out = async () => {
    await logout();
    router.push("/index.cgi");
  };

  return (
    <div className={`fd-app min-h-screen pb-[64px] md:px-5 md:py-4 ${guest ? "" : admin ? "md:max-[1220px]:pr-12" : "md:max-[1020px]:pr-12"}`}>
      <div className="fd-backdrop" aria-hidden />
      <div className={`mx-auto flex flex-col border-line md:rounded-[16px] md:border ${admin ? "max-w-[1120px]" : "max-w-[920px]"}`}>
        <header className="sticky top-0 z-30 flex h-[56px] items-center gap-2 border-b border-line bg-bar px-3 min-[400px]:px-4 md:rounded-t-[15px]">
          <Link href={guest ? "/index.cgi" : admin ? "/admin.cgi" : "/home.cgi"} aria-label="FlyDollar home" className="mr-auto flex min-w-0 items-center md:mr-2">
            <Logo className="w-[104px] min-[400px]:w-[128px] lg:w-[140px]" />
          </Link>
          <nav aria-label="Main" className="mr-auto hidden gap-1.5 md:flex">
            {nav.map((n) => {
              const on = isActive(n.href, pathname);
              return (
                <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={`${pill} ${guest ? "px-2.5" : "px-4"} ${on ? "fd-on" : ""}`}>
                  <NavIcon name={n.icon} className="hidden h-[17px] w-[17px] text-glow-red min-[960px]:block" />
                  {n.label}
                </Link>
              );
            })}
          </nav>
          {member && (
            <>
              <NotificationBell className={`${pill} w-9`} />
              <Link href="/profile.cgi" title="Your profile" aria-label="Your profile" className={`${pill} hidden w-9 md:flex ${isActive("/profile.cgi", pathname) ? "fd-on" : ""}`}><NavIcon name="profile" className="h-[19px] w-[19px]" /></Link>
            </>
          )}
          {guest ? (
            <GuestButtons />
          ) : (
            <button type="button" onClick={out} title="Log out" aria-label="Log out" className={`${pill} w-9`}><NavIcon name="logout" className="h-[19px] w-[19px]" /></button>
          )}
          {member && (
            <Link href="/wallet.cgi" title="Your balance" className={`flex h-9 shrink-0 flex-col items-end justify-center whitespace-nowrap px-2.5 font-head leading-none transition-[filter] hover:brightness-125 md:px-3 ${points < 0 ? "fd-err" : "fd-money"}`}>
              <span className="text-[15px] font-bold tabular-nums">{money(points)}</span>
              <span className="mt-[3px] text-[10px] font-semibold tabular-nums">{Math.floor(points).toLocaleString()} pts</span>
            </Link>
          )}
        </header>

        {!admin && <ActivityLog />}

        {banned && (
          <div role="alert" className="!rounded-none border-x-0 border-t-0 px-4 py-3 fd-err md:px-6">
            <b>Your account is suspended.</b>{" "}
            {flag === "vpn" ? "We noticed a VPN or proxy when you logged in. " : flag === "household" ? "Another account already uses your home internet connection. " : ""}
            You can&apos;t earn, chat or cash out. If this is a mistake,{" "}
            <button type="button" onClick={openSupport} className="font-semibold underline">write to Support</button>.
          </div>
        )}

        {member && !banned && completion <= COMPLETION_WARN && (
          <div role="alert" className={`!rounded-none border-x-0 border-t-0 px-4 py-2.5 md:px-6 ${completion < COMPLETION_MIN ? "fd-err" : "fd-ok"}`}>
            <b>Your Completion rate is {completion}%.</b>{" "}
            {completion < COMPLETION_MIN ? `It is below ${COMPLETION_MIN}%, so your account can be deactivated.` : `Below ${COMPLETION_MIN}% your account can be deactivated.`}{" "}
            Stay in the offerwall until you&apos;re credited to raise it.
          </div>
        )}

        <main className="p-4 md:min-h-[380px] md:p-6">{children}</main>
        {below}
        {!admin && <Footer payouts={!below} />}
      </div>
      <BottomNav />
    </div>
  );
}
