"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePath } from "./usePath";
import AccountAlerts from "./AccountAlerts";
import ActivityLog from "./ActivityLog";
import BottomNav from "./BottomNav";
import Footer from "./Footer";
import LoginBar from "./LoginBar";
import Logo from "./Logo";
import NavIcon from "./NavIcon";
import NotificationBell from "./NotificationBell";
import { useAuth } from "./providers/AuthProvider";
import { ADMIN_NAV, GUEST_NAV, isActive, userNav } from "./nav";
import { usd, useStats } from "./useStats";

/** Real numbers of the site, under the log in form. */
function SiteNumbers() {
  const s = useStats();
  if (!s) return <p className="h-[18px]" />;
  const n = "font-semibold text-emerald-400";
  return (
    <p className="text-[12px] text-gray-700 md:text-right md:text-[13px]">
      Members: <b className={n}>{s.members.toLocaleString()}</b> • Paid: <b className={n}>{usd(s.paidCents)}</b> • Offers done: <b className={n}>{s.offersDone.toLocaleString()}</b>
    </p>
  );
}

/**
 * Frame for every page of the site: logo, log in form or account line, the blue menu bar, the LIVE line, the page and the footer.
 * The chat is separate (chat/ChatDock). On phones the menu moves to the bottom of the screen.
 * Pages sit in one white box; with `open` they bring their own boxes. `landing` leaves the LIVE line and cash-out row to the page.
 */
export default function Shell({ children, open, landing }: { children: React.ReactNode; open?: boolean; landing?: boolean }) {
  const pathname = usePath();
  const router = useRouter();
  const { user, points, logout, gameOpen } = useAuth();
  const admin = user?.role === "admin";
  const guest = !user;
  const member = user?.role === "user";
  const nav = guest ? GUEST_NAV : admin ? ADMIN_NAV : userNav(gameOpen);
  const out = async () => {
    await logout();
    router.push("/index.cgi");
  };
  const link = "font-semibold text-brand-400 hover:underline";

  return (
    <div className={`fd-app relative min-h-screen px-3 pb-[76px] pt-4 md:px-5 md:pb-7 ${guest ? "" : admin ? "md:max-[1220px]:pr-12" : "md:max-[1060px]:pr-12"}`}>
      <div className="fd-backdrop" aria-hidden />
      <div className={`mx-auto flex flex-col gap-4 ${admin ? "max-w-[1120px]" : "max-w-[960px]"}`}>
        <header className="relative z-20">
          <div className="relative flex flex-wrap items-center justify-between gap-x-4 gap-y-3 md:min-h-[62px]">
            <Link href={guest ? "/index.cgi" : admin ? "/admin.cgi" : "/home.cgi"} aria-label="BNDBUX home">
              <Logo className="w-[150px] md:w-[205px]" />
              <span className="mt-1 block text-[11px] text-[#0B2C7E] md:text-[12px]">Surveys, Offers &amp; Quick Tasks</span>
            </Link>
            <div className="max-md:contents md:space-y-1.5">
              {guest ? <LoginBar /> : (
                <div className="leading-relaxed md:text-right">
                  Welcome back, <b>{user.name || user.email.split("@")[0]}</b>
                  <br />
                  {member && (
                    <>
                      <NotificationBell text className={link} /><span className="mx-1.5 text-gray-400">|</span>
                      <Link href="/wallet.cgi" className="font-semibold text-emerald-400 hover:underline">{Math.floor(points).toLocaleString()} points</Link><span className="mx-1.5 text-gray-400">|</span>
                    </>
                  )}
                  <button type="button" onClick={out} className={link}>Log out</button>
                </div>
              )}
              {guest && <SiteNumbers />}
            </div>
          </div>
          <nav aria-label="Main" className="fd-nav mt-4 hidden gap-1 p-1.5 md:flex">
            {nav.map((n) => {
              const on = isActive(n.href, pathname);
              return (
                <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={`flex h-[34px] items-center gap-2 rounded-[6px] px-3 text-[16px] font-medium transition-colors hover:bg-white/15 ${on ? "bg-white/25" : ""}`}>
                  <NavIcon name={n.icon} className="h-[18px] w-[18px]" />{n.label}
                </Link>
              );
            })}
          </nav>
        </header>

        {!admin && !landing && <ActivityLog />}
        <div className="overflow-hidden rounded-[10px] empty:hidden"><AccountAlerts /></div>

        {open ? <main className="flex flex-col gap-4">{children}</main> : <main className="fd-panel p-4 md:min-h-[380px] md:p-6">{children}</main>}
        {!admin && <Footer payouts={!landing} />}
      </div>
      <BottomNav />
    </div>
  );
}
