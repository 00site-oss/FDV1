"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import SuspensionBanner from "@/components/SuspensionBanner";
import { SurveyClipboard, ChevronRight } from "@/components/Icons";
import { api } from "@/lib/client";
import { closesIn } from "@/lib/format";

type Card = {
  id: number;
  title: string;
  description: string;
  time_limit_seconds: number;
  expires_at: string | null;
  offer_id: number | null;
  offer_status: "in_progress" | "completed" | "abandoned" | null;
  score_pct: number | null;
};
type Standing = {
  badDays: number; accountScore: number; suspended: boolean; maxBadDays: number; required: number;
  today: { tasksPosted: number; correct: number; loggedIn: boolean };
  recent: { day: string; loggedIn: boolean; correct: number; ok: boolean }[];
};

const mins = (s: number) => (s < 120 ? `${s} sec` : `${Math.round(s / 60)} min`);

export default function HomePage() {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [standing, setStanding] = useState<Standing | null>(null);
  const [now, setNow] = useState(Date.now());

  const load = useCallback(async () => {
    try {
      const d = await api<{ tasks: Card[]; standing: Standing }>("/api/tasks");
      setCards(d.tasks);
      setStanding(d.standing);
    } catch {
      /* keep what we have */
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    const c = setInterval(() => setNow(Date.now()), 1000);
    return () => { clearInterval(t); clearInterval(c); };
  }, [load]);

  return (
    <AppShell title="Tasks" subtitle="New tasks are open to everyone for 1 hour — start them before they close">
      {standing && <SuspensionBanner suspended={standing.suspended} />}

      {standing && !standing.suspended && (
        <div className="mb-4 rounded-2xl border border-gray-100 bg-surface px-4 py-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-gray-600">
              Account Score <b className={standing.accountScore <= 30 ? "text-red-700" : "text-ink"}>{standing.accountScore}/100</b>
            </span>
            <span className={`font-semibold ${standing.today.correct >= standing.required ? "text-emerald-700" : "text-gold"}`}>
              Today: {Math.min(standing.today.correct, standing.required)}/{standing.required} correct tasks
              {standing.today.correct >= standing.required ? " ✓" : ""}
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500">
            Each day with tasks, open the app and finish at least {standing.required} tasks at 80%+ (you can skip the rest).
            Missing a day costs 10 · Account Score 0 = suspended.
          </p>
        </div>
      )}

      <div className="mb-5 rounded-2xl border border-gold/30 bg-gold/5 px-4 py-3 text-sm text-gray-600">
        Write and/or draw what each task asks. Your answer is compared with the admin&apos;s and scored as a match
        percentage: <b className="text-ink">80% or more counts as correct</b>. Late answers lose 10%. Your results build your{" "}
        <Link href="/wallet" className="font-semibold text-gold hover:underline">Overall Score</Link>.
      </div>

      {cards === null ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : cards.length === 0 ? (
        <div className="rounded-2xl border border-gray-100 bg-surface p-8 text-center text-sm text-gray-500">
          No open tasks right now. New ones appear here as soon as the admin adds them.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => {
            const live = c.offer_status === "in_progress";
            const done = c.offer_status === "completed" || c.offer_status === "abandoned";
            const open = !c.offer_status;
            const closing = closesIn(c.expires_at, now);
            return (
              <Link
                key={c.id}
                href={`/task/${c.id}`}
                className={`group relative flex flex-col rounded-2xl border bg-surface p-5 shadow-card transition hover:border-gold/40 ${
                  open || live ? "border-gold/60" : "border-gray-100 opacity-70"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gold/10 ring-1 ring-gold/25">
                    <SurveyClipboard className="h-5 w-5" />
                  </div>
                  {closing && open && (
                    <span className="rounded-full bg-gold/15 px-2.5 py-1 text-xs font-semibold text-gold">{closing}</span>
                  )}
                </div>
                <h3 className="mt-4 text-base font-semibold text-ink">{c.title}</h3>
                <p className="mt-1 line-clamp-2 flex-1 text-sm text-gray-500">{c.description || "Tap to open"}</p>
                <p className="mt-3 text-xs text-gray-500">{mins(c.time_limit_seconds)} to finish once started</p>
                <div className="mt-4 flex items-center justify-between">
                  {live ? (
                    <span className="text-sm font-semibold text-gold">In progress — continue</span>
                  ) : done ? (
                    <span className="text-sm font-medium text-gray-500">
                      Done{c.score_pct !== null ? ` · ${Math.round(c.score_pct * 100)}%` : ""}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-gold">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-gold" /> Start now
                    </span>
                  )}
                  <ChevronRight className="h-4 w-4 text-gold transition group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
