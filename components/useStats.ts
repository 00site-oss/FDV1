"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

export type PublicStats = {
  members: number;
  cardsSent: number;
  paidCents: number;
  tasksDone: number;
  recent: { who: string; amountCents: number; at: string }[];
};

let cache: Promise<PublicStats> | null = null;

/** Real site numbers (members, gift cards paid, tasks done), fetched once per page load. */
export function useStats() {
  const [s, setS] = useState<PublicStats | null>(null);
  useEffect(() => {
    cache ??= api<PublicStats>("/api/public/stats");
    cache.then(setS).catch(() => { cache = null; });
  }, []);
  return s;
}

export const usd = (cents: number) =>
  `$${(cents / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
