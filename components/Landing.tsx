"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Flags } from "./Flag";
import NavIcon from "./NavIcon";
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

const BAND = "scroll-mt-[56px] border-t border-line px-4 py-6 md:px-6 md:py-8";

/** A partner's logo, or its name when there is none (or it doesn't load). */
function PartnerLogo({ p }: { p: PublicStats["partners"][number] }) {
  const [broken, setBroken] = useState(false);
  if (!p.logo || broken) return <span className="truncate font-head text-[15px] font-bold">{p.name}</span>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={p.logo} alt={p.name} onError={() => setBroken(true)} className="max-h-[30px] max-w-full object-contain object-left" style={p.logo_dark ? { filter: "invert(1) hue-rotate(180deg)" } : undefined} />
  );
}

const CHECK = <svg viewBox="0 0 24 24" aria-hidden className="h-[18px] w-[18px] shrink-0 text-emerald-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;

/** A logo on the left, a short text on the right. */
const LogoRow = ({ logo, text }: { logo: React.ReactNode; text: React.ReactNode }) => (
  <>
    <span className="flex h-9 w-[112px] shrink-0 items-center">{logo}</span>
    <span className="min-w-0 flex-1 text-right leading-snug text-gray-700 md:max-[920px]:basis-full md:max-[920px]:text-left">{text}</span>
  </>
);

// the light of each step: its circle, its card and the line that leads to it
const TINT = [["fd-blue", "border-glow-blue/80 shadow-[0_0_18px_rgba(127,180,232,.35)]"], ["fd-teal", "border-glow-blue/80 shadow-[0_0_18px_rgba(127,180,232,.35)]"], ["fd-violet", "border-glow-violet shadow-[0_0_18px_rgba(165,131,240,.45)]"]];

/** On larger screens: a line from circle to circle, and a curve down into the second card or up out of it. */
function Wire({ n }: { n: number }) {
  const violet = n === 3;
  const c = violet ? "#A583F0" : "#7FB4E8";
  const line = { fill: "none", stroke: c, strokeWidth: 1.6, vectorEffect: "non-scaling-stroke" as const };
  const dot = "absolute hidden h-[7px] w-[7px] rounded-full md:block";
  const lit = { background: c, boxShadow: `0 0 8px ${c}` };
  return (
    <>
      {/* phones: a short line down */}
      <span aria-hidden className="mx-auto mb-3 h-7 w-px md:hidden" style={lit} />
      <svg aria-hidden viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute left-[calc(1px-50%)] top-1 hidden h-10 w-[calc(100%-26px)] md:block">
        <g opacity=".45"><path {...line} d="M0 20C22 20 30 5 50 5" /><path {...line} d="M50 5C70 5 78 20 100 20" /><path {...line} d="M0 20C22 20 30 30 50 24S78 20 100 20" /></g>
      </svg>
      <svg aria-hidden viewBox="0 0 100 124" preserveAspectRatio="none" className={`absolute top-6 hidden h-[124px] w-[calc(50%-1px)] md:block ${violet ? "-left-6" : "left-[calc(1px-50%)]"}`}>
        <path {...line} d={violet ? "M0 123C8 123 10 113 10 96V46C10 14 24 .8 56 .8H100" : "M0 .8H44C76 .8 90 14 90 46V96C90 113 92 123 100 123"} />
      </svg>
      <span aria-hidden className={`${dot} right-[calc(50%+24px)] top-[20px]`} style={lit} />
      <span aria-hidden className={`${dot} top-[143px] ${violet ? "-left-[27px]" : "-left-[4px]"} z-10`} style={lit} />
    </>
  );
}

/** One step: number, name and a card with what's in it. */
function Step({ n, id, title, text, items, empty }: { n: number; id: string; title: string; text: string; items?: { key: string | number; row: React.ReactNode }[]; empty: string }) {
  const [card, ring] = TINT[n - 1];
  return (
    <li id={id} className="relative flex scroll-mt-[65px] flex-col text-center">
      {n > 1 && <Wire n={n} />}
      <span aria-hidden className={`mx-auto flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 bg-bar font-head text-[20px] font-bold ${ring}`}>{n}</span>
      <h3 className="mt-2.5 text-[16px] uppercase leading-snug tracking-[.02em]">{title}</h3>
      <p className="text-gray-600">{text}</p>
      {!items ? <div aria-label="Loading" className="mt-4 h-[176px] animate-pulse rounded-[10px] bg-deep" /> : !items.length ? <p className={`mt-4 flex-1 px-4 py-5 text-gray-600 fd-glass ${card}`}>{empty}</p> : (
        <ul className={`mt-4 flex-1 divide-y divide-line px-4 text-left fd-glass ${card}`}>
          {items.map((x) => (
            <li key={x.key}><Link href="/signup.cgi" className="flex min-h-[58px] items-center gap-3 py-2 transition-[filter] hover:brightness-125 md:max-[920px]:flex-wrap md:max-[920px]:gap-y-0.5">{x.row}</Link></li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** One row under the headline: what you do on the left, with what on the right. */
const Way = ({ act, what, href }: { act: string; what: string; href: string }) => (
  <Link href={href} className="group mt-2.5 grid grid-cols-[2fr_3fr] gap-2.5 font-head text-[16px] font-bold leading-snug md:text-[19px] [&>span]:flex [&>span]:items-center [&>span]:px-4 [&>span]:py-3.5 md:[&>span]:px-6 md:[&>span]:py-[18px]">
    <span className="!border-gold-note/45 text-gold fd-glass fd-gold group-hover:brightness-125">{act}</span>
    <span className="fd-glass fd-violet group-hover:brightness-125">{what}</span>
  </Link>
);

/** Top of the homepage: the headline on glass with the FlyDollar mark on its corner, and two rows under it. */
function Intro() {
  return (
    <div className="relative mx-auto max-w-[620px] pb-2 pt-9 md:pb-5 md:pt-12">
      {/* fine points of light around the mark */}
      <svg aria-hidden viewBox="0 0 150 130" className="pointer-events-none absolute -left-3 top-0 h-[112px] w-[130px] md:-left-10 md:top-1 md:h-[130px] md:w-[150px]" fill="none" stroke="#7FA6D8" strokeWidth=".8">
        <path opacity=".6" d="M84 12 104 20 118 42M104 20 96 34M84 12 72 24M30 62 18 88 30 104M18 88 8 78M30 62 44 54" />
        <g fill="#BFD6FF" stroke="none"><circle cx="104" cy="20" r="2.200" /><circle cx="84" cy="12" r="1.200" /><circle cx="118" cy="42" r="1.300" /><circle cx="18" cy="88" r="2.200" /><circle cx="30" cy="104" r="1.200" /><circle cx="8" cy="78" r="1.100" /><circle cx="128" cy="30" r=".9" /><circle cx="112" cy="8" r=".9" /><circle cx="6" cy="98" r=".9" /><circle cx="70" cy="8" r=".8" /></g>
      </svg>
      <span className="absolute left-0 top-3 z-10 h-[52px] w-[56px] fd-mark md:-left-3 md:top-4 md:h-[62px] md:w-[66px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/mark.svg" alt="" className="h-7 w-auto md:h-[34px]" />
      </span>
      <div className="px-4 pb-7 pt-10 fd-glass fd-teal md:px-6 md:pb-8 md:pt-9">
        <h1 className="[text-wrap:balance] text-[28px] leading-[1.15] tracking-[-0.02em] md:text-[36px]">Your spare minutes, paid</h1>
        <p className="mt-2 [text-wrap:balance] text-gray-700 md:text-[15px]">Surveys, apps, games and quick tasks. Since 2026.</p>
      </div>
      <Way act="Complete" what="offers and surveys" href="/signup.cgi" />
      <Way act="Redeem" what="for rewards" href="/index.cgi#rewards" />
    </div>
  );
}

/** What the game card costs, said before anyone signs up. */
function cardFaq(c?: PublicStats["card"]) {
  if (!c) return [];
  const cost = (n: number) => (n ? `${n.toLocaleString("en-US")} points` : "free");
  const same = c.activation.every((n) => n === c.activation[0]);
  return [{
    q: "What is the Virtual Game Card?",
    a: `Your own card on FlyDollar that you need to cash out. It isn't a bank card and only works here. Activating it costs ${cost(c.activation[0])}${same ? "" : ` (Silver ${cost(c.activation[1])}, Gold ${cost(c.activation[2])}, Platinum ${cost(c.activation[3])})`}. It renews every Friday${c.renewal ? ` for ${cost(c.renewal)}, and you can cancel it any time` : " for free"}. You pay with points, never with money.`,
  }];
}

/** Public homepage, in the same frame as the rest of the site. Sends signed-in visitors to their own page. */
export default function Landing() {
  const router = useRouter();
  const { user, loading } = useAuth();
  useEffect(() => {
    if (!loading && user) router.replace(user.role === "admin" ? "/admin.cgi" : "/home.cgi");
  }, [loading, user, router]);
  const stats = useStats();
  const min = (stats?.minCashout ?? 1000).toLocaleString("en-US");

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
                n={3} id="rewards" title="Cash out" text={stats?.card ? `From ${min} points, with an active game card.` : `Start from ${min} points.`} empty="Cash-out options are coming soon."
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
            <span aria-hidden className="mx-auto mt-8 hidden h-px w-3/4 bg-gradient-to-r from-transparent via-glow-blue to-transparent md:block" />
          </section>

          <section id="faq" className={BAND}>
            <h2 className="text-[20px] leading-snug">FAQ</h2>
            <div className="mt-3.5 space-y-2">
              {[...FAQ, ...cardFaq(stats?.card)].map((f, i) => (
                <details key={f.q} className={`group overflow-hidden fd-glass ${i % 2 ? "fd-violet" : "fd-teal"}`}>
                  <summary className="grid min-h-[50px] cursor-pointer list-none grid-cols-[52px_48px_minmax(0,1fr)] font-semibold transition-colors hover:bg-panel-on md:grid-cols-[60px_60px_minmax(0,1fr)] [&::-webkit-details-marker]:hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <span className="flex items-center justify-center bg-[#CF2039]/15"><img src="/mark.svg" alt="" className="h-[21px] w-auto" /></span>
                    <span className="flex items-center justify-center border-x border-line bg-deep"><NavIcon name="down" className="h-5 w-5 transition-transform group-open:rotate-180" /></span>
                    <span className="self-center px-4 py-2.5 md:text-[15px]">{f.q}</span>
                  </summary>
                  <p className="border-t border-line px-4 py-3.5 text-gray-700 md:pl-[136px]">{f.a}</p>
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
