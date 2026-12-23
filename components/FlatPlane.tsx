import React from "react";

/** The FlyDollar paper plane: a flat icon in a red circle with a long shadow. */
export default function FlatPlane({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label="Paper plane" className={className}>
      <defs><clipPath id="fd-disc"><circle cx="200" cy="200" r="196" /></clipPath></defs>
      <circle cx="200" cy="200" r="196" fill="#D9172F" />
      <path clipPath="url(#fd-disc)" d="M318 98 718 498 478 585 78 185Z" fill="#A90F24" />
      <path d="M318 98 168 232 180 296Z" fill="#17686D" />
      <path d="M318 98 180 296 206 254Z" fill="#6FBF9C" />
      <path d="M318 98 78 185 168 232Z" fill="#E4F8EC" />
      <path d="M318 98 196 246 266 300Z" fill="#BFE8D0" />
    </svg>
  );
}
