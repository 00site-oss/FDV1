"use client";

import React from "react";

/** Runs an admin action, shows its result, reloads the lists. Resolves to false when it failed. */
export type Act = (fn: () => Promise<string | void>) => Promise<boolean>;
export type SectionProps = { act: Act; tick: number };

export const HAIR = "border-line"; // hairlines
export const input = "w-full rounded-[4px] border border-field bg-deep px-3 py-2 text-[16px] md:text-[14px] text-ink outline-none focus:border-mint";
export const btn = "fd-btn !rounded-[4px] px-4 py-2 text-[13px] disabled:opacity-50";
export const btn2 = "rounded-[4px] border border-gray-300 px-3 py-1.5 text-[13px] font-medium text-gray-800 transition-colors hover:border-gray-500 hover:text-white disabled:opacity-50";
export const danger = "rounded-[4px] px-3 py-1.5 text-[13px] font-medium text-[#FF8A96] transition-colors hover:bg-red-500/15";
export const label = "block text-[13px] text-gray-700";
export const box = `rounded-[6px] border ${HAIR} bg-panel-dark`;
export const list = `${box} divide-y divide-line`;

export const usd = (cents: number) => `$${(cents / 100).toFixed(2)}`;
export const num = (n: number) => Math.floor(n).toLocaleString();
export const when = (at: string) => new Date(at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** Title of a section, one line about it, and its main button. */
export function Head({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="max-w-[62ch]">
        <h1 className="text-[20px] leading-tight">{title}</h1>
        {children && <p className="mt-1 text-gray-600">{children}</p>}
      </div>
      {action}
    </div>
  );
}

export const Loading = () => <p className="text-gray-500">Loading…</p>;
export const Empty = ({ children }: { children: React.ReactNode }) => <p className={`${box} px-4 py-6 text-gray-600`}>{children}</p>;

/** On/off switch. */
export function Switch({ on, onChange, name }: { on: boolean; onChange: (v: boolean) => void; name: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={name} onClick={() => onChange(!on)} className="flex h-8 shrink-0 items-center">
      <span className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${on ? "bg-[#2F8F6B]" : "bg-gray-300"}`}>
        <span className={`h-4 w-4 rounded-full bg-white transition-transform ${on ? "translate-x-4" : ""}`} />
      </span>
    </button>
  );
}

const TONES = { good: "bg-emerald-400", bad: "bg-[#FF6B7A]", wait: "bg-[#FFC76B]", off: "bg-gray-400" };
/** Small dot and a word. */
export function Status({ tone, children }: { tone: keyof typeof TONES; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] text-gray-800">
      <span className={`h-1.5 w-1.5 rounded-full ${TONES[tone]}`} />
      {children}
    </span>
  );
}

/** Choice between a few views of a list. */
export function Tabs<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className={`inline-flex rounded-[4px] border ${HAIR} bg-deep p-0.5`}>
      {options.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={`rounded-[3px] px-3 py-1 text-[13px] font-medium max-md:min-h-[34px] ${value === v ? "bg-panel-on text-ink" : "text-gray-600 hover:text-ink"}`}>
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
  <div className={`${box} overflow-x-auto`}>
    <table className="w-full text-left tabular-nums [&_td]:px-2.5 sm:[&_td]:px-4 [&_td]:py-2.5 [&_tbody_tr]:border-t [&_tbody_tr]:border-line [&_th]:whitespace-nowrap [&_th]:px-2.5 sm:[&_th]:px-4 [&_th]:py-2.5 [&_th]:text-[12px] [&_th]:font-medium [&_th]:text-gray-500">
      {children}
    </table>
  </div>
);
