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
  const { points, banned, refresh, gameOpen, credits } = useAuth();
  const min = useStats()?.minCashout;
  const [walls, setWalls] = useState<EarnItem[] | null>(null);

  useEffect(() => {
    refresh();
    api<{ offerwalls: EarnItem[] }>("/api/offerwalls").then((d) => setWalls(d.offerwalls)).catch(() => setWalls([]));
  }, [refresh]);

  const sorted = [...(walls ?? [])].sort((a, b) => Number(b.category === "surveys") - Number(a.category === "surveys"));
  const left = min === undefined ? 0 : Math.ceil(min - points);

  const game = gameOpen && !banned;

  return (
    <AppShell>
      <PageTitle>Complete offers / surveys</PageTitle>
      {walls === null ? (
        <div aria-label="Loading" className="h-[260px] animate-pulse rounded-[4px] bg-white/10" />
      ) : (
        <div className="gl-join -mx-3 -mt-3 grid-cols-2 border-b border-[#A5C2DF] md:-mx-4 md:-mt-4 md:grid-cols-[repeat(auto-fit,minmax(230px,1fr))]">
          {sorted.filter((w) => !w.paused && !w.locked).map((w) => <EarnTile key={w.slug} w={w} href={`/earn/${w.slug}`} />)}
          {game && (
            <EarnTile w={{ slug: "game", name: "FlyDollar Credits game", category: "bonus", logo: "/credits-logo.png", is_new: credits > 0 }} href="/game" caption="Play the game" />
          )}
          <BonusCode disabled={banned} />
          {sorted.filter((w) => !w.paused && w.locked).map((w) => <EarnTile key={w.slug} w={w} />)}
          {sorted.filter((w) => w.paused).map((w) => <EarnTile key={w.slug} w={w} />)}
        </div>
      )}
      {walls?.length === 0 && <p className="mt-4 text-ink">No surveys or offers are available yet. Check back soon.</p>}
      <p className="mt-3 text-ink">
        1,000 points is $1.{" "}
        {min !== undefined && (left > 0 ? `You need ${left.toLocaleString()} more to cash out.` : <Link href="/wallet" className="font-semibold text-[#FFBE66] hover:underline">You can cash out now.</Link>)}
      </p>
      <p className="mt-1 text-[13px] text-gray-800">
        Some partners take a few minutes or longer to confirm. Points can be taken back if a partner reverses an offer.
      </p>
    </AppShell>
  );
}
