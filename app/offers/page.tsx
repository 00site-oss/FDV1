"use client";

import React, { useMemo, useState } from "react";
import AppShell from "@/components/AppShell";
import PointsBadge from "@/components/PointsBadge";
import { OFFERS, type Offer } from "@/lib/data";
import { useRewards } from "@/components/providers/RewardsProvider";
import {
  BankIllustration,
  PiggyIllustration,
  PhoneIllustration,
  ReferIllustration,
} from "@/components/Icons";

const CATS = ["All", "Banking", "Shopping", "Apps"] as const;
type Cat = (typeof CATS)[number];

function OfferIcon({ icon }: { icon: Offer["icon"] }) {
  switch (icon) {
    case "bank":
      return <BankIllustration className="h-20 w-full" />;
    case "piggy":
      return <PiggyIllustration className="h-20 w-full" />;
    case "phone":
      return <PhoneIllustration className="h-20 w-full" />;
    case "refer":
      return <ReferIllustration className="h-20 w-full" />;
  }
}

export default function OffersPage() {
  const { points, completeOffer, completedOffers } = useRewards();
  const [cat, setCat] = useState<Cat>("All");

  const filtered = useMemo(
    () => (cat === "All" ? OFFERS : OFFERS.filter((o) => o.category === cat)),
    [cat]
  );

  return (
    <AppShell
      title="Partner Offers"
      subtitle="Earn points by completing partner offers"
      right={<PointsBadge points={points} />}
    >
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

      {/* Mobile points badge (shown under filters on small screens) */}
      <div className="mb-4 sm:hidden">
        <PointsBadge points={points} />
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {filtered.map((offer) => {
          const done = completedOffers.includes(offer.id);
          return (
            <div
              key={offer.id}
              className="flex flex-col rounded-2xl border border-gray-100 bg-surface p-5 shadow-card transition hover:shadow-soft"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="w-32 shrink-0 sm:w-36">
                  <OfferIcon icon={offer.icon} />
                </div>
                <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
                  +{offer.points} pts
                </span>
              </div>

              <div className="mt-3 flex-1">
                <h3 className="text-base font-semibold text-ink">{offer.title}</h3>
                <p className="mt-1 text-sm text-gray-500">{offer.desc}</p>
              </div>

              <div className="mt-4">
                <button
                  disabled={done}
                  onClick={() => completeOffer(offer.id, offer.points)}
                  className={`w-full rounded-xl px-4 py-2.5 text-sm font-semibold transition sm:w-auto ${
                    done
                      ? "cursor-default bg-emerald-500/15 text-emerald-300"
                      : "bg-brand-600 text-bg hover:bg-brand-700"
                  }`}
                >
                  {done ? "Completed ✓" : "Start Offer"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
