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
import MobileMenu from "./MobileMenu";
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
 * Pages sit in one box; with `open` they bring their own boxes. `landing` leaves the LIVE line and cash-out row to the page.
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
  const name = user ? user.name || user.email.split("@")[0] : "";
  const link = "font-semibold text-brand-400 hover:underline";

  return (
    <div className={`fd-app relative min-h-screen px-3 pb-[76px] pt-4 md:px-5 md:pb-7 ${guest ? "" : admin ? "md:max-[1220px]:pr-12" : "md:max-[1060px]:pr-12"}`}>
      <div className="fd-backdrop" aria-hidden />
      <div className={`mx-auto flex flex-col gap-4 ${admin ? "max-w-[1120px]" : "max-w-[960px]"}`}>
        <header className="relative z-20">
          <div className="relative flex flex-wrap items-center justify-between gap-x-4 gap-y-3 md:min-h-[62px]">
            <Link href={guest ? "/index.cgi" : admin ? "/admin.cgi" : "/home.cgi"} aria-label="BNDBUX home">
              <Logo className="w-[165px] md:w-[205px]" />
              <span className="mt-1 block text-[11px] text-[#9DB9FF] md:text-[12px]">Surveys, Offers &amp; Quick Tasks</span>
            </Link>
            <MobileMenu items={nav} />
            <div className="max-md:w-full md:space-y-1.5">
              {guest ? <LoginBar /> : (
                <>
                  <div className="hidden text-right leading-relaxed md:block">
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
                  {/* phones: account card */}
                  <div className="fd-panel px-2 py-2.5 min-[420px]:px-2.5 md:hidden">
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
                  </div>
                </>
              )}
              {guest && <SiteNumbers />}
            </div>
          </div>
          <nav aria-label="Main" className="fd-nav mt-4 hidden gap-1 p-1.5 md:flex">
            {nav.map((n) => {
              const on = isActive(n.href, pathname);
              return (
                <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={`flex h-[34px] items-center gap-2 rounded-[6px] px-3 text-[16px] font-medium transition-colors hover:bg-[#9DB9FF]/20 ${on ? "bg-[#9DB9FF]/30" : ""}`}>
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
