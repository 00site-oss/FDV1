"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ActivityLog from "./ActivityLog";
import { Hero } from "./Panel";
import { useAuth } from "./providers/AuthProvider";
import Shell from "./Shell";
import { useStats } from "./useStats";

/* Content kept true to how BNDBUX actually works. */

const faq = (waits: string) => [
  { q: "Is BNDBUX free?", a: "Yes. Joining, taking surveys and completing offers is free." },
  { q: "How do I earn points?", a: "Open a survey or offer wall from your Home page and complete surveys, app installs, games or tasks. Each partner shows how many points you'll get before you start." },
  { q: "When do points arrive?", a: "Automatically, as soon as the partner confirms you completed it. That's usually within minutes, sometimes longer." + (waits ? ` Members without a rank then wait ${waits}. From Silver rank on, points arrive right away.` : "") + " If a partner reverses an offer (for example for fraud or false answers), those points are taken back." },
  { q: "How do I cash out?", a: "Go to Payouts, choose one of the available options and enter where to send your payment. Gift cards marked Instant give you the code right away. Other requests are checked before they are paid." },
];

/** Public homepage. Sends signed-in visitors to their own page. */
export default function Landing() {
  const router = useRouter();
  const { user, loading } = useAuth();
  useEffect(() => {
    if (!loading && user) router.replace(user.role === "admin" ? "/admin.cgi" : "/home.cgi");
  }, [loading, user, router]);
  const stats = useStats();
  const min = stats?.minCashout ?? 1000;
  const methods = (stats?.payoutMethods ?? []).filter((m) => !m.credits).map((m) => m.name);

  return (
    <Shell open quiet>
      <Hero
        title="Earn Cash for Surveys & Offers"
        text="Take surveys, try apps and games, and get paid for your spare minutes."
        facts={[`Cash out from ${min.toLocaleString("en-US")} points`, stats?.welcomePoints ? `${stats.welcomePoints.toLocaleString()} free points with a short quiz` : "For ages 18 and over"]}
      >
        <Link href="/signup.cgi" className="fd-btn inline-block px-6 py-2.5 text-[17px]">Join Free →</Link>
      </Hero>

      <ol id="how" className="fd-panel grid scroll-mt-4 gap-x-6 gap-y-3 p-4 md:grid-cols-3">
        {[
          { t: "Join free", d: "No credit card needed." },
          { t: "Do surveys and offers", d: "1,000 points is $1." },
          { t: "Cash out", d: methods.length ? `With ${methods.slice(0, 3).join(", ")}${methods.length > 3 ? " and more" : ""}.` : `From ${min.toLocaleString("en-US")} points.` },
        ].map((x, i) => (
          <li key={x.t} id={i === 2 ? "rewards" : undefined} className="flex items-center gap-3">
            <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-field font-head text-[15px] font-semibold text-[#9DB9FF]">{i + 1}</span>
            <span><b className="block font-semibold">{x.t}</b><span className="text-[13px] text-gray-600">{x.d}</span></span>
          </li>
        ))}
      </ol>

      <ActivityLog />

      <section id="faq" className="fd-panel scroll-mt-4 px-4 pb-2 pt-4">
        <h2 className="text-[20px] leading-tight text-[#9DB9FF]">FAQ</h2>
        {faq(stats?.waits ?? "").map((f) => (
          <details key={f.q} className="group border-b border-line last:border-0">
            <summary className="flex min-h-[46px] cursor-pointer list-none items-center justify-between gap-4 py-2 font-semibold hover:text-gold [&::-webkit-details-marker]:hidden">{f.q}
              <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
            </summary>
            <p className="max-w-[72ch] pb-3 text-gray-700">{f.a}</p>
          </details>
        ))}
      </section>
    </Shell>
  );
}
