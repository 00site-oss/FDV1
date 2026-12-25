"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Flags } from "./Flag";
import PayoutBadge from "./PayoutBadge";
import { useAuth } from "./providers/AuthProvider";
import Shell from "./Shell";
import { usd, useStats, type PublicStats } from "./useStats";

/* Content kept true to how FlyDollar actually works. */

const FAQ = [
  { q: "Is FlyDollar free?", a: "Yes. Joining, taking surveys and completing offers is free." },
  { q: "How do I earn points?", a: "Open a survey or offer wall from the Earn page and complete surveys, app installs, games or tasks. Each partner shows how many points you'll get before you start." },
  { q: "When do points arrive?", a: "Automatically, as soon as the partner confirms you completed it. That's usually within minutes, sometimes longer. If a partner reverses an offer (for example for fraud or false answers), those points are taken back." },
  { q: "How do I cash out?", a: "Go to Cash out, choose one of the available options and enter where to send your payment. Gift cards marked Instant give you the code right away. Other requests are checked and paid by hand." },
];

const BAND = "scroll-mt-[52px] border-t-2 border-seam px-4 py-6 md:px-6 md:py-7";

/** A partner's logo, or its name when there is none (or it doesn't load). */
function PartnerLogo({ p }: { p: PublicStats["partners"][number] }) {
  const [broken, setBroken] = useState(false);
  if (!p.logo || broken) return <span className="truncate font-head text-[15px] font-bold">{p.name}</span>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={p.logo} alt={p.name} onError={() => setBroken(true)} className="max-h-[30px] max-w-full object-contain object-left" style={p.logo_dark ? { filter: "invert(1) hue-rotate(180deg)" } : undefined} />
  );
}

const CHECK = <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4 shrink-0 text-mint" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;

/** A logo on the left, a short text on the right. */
const LogoRow = ({ logo, text }: { logo: React.ReactNode; text: React.ReactNode }) => (
  <>
    <span className="flex h-9 w-[112px] shrink-0 items-center">{logo}</span>
    <span className="min-w-0 flex-1 text-right leading-snug text-gray-700 md:max-[920px]:basis-full md:max-[920px]:text-left">{text}</span>
  </>
);

/** One step: number, name and a card with what's in it. Steps are joined by a line (down on phones, across on desktop). */
function Step({ n, id, title, text, items, empty }: { n: number; id: string; title: string; text: string; items?: { key: string | number; row: React.ReactNode }[]; empty: string }) {
  return (
    <li id={id} className="relative flex scroll-mt-[65px] flex-col text-center">
      {n > 1 && (
        <>
          <span aria-hidden className="mx-auto mb-3 h-7 w-[3px] rounded-full bg-seam md:absolute md:-left-3 md:top-[22px] md:mb-0 md:h-[3px] md:w-14 md:-translate-x-1/2" />
          <span aria-hidden className="absolute -left-3 top-[132px] hidden h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-seam md:block" />
        </>
      )}
      <span aria-hidden className="mx-auto flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full border-[3px] border-seam bg-deep font-head text-[19px] font-bold">{n}</span>
      <h3 className="mt-2.5 text-[16px] uppercase leading-snug tracking-[.02em]">{title}</h3>
      <p className="text-gray-600">{text}</p>
      {!items ? <div aria-label="Loading" className="mt-4 h-[170px] animate-pulse rounded-[6px] bg-deep" /> : !items.length ? <p className="mt-4 flex-1 rounded-[6px] border border-line bg-deep px-4 py-5 text-gray-600">{empty}</p> : (
        <ul className="mt-4 flex-1 divide-y divide-line rounded-[6px] border border-line bg-deep text-left">
          {items.map((x) => (
            <li key={x.key}><Link href="/signup" className="flex min-h-[58px] items-center gap-3 px-4 py-2 transition-colors hover:bg-panel md:max-[920px]:flex-wrap md:max-[920px]:gap-y-0.5">{x.row}</Link></li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** A line across that turns up at both ends. */
const UpLine = () => <span aria-hidden className="absolute inset-x-0 bottom-0 h-2.5 border-x-2 border-b-2 border-seam" />;

/** One row under the headline: a question on the left, where to go on the right. */
const WayIn = ({ ask, children }: { ask: string; children: React.ReactNode }) => (
  <div className="grid grid-cols-[2fr_3fr] items-center gap-x-2.5 px-[18px] py-4 md:px-[26px] md:py-5">
    <p className="pr-1 leading-snug text-gray-700 md:text-[15px]">{ask}</p>
    <div className="pl-3 md:pl-5">{children}</div>
  </div>
);

/** Top of the homepage: logo, the headline in a box, and under it two rows split by a double line. */
function Intro() {
  return (
    <div className="mx-auto max-w-[620px] md:py-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/mark.svg" alt="" className="h-8 w-auto" />
      <div className="mt-3 border-2 border-seam bg-panel-dark px-4 py-6 md:px-6 md:py-8">
        <h1 className="[text-wrap:balance] text-[28px] leading-[1.15] tracking-[-0.02em] md:text-[36px]">Your spare minutes, paid</h1>
        <p className="mt-2 [text-wrap:balance] text-gray-700 md:text-[15px]">Surveys, apps, games and quick tasks. Since 2026.</p>
      </div>
      <div className="relative h-2.5"><UpLine /></div>
      <div className="relative">
        {/* the double line between the two columns */}
        <span aria-hidden className="absolute inset-0 grid grid-cols-[2fr_3fr] gap-x-2.5"><span className="border-r-2 border-seam" /><span className="border-l-2 border-seam" /></span>
        <div className="relative">
          <WayIn ask="New here?"><Link href="/signup" className="fd-btn inline-block px-6 py-2.5 text-[15px]">Join free</Link></WayIn>
          <UpLine />
        </div>
        <div className="relative">
          <WayIn ask="Already a member?"><Link href="/login" className="font-head text-[15px] font-bold text-brand-400 hover:underline">Log in</Link></WayIn>
          <span aria-hidden className="absolute inset-0 grid grid-cols-[2fr_3fr] items-end gap-x-2.5 pointer-events-none">
            <span className="h-2.5 border-b-2 border-l-2 border-seam" /><span className="h-2.5 border-b-2 border-r-2 border-seam" />
          </span>
        </div>
      </div>
    </div>
  );
}

/** Public homepage, in the same frame as the rest of the site. Sends signed-in visitors to their own page. */
export default function Landing() {
  const router = useRouter();
  const { user, loading } = useAuth();
  useEffect(() => {
    if (!loading && user) router.replace(user.role === "admin" ? "/admin" : "/home");
  }, [loading, user, router]);
  const stats = useStats();
  const min = (stats?.minCashout ?? 1000).toLocaleString();

  return (
    <Shell
      below={
        <>
          <section id="how" className={BAND}>
            <h2 className="sr-only">How it works</h2>
            <ol className="grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-3 md:grid-cols-3">
              <Step
                n={1} id="join" title="Join free" text="It takes no money to start." empty=""
                items={stats ? ["No credit card needed", "For ages 18 and over", ...(stats.welcomePoints ? [`${stats.welcomePoints.toLocaleString()} free points for passing a short quiz`] : [])].map((t) => ({ key: t, row: <>{CHECK}<span className="min-w-0 flex-1 leading-snug text-gray-700">{t}</span></> })) : undefined}
              />
              <Step
                n={2} id="earn" title="Earn points" text="1,000 points is $1.00." empty="New partners are coming soon."
                items={stats?.partners.map((p) => ({ key: p.slug, row: <LogoRow logo={<PartnerLogo p={p} />} text={p.description || (p.category === "surveys" ? "Surveys" : "Offers")} /> }))}
              />
              <Step
                n={3} id="rewards" title="Cash out" text={`Start from ${min} points.`} empty="Cash-out options are coming soon."
                items={stats?.payoutMethods.map((m) => ({
                  key: m.id,
                  row: (
                    <LogoRow
                      logo={<PayoutBadge name={m.name} logo={m.logo} className="!h-[34px] !w-auto max-w-full !border-0 !bg-transparent !px-0 [&_img]:!max-h-[30px]" />}
                      text={m.credits ? `From ${m.from.toLocaleString()} points` : <>From <b className="font-semibold text-ink">{usd(Math.round(m.from / 10))}</b><span className="block text-[13px] text-gray-500">{m.from.toLocaleString()} points</span>{m.countries.length > 0 && <Flags codes={m.countries} />}</>}
                    />
                  ),
                }))}
              />
            </ol>
            <span aria-hidden className="mx-auto mt-7 hidden h-[3px] w-3/4 rounded-full bg-seam md:block" />
          </section>

          <section id="faq" className={BAND}>
            <h2 className="text-[20px] leading-snug">FAQ</h2>
            {/* logo, arrow and question; the arrow column runs through all rows */}
            <div className="relative mt-3 [--arrow:44px] [--logo:46px] md:[--arrow:64px] md:[--logo:60px]">
              <span aria-hidden className="pointer-events-none absolute inset-y-0 left-[var(--logo)] w-[var(--arrow)] border-x border-seam bg-deep" />
              <span aria-hidden className="absolute left-0 top-0 h-px w-[calc(var(--logo)+var(--arrow))] bg-seam" />
              {FAQ.map((f) => (
                <details key={f.q} className="group relative border-b border-seam">
                  <summary className="grid min-h-[56px] cursor-pointer list-none grid-cols-[var(--logo)_var(--arrow)_minmax(0,1fr)] items-center font-semibold transition-colors hover:text-mint [&::-webkit-details-marker]:hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/mark.svg" alt="" className="h-[22px] w-auto justify-self-start md:h-[26px]" />
                    <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5 justify-self-center transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
                    <span className="py-2.5 pl-4 md:pl-5 md:text-[15px]">{f.q}</span>
                  </summary>
                  <p className="ml-[calc(var(--logo)+var(--arrow))] max-w-[68ch] pb-4 pl-4 text-gray-600 md:pl-5">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        </>
      }
    >
      <Intro />
    </Shell>
  );
}
