"use client";

import React from "react";
import AppShell from "@/components/AppShell";
import { SURVEYS } from "@/lib/data";
import { useRewards } from "@/components/providers/RewardsProvider";
import { SurveyClipboard } from "@/components/Icons";

export default function SurveysPage() {
  const { completeSurvey, completedSurveys } = useRewards();

  const completedCount = completedSurveys.length;
  const total = SURVEYS.length;
  const progress = Math.round((completedCount / total) * 100);
  const potential = SURVEYS.filter((s) => !completedSurveys.includes(s.id)).reduce(
    (sum, s) => sum + s.points,
    0
  );

  return (
    <AppShell
      title="Surveys & Polls"
      subtitle="Share your opinion & earn points"
      backHref="/offers"
      backLabel="Back to Home"
    >
      {/* Progress card */}
      <div className="mb-5 rounded-2xl border border-gray-100 bg-surface p-5 shadow-card">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink">
            {completedCount} of {total} Daily Surveys Completed
          </h2>
        </div>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
          <div
            className="h-full rounded-full bg-brand-600 transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-gray-500">
          {progress}% complete • Earn up to +{potential} pts today
        </p>
      </div>

      {/* Survey list */}
      <div className="space-y-3">
        {SURVEYS.map((s) => {
          const done = completedSurveys.includes(s.id);
          return (
            <div
              key={s.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-surface p-4 shadow-card transition hover:shadow-soft"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50">
                  <SurveyClipboard className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-ink">{s.title}</h3>
                  <p className="text-xs text-gray-500">
                    {s.minutes} min • +{s.points} pts
                  </p>
                </div>
              </div>

              <button
                disabled={done}
                onClick={() => completeSurvey(s.id, s.points)}
                className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  done
                    ? "cursor-default bg-emerald-500/15 text-emerald-300"
                    : "bg-brand-600 text-bg hover:bg-brand-700"
                }`}
              >
                {done ? "Done ✓" : "Take Survey"}
              </button>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
