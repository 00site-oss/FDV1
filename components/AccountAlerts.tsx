"use client";

import React from "react";
import { COMPLETION_MIN, COMPLETION_WARN } from "@/lib/rank";
import { openSupport } from "./chat/dock";
import { useAuth } from "./providers/AuthProvider";

/** Notices above the page: a suspended account, or a Completion rate that is getting too low. */
export default function AccountAlerts() {
  const { user, banned, flag, completion } = useAuth();
  const member = user?.role === "user";
  return (
    <>
      {banned && (
        <div role="alert" className="bg-[#FFD9DD] px-4 py-3 text-[#5A0A16] md:px-5">
          <b>Your account is suspended.</b>{" "}
          {flag === "vpn" ? "We noticed a VPN or proxy when you logged in. " : flag === "household" ? "Another account already uses your home internet connection. " : ""}
          You can&apos;t earn, chat or cash out. If this is a mistake,{" "}
          <button type="button" onClick={openSupport} className="font-semibold underline">write to Support</button>.
        </div>
      )}

      {member && !banned && completion <= COMPLETION_WARN && (
        <div role="alert" className={`px-4 py-2.5 text-[14px] text-ink md:px-5 ${completion < COMPLETION_MIN ? "bg-[#FFD9DD]" : "bg-[#FFF1CC]"}`}>
          <b className={completion < COMPLETION_MIN ? "text-red-300" : "text-amber-300"}>Your Completion rate is {completion}%.</b>{" "}
          {completion < COMPLETION_MIN ? `It is below ${COMPLETION_MIN}%, so your account can be deactivated.` : `Below ${COMPLETION_MIN}% your account can be deactivated.`}{" "}
          Stay in the offerwall until you&apos;re credited to raise it.
        </div>
      )}
    </>
  );
}
