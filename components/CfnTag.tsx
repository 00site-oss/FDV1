"use client";

import React from "react";
import Link from "next/link";
import { SITE_URL } from "@/lib/site";
import { useStats } from "./useStats";

/**
 * The footer's Authenticity link. Once the admin has entered a certificate number it is the tag: the link always goes to the real
 * site, so on a copied page it leads away from the copy, and the Authenticity page then names the site it was pressed on.
 */
export default function CfnTag({ className }: { className: string }) {
  const cert = useStats()?.certificate;
  if (!cert) return <Link href="/authenticity.cgi" className={className}>Authenticity</Link>;
  return <a href={`${SITE_URL}/authenticity.cgi?tag=1`} title={`Check that this is the real BNDBUX. CFN# ${cert.cfn}`} className={className}>Authentic site</a>;
}
