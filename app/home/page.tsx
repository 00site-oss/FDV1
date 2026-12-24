"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";
import { useStats } from "@/components/useStats";
import OfferwallCard, { type WallCardData } from "@/components/OfferwallCard";
import EarningsProgress from "@/components/EarningsProgress";
import BonusCode from "@/components/BonusCode";

export default function EarnPage() {
  const { points, banned, refresh, gameOpen, credits } = useAuth();
  const min = useStats()?.minCashout;
  const [walls, setWalls] = useState<WallCardData[] | null>(null);

  useEffect(() => {
    refresh();
    api<{ offerwalls: WallCardData[] }>("/api/offerwalls").then((d) => setWalls(d.offerwalls)).catch(() => setWalls([]));
  }, [refresh]);

  const sorted = [...(walls ?? [])].sort((a, b) => Number(b.category === "surveys") - Number(a.category === "surveys"));
  const count = sorted.length + 1 + (gameOpen && !banned ? 1 : 0); // cards, with the bonus code
  const left = min === undefined ? 0 : Math.ceil(min - points);

  return (
    <AppShell title="Earn points">
      <p className="-mt-3 mb-4 text-gray-700">
        1,000 points is $1.{" "}
        {min !== undefined && (left > 0 ? `You need ${left.toLocaleString()} more to cash out.` : <Link href="/wallet" className="font-semibold text-brand-400 hover:underline">You can cash out now.</Link>)}
      </p>
      {/* on phones the ways to earn come first */}
      <div className="flex flex-col">
      <div className="max-md:order-last max-md:mt-5"><EarningsProgress refreshKey={points} /></div>
      <div>
      {walls === null ? (
        <p className="text-gray-500">Loading…</p>
      ) : (
        <>
          {walls.length === 0 && <p className="mb-4 bg-panel-dark px-4 py-3 text-gray-700">No surveys or offers are available yet. Check back soon.</p>}
          <h2 className="mb-2.5 text-[16px]">Ways to earn</h2>
          <div className="fd-ways" style={{ "--cols": count <= 4 ? count : count % 3 === 0 ? 3 : 4 } as React.CSSProperties}>
            {sorted.map((w) => <OfferwallCard key={w.slug} w={w} href={`/earn/${w.slug}`} />)}
            {gameOpen && !banned && (
              <OfferwallCard w={{ slug: "game", name: "FlyDollar Credits game", category: "bonus", logo: "/credits-logo.png", is_new: credits > 0 }} text="Flip 3 squares and match them." href="/game" action="Play" />
            )}
            <BonusCode disabled={banned} />
          </div>
        </>
      )}
      <p className="mt-4 text-[13px] text-gray-500">
        Some partners take a few minutes or longer to confirm. Points can be taken back if a partner reverses an offer.
      </p>
      </div>
      </div>
    </AppShell>
  );
}
