"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthFields } from "./AuthForm";
import { Flags } from "./Flag";
import NavIcon from "./NavIcon";
import PayoutBadge from "./PayoutBadge";
import { amount, useLogs, what } from "./ActivityLog";
import { useAuth } from "./providers/AuthProvider";
import Shell from "./Shell";
import { usd, useStats } from "./useStats";
import { timeAgo } from "@/lib/format";
import { resolveLogo } from "@/lib/payoutLogos";

/* Content kept true to how FlyDollar actually works. */

const FAQ = [
  { q: "Is FlyDollar free?", a: "Yes. Joining, taking surveys and completing offers is free." },
  { q: "How do I earn points?", a: "Open a survey or offer wall from the Earn page and complete surveys, app installs, games or tasks. Each partner shows how many points you'll get before you start." },
  { q: "When do points arrive?", a: "Automatically, as soon as the partner confirms you completed it. That's usually within minutes, sometimes longer. If a partner reverses an offer (for example for fraud or false answers), those points are taken back." },
  { q: "How do I cash out?", a: "Go to Cash out, choose one of the available options and enter where to send your payment. Gift cards marked Instant give you the code right away. Other requests are checked before they are paid." },
];

const TICK = <svg viewBox="0 0 22 22" aria-hidden className="h-[22px] w-[22px] shrink-0"><circle cx="11" cy="11" r="11" fill="#1FA463" /><path d="m6 11.200 3.400 3.400L16 8" fill="none" stroke="#fff" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const SECTION = "scroll-mt-[72px] md:scroll-mt-[84px] fd-card px-5 py-5 md:px-[26px] md:py-6";
const H2 = "mb-2 text-[21px] leading-tight md:text-[22px]";
const ROW = "flex min-h-[54px] items-center justify-between gap-4 border-t border-line py-2";

/** White card with a heading and rows. While `items` is undefined it is still loading. */
function List({ id, title, items, empty, className = "" }: { id: string; title: string; items?: { key: string | number; left: React.ReactNode; right: React.ReactNode; href?: string }[]; empty: string; className?: string }) {
  return (
    <section id={id} className={`${SECTION} ${className}`}>
      <h2 className={H2}>{title}</h2>
      {!items ? <div aria-label="Loading" className="h-[110px] animate-pulse rounded-lg bg-soft" /> : !items.length ? <p className="border-t border-line pt-3 text-gray-600">{empty}</p> : (
        <ul>
          {items.map((x) => {
            const inner = <><span className="min-w-0 font-semibold">{x.left}</span><span className="text-right font-semibold text-gray-600">{x.right}</span></>;
            return <li key={x.key}>{x.href ? <Link href={x.href} className={`${ROW} hover:text-link`}>{inner}</Link> : <div className={ROW}>{inner}</div>}</li>;
          })}
        </ul>
      )}
    </section>
  );
}

/** Public homepage. The sign-up form is on it. Sends signed-in visitors to their own page. */
export default function Landing() {
  const router = useRouter();
  const { user, loading } = useAuth();
  useEffect(() => {
    if (!loading && user) router.replace(user.role === "admin" ? "/admin.cgi" : "/home.cgi");
  }, [loading, user, router]);
  const stats = useStats();
  const logs = useLogs();
  // the cheapest way to get money (credits can only be played with)
  const cash = stats?.payoutMethods.filter((m) => !m.credits).sort((a, b) => a.from - b.from)[0];
  const free = stats?.welcomePoints ?? 0;

  return (
    <Shell
      hero={
        <div className="grid items-start gap-7 pt-5 md:grid-cols-[1.15fr_.85fr] md:gap-10 md:pt-10 lg:gap-[60px]">
          <div className="md:pt-2">
            <h1 className="text-[36px] leading-[1.08] tracking-[-.035em] [text-wrap:balance] md:text-[44px] lg:text-[54px]">Get paid for surveys, apps and games</h1>
            <p className="mt-3 max-w-[440px] text-[17px] text-navy-text md:mt-5 md:min-h-[56px] md:text-[19px]">
              1,000 points is $1.{cash && ` Cash out ${resolveLogo(cash.name, cash.logo)?.label ? `in ${resolveLogo(cash.name, cash.logo)!.label}` : `with ${cash.name}`} from ${cash.from.toLocaleString("en-US")} points.`}
            </p>
            <ul className="mt-4 space-y-3 text-[16px] font-semibold md:mt-6 md:text-[17px]">
              {[...(free ? [`${free.toLocaleString("en-US")} free points for passing a short quiz`] : []), "No credit card needed", "For ages 18 and over"].map((t) => <li key={t} className="flex items-center gap-3">{TICK}{t}</li>)}
            </ul>
          </div>
          <div className="fd-win px-5 py-6 text-ink md:px-[26px]">
            <h2 className="text-[22px] leading-tight md:text-[23px]">Create your free account</h2>
            <AuthFields mode="signup" short />
          </div>
        </div>
      }
    >
      <div className="grid gap-5 md:grid-cols-2">
        <List
          id="earn" title="Ways to earn" empty="New partners are coming soon."
          items={stats?.partners.map((p) => ({ key: p.slug, href: "/signup.cgi", left: p.name, right: p.description || (p.category === "surveys" ? "Surveys" : "Offers") }))}
        />
        <List
          id="rewards" title="Ways to cash out" empty="Cash-out options are coming soon."
          items={stats?.payoutMethods.map((m) => ({
            key: m.id, href: "/signup.cgi",
            left: <PayoutBadge name={m.name} logo={m.logo} className="h-9 !justify-start" />,
            right: <span className="flex flex-col items-end">{m.credits ? `From ${m.from.toLocaleString("en-US")} points` : `From ${usd(Math.round(m.from / 10))}`}{m.countries.length > 0 && <Flags codes={m.countries} />}</span>,
          }))}
        />
        {(!logs || logs.length > 0) && (
          <List
            id="live" title="Just earned by members" empty="" className="md:col-span-2"
            items={logs?.slice(0, 5).map((l) => ({
              key: l.id, left: what(l),
              right: <>{l.type === "earned" ? <b className="text-good">{amount(l)} points</b> : <b className="text-ink">{amount(l)}</b>}<span className="ml-4 inline-block w-[86px] font-normal max-sm:hidden">{timeAgo(l.at)}</span></>,
            }))}
          />
        )}
        <section id="how" className={`${SECTION} md:col-span-2`}>
          <h2 className={H2}>How it works</h2>
          <ol className="grid gap-x-10 gap-y-4 border-t border-line pt-4 md:grid-cols-3">
            {[["Join free", "Sign up with your email and pass a short quiz."], ["Complete a task", "Pick a survey, app, game or quick job. You see the points before you start."], ["Cash out", "Points are added when the partner confirms. Then choose how to get paid."]].map(([t, d], i) => (
              <li key={t}><h3 className="text-[17px]">{i + 1}. {t}</h3><p className="mt-0.5 text-gray-600">{d}</p></li>
            ))}
          </ol>
        </section>
        <section id="faq" className={`${SECTION} md:col-span-2`}>
          <h2 className={H2}>Common questions</h2>
          {FAQ.map((f) => (
            <details key={f.q} className="group border-t border-line">
              <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-4 py-2 text-[16px] font-semibold hover:text-link [&::-webkit-details-marker]:hidden">
                {f.q}<NavIcon name="down" className="h-5 w-5 text-gray-500 transition-transform group-open:rotate-180" />
              </summary>
              <p className="max-w-[72ch] pb-4 text-gray-700">{f.a}</p>
            </details>
          ))}
        </section>
      </div>
    </Shell>
  );
}
