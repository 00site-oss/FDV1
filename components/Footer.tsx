"use client";

import React from "react";
import Link from "next/link";
import { openSupport } from "./chat/dock";
import CfnTag from "./CfnTag";
import { LegalLinks } from "./Legal";
import PayoutBadge from "./PayoutBadge";
import { useAuth } from "./providers/AuthProvider";
import { useStats } from "./useStats";

/** Small chips with the cash-out options the admin has switched on. Each opens Payouts with it picked; guests go to sign up. */
export function PayoutChips() {
  const { user } = useAuth();
  const methods = useStats()?.payoutMethods ?? [];
  return (
    <div className="flex flex-wrap gap-2">
      {methods.map((m) => (
        <Link
          key={m.id}
          href={user ? `/wallet.cgi?option=${m.id}` : "/signup.cgi"}
          title={`${m.name}, from ${m.from.toLocaleString()} points`}
          className="flex h-9 max-w-full items-center overflow-hidden rounded-[6px] border border-line bg-white px-2 transition-colors hover:border-gold"
        >
          <PayoutBadge name={m.name} logo={m.logo} className="!h-auto !w-auto max-w-[130px] !gap-1.5 !border-0 !bg-transparent !px-0 [&_.font-bold]:!text-[13px] [&_img]:!max-h-[20px] [&_[aria-hidden]]:!h-[18px] [&_[aria-hidden]]:!w-[18px]" />
        </Link>
      ))}
    </div>
  );
}

/** The end of every page: cash-out options (the homepage has its own list), links and the certificate tag. */
export default function Footer({ payouts = true }: { payouts?: boolean }) {
  const { user } = useAuth();
  const any = !!useStats()?.payoutMethods.length;
  const a = "hover:text-ink hover:underline";
  return (
    <footer className="fd-panel px-4 py-3 text-[13px] text-gray-700">
      {payouts && any && (
        <section aria-label="Cash-out options" className="mb-3 flex flex-wrap items-center gap-3 border-b border-line pb-3">
          <h2 className="!font-sans !font-normal">Cash out with</h2>
          <PayoutChips />
        </section>
      )}
      <div className="flex flex-col items-center gap-3 py-1">
        <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <Link href={user ? "/home.cgi" : "/index.cgi"} className={a}>Home</Link>
          {!user && <Link href="/index.cgi#faq" className={a}>FAQ</Link>}
          <LegalLinks className={a} />
          <Link href="/authenticity.cgi" className={a}>Authenticity</Link>
          {user ? <button type="button" onClick={openSupport} className={a}>Support</button> : <Link href="/login.cgi" className={a}>Support</Link>}
          <span>&copy; {new Date().getFullYear()} BNDBUX. All rights reserved.</span>
        </nav>
        <CfnTag />
      </div>
    </footer>
  );
}
