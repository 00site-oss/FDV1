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
    <a href={`${SITE_URL}/authenticity.cgi?tag=1`} title="Check that this is the real FlyDollar" className="inline-flex max-w-full items-center gap-2.5 rounded-lg border border-navy-3 py-1.5 pl-2.5 pr-3.5 text-white transition-colors hover:bg-navy-2">
      <NavIcon name="admin" className="h-6 w-6 text-[#5BD6A0]" />
      <span className="min-w-0">
        <span className="block text-[12px] leading-4 text-navy-text">Authentic site</span>
        <span className="block break-all text-[13px] font-semibold leading-4">CFN# {cert.cfn}</span>
      </span>
    </a>
  );
}
