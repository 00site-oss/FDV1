"use client";

import React, { useEffect, useState } from "react";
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
const cell = "flex items-center justify-center text-[14px] font-medium text-gray-700 transition-colors hover:bg-panel-on hover:text-ink";
const EDGE = "border-seam md:border-x"; // the sides of the page frame

/**
 * Log in and Sign up as two icons on one stepped line. The first press shows the word to the right of the icon,
 * the next one opens the page. With the keyboard the word shows on focus.
 */
function GuestButtons() {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => setOpen(pathname), [pathname]); // on the page itself its word stays visible
  return (
    <div className="flex items-center px-3 md:px-4">
      {[["/login", "Log in", "login", "border-x border-t"], ["/signup", "Sign up", "signup", "border-b border-r"]].map(([href, label, icon, line]) => {
        const on = open === href;
        return (
          <Link
            key={href} href={href} aria-label={label} title={label} aria-current={pathname === href ? "page" : undefined}
            onClick={(e) => { if (!on) { e.preventDefault(); setOpen(href); } }}
            onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setOpen(href); }}
            className={`flex h-[36px] items-center border-gray-400 px-3 text-[14px] font-medium transition-colors hover:text-gold ${line} ${on ? "text-gold" : ""}`}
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
        {i > 0 && <span className="h-[3px] w-[3px] shrink-0 rounded-full bg-gray-400" />}
        <span className="h-px flex-1 bg-seam" />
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
    <div className={`fd-app min-h-screen pb-[64px] md:px-6 md:pb-10 md:pt-5 ${onChat ? "max-md:h-[100dvh] max-md:overflow-hidden" : ""}`}>
      <div className="fd-backdrop" aria-hidden />
      <div className={`mx-auto flex flex-col ${admin ? "max-w-[1120px]" : "max-w-[1000px]"} ${onChat ? "max-md:h-full" : ""}`}>
        <header className="sticky top-0 z-30 flex h-[56px] items-stretch bg-bg max-md:border-b max-md:border-seam md:h-[60px] md:pt-3">
          <Link href={guest ? "/" : admin ? "/admin" : "/home"} aria-label="FlyDollar home" className="flex min-w-0 flex-1 items-center px-3 min-[400px]:px-4 md:flex-none md:border-b md:border-seam md:pl-0 md:pr-6">
            <Logo className="w-[104px] min-[400px]:w-[128px] lg:w-[140px]" />
          </Link>
          <div className="flex divide-x divide-seam border-seam bg-panel md:flex-1 md:overflow-hidden md:rounded-t-[10px] md:border">
            <nav aria-label="Main" className="hidden flex-1 divide-x divide-seam md:flex">
              {nav.map((n) => {
                const on = isActive(n.href, pathname);
                return (
                  <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={`${cell} flex-1 whitespace-nowrap px-2 ${on ? "!bg-panel-on !text-ink" : ""}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {!admin && <img src="/mark.svg" alt="" className="mr-2 hidden h-[13px] w-auto shrink-0 min-[960px]:block" />}
                    {n.label}
                  </Link>
                );
              })}
            </nav>
            {member && (
              <>
                <NotificationBell className={`${cell} w-11 md:w-12`} />
                <Link href="/profile" title="Your profile" aria-label="Your profile" className={`${cell} hidden w-[52px] md:flex ${isActive("/profile", pathname) ? "!bg-panel-on !text-ink" : ""}`}>
                  <span aria-hidden className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-200 text-[13px] font-semibold text-ink">{(user.name || user.email).trim().charAt(0).toUpperCase()}</span>
                </Link>
              </>
            )}
            {guest ? (
              <GuestButtons />
            ) : (
              <button type="button" onClick={out} title="Log out" aria-label="Log out" className={`${cell} w-11 md:w-12`}><NavIcon name="logout" className="h-[21px] w-[21px]" /></button>
            )}
            {member && (
              <Link href="/wallet" title="Your points" className="flex items-center gap-1.5 whitespace-nowrap px-3.5 text-[15px] font-semibold tabular-nums text-gold transition-colors hover:bg-panel-on md:px-5">
                {Math.floor(points).toLocaleString()} <span className="text-[13px] font-medium text-gray-600">pts</span>
              </Link>
            )}
          </div>
        </header>

        {!admin && <div className={onChat ? "max-md:hidden" : ""}><ActivityLog /></div>}

        {banned && (
          <div role="alert" className="border-b border-seam bg-red-500/15 px-4 py-3 text-red-200 md:border-x md:px-6">
            <b>Your account is suspended.</b>{" "}
            {flag === "vpn" ? "We noticed a VPN or proxy when you logged in. " : flag === "household" ? "Another account already uses your home internet connection. " : ""}
            You can&apos;t earn, chat or cash out. If this is a mistake,{" "}
            <button type="button" onClick={() => { openSupport(); router.push("/chat"); }} className="font-semibold underline">write to Support</button>.
          </div>
        )}

        {onChat ? (
          <main aria-label={admin ? "Chat" : "Chat and support"} className={`flex min-h-0 flex-1 flex-col bg-panel md:h-[600px] md:flex-none ${EDGE}`}><SidePanel /></main>
        ) : (
          <div className={`bg-panel ${EDGE}`}>
            <main className="px-4 py-6 md:min-h-[420px] md:p-10">{children}</main>
            {below}
          </div>
        )}
        <div className={onChat ? "max-md:hidden" : ""}><DotLine /></div>

        {!admin && (
          <div className={onChat ? "max-md:hidden" : ""}>
            <div className={`bg-panel px-3 pt-8 md:px-5 md:pt-12 ${EDGE}`}><Footer payouts={!below} /></div>
            <DotLine />
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
