"use client";

import React from "react";
import Link from "next/link";
import CfnTag from "./CfnTag";
import { LegalLinks } from "./Legal";
import PayoutBadge from "./PayoutBadge";
import { useAuth } from "./providers/AuthProvider";
import { useStats } from "./useStats";

/**
 * The end of every page: a row of equal tiles with the cash-out options the admin has switched on (each opens Cash out with
 * that option picked, guests go to sign up), then logo and legal links. `payouts` is off on the homepage, which has its own list.
 */
export default function Footer({ payouts = true }: { payouts?: boolean }) {
  const { user } = useAuth();
  const all = useStats()?.payoutMethods ?? [];
  const methods = payouts ? all : [];
  // tiles in a row on phones, picked so the last row is full where possible
  const cols = methods.length % 3 !== 0 && methods.length % 2 === 0 ? "grid-cols-2" : "grid-cols-3";
  return (
    <footer className="text-[13px] text-gray-600">
      {methods.length > 0 && (
        <section aria-label="Cash-out options" className="border-b border-line px-4 py-4 md:flex md:items-center md:gap-5 md:px-6">
          <h2 className="shrink-0 font-sans text-[13px] font-normal text-gray-600 max-md:mb-2.5 max-md:text-center">Cash out with</h2>
          <div className={`grid gap-2 md:flex md:flex-wrap ${cols}`}>
            {methods.map((m) => (
              <Link
                key={m.id}
                href={user ? `/wallet.cgi?option=${m.id}` : "/signup.cgi"}
                title={`${m.name}, from ${m.from.toLocaleString()} points`}
                className="flex h-11 min-w-0 items-center justify-center overflow-hidden rounded-[8px] border border-line bg-[#070B18]/90 px-2 transition-colors hover:border-field hover:bg-panel-on md:w-[124px]"
              >
                <PayoutBadge name={m.name} logo={m.logo} className="!h-auto !w-auto max-w-full !gap-1.5 !border-0 !bg-transparent !px-0 [&_.font-bold]:!text-[13px] [&_img]:!max-h-[22px] [&_img]:max-w-full [&_[aria-hidden]]:!h-[22px] [&_[aria-hidden]]:!w-[22px]" />
              </Link>
            ))}
          </div>
        </section>
      )}
      <div className="flex flex-col items-center gap-x-6 gap-y-2.5 px-4 py-4 md:flex-row md:flex-wrap md:px-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="FlyDollar" className="h-[22px] w-auto md:mr-auto" />
        <CfnTag />
        <div className="flex flex-col items-center gap-y-2 md:max-lg:basis-full md:max-lg:flex-row md:max-lg:justify-between lg:items-end lg:gap-y-0">
          <nav aria-label="Legal" className="flex flex-wrap items-center justify-center gap-x-5">
            <Link href="/authenticity.cgi" className="py-1 hover:text-ink hover:underline">Authenticity</Link>
            <LegalLinks className="py-1 hover:text-ink hover:underline" />
          </nav>
          <span className="text-gray-500">&copy; {new Date().getFullYear()} FlyDollar</span>
        </div>
      </div>
    </footer>
  );
}
