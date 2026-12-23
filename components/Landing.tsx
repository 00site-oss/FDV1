"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import localFont from "next/font/local";
import { useRouter } from "next/navigation";
import BottomNav from "./BottomNav";
import PaperPlane from "./PaperPlane";
import PayoutBadge from "./PayoutBadge";
import { useAuth } from "./providers/AuthProvider";
import { useStats } from "./useStats";

const bricolage = localFont({ src: "../app/fonts/bricolage-grotesque.woff2", weight: "200 800", display: "swap" });

/* Content kept true to how FlyDollar actually works. */

const NAV = [
  { href: "#earn", label: "Ways to earn" },
  { href: "#how", label: "How it works" },
  { href: "#rewards", label: "Rewards" },
  { href: "#faq", label: "FAQ" },
];

const WAYS = [
  { title: "Surveys", text: "Share your opinion with trusted survey partners.", href: "/signup?to=surveys" },
  { title: "Apps & games", text: "Install something new, play for a while, and get points for it.", href: "/signup?to=offers" },
  { title: "Quick tasks", text: "Small jobs you can finish in a spare moment.", href: "/signup?to=offers" },
];

const STEPS = [
  { n: 1, title: "Join Free", text: "Create your free account in under a minute." },
  { n: 2, title: "Earn Points", text: "Take surveys and complete offers. Points arrive automatically when the partner confirms." },
  { n: 3, title: "Cash Out", text: "Once you reach the minimum for your chosen cash-out option, request a cash out from your account." },
];

const FAQ = [
  { q: "Is FlyDollar free?", a: "Yes. Joining, taking surveys and completing offers is free." },
  {
    q: "How do I earn points?",
    a: "Open a survey or offer wall from the Earn page and complete surveys, app installs, games or tasks. Each partner shows how many points you'll get before you start.",
  },
  {
    q: "What are points worth?",
    a: "1,000 points = $1.00. Each cash-out option shows its own minimum on the Cash Out page.",
  },
  {
    q: "When do points arrive?",
    a: "Automatically, as soon as the partner confirms you completed it — usually within minutes, sometimes longer. If a partner reverses an offer (for example for fraud or false answers), those points are taken back.",
  },
  {
    q: "How do I cash out?",
    a: "Go to Cash Out, choose one of the available options and enter where to send your payment. Requests are checked and paid by hand.",
  },
  {
    q: "Is there a chat?",
    a: "Yes. The members' chat unlocks once you've earned 500 points from surveys and offers.",
  },
];

const WRAP = "mx-auto max-w-[1280px] px-5 sm:px-6";
const PAD = "py-[clamp(64px,9vw,120px)]";
const H2 = "text-[clamp(36px,4.4vw,60px)] font-extrabold leading-none tracking-[-0.035em]";
const CTA =
  "inline-block rounded-full bg-[#D9172F] font-semibold text-white transition-colors hover:bg-[#C9F0DC] hover:text-[#2A0509]";

/** Public homepage. It has its own full-width header and footer; every other page uses SiteShell. */
export default function Landing() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const stats = useStats();
  const minPts = (stats?.minCashout ?? 1000).toLocaleString();
  const methods = stats?.payoutMethods ?? [];

  useEffect(() => {
    if (!loading && user) router.replace(user.role === "admin" ? "/admin" : "/home");
  }, [loading, user, router]);

  return (
    <div className={`fd-landing ${bricolage.className} min-h-screen overflow-x-hidden bg-[#1C0509] pb-[68px] text-[18px] leading-normal text-[#FBEFF1] sm:pb-0`}>
      <header className={`${WRAP} flex items-center justify-between gap-6 py-5 sm:py-6`}>
        <Link href="/" aria-label="FlyDollar home" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="FlyDollar" width={1402} height={237} className="h-auto w-[140px] sm:w-[188px]" />
        </Link>
        <div className="flex items-center gap-5 text-[17px] font-medium lg:gap-7">
          <nav aria-label="Page sections" className="hidden gap-7 lg:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="py-2.5 hover:text-[#C9F0DC]">{n.label}</a>
            ))}
          </nav>
          <Link href="/login" className="whitespace-nowrap py-2.5 hover:text-[#C9F0DC]">Log in</Link>
          <Link href="/signup" className={`${CTA} whitespace-nowrap px-5 py-2.5`}>Join free</Link>
        </div>
      </header>

      <main>
        <section className={`${WRAP} pb-[clamp(64px,9vw,120px)] pt-[clamp(24px,4vw,56px)]`}>
          <h1 className="text-[clamp(50px,11.4vw,158px)] font-extrabold leading-[0.88] tracking-[-0.05em]">
            Your spare
            <br />
            minutes, paid
          </h1>
          <div className="flex flex-col gap-x-12 gap-y-10 md:flex-row md:items-start">
            <div className="flex flex-col items-start gap-7 pt-8 md:w-[36%] md:max-w-[420px] md:shrink-0 md:pt-12">
              <p className="text-[20px] leading-[1.4] sm:text-[22px]">
                Take surveys, try apps and games, and finish quick tasks. Points are added automatically, and you can cash out
                from {minPts} points.
              </p>
              <Link href="/signup" className={`${CTA} whitespace-nowrap px-8 py-[18px] text-[20px] leading-tight md:px-6 md:text-[18px] lg:px-8 lg:text-[21px]`}>
                Create your free account
              </Link>
              <p className="text-[17px]">Takes under 60 seconds. No credit card needed.</p>
            </div>
            <div className="fd-plane min-w-0 flex-1 md:-mr-6">
              <PaperPlane />
            </div>
          </div>
        </section>

        <section id="earn" className="scroll-mt-4 bg-[#120306]">
          <div className={`${WRAP} ${PAD}`}>
            <h2 className={`${H2} mb-10`}>Three ways to earn</h2>
            {WAYS.map((w) => (
              <Link key={w.title} href={w.href} className="group flex flex-col gap-x-12 gap-y-3 border-t-[3px] border-[#5A1620] py-7 md:flex-row md:items-baseline">
                <h3 className="text-[clamp(48px,8vw,112px)] font-extrabold leading-[0.95] tracking-[-0.05em] text-[#FF5468] transition-colors group-hover:text-[#C9F0DC] md:w-[56%] md:shrink-0">
                  {w.title}
                </h3>
                <p className="max-w-[40ch] text-[20px] leading-[1.4]">{w.text}</p>
              </Link>
            ))}
          </div>
        </section>

        <section id="how" className="scroll-mt-4">
          <div className={`${WRAP} ${PAD}`}>
            <h2 className={`${H2} mb-10`}>How it works</h2>
            <ol className="grid gap-10 md:grid-cols-3">
              {STEPS.map((s) => (
                <li key={s.n}>
                  <h3 className="text-[26px] font-bold leading-tight tracking-[-0.02em]">{s.n}. {s.title}</h3>
                  <p className="mt-2 max-w-[36ch] text-[#E6CDD1]">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="rewards" className="scroll-mt-4 bg-[#06282C] text-[#D6F5E5]">
          <div className={`${WRAP} ${PAD}`}>
            <h2 className={H2}>1,000 points is $1</h2>
            <p className="mb-12 mt-4 max-w-[48ch] text-[20px]">
              You can cash out from {minPts} points. Each cash-out option shows its own minimum.
            </p>
            <div className="flex flex-col gap-6 md:flex-row md:items-end">
              <Bill usd="$0.10" pts="100" className="w-1/2 border-[3px] border-[#2C7A78] bg-[#0B3A3E] md:w-auto md:flex-[2]" size="text-[clamp(32px,3.4vw,46px)]" />
              <Bill usd="$1" pts="1,000" className="w-3/4 border-[3px] border-[#2C7A78] bg-[#0B3A3E] md:w-auto md:flex-[3]" size="text-[clamp(48px,5.4vw,76px)]" />
              <Bill usd="$10" pts="10,000" className="w-full bg-[#BFE8D0] text-[#06282C] md:w-auto md:flex-[5]" size="text-[clamp(80px,11vw,158px)]" />
            </div>
            {methods.length > 0 && (
              <div className="mt-12 flex flex-wrap gap-3" aria-label="Cash-out options">
                {methods.map((m) => (
                  <PayoutBadge key={m.name} name={m.name} logo={m.logo} />
                ))}
              </div>
            )}
          </div>
        </section>

        <section id="faq" className="scroll-mt-4 bg-[#120306]">
          <div className={`${WRAP} ${PAD} grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_2fr]`}>
            <h2 className={H2}>Before you join</h2>
            <div>
              {FAQ.map((f, i) => (
                <details key={f.q} open={i === 0} className="border-t border-[#5A1620] py-5 first:border-t-0 first:pt-0">
                  <summary className="cursor-pointer text-[21px] font-semibold sm:text-[24px]">{f.q}</summary>
                  <p className="mt-2 max-w-[64ch] text-[#E6CDD1]">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className={`${WRAP} ${PAD} flex flex-col items-start justify-between gap-10 md:flex-row md:items-end`}>
          <h2 className="text-[clamp(52px,9vw,128px)] font-extrabold leading-[0.9] tracking-[-0.045em]">
            Ready for
            <br />
            takeoff?
          </h2>
          <Link href="/signup" className={`${CTA} px-8 py-[18px] text-[20px] leading-tight sm:text-[21px]`}>
            Create your free account
          </Link>
        </section>
      </main>

      <footer className="border-t border-[#5A1620]">
        <div className={`${WRAP} flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-6 text-[16px] text-[#E6CDD1]`}>
          <p>&copy; {new Date().getFullYear()} FlyDollar. All rights reserved.</p>
          <div className="flex flex-wrap gap-x-6">
            <a href="#how" className="py-2 hover:text-white">How it works</a>
            <a href="#rewards" className="py-2 hover:text-white">Rewards</a>
            <a href="#faq" className="py-2 hover:text-white">FAQ</a>
            <Link href="/login" className="py-2 hover:text-white">Log in</Link>
          </div>
        </div>
      </footer>
      <BottomNav />
    </div>
  );
}

/** A banknote-shaped card; the bigger the amount, the bigger the note. */
function Bill({ usd, pts, size, className }: { usd: string; pts: string; size: string; className: string }) {
  return (
    <div className={`flex aspect-[2.2] flex-col justify-between p-4 lg:p-6 ${className}`}>
      <span className={`${size} font-extrabold leading-[0.9] tracking-[-0.05em]`}>{usd}</span>
      <span className="text-[17px] font-semibold leading-tight lg:text-[20px]">{pts} points</span>
    </div>
  );
}
