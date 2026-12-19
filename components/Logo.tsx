import React from "react";

export default function Logo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const h = size === "sm" ? 36 : size === "lg" ? 88 : 52;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo.png"
      alt="FlyDollar"
      height={h}
      style={{ height: h, width: "auto" }}
      className="select-none"
      draggable={false}
    />
  );
}
