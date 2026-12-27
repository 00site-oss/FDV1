"use client";

import React from "react";
import { SITE_URL } from "@/lib/site";
import GlossIcon from "./GlossIcon";
import { useStats } from "./useStats";

/**
 * Tag with the certificate number, on every page once the admin has entered it. The link always goes to the real site:
 * on a copied page it leads away from the copy, and the Authenticity page then names the site it was pressed on.
 */
export default function CfnTag() {
  const cert = useStats()?.certificate;
  if (!cert) return null;
  return (
    <a href={`${SITE_URL}/authenticity.cgi?tag=1`} title="Check that this is the real FlyDollar" className="gl-key inline-flex items-center gap-2 py-1 pl-1.5 pr-2.5 text-left">
      <GlossIcon name="admin" className="h-[24px] w-[24px]" />
      <span>
        <span className="block text-[10px] uppercase leading-[12px] tracking-[.06em] text-gold">Authentic site</span>
        <span className="block text-[13px] leading-[15px]">CFN# {cert.cfn}</span>
      </span>
    </a>
  );
}
