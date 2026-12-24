import React from "react";

const day = (at: string) => new Date(at).toLocaleDateString(undefined, { month: "short", day: "numeric" });

/** Where a cash-out is: requested, being checked, then paid or rejected. */
export default function CashoutSteps({ status, created, handled }: { status: string; created: string; handled: string | null }) {
  const pending = status === "pending";
  const bad = status === "rejected";
  const steps = [
    { label: "Requested", note: day(created), state: "done" },
    { label: pending ? "Being checked" : "Checked", note: "", state: pending ? "now" : "done" },
    { label: bad ? "Rejected" : "Paid", note: handled && !pending ? day(handled) : "", state: pending ? "next" : bad ? "bad" : "done" },
  ];
  const DOT: Record<string, string> = { done: "bg-emerald-400 text-mint-ink", now: "bg-[#FFC76B] text-mint-ink", next: "border-2 border-gray-300", bad: "bg-[#FF6B7A] text-[#2A0509]" };
  return (
    <ol className="flex" aria-label="Progress of this cash-out">
      {steps.map((s, i) => (
        <li key={s.label} aria-current={s.state === "now" ? "step" : undefined} className="relative flex-1 text-center">
          {i > 0 && <span aria-hidden className={`absolute right-1/2 top-[9px] h-0.5 w-full ${s.state === "next" ? "bg-gray-300" : "bg-emerald-400"}`} />}
          <span aria-hidden className={`relative z-[1] mx-auto flex h-5 w-5 items-center justify-center rounded-full ${s.state === "next" ? "bg-pop" : ""} ${DOT[s.state]}`}>
            {s.state !== "next" && (
              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                <path d={s.state === "done" ? "M5 12.5l4.5 4.5L19 7.5" : s.state === "bad" ? "M6 6l12 12M18 6L6 18" : "M12 6v6l4 3"} />
              </svg>
            )}
          </span>
          <span className="mt-1.5 block text-[13px] font-semibold leading-tight">{s.label}</span>
          <span className="block text-[12px] text-gray-500">{s.note}</span>
        </li>
      ))}
    </ol>
  );
}
