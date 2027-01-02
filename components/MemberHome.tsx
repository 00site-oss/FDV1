"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import BonusCode from "@/components/BonusCode";
import EarnTile, { type EarnItem } from "@/components/EarnTile";
import { Bullets, Hero, Panel, PersonIcon, TagIcon, TasksIcon } from "@/components/Panel";
import { useAuth } from "@/components/providers/AuthProvider";
import { useStats } from "@/components/useStats";
import { api } from "@/lib/client";
import { RANKS, type Rank } from "@/lib/rank";

const pts = (n: number) => `${Math.floor(n).toLocaleString()} points`;
const wallHref = (w: EarnItem) => `/earn/${w.slug}.cgi`;

/** Home for members: start a survey, what there is to do, their account and every partner. */
export default function MemberHome() {
  const { points, banned, refresh, gameOpen, credits, waits } = useAuth();
  const min = useStats()?.minCashout;
  const [walls, setWalls] = useState<EarnItem[] | null>(null);
  const [rank, setRank] = useState<Rank | null>(null);

  useEffect(() => {
    refresh();
    api<{ offerwalls: EarnItem[] }>("/api/offerwalls").then((d) => setWalls(d.offerwalls)).catch(() => setWalls([]));
    api<{ rank: Rank }>("/api/profile").then((d) => setRank(d.rank)).catch(() => {});
  }, [refresh]);

  const sorted = [...(walls ?? [])].sort((a, b) => Number(b.category === "surveys") - Number(a.category === "surveys"));
  const open = sorted.filter((w) => !w.paused && !w.locked);
  const surveys = open.filter((w) => w.category === "surveys");
  const offers = open.filter((w) => w.category !== "surveys");
  // straight to the partner when there is only one, otherwise to the list to pick from
  const to = (list: EarnItem[]) => (list.length === 1 ? wallHref(list[0]) : "#partners");
  const left = min === undefined ? 0 : Math.ceil(min - points);
  const a = (href: string, text: string) => <Link href={href} className="text-brand-400 underline">{text}</Link>;
  const row = "flex justify-between gap-3 border-b border-line py-1.5 last:border-0";

  return (
    <>
      <Hero title="Your spare minutes, paid" text="Pick a survey or an offer and earn points." facts={["1,000 points = $1", ...(min === undefined ? [] : [`Cash out from ${pts(min)}`])]}>
        <Link href={to(surveys)} className="fd-btn inline-block px-6 py-2.5 text-[17px]">Start a survey →</Link>
      </Hero>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Daily Tasks" icon={TasksIcon}>
          <Bullets items={[
            { name: a(to(surveys), "Paid surveys"), text: "share your opinion" },
            { name: a(to(offers), "Apps and games"), text: "try new ones and earn" },
            { name: a(to(offers), "Quick tasks"), text: "short jobs for spare minutes" },
            ...(gameOpen && !banned ? [{ name: a("/game.cgi", "Credits game"), text: "match 3 squares to win points" }] : []),
            { name: a("/profile.cgi", "Rank"), text: "stay active to unlock benefits" },
          ]} />
        </Panel>
        <Panel title="My Account" icon={PersonIcon}>
          <dl className="mt-2 text-[14px]">
            <div className={row}><dt>Balance</dt><dd className="font-semibold text-emerald-400">{pts(points)}</dd></div>
            <div className={row}><dt>Score</dt><dd className="font-semibold">{rank ? rank.score : "…"}</dd></div>
            <div className={row}><dt>Rank</dt><dd className="font-semibold">{rank ? RANKS[rank.tier - 1]?.name ?? "Not ranked yet" : "…"}</dd></div>
          </dl>
          {min !== undefined && <p className="mt-2 text-[13px] text-gray-700">{left > 0 ? `You need ${left.toLocaleString()} more points to cash out.` : a("/wallet.cgi", "You can cash out now.")}</p>}
        </Panel>
      </div>

      <Panel id="partners" title="Surveys & Offers" icon={TagIcon}>
        {walls === null ? (
          <div aria-label="Loading" className="mt-3 h-[124px] animate-pulse rounded-[12px] bg-panel-on" />
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3">
            {open.map((w) => <EarnTile key={w.slug} w={w} href={wallHref(w)} />)}
            {gameOpen && !banned && (
              <EarnTile w={{ slug: "game", name: "BNDBUX Credits game", category: "bonus", logo: "/credits-logo.svg", is_new: credits > 0 }} href="/game.cgi" caption="Play the game" />
            )}
            <BonusCode disabled={banned} />
            {sorted.filter((w) => !w.paused && w.locked).map((w) => <EarnTile key={w.slug} w={w} />)}
            {sorted.filter((w) => w.paused).map((w) => <EarnTile key={w.slug} w={w} />)}
          </div>
        )}
        {walls?.length === 0 && <p className="mt-3 text-gray-700">No surveys or offers are available yet. Check back soon.</p>}
        <p className="mt-3 text-[13px] text-gray-600">{waits && `Without a rank, points arrive after ${waits}. From Silver on, they arrive right away. `}Some partners take a few minutes or longer to confirm. Points can be taken back if a partner reverses an offer.</p>
      </Panel>
    </>
  );
}
