"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";
import { useStats } from "@/components/useStats";
import OfferwallCard, { type WallCardData } from "@/components/OfferwallCard";
import BonusCode from "@/components/BonusCode";
import Banknote from "@/components/Banknote";
import Goal from "@/components/Goal";

type Wall = WallCardData & { description: string };

const CHAT_UNLOCK = 500;

export default function EarnPage() {
  const { points, earned, banned, refresh, gameOpen, credits } = useAuth();
  const minCashout = useStats()?.minCashout ?? 1000;
  const [walls, setWalls] = useState<Wall[] | null>(null);

  useEffect(() => {
    refresh();
    api<{ offerwalls: Wall[] }>("/api/offerwalls").then((d) => setWalls(d.offerwalls)).catch(() => setWalls([]));
  }, [refresh]);

  const surveys = walls?.filter((w) => w.category === "surveys") ?? [];
  const offers = walls?.filter((w) => w.category === "offers") ?? [];

  return (
    <AppShell title="Earn points" subtitle="Take surveys and complete offers. Points are added automatically when the partner confirms.">
      {banned && (
        <p className="mb-6 bg-red-500/15 px-5 py-4 text-[17px] text-red-300">
          Your account is banned, so offerwalls are not available.
        </p>
      )}

      <Banknote points={points}>
        <Link href="/wallet" className="fd-btn-line px-7 py-3 text-[18px]">Cash out</Link>
      </Banknote>

      <div className="mb-14 mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2">
        <Goal
          label="Cash out"
          have={points}
          need={minCashout}
          done="You can cash out!"
          todo={(n) => `${n} more points to cash out`}
          href="/wallet"
        />
        <Goal
          label="Chat"
          have={earned}
          need={CHAT_UNLOCK}
          done="Chat unlocked"
          todo={(n) => `Earn ${n} more points to unlock chat`}
          href="/chat"
        />
      </div>

      <section className="mb-12">
        <h2 className="mb-5 text-[clamp(28px,3.4vw,44px)] font-extrabold leading-none tracking-[-0.035em]">Bonus</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <BonusCode disabled={banned} />
          {gameOpen && !banned && (
            <OfferwallCard
              w={{ slug: "game", name: "FlyDollar Credits game", category: "bonus", logo: "/credits-logo.png", is_new: credits > 0 }}
              href="/game"
              action="Play"
            />
          )}
        </div>
      </section>

      {walls === null ? (
        <p className="text-[17px] text-gray-500">Loading…</p>
      ) : walls.length === 0 ? (
        <div className="bg-surface px-6 py-12 text-[18px] text-gray-700">
          No surveys or offers are available yet. Check back soon.
        </div>
      ) : (
        <>
          {surveys.length > 0 && <Section title="Surveys" walls={surveys} />}
          {offers.length > 0 && <Section title="Offers" walls={offers} />}
        </>
      )}

      <p className="mt-6 max-w-[70ch] text-[16px] text-gray-500">
        1,000 points = $1.00. Some partners take a few minutes (or longer) to confirm. Points can be taken back if a
        partner reverses an offer.
      </p>
    </AppShell>
  );
}

function Section({ title, walls }: { title: string; walls: Wall[] }) {
  return (
    <section className="mb-12">
      <h2 className="mb-5 text-[clamp(28px,3.4vw,44px)] font-extrabold leading-none tracking-[-0.035em]">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {walls.map((w) => <OfferwallCard key={w.slug} w={w} href={`/earn/${w.slug}`} />)}
      </div>
    </section>
  );
}
