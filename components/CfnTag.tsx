"use client";

import React from "react";
import { SITE_URL } from "@/lib/site";
import NavIcon from "./NavIcon";
import { useStats } from "./useStats";

/**
 * Tag with the certificate number, on every page once the admin has entered it. The link always goes to the real site:
 * on a copied page it leads away from the copy, and the Authenticity page then names the site it was pressed on.
 */
export default function CfnTag() {
  const cert = useStats()?.certificate;
  if (!cert) return null;
  return (
    <a href={`${SITE_URL}/authenticity.cgi?tag=1`} title="Check that this is the real FlyDollar" className="inline-flex items-center gap-2 rounded-[8px] border border-line bg-[#070B18]/90 py-1.5 pl-2 pr-3 transition-colors hover:border-field hover:bg-panel-on text-left">
      <NavIcon name="admin" className="h-[22px] w-[22px] text-gold" />
      <span>
        <span className="block text-[11px] leading-[13px] text-gray-600">Authentic site</span>
        <span className="block whitespace-nowrap text-[13px] font-semibold leading-[16px] text-ink">CFN# {cert.cfn}</span>
      </span>
    </a>
  );
}
