"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";

type Wall = { slug: string; name: string; category: "offers" | "surveys"; description: string };

const MIN_CASHOUT = 1000;
const CHAT_UNLOCK = 500;

const tint = (s: string) => {
  const palette = ["#2f6bc4", "#43a047", "#f0952a", "#8e44ad", "#e2453b", "#16a2b8"];
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return palette[h % palette.length];
};

export default function EarnPage() {
  const { points, earned, banned, refresh } = useAuth();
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
          need={MIN_CASHOUT}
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
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {walls.map((w) => (
          <Link
            key={w.slug}
            href={`/earn/${w.slug}`}
            className="flex items-center gap-3 rounded-md border border-white/10 bg-surface p-4 shadow-[0_1px_3px_rgba(31,52,94,.1)] transition hover:border-brand-400/60 hover:shadow-md"
          >
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-lg font-bold text-white shadow-inner"
              style={{ background: tint(w.slug) }}
            >
              {w.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="min-w-0">
              <span className="block font-bold text-brand-300">{w.name}</span>
              <span className="block truncate text-sm text-gray-600">{w.description || (w.category === "surveys" ? "Paid surveys" : "Offers and tasks")}</span>
            </span>
            <span className="ml-auto whitespace-nowrap text-sm font-semibold text-brand-400">Open →</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
