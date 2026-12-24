"use client";

import React from "react";
import Link from "next/link";
import { AuthFields } from "./AuthForm";
import OfferwallCard from "./OfferwallCard";
import PayoutBadge from "./PayoutBadge";
import Shell from "./Shell";
import { useStats } from "./useStats";

/* Content kept true to how FlyDollar actually works. */

const STEPS = [
  { title: "Join free", text: "Create your free account in under a minute." },
  { title: "Earn points", text: "Take surveys and complete offers. Points arrive automatically when the partner confirms." },
  { title: "Cash out", text: "Once you reach the minimum for your cash-out option, request it from your account." },
];

const FAQ = [
  { q: "Is FlyDollar free?", a: "Yes. Joining, taking surveys and completing offers is free." },
  { q: "How do I earn points?", a: "Open a survey or offer wall from the Earn page and complete surveys, app installs, games or tasks. Each partner shows how many points you'll get before you start." },
  { q: "What are points worth?", a: "1,000 points is $1. Each cash-out option shows its own minimum on the Cash out page." },
  { q: "When do points arrive?", a: "Automatically, as soon as the partner confirms you completed it. That's usually within minutes, sometimes longer. If a partner reverses an offer (for example for fraud or false answers), those points are taken back." },
  { q: "How do I cash out?", a: "Go to Cash out, choose one of the available options and enter where to send your payment. Requests are checked and paid by hand." },
  { q: "Is there a chat?", a: "Yes. The members' chat unlocks once you've earned 500 points from surveys and offers. Support is open to every member from the start." },
];

const H2 = "text-[18px] leading-tight";
const BAND = "scroll-mt-[53px] px-4 py-6 md:px-5";

/** Public homepage, in the same frame as the rest of the site. */
export default function Landing() {
  const stats = useStats();
  const min = (stats?.minCashout ?? 1000).toLocaleString();
  const methods = stats?.payoutMethods;

  return (
    <Shell
      aside={
        <div className="p-5">
          <h2 className="text-[17px] leading-tight">Create your free account</h2>
          <p className="mt-1 text-gray-700">Takes under 60 seconds. No credit card needed.</p>
          <AuthFields mode="signup" />
        </div>
      }
      below={
        <>
          <section id="earn" className={`${BAND} bg-panel`}>
            <h2 className={`${H2} mb-3`}>Three ways to earn</h2>
            <div className="grid gap-2.5 sm:grid-cols-3">
              <OfferwallCard w={{ slug: "surveys", name: "Surveys", category: "surveys" }} icon="surveys" text="Share your opinion with trusted partners" href="/signup" action="Start" />
              <OfferwallCard w={{ slug: "apps", name: "Apps and games", category: "offers" }} icon="offers" text="Install, play for a while and get points" href="/signup" action="Start" />
              <OfferwallCard w={{ slug: "tasks", name: "Quick tasks", category: "bonus" }} icon="tasks" text="Small jobs for a spare moment" href="/signup" action="Start" />
            </div>
          </section>

          <section id="how" className={`${BAND} bg-[#17686D]`}>
            <h2 className={`${H2} mb-4`}>How it works</h2>
            <ol className="grid gap-5 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-3">
                  <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-white font-head text-[17px] font-bold">{i + 1}</span>
                  <div>
                    <h3 className="text-[15px]">{s.title}</h3>
                    <p className="mt-0.5">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section id="rewards" className={`${BAND} bg-panel`}>
            <h2 className={H2}>What points are worth</h2>
            <p className="mb-3 mt-1 text-gray-700">You can cash out from {min} points. Each option shows its own minimum.</p>
            <div className="grid grid-cols-3 gap-2.5 text-center">
              {[["1,000", "$1", "bg-panel-on"], ["5,000", "$5", "bg-brand-600"], ["10,000", "$10", "bg-mint-note text-mint-ink"]].map(([pts, usd, tone]) => (
                <div key={pts} className={`px-2 py-4 shadow-[0_2px_5px_rgba(0,0,0,.35)] ${tone}`}>
                  <p className="font-head text-[30px] font-bold leading-tight">{usd}</p>
                  <p>{pts} points</p>
                </div>
              ))}
            </div>
          </section>

          <section id="faq" className={`${BAND} bg-panel-dark`}>
            <h2 className={`${H2} mb-3`}>Questions</h2>
            <div className="grid items-start gap-2 md:grid-cols-2">
              {FAQ.map((f, i) => (
                <details key={f.q} open={i === 0} className="bg-panel">
                  <summary className="cursor-pointer px-3.5 py-3 font-semibold hover:bg-panel-on">{f.q}</summary>
                  <p className="px-3.5 pb-3 text-gray-700">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        </>
      }
    >
      {/* intro: covers the whole panel, with the logo mark large and faint behind the text */}
      <div className="relative -m-4 flex min-h-[calc(100%+32px)] flex-col overflow-hidden bg-[#16050A] md:-m-5 md:min-h-[calc(100%+40px)]">
        <div aria-hidden className="absolute -right-16 top-6 h-[230px] w-[280px] bg-[url(/mark.svg)] bg-contain bg-no-repeat opacity-[.16] md:-right-20 md:top-4 md:h-[330px] md:w-[402px]" />
        <div className="relative flex flex-1 flex-col items-start justify-center px-5 py-9 md:px-8">
          <h1 className="text-[34px] leading-[1.1] tracking-[-0.02em] md:text-[46px]">Your spare<br />minutes, paid</h1>
          <p className="mt-3 max-w-[40ch] text-[15px] text-gray-700">
            Take surveys, try apps and games, and finish quick tasks. Points are added automatically, and you can cash out from {min} points.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 text-[15px]">
            <Link href="/signup" className="fd-btn px-7 py-3">Join free</Link>
            <a href="#how" className="py-2 font-semibold text-brand-400 hover:underline">How it works</a>
          </div>
        </div>
        {!!methods?.length && (
          <div className="relative flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line px-5 py-2.5 md:px-8">
            <p className="text-[13px] text-gray-700">Cash out with</p>
            {methods.slice(0, 4).map((m) => (
              <PayoutBadge key={m.id} name={m.name} logo={m.logo} className="!h-[36px] !w-auto !border-0 !bg-transparent !px-0 [&_img]:!max-h-[30px]" />
            ))}
          </div>
        )}
      </div>
    </Shell>
  );
}
