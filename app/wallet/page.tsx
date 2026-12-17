"use client";

import React from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import PointsBadge from "@/components/PointsBadge";
import { useRewards } from "@/components/providers/RewardsProvider";
import { Coin, EarnIcon, SurveyClipboard } from "@/components/Icons";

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
      <section className="relative mb-4 overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-b from-[#3a1624] to-surface p-6 shadow-soft sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-gold/15 blur-3xl"
        />
        <div className="relative">
          <p className="whitespace-nowrap text-xs font-medium uppercase tracking-[0.14em] text-gray-500">
            Total balance
          </p>

          <div className="mt-4 flex items-center gap-3">
            <Coin className="h-11 w-11 shrink-0" />
            <span className="bg-gradient-to-b from-[#f3dc9c] to-[#c9a24a] bg-clip-text text-5xl font-bold leading-none tracking-tight text-transparent sm:text-6xl">
              {points.toLocaleString()}
            </span>
            <span className="self-end pb-1 text-sm font-medium text-gray-500">pts</span>
          </div>

          <p className="mt-4 truncate text-xs text-gray-500">
            {userEmail ?? "guest"} · {role === "admin" ? "Admin" : "User"}
          </p>

          <Link
            href="/rewards"
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gold px-5 py-3.5 text-[15px] font-semibold text-bg shadow-[0_8px_24px_rgba(212,175,97,.22)] transition hover:bg-brand-700 sm:inline-flex sm:w-auto"
          >
            Redeem rewards <span aria-hidden>→</span>
          </Link>
        </div>
      </section>

      {/* Stats */}
      <section className="mb-6 grid grid-cols-2 divide-x divide-white/10 rounded-2xl border border-gray-100 bg-surface py-4 shadow-card">
        <div className="px-5">
          <p className="text-xs text-gray-500">Offers completed</p>
          <p className="mt-1 text-2xl font-bold text-ink">{completedOffers.length}</p>
        </div>
        <div className="px-5">
          <p className="text-xs text-gray-500">Surveys completed</p>
          <p className="mt-1 text-2xl font-bold text-ink">{completedSurveys.length}</p>
        </div>
      </section>

      {/* Ways to earn */}
      <h2 className="mb-3 text-xs font-medium uppercase tracking-[0.14em] text-gray-500">
        Earn more
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          { href: "/offers", title: "Partner Offers", desc: "Earn points with partners", icon: <EarnIcon className="h-5 w-5 text-gold" /> },
          { href: "/surveys", title: "Surveys & Polls", desc: "Share your opinion", icon: <SurveyClipboard className="h-5 w-5" /> },
        ].map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="group flex items-center gap-4 rounded-2xl border border-gray-100 bg-surface p-4 shadow-card transition hover:border-gold/40"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold/10 ring-1 ring-gold/25">
              {l.icon}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">{l.title}</p>
              <p className="text-xs text-gray-500">{l.desc}</p>
            </div>
            <span className="text-gold transition group-hover:translate-x-0.5">→</span>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
