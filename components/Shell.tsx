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
// one box of the header row
const cell = "flex items-center justify-center font-head text-[14px] font-semibold transition-colors hover:bg-panel-on";
const EDGE = "border-seam md:border-x-2"; // the sides of the page frame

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
            className={`flex h-[36px] items-center border-[#6379B0] px-3 font-head text-[13px] font-semibold uppercase tracking-[.02em] transition-colors hover:text-gold ${line} ${on ? "text-gold" : ""}`}
          >
            <NavIcon name={icon} className="h-[21px] w-[21px] shrink-0" />
            <span aria-hidden className={`overflow-hidden whitespace-nowrap transition-[max-width,padding] duration-200 motion-reduce:transition-none ${on ? "max-w-[80px] pl-2" : "max-w-0"}`}>{label}</span>
          </Link>
        );
      })}
    </div>
  );
}

/** Bottom of a frame: three lines with a dot between them. */
const DotLine = () => (
  <div aria-hidden className="flex items-center gap-5 bg-panel md:gap-8">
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
 * the page and the footer. The chat is separate (chat/ChatDock). On phones the menu moves to the bottom of the screen.
 * Admins get the header and the page only. `below` adds more to the page of the homepage.
 */
export default function Shell({ children, below }: { children: React.ReactNode; below?: React.ReactNode }) {
  const pathname = usePath();
  const router = useRouter();
  const { user, points, logout, gameOpen, banned, flag, completion } = useAuth();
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
    <div className={`fd-app min-h-screen pb-[64px] md:px-5 md:py-7 ${guest ? "" : admin ? "md:max-[1220px]:pr-12" : "md:max-[1020px]:pr-12"}`}>
      <div className="fd-backdrop" aria-hidden />
      <div className={`mx-auto flex flex-col ${admin ? "max-w-[1120px]" : "max-w-[920px]"}`}>
        <header className="fd-bar sticky top-0 z-30 flex h-[52px] border-b-2 border-seam">
          <Link href={guest ? "/index.cgi" : admin ? "/admin.cgi" : "/home.cgi"} aria-label="FlyDollar home" className="flex min-w-0 flex-1 items-center px-3 min-[400px]:px-4 md:flex-none md:pl-1 md:pr-5">
            <Logo className="w-[104px] min-[400px]:w-[128px] lg:w-[140px]" />
          </Link>
          <div className="flex divide-x-2 divide-seam border-seam bg-[#081024]/85 md:flex-1 md:border-x-2 md:border-t-2">
            <nav aria-label="Main" className="hidden flex-1 divide-x-2 divide-seam md:flex">
              {nav.map((n) => {
                const on = isActive(n.href, pathname);
                return (
                  <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={`${cell} ${guest ? "flex-auto" : "flex-1"} whitespace-nowrap px-2 ${on ? "!bg-[#2A4076]" : ""}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {!admin && <img src="/mark.svg" alt="" className="mr-1.5 hidden h-[15px] w-auto shrink-0 min-[960px]:block" />}
                    {n.label}
                  </Link>
                );
              })}
            </nav>
            {member && (
              <>
                <NotificationBell className={`${cell} w-11 md:w-12`} />
                <Link href="/profile.cgi" title="Your profile" aria-label="Your profile" className={`${cell} hidden w-[52px] md:flex ${isActive("/profile.cgi", pathname) ? "!bg-[#2A4076]" : ""}`}>
                  <span aria-hidden className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-brand-600 text-[15px] font-bold text-white">{(user.name || user.email).trim().charAt(0).toUpperCase()}</span>
                </Link>
              </>
            )}
            {guest ? (
              <GuestButtons />
            ) : (
              <button type="button" onClick={out} title="Log out" aria-label="Log out" className={`${cell} w-11 md:w-12`}><NavIcon name="logout" className="h-[21px] w-[21px]" /></button>
            )}
            {member && (
              <Link href="/wallet.cgi" title="Your points" className="flex items-center gap-1.5 whitespace-nowrap bg-gold-note px-3 font-head text-[16px] font-bold text-gold-ink transition-colors hover:bg-white md:px-4">
                {Math.floor(points).toLocaleString()} <span className="text-[13px] font-semibold">pts</span>
              </Link>
            )}
          </div>
        </header>

        {!admin && <ActivityLog />}

        {banned && (
          <div role="alert" className="bg-[#FFD9DD] px-4 py-3 text-[#5A0A16] md:px-5">
            <b>Your account is suspended.</b>{" "}
            {flag === "vpn" ? "We noticed a VPN or proxy when you logged in. " : flag === "household" ? "Another account already uses your home internet connection. " : ""}
            You can&apos;t earn, chat or cash out. If this is a mistake,{" "}
            <button type="button" onClick={openSupport} className="font-semibold underline">write to Support</button>.
          </div>
        )}

        {member && !banned && completion <= COMPLETION_WARN && (
          <div role="alert" className={`border-b-2 border-seam px-4 py-2.5 text-[14px] md:border-x-2 md:px-6 ${completion < COMPLETION_MIN ? "bg-[#5A1020]" : "bg-[#3A2C0C]"}`}>
            <b className={completion < COMPLETION_MIN ? "text-[#FFB3BC]" : "text-gold"}>Your Completion rate is {completion}%.</b>{" "}
            {completion < COMPLETION_MIN ? `It is below ${COMPLETION_MIN}%, so your account can be deactivated.` : `Below ${COMPLETION_MIN}% your account can be deactivated.`}{" "}
            Stay in the offerwall until you&apos;re credited to raise it.
          </div>
        )}

        <div className={`bg-panel ${EDGE}`}>
          <main className="p-4 md:min-h-[380px] md:p-6">{children}</main>
          {below}
        </div>
        <DotLine />

        {!admin && (
          <>
            <div className={`bg-panel-dark ${EDGE}`}><Footer payouts={!below} /></div>
            <DotLine />
          </>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
