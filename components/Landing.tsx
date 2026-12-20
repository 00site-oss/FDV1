"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SiteShell from "./SiteShell";
import { useAuth } from "./providers/AuthProvider";
import { CalendarStarIcon, CashOutIcon, HeroArt, ScoreIcon, TasksIcon } from "./LandingArt";

const CARDS = [
  { Icon: TasksIcon, title: "TASKS", text: "Write or draw short answers to tasks posted by our team.", cta: "View Tasks", href: "/home" },
  { Icon: ScoreIcon, title: "OVERALL SCORE", text: "Every correct task (80%+) builds your Overall Score.", cta: "See Score", href: "/wallet" },
  { Icon: CalendarStarIcon, title: "DAILY CHECK-IN", text: "Open the app and finish 2 correct tasks on days with tasks.", cta: "Check Profile", href: "/profile" },
  { Icon: CashOutIcon, title: "CASH OUT", text: "Convert your Overall Score into a gift card.", cta: "Cash Out", href: "/wallet" },
];

const redBtn =
  "inline-block rounded-[4px] border border-brand-800 bg-gradient-to-b from-crimson-light to-crimson-dark text-center font-bold text-white shadow-[0_2px_4px_rgba(0,0,0,.3)] transition hover:brightness-110";

export default function Landing() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && user) router.replace(user.role === "admin" ? "/admin" : "/home");
  }, [loading, user, router]);

  return (
    <SiteShell>
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[8px] border border-gray-300 bg-gradient-to-br from-[#b01c2c] via-[#8c0f1d] to-[#650a14] shadow-[0_2px_6px_rgba(0,0,0,.35)] ring-1 ring-white/70">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(420px_220px_at_78%_30%,rgba(255,255,255,.16),transparent_70%)]" />
        <div className="relative grid items-center gap-4 p-6 sm:p-8 md:grid-cols-[1.1fr_1fr]">
          <div className="text-white">
            <h1 className="text-[32px] font-bold leading-tight sm:text-[34px]">Earn Cash &amp; Rewards Online</h1>
            <p className="mt-2 text-[17px] leading-snug text-white/95">
              Complete simple tasks, build your Overall Score, and cash out.
              <br />
              Always 100% free to join.
            </p>
            <Link href="/signup" className={`${redBtn} mt-6 w-full max-w-[225px] border-white/40 py-3 text-[19px] shadow-[0_0_14px_rgba(255,120,120,.55)]`}>
              Join Free Now
            </Link>
            <p className="mt-2.5 text-[13px] text-white/80">Takes 30 seconds</p>
          </div>
          <HeroArt className="mx-auto w-full max-w-[330px]" aria-hidden />
        </div>
      </section>

      {/* How scoring works strip (same slot as the reference's payout ticker) */}
      <section className="mt-5 rounded-[8px] border border-gray-300 bg-white px-4 py-2.5 text-center text-[13px] text-gray-600 shadow-sm">
        <b className="text-gray-800">How scoring works:</b> new tasks open for 1 hour &nbsp;•&nbsp; 80% or more = correct
        &nbsp;•&nbsp; late answers lose 10% &nbsp;•&nbsp; correct tasks build your Overall Score
      </section>

      {/* Feature cards */}
      <section className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CARDS.map(({ Icon, title, text, cta, href }) => (
          <div
            key={title}
            className="flex flex-col items-center rounded-[8px] border border-gray-300 bg-gradient-to-b from-white to-[#ececec] px-4 pb-5 pt-5 text-center shadow-card"
          >
            <Icon className="h-[54px] w-[54px] text-brand-700" />
            <h2 className="mt-2 text-[16px] font-bold text-brand-700">{title}</h2>
            <p className="mt-1.5 flex-1 text-[14px] leading-snug text-gray-700">{text}</p>
            <Link href={href} className={`${redBtn} mt-4 px-5 py-1.5 text-[14px]`}>
              {cta}
            </Link>
          </div>
        ))}
      </section>

      {/* How it works */}
      <section className="mt-8 text-center">
        <h2 className="text-[18px] font-bold text-brand-700">How It Works</h2>
        <ol className="mt-2 flex flex-col items-center justify-center gap-1 text-[17px] text-gray-600 sm:flex-row sm:gap-5">
          <li>1. Join Free</li>
          <li aria-hidden className="hidden text-gray-400 sm:block">⟶</li>
          <li>2. Complete Tasks</li>
          <li aria-hidden className="hidden text-gray-400 sm:block">⟶</li>
          <li>3. Get Paid</li>
        </ol>
      </section>
    </SiteShell>
  );
}
