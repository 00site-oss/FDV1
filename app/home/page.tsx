"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";
import { useStats } from "@/components/useStats";
import OfferwallCard, { type WallCardData } from "@/components/OfferwallCard";
import BonusCode from "@/components/BonusCode";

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
    <AppShell title="Earn Points" subtitle="Take surveys and complete offers. Points are added automatically when the partner confirms.">
      {banned && (
        <p className="mb-4 rounded-md border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          Your account is banned, so offerwalls are not available.
        </p>
      )}

      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        <Goal
          label="Cash out"
          have={points}
          need={minCashout}
          done="You can cash out!"
          todo={(n) => `${n.toLocaleString()} more points to cash out`}
          href="/wallet"
        />
        <Goal
          label="Chat"
          have={earned}
          need={CHAT_UNLOCK}
          done="Chat unlocked"
          todo={(n) => `Earn ${n.toLocaleString()} more points to unlock chat`}
          href="/chat"
        />
      </div>

      <section className="mb-6">
        <h2 className="mb-3 text-lg font-bold text-ink">Bonus</h2>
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
        <p className="text-sm text-gray-500">Loading…</p>
      ) : walls.length === 0 ? (
        <div className="rounded-md border border-gray-200 bg-gray-50 p-8 text-center text-sm text-gray-600">
          No surveys or offers are available yet. Check back soon.
        </div>
      ) : (
        <>
          {surveys.length > 0 && <Section title="Surveys" walls={surveys} />}
          {offers.length > 0 && <Section title="Offers" walls={offers} />}
        </>
      )}

      <p className="mt-6 text-xs text-gray-500">
        1,000 points = $1.00. Some partners take a few minutes (or longer) to confirm. Points can be taken back if a
        partner reverses an offer.
      </p>
    </AppShell>
  );
}

function Goal({ label, have, need, done, todo, href }: { label: string; have: number; need: number; done: string; todo: (n: number) => string; href: string }) {
  const pct = Math.max(0, Math.min(100, (have / need) * 100));
  const ok = have >= need;
  return (
    <Link href={href} className="fd-box block rounded-md border border-white/10 p-4 transition hover:border-brand-400/60">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-bold text-brand-300">{label}</span>
        <span className="font-semibold text-ink">
          {Math.floor(Math.min(have, need)).toLocaleString()} / {need.toLocaleString()}
        </span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
        <div className={`h-full rounded-full ${ok ? "bg-emerald-500" : "bg-brand-500"}`} style={{ width: `${pct}%` }} />
      </div>
      <p className={`mt-2 text-xs ${ok ? "font-semibold text-emerald-400" : "text-gray-600"}`}>
        {ok ? done : todo(Math.ceil(need - have))}
      </p>
    </Link>
  );
}

function Section({ title, walls }: { title: string; walls: Wall[] }) {
  return (
    <section className="mb-6">
      <h2 className="mb-3 text-lg font-bold text-ink">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {walls.map((w) => <OfferwallCard key={w.slug} w={w} href={`/earn/${w.slug}`} />)}
      </div>
    </section>
  );
}
