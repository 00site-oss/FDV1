"use client";

import React from "react";
import Link from "next/link";
import { openSupport } from "./chat/dock";
import CfnTag from "./CfnTag";
import { useAuth } from "./providers/AuthProvider";

/** The end of every page: one small line of links. */
export default function Footer() {
  const { user } = useAuth();
  const a = "py-1 hover:text-ink hover:underline";
  return (
    <footer className="mx-auto flex max-w-full flex-wrap items-center justify-center gap-x-4 rounded-full bg-bg px-2 shadow-[0_0_14px_12px_var(--bg)] text-[12px] text-gray-500">
      <span>&copy; {new Date().getFullYear()} BNDBUX</span>
      <Link href="/terms.cgi" className={a}>Terms</Link>
      <Link href="/privacy.cgi" className={a}>Privacy</Link>
      <CfnTag className={a} />
      {user && <button type="button" onClick={openSupport} className={a}>Support</button>}
    </footer>
  );
}
