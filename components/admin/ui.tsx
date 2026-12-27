"use client";

import React from "react";

/** Runs an admin action, shows its result, reloads the lists. Resolves to false when it failed. */
export type Act = (fn: () => Promise<string | void>) => Promise<boolean>;
export type SectionProps = { act: Act; tick: number };

export const HAIR = "border-line"; // hairlines
export const input = "fd-field w-full px-3 py-2 text-[16px] outline-none md:text-[14px]";
export const btn = "fd-btn px-4 py-2 text-[14px] disabled:opacity-50";
export const btn2 = "fd-btn2 px-3 py-1.5 text-[14px]";
export const danger = "fd-btn2 px-3 py-1.5 text-[14px] !text-bad";
export const label = "block text-[13px] text-gray-700";
export const box = "fd-card overflow-hidden";
export const list = `${box} divide-y divide-line`;

export const usd = (cents: number) => `$${(cents / 100).toFixed(2)}`;
export const num = (n: number) => Math.floor(n).toLocaleString();
export const when = (at: string) => new Date(at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** Heading of a section, one line about it, and its main button. */
export function Head({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <>
      <h1 className="mb-1 text-[26px] leading-tight">{title}</h1>
      {(children || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          {children && <p className="max-w-[72ch] text-gray-600">{children}</p>}
          {action}
        </div>
      )}
    </>
  );
}

export const Loading = () => <p className="text-gray-500">Loading…</p>;
export const Empty = ({ children }: { children: React.ReactNode }) => <p className="fd-card px-5 py-6 text-gray-700">{children}</p>;

/** On/off switch. */
export function Switch({ on, onChange, name }: { on: boolean; onChange: (v: boolean) => void; name: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={name} onClick={() => onChange(!on)} className="flex h-8 shrink-0 items-center">
      <span className={`flex h-[26px] w-[46px] items-center rounded-full p-[3px] ${on ? "justify-end bg-[#1FA463]" : "bg-gray-400"}`}>
        <span className="h-5 w-5 rounded-full bg-white" />
      </span>
    </button>
  );
}

const TONES = { good: "bg-[#1FA463]", bad: "bg-red", wait: "bg-[#F0A32A]", off: "bg-gray-400" };
/** Small dot and a word. */
export function Status({ tone, children }: { tone: keyof typeof TONES; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] text-gray-800">
      <span className={`h-2 w-2 rounded-full ${TONES[tone]}`} />
      {children}
    </span>
  );
}

/** Choice between a few views of a list. */
export function Tabs<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-[10px] bg-gray-200 p-1">
      {options.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={`rounded-lg px-3 py-1 text-[14px] font-semibold ${value === v ? "bg-white text-ink shadow-[0_1px_2px_rgba(20,33,61,.2)]" : "text-gray-600 hover:text-ink"}`}>
          {l}
        </button>
      ))}
    </div>
  );
}

/** Settings block: name on the left, fields on the right. */
export function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className={`border-t ${HAIR} pt-4 lg:grid lg:grid-cols-[130px_minmax(0,1fr)] lg:gap-5`}>
      <legend className="float-left mb-3 w-full font-semibold lg:w-auto">{title}</legend>
      <div className="clear-both grid gap-3 sm:grid-cols-2 lg:clear-none">{children}</div>
    </fieldset>
  );
}

export function Figure({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[12px] text-gray-500">{k}</dt>
      <dd className="tabular-nums text-ink">{children}</dd>
    </div>
  );
}

export const TableBox = ({ children }: { children: React.ReactNode }) => (
  <div className="fd-card overflow-x-auto">
    <table className="w-full text-left tabular-nums [&_td]:px-4 [&_td]:py-2.5 [&_tbody_tr]:border-t [&_tbody_tr]:border-line [&_th]:whitespace-nowrap [&_th]:px-4 [&_th]:py-2.5 [&_th]:text-[12px] [&_th]:font-medium [&_th]:text-gray-700 [&_thead]:bg-soft">
      {children}
    </table>
  </div>
);
