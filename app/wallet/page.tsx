"use client";

import React from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import PointsBadge from "@/components/PointsBadge";
import { useRewards } from "@/components/providers/RewardsProvider";
import { Coin, CheckSquare } from "@/components/Icons";

export default function WalletPage() {
  const { points, completedOffers, completedSurveys, userEmail, role } =
    useRewards();

  return (
    <AppShell
      title="Wallet"
      subtitle="Your points, history & redemptions"
      right={<PointsBadge points={points} />}
    >
      {/* Balance card */}
      <div className="mb-5 overflow-hidden rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-600 to-brand-700 p-6 text-white shadow-soft">
        <p className="text-sm text-brand-100">Total Balance</p>
        <div className="mt-2 flex items-end gap-2">
          <Coin className="h-9 w-9" />
          <span className="text-4xl font-bold leading-none">
            {points.toLocaleString()}
          </span>
          <span className="mb-1 text-sm font-medium text-brand-100">pts</span>
        </div>
        <p className="mt-3 text-xs text-brand-100">
          Signed in as {userEmail ?? "guest"} • {role === "admin" ? "Admin" : "User"}
        </p>
        <Link
          href="/rewards"
          className="mt-5 inline-flex rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-brand-700 transition hover:bg-brand-50"
        >
          Redeem Rewards →
        </Link>
      </div>

      {/* Summary cards */}
      <div className="mb-5 grid grid-cols-2 gap-4">
        <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-card">
          <p className="text-xs text-gray-500">Offers completed</p>
          <p className="mt-1 text-2xl font-bold text-ink">
            {completedOffers.length}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-card">
          <p className="text-xs text-gray-500">Surveys completed</p>
          <p className="mt-1 text-2xl font-bold text-ink">
            {completedSurveys.length}
          </p>
        </div>
      </div>

      {/* Quick links */}
      <div className="space-y-3">
        <Link
          href="/offers"
          className="flex items-center justify-between rounded-2xl border border-gray-100 bg-white p-4 shadow-card transition hover:shadow-soft"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50">
              <CheckSquare className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">Partner Offers</p>
              <p className="text-xs text-gray-500">Earn points with partners</p>
            </div>
          </div>
          <span className="text-brand-600">→</span>
        </Link>

        <Link
          href="/surveys"
          className="flex items-center justify-between rounded-2xl border border-gray-100 bg-white p-4 shadow-card transition hover:shadow-soft"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50">
              <CheckSquare className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">Surveys & Polls</p>
              <p className="text-xs text-gray-500">Share your opinion</p>
            </div>
          </div>
          <span className="text-brand-600">→</span>
        </Link>
      </div>
    </AppShell>
  );
}
