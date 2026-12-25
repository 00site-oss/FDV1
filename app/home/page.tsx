"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";
import { useStats } from "@/components/useStats";
import EarnTile, { EARN_CELL, type EarnItem } from "@/components/EarnTile";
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
  const count = sorted.length + (game ? 1 : 0) + 1; // the last one is the bonus code
  // empty boxes that fill up the last row: 2 in a row on phones, 3 on larger screens
  const phone = count % 2, desktop = (3 - (count % 3)) % 3;

  return (
    <AppShell>
      <header className="flex items-stretch">
        <h1 className="w-2/3 pb-3 pr-3 text-[15px] uppercase leading-snug tracking-[.02em] md:text-[19px]">Complete offers <span className="text-brand-600">/</span> surveys</h1>
        <div className="flex w-1/3 items-center border-l-2 border-brand-600 pb-3 pl-3 md:pl-3.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/mark.svg" alt="FlyDollar" className="h-[26px] w-auto" />
        </div>
      </header>
      {walls === null ? (
        <div aria-label="Loading" className="h-[268px] animate-pulse border-2 border-brand-600 bg-panel-dark" />
      ) : (
        <div className="grid grid-cols-2 border-l-2 border-t-2 border-brand-600 md:grid-cols-3">
          {sorted.map((w) => <EarnTile key={w.slug} w={w} href={`/earn/${w.slug}`} />)}
          {game && (
            <EarnTile w={{ slug: "game", name: "FlyDollar Credits game", category: "bonus", description: "Flip 3 squares and match them", logo: "/credits-logo.png", is_new: credits > 0 }} href="/game" action="Play" />
          )}
          <BonusCode disabled={banned} />
          {Array.from({ length: Math.max(phone, desktop) }, (_, i) => (
            <div key={i} aria-hidden className={`${EARN_CELL} items-center justify-center ${i < phone ? "flex" : "hidden"} ${i < desktop ? "md:flex" : "md:hidden"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/mark.svg" alt="" className="h-9 w-auto opacity-20" />
            </div>
          ))}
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
