"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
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
      <header className="mb-5 flex items-end gap-3 md:gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/mark.svg" alt="FlyDollar" className="h-[30px] w-auto shrink-0 md:h-[34px]" />
        <h1 className="min-w-0 flex-1 border-b-2 border-l-2 border-seam pb-2.5 pl-3 pt-1.5 text-[14px] uppercase leading-snug tracking-[.02em] md:pl-4 md:text-[18px]">Complete offers <span className="text-gray-500">/</span> surveys</h1>
      </header>
      {walls === null ? (
        <div aria-label="Loading" className="h-[260px] animate-pulse rounded-[12px] bg-deep" />
      ) : (
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3">
          {sorted.filter((w) => !w.paused).map((w) => <EarnTile key={w.slug} w={w} href={`/earn/${w.slug}`} />)}
          {game && (
            <EarnTile w={{ slug: "game", name: "FlyDollar Credits game", category: "bonus", logo: "/credits-logo.png", is_new: credits > 0 }} href="/game" caption="Play the game" />
          )}
          <BonusCode disabled={banned} />
          {sorted.filter((w) => w.paused).map((w) => <EarnTile key={w.slug} w={w} />)}
        </div>
      )}
      {walls?.length === 0 && <p className="mt-4 text-gray-700">No surveys or offers are available yet. Check back soon.</p>}
      <p className="mt-4 text-gray-700">
        1,000 points is $1.{" "}
        {min !== undefined && (left > 0 ? `You need ${left.toLocaleString()} more to cash out.` : <Link href="/wallet" className="font-semibold text-brand-400 hover:underline">You can cash out now.</Link>)}
      </p>
      <p className="mt-1 text-[13px] text-gray-500">
        Some partners take a few minutes or longer to confirm. Points can be taken back if a partner reverses an offer.
      </p>
    </AppShell>
  );
}
