"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import PageTitle from "@/components/PageTitle";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";
import { useStats } from "@/components/useStats";
import EarnTile, { type EarnItem } from "@/components/EarnTile";
import BonusCode from "@/components/BonusCode";

export default function EarnPage() {
  const { points, card, money, currency, banned, refresh, gameOpen, credits } = useAuth();
  const min = useStats()?.minCashout;
  const [walls, setWalls] = useState<EarnItem[] | null>(null);

  useEffect(() => {
    refresh();
    api<{ offerwalls: EarnItem[] }>("/api/offerwalls").then((d) => setWalls(d.offerwalls)).catch(() => setWalls([]));
  }, [refresh]);

  const sorted = [...(walls ?? [])].sort((a, b) => Number(b.category === "surveys") - Number(a.category === "surveys"));
  const fee = card?.state === "inactive" ? card.fee : 0; // the game card comes first
  const left = min === undefined ? 0 : Math.ceil(min + fee - points);

  const game = gameOpen && !banned;

  return (
    <AppShell>
      <PageTitle>Complete offers <span className="text-gray-500">/</span> surveys</PageTitle>
      {walls === null ? (
        <div aria-label="Loading" className="h-[260px] animate-pulse rounded-[12px] bg-deep" />
      ) : (
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3">
          {sorted.filter((w) => !w.paused && !w.locked).map((w) => <EarnTile key={w.slug} w={w} href={`/earn/${w.slug}.cgi`} />)}
          {game && (
            <EarnTile w={{ slug: "game", name: "FlyDollar Credits game", category: "bonus", logo: "/credits-logo.png", is_new: credits > 0 }} href="/game.cgi" caption="Play the game" />
          )}
          <BonusCode disabled={banned} />
          {sorted.filter((w) => !w.paused && w.locked).map((w) => <EarnTile key={w.slug} w={w} />)}
          {sorted.filter((w) => w.paused).map((w) => <EarnTile key={w.slug} w={w} />)}
        </div>
      )}
      {walls?.length === 0 && <p className="mt-4 text-gray-700">No surveys or offers are available yet. Check back soon.</p>}
      <p className="mt-4 text-gray-700">
        1,000 points is $1{currency !== "USD" && ` (about ${money(1000, true)})`}.{" "}
        {min !== undefined && (left > 0 ? `You need ${left.toLocaleString()} more points to cash out${fee ? `, with the ${fee.toLocaleString()} to activate your game card` : ""}.` : <Link href="/wallet.cgi" className="font-semibold text-brand-400 hover:underline">You can cash out now.</Link>)}
      </p>
      <p className="mt-1 text-[13px] text-gray-500">
        Some partners take a few minutes or longer to confirm. Points can be taken back if a partner reverses an offer.
      </p>
    </AppShell>
  );
}
