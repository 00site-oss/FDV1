"use client";

import React, { useMemo, useState } from "react";
import AppShell from "@/components/AppShell";
import { REWARDS, type Reward } from "@/lib/data";
import { useRewards } from "@/components/providers/RewardsProvider";
import {
  Coin,
  DebitCardIllustration,
  CoffeeIllustration,
  CashbackIllustration,
  StoreIllustration,
} from "@/components/Icons";

const CATS = ["All", "Gift Cards", "Cashback", "Debit Card"] as const;
type Cat = (typeof CATS)[number];

function RewardIcon({ icon }: { icon: Reward["icon"] }) {
  switch (icon) {
    case "debit":
      return <DebitCardIllustration className="h-24 w-full" />;
    case "coffee":
      return <CoffeeIllustration className="h-24 w-full" />;
    case "cashback":
      return <CashbackIllustration className="h-24 w-full" />;
    case "store":
      return <StoreIllustration className="h-24 w-full" />;
  }
}

export default function RewardsPage() {
  const { points, redeem } = useRewards();
  const [cat, setCat] = useState<Cat>("All");
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(
    null
  );

  const filtered = useMemo(
    () => (cat === "All" ? REWARDS : REWARDS.filter((r) => r.category === cat)),
    [cat]
  );

  const handleRedeem = (r: Reward) => {
    const ok = redeem(r.cost);
    if (ok) {
      setToast({ type: "ok", msg: `Redeemed: ${r.title} (${r.priceLabel})` });
    } else {
      setToast({
        type: "err",
        msg: `Not enough points for ${r.title}. Need ${r.cost - points} more.`,
      });
    }
    setTimeout(() => setToast(null), 2600);
  };

  return (
    <AppShell
      backHref="/wallet"
      backLabel="Back"
      title="Redeem Rewards"
      right={
        <div className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-surface px-3.5 py-2 text-sm font-semibold shadow-card">
          <Coin className="h-5 w-5" />
          {points.toLocaleString()} pts
        </div>
      }
    >
      {/* Balance banner */}
      <div className="mb-5 flex items-center gap-3 rounded-2xl border border-brand-100 bg-gradient-to-r from-brand-50 to-surface p-5 shadow-card">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-surface shadow-sm">
          <Coin className="h-7 w-7" />
        </div>
        <div>
          <p className="text-xs font-medium text-gray-500">Available Balance:</p>
          <p className="text-lg font-bold text-ink">
            {points.toLocaleString()} pts
          </p>
        </div>
      </div>

      {/* Category chips */}
      <div className="mb-5 flex gap-2 overflow-x-auto no-scrollbar">
        {CATS.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition ${
              cat === c
                ? "bg-brand-600 text-bg shadow-sm"
                : "border border-gray-200 bg-surface text-gray-600 hover:border-brand-300 hover:text-brand-700"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((r) => {
          const affordable = points >= r.cost;
          return (
            <div
              key={r.id}
              className="flex flex-col rounded-2xl border border-gray-100 bg-surface p-5 shadow-card transition hover:shadow-soft"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="w-36">
                  <RewardIcon icon={r.icon} />
                </div>
              </div>

              <div className="mt-3 flex-1">
                <h3 className="text-base font-semibold text-ink">{r.title}</h3>
                <p className="mt-1 text-sm text-gray-500">
                  {r.priceLabel} • {r.cost.toLocaleString()} pts
                </p>
              </div>

              <div className="mt-4">
                <button
                  onClick={() => handleRedeem(r)}
                  className={`w-full rounded-xl px-4 py-2.5 text-sm font-semibold transition sm:w-auto ${
                    affordable
                      ? "bg-brand-600 text-bg hover:bg-brand-700"
                      : "bg-gray-100 text-gray-400 hover:bg-gray-100"
                  }`}
                >
                  Redeem
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-xl px-4 py-3 text-sm font-medium shadow-lg animate-fadeUp ${
            toast.type === "ok"
              ? "bg-emerald-600 text-white"
              : "bg-red-600 text-white"
          }`}
        >
          {toast.msg}
        </div>
      )}
    </AppShell>
  );
}
