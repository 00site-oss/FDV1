import React from "react";
import Link from "next/link";

/** Progress towards something points unlock (cashing out, chat). */
export default function Goal({
  label, have, need, done, todo, href, note,
}: { label: string; have: number; need: number; done: string; todo: (left: string) => string; href: string; note?: string }) {
  const ok = have >= need;
  const pct = Math.max(0, Math.min(100, (have / need) * 100));
  return (
    <Link href={href} className="group block border-t-[3px] border-line pt-5">
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-[24px] font-bold tracking-[-0.02em] transition-colors group-hover:text-mint">{label}</span>
        <span className="text-[17px] font-medium text-gray-700">
          {Math.floor(Math.max(0, Math.min(have, need))).toLocaleString()} / {need.toLocaleString()}
        </span>
      </div>
      <div className="mt-3 h-3 bg-surface">
        <div className={`h-full ${ok ? "bg-emerald-400" : "bg-brand-500"}`} style={{ width: `${pct}%` }} />
      </div>
      <p className={`mt-3 text-[17px] ${ok ? "font-semibold text-emerald-400" : "text-gray-700"}`}>
        {ok ? done : todo(Math.ceil(need - have).toLocaleString())}
      </p>
      {note && !ok && <p className="mt-1 text-[16px] text-gray-500">{note}</p>}
    </Link>
  );
}
