"use client";

import React from "react";
import Link from "next/link";
import { AuthFields } from "./AuthForm";
import PayoutBadge from "./PayoutBadge";
import Shell from "./Shell";
import { useStats } from "./useStats";

/* Content kept true to how FlyDollar actually works. */

const STEPS = [
  { title: "Join free", text: "It takes under a minute." },
  { title: "Earn points", text: "Finish a survey or offer and the points arrive automatically." },
  { title: "Cash out", text: "Reach the minimum for your option and request it." },
];

const FAQ = [
  { q: "Is FlyDollar free?", a: "Yes. Joining, taking surveys and completing offers is free." },
  { q: "How do I earn points?", a: "Open a survey or offer wall from the Earn page and complete surveys, app installs, games or tasks. Each partner shows how many points you'll get before you start." },
  { q: "When do points arrive?", a: "Automatically, as soon as the partner confirms you completed it. That's usually within minutes, sometimes longer. If a partner reverses an offer (for example for fraud or false answers), those points are taken back." },
  { q: "How do I cash out?", a: "Go to Cash out, choose one of the available options and enter where to send your payment. Requests are checked and paid by hand." },
  { q: "Is there a chat?", a: "Yes. The members' chat unlocks once you've earned 500 points from surveys and offers. Support is open to every member from the start." },
];

const EARN = [
  { title: "Surveys", text: "Share your opinion with trusted partners." },
  { title: "Apps and games", text: "Install, play for a while and get points." },
  { title: "Quick tasks", text: "Small jobs for a spare moment." },
];

const WORTH = [["1,000", "$1.00"], ["5,000", "$5.00"], ["10,000", "$10.00"]];

const RULE = "border-[#38121B]"; // hairlines between rows

/** One band of the homepage: heading on the left, content on the right (stacked on phones). */
function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-[53px] gap-x-8 gap-y-4 bg-panel-dark px-5 py-7 md:grid-cols-[170px_minmax(0,1fr)] md:px-8 md:py-9">
      <h2 className="text-[16px] leading-snug">{title}</h2>
      <div>{children}</div>
    </section>
  );
}

/** Three short texts side by side; a list with hairlines on phones. */
function Columns({ items, numbered = false }: { items: { title: string; text: string }[]; numbered?: boolean }) {
  const List = numbered ? "ol" : "ul";
  return (
    <List className="grid gap-x-7 max-md:-mt-1 md:grid-cols-3">
      {items.map((x, i) => (
        <li key={x.title} className={`${RULE} max-md:border-b max-md:py-3 max-md:last:border-0 max-md:last:pb-0`}>
          <h3 className="text-[14px]">{numbered && <span className="mr-2 text-gray-500">{i + 1}</span>}{x.title}</h3>
          <p className="mt-1 text-gray-600">{x.text}</p>
        </li>
      ))}
    </List>
  );
}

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
          <Section id="earn" title="Ways to earn">
            <Columns items={EARN} />
          </Section>

          <Section id="how" title="How it works">
            <Columns items={STEPS} numbered />
          </Section>

          <Section id="rewards" title="What points are worth">
            <dl>
              {WORTH.map(([pts, usd]) => (
                <div key={pts} className={`flex justify-between border-b ${RULE} py-2.5 first:pt-0`}>
                  <dt className="text-gray-700">{pts} points</dt>
                  <dd className="font-head font-semibold tabular-nums">{usd}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-gray-600">You can cash out from {min} points. Each option has its own minimum.</p>
          </Section>

          <Section id="faq" title="Questions">
            {FAQ.map((f) => (
              <details key={f.q} className={`group border-b ${RULE} last:border-0`}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold transition-colors hover:text-mint group-first:pt-0 [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4 shrink-0 text-gray-500 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
                </summary>
                <p className="max-w-[62ch] pb-4 text-gray-600">{f.a}</p>
              </details>
            ))}
          </Section>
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
