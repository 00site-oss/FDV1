"use client";

import React from "react";
import Link from "next/link";
import CfnTag from "./CfnTag";
import { LegalLinks } from "./Legal";
import PayoutBadge from "./PayoutBadge";
import { useAuth } from "./providers/AuthProvider";
import { useStats } from "./useStats";

/**
 * The end of every page: the cash-out options the admin has switched on (each opens Cash out with that option picked, guests go
 * to sign up), then logo and legal links. `payouts` is off on the homepage, which has its own list. `wrap` = the page's width.
 */
export default function Footer({ wrap, payouts = true }: { wrap: string; payouts?: boolean }) {
  const { user } = useAuth();
  const all = useStats()?.payoutMethods ?? [];
  const methods = payouts ? all : [];
  return (
    <footer className="bg-navy py-6 text-[14px] text-navy-text">
      <div className={wrap}>
        {methods.length > 0 && (
          <section aria-label="Cash-out options" className="mb-6 flex flex-wrap items-center gap-2 border-b border-navy-3 pb-6">
            <h2 className="mr-3 text-[15px] tracking-normal text-white max-sm:w-full">Cash out with</h2>
            {methods.map((m) => (
              <Link
                key={m.id} href={user ? `/wallet.cgi?option=${m.id}` : "/signup.cgi"} title={`${m.name}, from ${m.from.toLocaleString()} points`}
                className="rounded-lg bg-white px-3 transition-colors hover:bg-gray-200"
              >
                <PayoutBadge name={m.name} logo={m.logo} className="h-10" />
              </Link>
            ))}
          </section>
        )}
        <div className="flex flex-col items-center gap-x-6 gap-y-3 lg:flex-row">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="FlyDollar" className="h-[22px] w-auto lg:mr-auto" />
          <CfnTag />
          <nav aria-label="Legal" className="flex flex-wrap items-center justify-center gap-x-5">
            <Link href="/authenticity.cgi" className="py-1 hover:text-white hover:underline">Authenticity</Link>
            <LegalLinks className="py-1 hover:text-white hover:underline" />
          </nav>
          <span>&copy; {new Date().getFullYear()} FlyDollar</span>
        </div>
      </div>
    </footer>
  );
}
