"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { SurveyClipboard, ChevronRight } from "@/components/Icons";
import { api } from "@/lib/client";

type Card = {
  id: number;
  title: string;
  description: string;
  time_limit_seconds: number;
  offer_id: number | null;
  offer_status: "pending" | "in_progress" | "completed" | "declined" | "abandoned" | null;
};

const mins = (s: number) => (s < 120 ? `${s} sec` : `${Math.round(s / 60)} min`);

export default function HomePage() {
  const [cards, setCards] = useState<Card[] | null>(null);

  const load = useCallback(async () => {
    try {
      const d = await api<{ tasks: Card[] }>("/api/tasks");
      setCards(d.tasks);
    } catch {
      /* keep what we have */
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  return (
    <AppShell title="Tasks" subtitle="Pick a task and wait for it to start">
      <div className="mb-5 rounded-2xl border border-gold/30 bg-gold/5 px-4 py-3 text-sm text-gray-600">
        Each task asks you to write and/or draw. Your answer is compared with the admin&apos;s and scored as a
        match percentage: <b className="text-ink">80% or more counts as correct</b>. Late answers lose 10%. Your results build your{" "}
        <Link href="/wallet" className="font-semibold text-gold hover:underline">Overall Score</Link>.
      </div>
      {cards === null ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : cards.length === 0 ? (
        <div className="rounded-2xl border border-gray-100 bg-surface p-8 text-center text-sm text-gray-500">
          No tasks yet. Check back soon.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => {
            const offered = c.offer_status === "pending";
            const live = c.offer_status === "in_progress";
            return (
              <Link
                key={c.id}
                href={`/task/${c.id}`}
                className={`group relative flex flex-col rounded-2xl border bg-surface p-5 shadow-card transition hover:border-gold/40 ${
                  offered || live ? "border-gold/60" : "border-gray-100"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gold/10 ring-1 ring-gold/25">
                    <SurveyClipboard className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
                    Scored %
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold text-ink">{c.title}</h3>
                <p className="mt-1 line-clamp-2 flex-1 text-sm text-gray-500">
                  {c.description || "Tap to open"}
                </p>
                <p className="mt-3 text-xs text-gray-500">
                  {mins(c.time_limit_seconds)} time limit
                </p>
                <div className="mt-4 flex items-center justify-between">
                  {offered ? (
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-gold">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-gold" /> New offer — respond
                    </span>
                  ) : live ? (
                    <span className="text-sm font-semibold text-gold">In progress — continue</span>
                  ) : (
                    <span className="text-sm font-medium text-gray-500">Open</span>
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
