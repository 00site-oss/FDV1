"use client";

import React, { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/client";
import { fmtPts } from "@/lib/format";

type Profile = {
  user: { email: string; name: string | null };
  points: number;
  history: { id: number; title: string; on_time: boolean; flagged: boolean; submitted_at: string; payout: string | null }[];
};

export default function ProfilePage() {
  const [p, setP] = useState<Profile | null>(null);

  useEffect(() => {
    api<Profile>("/api/profile").then(setP).catch(() => {});
  }, []);

  return (
    <AppShell title="Profile" subtitle={p ? p.user.name || p.user.email : undefined}>
      {!p ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : (
        <>
          <section className="mb-6 rounded-3xl border border-gold/25 bg-gradient-to-b from-[#34141f] to-surface p-6 text-center shadow-soft">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-gray-500">Balance</p>
            <p className="mt-1 text-4xl font-bold text-ink">{fmtPts(p.points)}</p>
            <p className="text-sm text-gray-500">{p.points === 1 ? "point" : "points"}</p>
          </section>

          <h2 className="mb-3 text-xl font-bold text-ink">Recent tasks</h2>
          {p.history.length === 0 ? (
            <p className="rounded-2xl border border-gray-100 bg-surface p-6 text-center text-sm text-gray-500">
              Complete your first task to see it here.
            </p>
          ) : (
            <div className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-gray-100 bg-surface">
              {p.history.map((h) => (
                <div key={h.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{h.title}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(h.submitted_at).toLocaleDateString()} · {h.on_time ? "on time" : "late"}
                      {h.flagged && " · flagged"}
                    </p>
                  </div>
                  {h.payout !== null && (
                    <span className="shrink-0 text-sm font-semibold text-gold">+{fmtPts(h.payout)} pts</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </AppShell>
  );
}
