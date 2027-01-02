"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

export type PublicStats = {
  certificate: { cfn: string; issued: string | null } | null; // the admin's CFN#, null = none shown
  members: number;
  paidCents: number;
  offersDone: number;
  minCashout: number;
  waits: string; // how long members without a rank wait for points, "" = not at all
  welcomePoints: number; // for passing the sign-up quiz, 0 = none
  payoutMethods: { id: number; name: string; logo: string; credits: boolean; countries: string[]; from: number }[];
  partners: { slug: string; name: string; category: "offers" | "surveys"; description: string; logo: string; logo_dark: boolean | null }[];
  recent: { who: string; amountCents: number; method: string; at: string }[];
};

let cache: Promise<PublicStats> | null = null;

/** Real site numbers (members, cash paid out, offers completed), fetched once per page load. */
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
