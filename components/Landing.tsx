"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AuthFields } from "./AuthForm";
import { Flags } from "./Flag";
import PayoutBadge from "./PayoutBadge";
import Shell from "./Shell";
import { usd, useStats, type PublicStats } from "./useStats";

/* Content kept true to how FlyDollar actually works. */

const steps = (min: string) => [
  { title: "Join free", text: "It's free, no credit card needed." },
  { title: "Earn points", text: "Finish surveys and offers. 1,000 points is $1.00." },
  { title: "Cash out", text: `Pick an option from ${min} points.` },
];

const FAQ = [
  { q: "Is FlyDollar free?", a: "Yes. Joining, taking surveys and completing offers is free." },
  { q: "How do I earn points?", a: "Open a survey or offer wall from the Earn page and complete surveys, app installs, games or tasks. Each partner shows how many points you'll get before you start." },
  { q: "When do points arrive?", a: "Automatically, as soon as the partner confirms you completed it. That's usually within minutes, sometimes longer. If a partner reverses an offer (for example for fraud or false answers), those points are taken back." },
  { q: "How do I cash out?", a: "Go to Cash out, choose one of the available options and enter where to send your payment. Gift cards marked Instant give you the code right away. Other requests are checked and paid by hand." },
];

const BAND = "scroll-mt-[53px] bg-panel-dark px-5 py-6 md:px-8 md:py-7";
const LIST = "mt-3 divide-y divide-line rounded-[6px] border border-line bg-deep";

/** A partner's logo, or its name when there is none (or it doesn't load). */
function PartnerLogo({ p }: { p: PublicStats["partners"][number] }) {
  const [broken, setBroken] = useState(false);
  if (!p.logo || broken) return <span className="truncate font-head text-[15px] font-bold">{p.name}</span>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={p.logo} alt={p.name} onError={() => setBroken(true)} className="max-h-[30px] max-w-full object-contain object-left" style={p.logo_dark ? { filter: "invert(1) hue-rotate(180deg)" } : undefined} />
  );
}

/** Heading and a list of logos, each with a short text on the right. Every line leads to sign-up. */
function LogoList({ id, title, items, empty }: { id: string; title: string; items?: { key: string | number; logo: React.ReactNode; text: React.ReactNode }[]; empty: string }) {
  return (
    <section id={id} className={BAND}>
      <h2 className="text-[16px] leading-snug">{title}</h2>
      {!items ? <div aria-label="Loading" className="mt-3 h-[168px] animate-pulse rounded-[6px] bg-deep" /> : !items.length ? <p className="mt-3 text-gray-600">{empty}</p> : (
        <ul className={LIST}>
          {items.map((x) => (
            <li key={x.key}>
              <Link href="/signup" className="flex min-h-[56px] items-center justify-between gap-4 px-4 py-2 transition-colors hover:bg-panel">
                <span className="flex h-9 w-[124px] shrink-0 items-center">{x.logo}</span>
                <span className="min-w-0 text-right leading-snug text-gray-700">{x.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Public homepage, in the same frame as the rest of the site. */
export default function Landing() {
  const stats = useStats();
  const min = (stats?.minCashout ?? 1000).toLocaleString();

  return (
    <Shell
      aside={
        <div className="p-5">
          <h2 className="text-[17px] leading-tight">Create your free account</h2>
          <p className="mt-1 text-gray-700">It&apos;s free. No credit card needed.</p>
          <AuthFields mode="signup" />
        </div>
      }
      below={
        <>
          <section id="how" className={BAND}>
            <h2 className="sr-only">How it works</h2>
            <ol className="grid gap-x-6 gap-y-4 md:grid-cols-3">
              {steps(min).map((x, i) => (
                <li key={x.title} className="flex gap-3">
                  <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-mint-note font-head text-[13px] font-bold text-mint-ink">{i + 1}</span>
                  <div>
                    <h3 className="text-[15px] leading-7">{x.title}</h3>
                    <p className="text-gray-600">{x.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <div className="grid gap-px md:grid-cols-2">
            <LogoList
              id="earn" title="Earn with" empty="New partners are coming soon."
              items={stats?.partners.map((p) => ({ key: p.slug, logo: <PartnerLogo p={p} />, text: p.description || (p.category === "surveys" ? "Surveys" : "Offers") }))}
            />
            <LogoList
              id="rewards" title="Cash out with" empty="Cash-out options are coming soon."
              items={stats?.payoutMethods.map((m) => ({
                key: m.id,
                logo: <PayoutBadge name={m.name} logo={m.logo} className="!h-[34px] !w-auto max-w-full !border-0 !bg-transparent !px-0 [&_img]:!max-h-[30px]" />,
                text: m.credits ? `From ${m.from.toLocaleString()} points` : <>From <b className="font-semibold text-ink">{usd(Math.round(m.from / 10))}</b><span className="block text-[13px] text-gray-500">{m.from.toLocaleString()} points</span>{m.countries.length > 0 && <Flags codes={m.countries} />}</>,
              }))}
            />
          </div>

          <section id="faq" className={BAND}>
            <h2 className="text-[16px] leading-snug">Questions</h2>
            <div className={LIST}>
              {FAQ.map((f) => (
                <details key={f.q} className="group">
                  <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-4 px-4 py-2.5 font-semibold transition-colors hover:text-mint [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4 shrink-0 text-gray-500 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
                  </summary>
                  <p className="max-w-[68ch] px-4 pb-4 text-gray-600">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        </>
      }
    >
      {/* intro: covers the whole panel, with the logo mark large and faint behind the text */}
      <div className="relative -m-4 flex min-h-[calc(100%+32px)] flex-col overflow-hidden md:-m-5 md:min-h-[calc(100%+40px)]">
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
      </div>
    </Shell>
  );
}
