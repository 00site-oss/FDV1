"use client";

import React from "react";
import Link from "next/link";
import { LegalLinks } from "./Legal";
import PayoutBadge from "./PayoutBadge";
import { useAuth } from "./providers/AuthProvider";
import { useStats } from "./useStats";

/**
 * The box at the end of every page: logo, the cash-out options the admin has switched on (each opens Cash out with that
 * option picked, guests go to sign up) and the legal links. `payouts` is off on the homepage, which has its own list.
 */
export default function Footer({ payouts = true }: { payouts?: boolean }) {
  const { user } = useAuth();
  const all = useStats()?.payoutMethods ?? [];
  const methods = payouts ? all : [];
  return (
    <footer className="flex flex-col gap-x-8 gap-y-3 rounded-t-[6px] border-x-2 border-t-2 border-seam bg-panel-dark px-4 py-4 text-[13px] text-gray-600 md:flex-row md:items-center md:justify-between md:px-5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/mark.svg" alt="FlyDollar" className="h-7 w-auto shrink-0 self-start md:self-center" />
      {methods.length > 0 && (
        <section aria-label="Cash-out options" className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-2">
          <span className="max-md:w-full">Cash out with</span>
          {methods.map((m) => (
            <Link key={m.id} href={user ? `/wallet?option=${m.id}` : "/signup"} title={`${m.name}, from ${m.from.toLocaleString()} points`} className="opacity-85 transition-opacity hover:opacity-100">
              <PayoutBadge name={m.name} logo={m.logo} className="!h-[30px] !w-auto !border-0 !bg-transparent !px-0 [&_.font-bold]:!text-[14px] [&_img]:!max-h-[26px]" />
            </Link>
          ))}
        </section>
      )}
      <div className="flex shrink-0 flex-wrap items-center gap-x-5 md:ml-auto">
        <LegalLinks className="py-1 hover:text-ink hover:underline" />
        <span>&copy; {new Date().getFullYear()} FlyDollar</span>
      </div>
    </footer>
  );
}
