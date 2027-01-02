"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePath } from "./usePath";
import AccountAlerts from "./AccountAlerts";
import ActivityLog from "./ActivityLog";
import BottomNav from "./BottomNav";
import Footer from "./Footer";
import Logo from "./Logo";
import MobileMenu from "./MobileMenu";
import NavIcon from "./NavIcon";
import NotificationBell from "./NotificationBell";
import { useAuth } from "./providers/AuthProvider";
import { ADMIN_NAV, GUEST_NAV, isActive, userNav } from "./nav";
import { usd } from "./useStats";

/**
 * Frame for every page of the site: logo, log in links or account line, the blue menu bar, the LIVE line, the page and the footer.
 * The chat is separate (chat/ChatDock). On phones the menu moves to the bottom of the screen.
 * Pages sit in one box; with `open` they bring their own boxes. `quiet` leaves out the LIVE line.
 */
export default function Shell({ children, open, quiet }: { children: React.ReactNode; open?: boolean; quiet?: boolean }) {
  const pathname = usePath();
  const router = useRouter();
  const { user, points, logout, gameOpen } = useAuth();
  const admin = user?.role === "admin";
  const guest = !user;
  const member = user?.role === "user";
  const nav = guest ? GUEST_NAV : admin ? ADMIN_NAV : userNav(gameOpen);
  const width = admin ? "max-w-[1120px]" : "max-w-[960px]";
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const look = () => setScrolled(window.scrollY > 4);
    look();
    window.addEventListener("scroll", look, { passive: true });
    return () => window.removeEventListener("scroll", look);
  }, []);
  const out = async () => {
    await logout();
    router.push("/index.cgi");
  };
  const name = user ? user.name || user.email.split("@")[0] : "";
  const link = "font-semibold text-brand-400 hover:underline";

  return (
    <div className={`fd-app relative min-h-screen px-3 pb-[76px] md:px-5 md:pb-7 ${guest ? "" : admin ? "md:max-[1220px]:pr-12" : "md:max-[1060px]:pr-12"}`}>
      <div className="fd-backdrop" aria-hidden />
      {/* stays at the top while the page scrolls; see-through until then. Full width, so it takes back the page's side space */}
      <header className={`sticky top-0 z-20 -mx-3 px-3 pb-3 pt-3 transition-[background-color,box-shadow] duration-200 md:-mx-5 md:px-5 md:pb-4 ${guest ? "" : admin ? "md:max-[1220px]:-mr-12 md:max-[1220px]:pr-12" : "md:max-[1060px]:-mr-12 md:max-[1060px]:pr-12"} ${scrolled ? "bg-bg shadow-[0_6px_16px_rgba(0,0,0,.45)]" : ""}`}>
        <div className={`mx-auto ${width}`}>
          <div className="relative flex items-center justify-between gap-x-4 gap-y-3 md:min-h-[62px]">
            <Link href={guest ? "/index.cgi" : admin ? "/admin.cgi" : "/home.cgi"} aria-label="BNDBUX home">
              <Logo className="w-[165px] md:w-[205px]" />
              <span className="mt-1 block text-[11px] text-[#9DB9FF] md:text-[12px]">Surveys, Offers &amp; Quick Tasks</span>
            </Link>
            <div className="flex items-center gap-4 md:hidden">
              {guest && <Link href="/login.cgi" className={link}>Log in</Link>}
              <MobileMenu items={nav} />
            </div>
            <div className="max-md:hidden">
              {guest ? (
                <div className="flex items-center gap-5">
                  <Link href="/login.cgi" className={link}>Log in</Link>
                  <Link href="/signup.cgi" className="rounded-full border border-field px-4 py-1.5 font-semibold transition-colors hover:border-gold hover:text-gold">Join free</Link>
                </div>
              ) : (
                <>
                  <div className="text-right leading-relaxed">
                    Welcome back, <b>{name}</b>
                    <br />
                    {member && (
                      <>
                        <NotificationBell text className={link} /><span className="mx-1.5 text-gray-400">|</span>
                        <Link href="/wallet.cgi" className="font-semibold text-emerald-400 hover:underline">{Math.floor(points).toLocaleString()} points</Link><span className="mx-1.5 text-gray-400">|</span>
                      </>
                    )}
                    <button type="button" onClick={out} className={link}>Log out</button>
                  </div>
                </>
              )}
            </div>
          </div>
          <nav aria-label="Main" className="fd-nav mt-3 hidden gap-1 p-1.5 md:flex">
            {nav.map((n) => {
              const on = isActive(n.href, pathname);
              return (
                <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={`flex h-[34px] items-center gap-2 rounded-[6px] px-3 text-[16px] font-medium transition-colors hover:bg-[#9DB9FF]/20 ${on ? "bg-[#9DB9FF]/30" : ""}`}>
                  <NavIcon name={n.icon} className="h-[18px] w-[18px]" />{n.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <div className={`mx-auto flex flex-col gap-4 ${width}`}>
        {/* phones: account card, scrolls with the page */}
        {user && <div className="fd-panel relative z-10 px-2 py-2.5 min-[420px]:px-2.5 md:hidden">
          <p className="break-words font-head text-[16px] font-semibold text-[#9DB9FF]">Welcome back, {name}</p>
          <div className="mt-1 flex items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-x-[3px] gap-y-1 text-[11.5px] min-[420px]:gap-x-1.5 min-[420px]:text-[13px]">
              {member && (
                <>
                  <span><span aria-hidden>✉️ </span><NotificationBell text className="font-medium" /></span><span aria-hidden className="max-[374px]:hidden">•</span>
                  <Link href="/profile.cgi" className="font-medium"><span aria-hidden>⭐ </span>{Math.floor(points).toLocaleString()} Points</Link><span aria-hidden className="max-[374px]:hidden">•</span>
                  <Link href="/wallet.cgi" className="font-medium"><span aria-hidden>💰 </span>Balance: {usd(Math.floor(points / 10))}</Link>
                </>
              )}
            </div>
            <button type="button" onClick={out} className="shrink-0 rounded-[6px] border border-field px-1.5 py-1.5 text-[11.5px] min-[420px]:px-2 min-[420px]:text-[12px] font-semibold hover:bg-panel-on">Log Out</button>
          </div>
        </div>}

        {!admin && !quiet && <ActivityLog />}
        <div className="overflow-hidden rounded-[10px] empty:hidden"><AccountAlerts /></div>

        {open ? <main className="flex flex-col gap-4">{children}</main> : <main className="fd-panel p-4 md:min-h-[380px] md:p-6">{children}</main>}
        {!admin && <Footer />}
      </div>
      <BottomNav />
    </div>
  );
}
