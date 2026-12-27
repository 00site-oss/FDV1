"use client";

import React from "react";
import SupportThread from "./SupportThread";

/** A member's private conversation with the site team. */
export default function SupportPanel({ active, tabs, close }: { active: boolean; tabs: React.ReactNode; close: React.ReactNode }) {
  return (
    <>
      <div className="flex items-center gap-2 border-b gl-line gl-cell px-3">
        {tabs}
        <span className="text-[13px] text-gray-600">Private</span>
        {close}
      </div>
      <SupportThread
        path="/api/support" other="Admin" active={active}
        intro={<p className="mb-3 text-gray-700">Missing points or a cash-out question? Tell us what happened and we&apos;ll answer here. You can add a screenshot or PDF. Only you and our team can see this.</p>}
      />
    </>
  );
}
