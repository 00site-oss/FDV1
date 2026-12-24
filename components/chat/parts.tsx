"use client";

import React from "react";

/** Colours for people: the same person always gets the same one. */
const PEOPLE = ["#8CC8FF", "#8FE0B8", "#D9B0FF", "#FFBE85", "#7FDCE0", "#FFADC8", "#DDD98A"];
export const personColor = (id: number) => PEOPLE[id % PEOPLE.length];

export function Avatar({ id, name, staff = false }: { id: number; name: string; staff?: boolean }) {
  return (
    <span aria-hidden className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-head text-[13px] font-bold ${staff ? "bg-brand-600 text-white" : "text-mint-ink"}`} style={staff ? undefined : { background: personColor(id) }}>
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}

/** Bubble shape: round, with the corner next to the sender tightened when more follow. */
export const bubble = (mine: boolean, last: boolean) =>
  `rounded-[16px] px-3 py-1.5 ${mine ? `bg-[#1B777C] ${last ? "rounded-br-[5px]" : ""}` : `bg-panel-on ${last ? "rounded-bl-[5px]" : ""}`}`;

export const clock = (at: string) => new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/** "Today", "Yesterday" or the date. */
export function dayLabel(at: string) {
  const d = new Date(at), now = new Date();
  const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000);
  return days === 0 ? "Today" : days === 1 ? "Yesterday" : d.toLocaleDateString(undefined, { month: "long", day: "numeric" });
}

export const DaySplit = ({ at }: { at: string }) => (
  <p className="my-2 self-center rounded-full bg-panel-dark px-3 py-0.5 text-[12px] text-gray-600">{dayLabel(at)}</p>
);

/** Round red send button. */
export const SendButton = ({ disabled }: { disabled: boolean }) => (
  <button disabled={disabled} aria-label="Send" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white transition-colors hover:bg-brand-700 disabled:bg-panel-on disabled:text-gray-500">
    <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
  </button>
);

export const composer = "flex min-w-0 flex-1 items-center rounded-[20px] border border-gray-300 bg-deep focus-within:border-mint";
export const composerInput = "h-[38px] min-w-0 flex-1 bg-transparent pl-4 text-[16px] text-ink outline-none md:text-[14px]";
