"use client";

import React from "react";
import Link from "next/link";
import CfnTag from "./CfnTag";
import { LegalLinks } from "./Legal";
import PayoutBadge from "./PayoutBadge";
import { useAuth } from "./providers/AuthProvider";
import { useStats } from "./useStats";

/**
 * The end of every page: a row of joined tiles with the cash-out options the admin has switched on (each opens Cash out with
 * that option picked, guests go to sign up), then logo and legal links. `payouts` is off on the homepage, which has its own list.
 */
export default function Footer({ payouts = true }: { payouts?: boolean }) {
  const { user } = useAuth();
  const all = useStats()?.payoutMethods ?? [];
  const methods = payouts ? all : [];
  // tiles in a row on phones, picked so the last row is full where possible
  const cols = methods.length % 3 !== 0 && methods.length % 2 === 0 ? "grid-cols-2" : "grid-cols-3";
  return (
    <footer className="text-[13px] text-gray-800">
      {methods.length > 0 && (
        <section aria-label="Cash-out options" className="gl-line border-b-2 md:flex">
          <h2 className="flex shrink-0 items-center px-3 !text-[14px] max-md:py-1.5 md:border-r md:border-[#396591] md:px-4">Cash out with</h2>
          <div className={`gl-join min-w-0 flex-1 max-md:border-t max-md:border-[#396591] md:grid-cols-[repeat(auto-fit,minmax(120px,1fr))] ${cols}`}>
            {methods.map((m) => (
              <Link
                key={m.id}
                href={user ? `/wallet.cgi?option=${m.id}` : "/signup.cgi"}
                title={`${m.name}, from ${m.from.toLocaleString()} points`}
                className="flex h-11 min-w-0 items-center justify-center overflow-hidden gl-glass px-2"
              >
                <PayoutBadge name={m.name} logo={m.logo} className="!h-auto !w-auto max-w-full !gap-1.5 !border-0 !bg-transparent !px-0 [&_.font-bold]:!text-[13px] [&_img]:!max-h-[22px] [&_img]:max-w-full [&_[aria-hidden]]:!h-[22px] [&_[aria-hidden]]:!w-[22px]" />
              </Link>
            ))}
          </div>
        </section>
      )}
      <div className="flex flex-col items-center gap-x-6 gap-y-1.5 px-3 py-2.5 md:flex-row md:px-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="FlyDollar" className="h-[20px] w-auto md:mr-auto" />
        <CfnTag />
        <nav aria-label="Legal" className="flex flex-wrap items-center justify-center gap-x-5">
          <Link href="/authenticity.cgi" className="py-1 hover:text-ink hover:underline">Authenticity</Link>
          <LegalLinks className="py-1 hover:text-ink hover:underline" />
        </nav>
        <span>&copy; {new Date().getFullYear()} FlyDollar</span>
      </div>
    </footer>
  );
}
