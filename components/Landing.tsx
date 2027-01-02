"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ActivityLog from "./ActivityLog";
import { PayoutChips } from "./Footer";
import { Bullets, Hero, MoneyIcon, Panel, TasksIcon } from "./Panel";
import { useAuth } from "./providers/AuthProvider";
import Shell from "./Shell";
import { usd, useStats } from "./useStats";

/* Content kept true to how BNDBUX actually works. */

const FAQ = [
  { q: "Is BNDBUX free?", a: "Yes. Joining, taking surveys and completing offers is free." },
  { q: "How do I earn points?", a: "Open a survey or offer wall from your Home page and complete surveys, app installs, games or tasks. Each partner shows how many points you'll get before you start." },
  { q: "When do points arrive?", a: "Automatically, as soon as the partner confirms you completed it. That's usually within minutes, sometimes longer. If a partner reverses an offer (for example for fraud or false answers), those points are taken back." },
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
  const partners = (c: string) => stats?.partners.filter((p) => p.category === c).map((p) => p.name).join(", ");

  return (
    <Shell open landing>
      <Hero
        title="Earn Cash for Surveys & Offers"
        text="Take surveys, try apps and games, and get paid for your spare minutes."
        facts={["1,000 points = $1", `Cash out from ${min.toLocaleString("en-US")} points`, stats?.welcomePoints ? `${stats.welcomePoints.toLocaleString()} free points for passing a short quiz` : "No credit card needed"]}
      >
        <Link href="/signup.cgi" className="fd-btn inline-block px-6 py-2.5 text-[17px]">Join Free →</Link>
      </Hero>

      <div id="how" className="grid scroll-mt-4 gap-4 md:grid-cols-2">
        <Panel title="Daily Tasks" icon={TasksIcon}>
          <Bullets items={[
            { name: "Paid surveys", text: partners("surveys") ? `share your opinion with ${partners("surveys")}` : "share your opinion" },
            { name: "Apps and games", text: "try new ones and earn points" },
            { name: "Offerwalls and tasks", text: partners("offers") ? `quick jobs and sign-ups from ${partners("offers")}` : "quick jobs and sign-ups" },
            { name: "Member ranks", text: "stay active to reach Silver, Gold and Platinum" },
            { name: "Bonus codes", text: "redeem them for extra points" },
          ]} />
        </Panel>
        <Panel id="rewards" title="Easy Payouts" icon={MoneyIcon}>
          <Bullets items={[
            { name: "Low minimum", text: `cash out from ${min.toLocaleString("en-US")} points (${usd(Math.round(min / 10))})` },
            { name: "Clear rate", text: "1,000 points is always $1.00" },
            { name: "Instant gift cards", text: "cards marked Instant give you the code right away" },
            { name: "Checked by hand", text: "other requests are reviewed before they are paid" },
          ]} />
          <div className="mt-3">{stats && !stats.payoutMethods.length ? <p className="text-[13px] text-gray-600">Cash-out options are coming soon.</p> : <PayoutChips />}</div>
        </Panel>
      </div>

      <ActivityLog />

      <section id="faq" className="fd-panel scroll-mt-4 px-4 pb-2 pt-4">
        <h2 className="text-[20px] leading-tight text-[#0B2C7E]">FAQ</h2>
        {FAQ.map((f) => (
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
