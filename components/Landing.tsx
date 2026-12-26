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
  { q: "How do I cash out?", a: "Go to Cash out, choose one of the available options and enter where to send your payment. Gift cards marked Instant give you the code right away. Other requests are checked before they are paid." },
];

const BAND = "scroll-mt-[56px] border-t border-seam px-4 py-10 md:scroll-mt-[60px] md:px-10 md:py-16";

/** A partner's logo, or its name when there is none (or it doesn't load). */
function PartnerLogo({ p }: { p: PublicStats["partners"][number] }) {
  const [broken, setBroken] = useState(false);
  if (!p.logo || broken) return <span className="truncate text-[15px] font-semibold">{p.name}</span>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={p.logo} alt={p.name} onError={() => setBroken(true)} className="max-h-[30px] max-w-full object-contain object-left" style={p.logo_dark ? { filter: "invert(1) hue-rotate(180deg)" } : undefined} />
  );
}

const CHECK = <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4 shrink-0 text-gold" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;

/** A logo on the left, a short text on the right. */
const LogoRow = ({ logo, text }: { logo: React.ReactNode; text: React.ReactNode }) => (
  <>
    <span className="flex h-9 w-[112px] shrink-0 items-center">{logo}</span>
    <span className="min-w-0 flex-1 text-right leading-snug text-gray-600 md:max-[920px]:basis-full md:max-[920px]:text-left">{text}</span>
  </>
);

/** One step: number, name and a card with what's in it. Steps are joined by a line (down on phones, across on desktop). */
function Step({ n, id, title, text, items, empty }: { n: number; id: string; title: string; text: string; items?: { key: string | number; row: React.ReactNode }[]; empty: string }) {
  return (
    <li id={id} className="relative flex scroll-mt-[76px] flex-col text-center">
      {n > 1 && (
        <>
          <span aria-hidden className="mx-auto mb-3 h-8 w-px bg-gray-300 md:absolute md:-left-3 md:top-[21px] md:mb-0 md:h-px md:w-20 md:-translate-x-1/2" />
          <span aria-hidden className="absolute -left-3 top-[136px] hidden h-1 w-1 -translate-x-1/2 rounded-full bg-gray-400 md:block" />
        </>
      )}
      <span aria-hidden className="mx-auto flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full border border-gray-400 text-[16px] font-semibold">{n}</span>
      <h3 className="mt-4 text-[20px] leading-snug">{title}</h3>
      <p className="text-gray-600">{text}</p>
      {!items ? <div aria-label="Loading" className="mt-5 h-[186px] animate-pulse rounded-[10px] bg-deep" /> : !items.length ? <p className="mt-5 flex-1 rounded-[10px] border border-line bg-deep px-4 py-5 text-gray-600">{empty}</p> : (
        <ul className="mt-5 flex-1 divide-y divide-line overflow-hidden rounded-[10px] border border-line bg-deep text-left">
          {items.map((x) => (
            <li key={x.key}><Link href="/signup" className="flex min-h-[62px] items-center gap-3 px-4 py-2 transition-colors hover:bg-gray-50 md:max-[920px]:flex-wrap md:max-[920px]:gap-y-0.5">{x.row}</Link></li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** A line across that turns up at both ends. */
const UpLine = () => <span aria-hidden className="absolute inset-x-0 bottom-0 h-2.5 border-x border-b border-seam" />;

/** One row under the headline: what you do on the left, with what on the right. */
const Way = ({ act, what, href }: { act: string; what: string; href: string }) => (
  <Link href={href} className="group grid grid-cols-[2fr_3fr] items-center gap-x-2 px-[18px] py-5 text-[18px] font-medium leading-snug tracking-[-.015em] md:px-12 md:py-7 md:text-[24px]">
    <span className="text-gray-600">{act}</span>
    <span className="pl-3 transition-colors group-hover:text-gold md:pl-8">{what}</span>
  </Link>
);

/** Top of the homepage: logo, the headline in a box, and under it two rows split by a double line. */
function Intro() {
  return (
    <div className="md:py-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/mark.svg" alt="" className="h-8 w-auto md:h-9" />
      <div className="mt-4 border border-seam bg-deep px-[18px] py-10 md:mt-5 md:px-12 md:py-16">
        <h1 className="[text-wrap:balance] text-[clamp(38px,7.4vw,76px)] leading-[1] !tracking-[-.05em]">Your spare minutes, paid</h1>
        <p className="mt-5 max-w-[44ch] text-[16px] text-gray-600 md:text-[19px]">Surveys, apps, games and quick tasks. Since 2026.</p>
      </div>
      <div className="relative h-2.5"><UpLine /></div>
      <div className="relative">
        {/* the double line between the two columns */}
        <span aria-hidden className="absolute inset-0 grid grid-cols-[2fr_3fr] gap-x-2"><span className="border-r border-seam" /><span className="border-l border-seam" /></span>
        <div className="relative">
          <Way act="Complete" what="offers and surveys" href="/signup" />
          <UpLine />
        </div>
        <div className="relative">
          <Way act="Redeem" what="for rewards" href="/#rewards" />
          <span aria-hidden className="absolute inset-0 grid grid-cols-[2fr_3fr] items-end gap-x-2 pointer-events-none">
            <span className="h-2.5 border-b border-l border-seam" /><span className="h-2.5 border-b border-r border-seam" />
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
            <span aria-hidden className="mx-auto mt-12 hidden h-px w-3/4 bg-seam md:block" />
          </section>

          <section id="faq" className={BAND}>
            <h2 className="text-[30px] leading-none !tracking-[-.04em] md:text-[40px]">FAQ</h2>
            {/* logo, arrow and question; the arrow column runs through all rows */}
            <div className="relative mt-6 [--arrow:44px] [--logo:46px] md:[--arrow:64px] md:[--logo:60px]">
              <span aria-hidden className="pointer-events-none absolute inset-y-0 left-[var(--logo)] w-[var(--arrow)] border-x border-seam bg-deep" />
              <span aria-hidden className="absolute left-0 top-0 h-px w-[calc(var(--logo)+var(--arrow))] bg-seam" />
              {FAQ.map((f) => (
                <details key={f.q} className="group relative border-b border-seam">
                  <summary className="grid min-h-[60px] cursor-pointer list-none grid-cols-[var(--logo)_var(--arrow)_minmax(0,1fr)] items-center font-medium transition-colors hover:text-gold md:min-h-[68px] [&::-webkit-details-marker]:hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/mark.svg" alt="" className="h-5 w-auto justify-self-start md:h-6" />
                    <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5 justify-self-center text-gray-500 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
                    <span className="py-3 pl-4 text-[16px] md:pl-6 md:text-[18px]">{f.q}</span>
                  </summary>
                  <p className="ml-[calc(var(--logo)+var(--arrow))] max-w-[68ch] pb-6 pl-4 text-gray-600 md:pl-6">{f.a}</p>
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
