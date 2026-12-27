"use client";

import React, { useEffect, useState } from "react";
import { SITE_HOST, SITE_URL, mayRunOn } from "@/lib/site";

/** Covers the whole page when these pages run on someone else's address, so nobody logs in on a copy. */
export default function FakeGuard() {
  const [host, setHost] = useState("");
  useEffect(() => { if (!mayRunOn(location.hostname)) setHost(location.hostname); }, []);
  if (!host) return null;
  return (
    <div role="alertdialog" aria-modal="true" aria-label="This is not FlyDollar" className="fixed inset-0 z-[100] flex items-center justify-center bg-[#3A0710] p-4 text-center text-ink">
      <div className="max-w-[460px]">
        <p className="font-head text-[28px] leading-tight">This is not FlyDollar</p>
        <p className="mt-3 break-words">You are on <b>{host}</b>, a copy of our site. Don&apos;t log in or type your password here.</p>
        <a href={SITE_URL} className="fd-btn mt-5 inline-block px-6 py-2.5 text-[15px]">Go to the real site: {SITE_HOST}</a>
      </div>
    </div>
  );
}
