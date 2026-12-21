import React from "react";

const HEIGHTS = { sm: 28, md: 40, header: 46, lg: 64 } as const;

export default function Logo({
  size = "md",
  className = "",
}: {
  size?: keyof typeof HEIGHTS;
  className?: string;
}) {
  const h = HEIGHTS[size];
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo-light.png"
      alt="FlyDollar"
      height={h}
      style={{ height: h, width: "auto" }}
      className={`select-none ${className}`}
      draggable={false}
    />
  );
}
