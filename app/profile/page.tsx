"use client";

import React, { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import RatingGauge from "@/components/RatingGauge";
import { ChevronRight, StarIcon } from "@/components/Icons";
import { api } from "@/lib/client";

type Factor = {
  key: string; label: string; value: string; isStar?: boolean;
  points: number; max: number; level: "Low" | "Moderate" | "High" | "Very high" | null;
};
type Profile = {
  user: { email: string; name: string | null };
  points: number;
  rating: { overall: number; factors: Factor[]; tiers: number[]; tierReached: number };
  history: { id: number; title: string; score: number; total: number; stars: string; on_time: boolean; flagged: boolean; submitted_at: string }[];
};

const LEVEL_STYLE: Record<string, { dot: string; text: string }> = {
  Low: { dot: "bg-red-500", text: "text-red-400" },
  Moderate: { dot: "bg-amber-400", text: "text-amber-300" },
  High: { dot: "bg-lime-400", text: "text-lime-300" },
  "Very high": { dot: "bg-emerald-500", text: "text-emerald-400" },
};

const ABOUT: Record<string, { title: string; body: string[] }> = {
  acceptance: {
    title: "About acceptance rate",
    body: ["Accepting or declining the quizzes offered to you determines your acceptance rate. It is calculated from your last 100 offers and updates every time you respond."],
  },
  completion: {
    title: "About completion rate",
    body: [
      "The share of accepted quizzes you finish without leaving determines your completion rate. It is calculated from your last 100 accepted quizzes. Leaving a quiz, or running out of time without submitting, counts as not completed.",
      "Keep your completion rate at 90% or above.",
    ],
  },
  onTime: {
    title: "About on-time rate",
    body: ["On-time rate measures how many of your last 100 completed quizzes you submitted within the quiz's time limit."],
  },
  quality: {
    title: "About quality rate",
    body: ["Quality rate measures how many of your last 100 completed quizzes had no reported issue. Admins review submissions, and a flagged submission lowers this rate."],
  },
  rating: {
    title: "About customer rating",
    body: [
      "Every completed quiz is rated automatically: correct answers ÷ total questions × 5 stars. For example, 4 out of 5 correct = 0.8 × 5 = 4 stars.",
      "Your customer rating is the average of your last 100 completed quizzes.",
    ],
  },
  orders: {
    title: "About last 30-day quizzes",
    body: ["How often you take part determines this rating. It counts the quizzes you accepted in the past 30 days and updates as you respond."],
  },
};

export default function ProfilePage() {
  const [p, setP] = useState<Profile | null>(null);
  const [open, setOpen] = useState<Factor | null>(null);
  const [info, setInfo] = useState(false);

  useEffect(() => {
    api<Profile>("/api/profile").then(setP).catch(() => {});
  }, []);

  return (
    <AppShell title="Profile" subtitle={p ? p.user.name || p.user.email : undefined}>
      {!p ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : (
        <>
          <section className="mb-6 rounded-3xl border border-gold/25 bg-gradient-to-b from-[#34141f] to-surface p-5 shadow-soft sm:p-7">
            <div className="mb-5 flex items-center justify-center gap-2">
              <h2 className="text-xl font-semibold text-ink">
                Overall rating <span className="font-bold">{p.rating.overall}</span>
              </h2>
              <button
                onClick={() => setInfo((v) => !v)}
                aria-label="How is this calculated?"
                className="flex h-6 w-6 items-center justify-center rounded-full border border-gray-300 text-xs font-bold text-gray-500 hover:text-ink"
              >
                i
              </button>
            </div>
            <RatingGauge overall={p.rating.overall} tiers={p.rating.tiers} />
            {info && (
              <p className="mt-4 rounded-xl bg-white/[0.05] p-3 text-xs leading-relaxed text-gray-500">
                Your overall rating is the sum of the points from the six factors below (out of 100): acceptance 30,
                on-time 30, completion 15, quality 10, customer rating 10 and last 30-day quizzes 5.
              </p>
            )}
            <p className="mt-4 text-center text-xs text-gray-500">
              {p.points} {p.points === 1 ? "point" : "points"} in your balance
            </p>
          </section>

          <h2 className="mb-3 text-xl font-bold text-ink">Your rating factors</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {p.rating.factors.map((f) => {
              const st = f.level ? LEVEL_STYLE[f.level] : null;
              return (
                <button
                  key={f.key}
                  onClick={() => setOpen(f)}
                  className="flex flex-col rounded-2xl border border-gray-100 bg-surface p-4 text-left shadow-card transition hover:border-gold/40"
                >
                  <span className="text-[15px] text-ink">{f.label}</span>
                  <span className="mt-1 flex items-center gap-1.5 text-3xl font-bold text-ink">
                    {f.value}
                    {f.isStar && <StarIcon className="h-6 w-6" />}
                  </span>
                  <span className="mt-0.5 text-sm text-gray-500">
                    {f.points} of {f.max} points
                  </span>
                  <span className="mt-3 flex items-center justify-between">
                    {st && f.level ? (
                      <span className={`flex items-center gap-2 text-[15px] font-semibold ${st.text}`}>
                        <span className={`h-2.5 w-2.5 rounded-[3px] ${st.dot}`} /> {f.level}
                      </span>
                    ) : (
                      <span className="text-sm text-gray-400">No data yet</span>
                    )}
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  </span>
                </button>
              );
            })}
          </div>

          <h2 className="mb-3 mt-8 text-xl font-bold text-ink">Recent quizzes</h2>
          {p.history.length === 0 ? (
            <p className="rounded-2xl border border-gray-100 bg-surface p-6 text-center text-sm text-gray-500">
              Complete your first quiz to build your rating.
            </p>
          ) : (
            <div className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-gray-100 bg-surface">
              {p.history.map((h) => (
                <div key={h.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{h.title}</p>
                    <p className="text-xs text-gray-500">
                      {h.score}/{h.total} correct · {h.on_time ? "on time" : "late"}
                      {h.flagged && " · flagged"}
                    </p>
                  </div>
                  <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-gold">
                    {Number(h.stars)} <StarIcon className="h-4 w-4" />
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center"
          onClick={() => setOpen(null)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl border border-gray-100 bg-surface p-6 pb-8 sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-bold text-ink">{ABOUT[open.key].title}</h3>
            <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-gray-500">
              {ABOUT[open.key].body.map((t) => (
                <p key={t}>{t}</p>
              ))}
              <p className="text-sm text-gray-400">
                Your score: {open.value}{open.isStar ? " ★" : ""} → {open.points} of {open.max} points.
              </p>
            </div>
            <button
              onClick={() => setOpen(null)}
              className="mt-6 w-full rounded-xl bg-gold py-3 text-sm font-semibold text-bg transition hover:bg-brand-700"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
