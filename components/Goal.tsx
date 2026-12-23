import React from "react";
import Link from "next/link";

/** Progress towards something points unlock (cashing out, chat). */
export default function Goal({
  label, have, need, done, todo, href,
}: { label: string; have: number; need: number; done: string; todo: (left: string) => string; href: string }) {
  const ok = have >= need;
  const pct = Math.max(0, Math.min(100, (have / need) * 100));
  return (
    <Link href={href} className="block bg-panel-dark px-4 py-3 transition-colors hover:bg-panel-on">
      <span className="flex items-baseline justify-between gap-3">
        <span className="font-head text-[15px] font-bold">{label}</span>
        <span className="text-[13px] text-gray-700">{Math.floor(Math.max(0, Math.min(have, need))).toLocaleString()} / {need.toLocaleString()}</span>
      </span>
      <span className="mt-2 block h-2 bg-deep"><span className={`block h-full ${ok ? "bg-emerald-400" : "bg-brand-500"}`} style={{ width: `${pct}%` }} /></span>
      <span className={`mt-1.5 block text-[13px] ${ok ? "font-semibold text-emerald-400" : "text-gray-700"}`}>{ok ? done : todo(Math.ceil(need - have).toLocaleString())}</span>
    </Link>
  );
}
