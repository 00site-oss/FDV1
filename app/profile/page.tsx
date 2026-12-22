"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/client";

type Profile = {
  user: { name: string | null; email: string };
  balance: number;
  earned: number;
  chatUnlock: number;
  minCashout: number;
  conversions: { id: number; wall: string; kind: string; points: number; offer_name: string | null; reversed: boolean; created_at: string }[];
};

export default function ProfilePage() {
  const [p, setP] = useState<Profile | null>(null);
  useEffect(() => { api<Profile>("/api/profile").then(setP).catch(() => {}); }, []);

  return (
    <AppShell title="Profile">
      {!p ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : (
        <>
          <section className="mb-5 rounded-md border border-[#d3deec] bg-white p-5 shadow-sm">
            <p className="text-lg font-bold text-[#141c26]">{p.user.name || p.user.email}</p>
            {p.user.name && <p className="text-sm text-gray-500">{p.user.email}</p>}
            <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Stat k="Balance" v={`${Math.floor(p.balance).toLocaleString()} pts`} />
              <Stat k="Lifetime earned" v={`${Math.floor(p.earned).toLocaleString()} pts`} />
              <Stat k="Cash out" v={p.balance >= p.minCashout ? "Available" : `${Math.ceil(p.minCashout - p.balance).toLocaleString()} pts to go`} />
              <Stat k="Chat" v={p.earned >= p.chatUnlock ? "Unlocked" : `${Math.ceil(p.chatUnlock - p.earned).toLocaleString()} pts to go`} />
            </dl>
          </section>

          <section className="rounded-md border border-[#d3deec] bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-[#141c26]">Completed surveys and offers</h2>
            {p.conversions.length === 0 ? (
              <p className="mt-2 text-sm text-gray-600">None yet. <Link href="/home" className="text-brand-600 hover:underline">Start earning →</Link></p>
            ) : (
              <ul className="mt-3 divide-y divide-gray-100 text-sm">
                {p.conversions.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="min-w-0">
                      <span className="block truncate text-ink">
                        {c.wall}{c.offer_name ? ` · ${c.offer_name}` : ""}
                        {c.kind === "credit" && c.reversed && <span className="ml-2 text-xs text-red-600">(reversed)</span>}
                      </span>
                      <span className="text-xs text-gray-500">{new Date(c.created_at).toLocaleString()}</span>
                    </span>
                    <span className={`shrink-0 font-semibold ${c.points >= 0 ? "text-emerald-700" : "text-red-600"}`}>
                      {c.points >= 0 ? "+" : ""}{c.points.toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </AppShell>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-gray-500">{k}</dt>
      <dd className="font-bold text-[#1d3d6b]">{v}</dd>
    </div>
  );
}
