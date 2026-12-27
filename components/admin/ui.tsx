"use client";

import React from "react";
import PageTitle from "@/components/PageTitle";

/** Runs an admin action, shows its result, reloads the lists. Resolves to false when it failed. */
export type Act = (fn: () => Promise<string | void>) => Promise<boolean>;
export type SectionProps = { act: Act; tick: number };

export const HAIR = "border-line"; // hairlines
export const input = "gl-field w-full px-2.5 py-1.5 text-[16px] outline-none md:text-[14px]";
export const btn = "fd-btn px-4 py-1.5 text-[13px] disabled:opacity-50";
export const btn2 = "gl-key px-3 py-1.5 text-[13px]";
export const danger = "gl-key px-3 py-1.5 text-[13px] !text-[#FFB3BA]";
export const label = "block text-[13px] text-gray-700";
export const box = "border border-[#0B121B] bg-[#17212D]";
export const list = `${box} divide-y divide-line`;

export const usd = (cents: number) => `$${(cents / 100).toFixed(2)}`;
export const num = (n: number) => Math.floor(n).toLocaleString();
export const when = (at: string) => new Date(at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** Title bar of a section, one line about it, and its main button. */
export function Head({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <>
      <PageTitle>{title}</PageTitle>
      {(children || action) && (
        <div className="mb-3 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          {children && <p className="max-w-[72ch] text-gray-600">{children}</p>}
          {action}
        </div>
      )}
    </>
  );
}

export const Loading = () => <p className="text-gray-500">Loading…</p>;
export const Empty = ({ children }: { children: React.ReactNode }) => <p className="gl-row px-4 py-5 text-gray-800">{children}</p>;

/** On/off switch. */
export function Switch({ on, onChange, name }: { on: boolean; onChange: (v: boolean) => void; name: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={name} onClick={() => onChange(!on)} className="flex h-8 shrink-0 items-center">
      <span className={`flex h-[22px] w-[46px] items-center rounded-[2px] border border-[#0B0D10] p-px shadow-[inset_0_1px_3px_rgba(0,0,0,.6)] ${on ? "justify-end bg-[#2C8A55]" : "bg-[#232A33]"}`}>
        <span className="gl-key h-full w-[20px]" />
      </span>
    </button>
  );
}

const TONES = { good: "bg-emerald-400", bad: "bg-[#FF6B7A]", wait: "bg-[#FFC76B]", off: "bg-gray-400" };
/** Small dot and a word. */
export function Status({ tone, children }: { tone: keyof typeof TONES; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] text-gray-800">
      <span className={`h-2 w-2 ${TONES[tone]}`} />
      {children}
    </span>
  );
}

/** Choice between a few views of a list. */
export function Tabs<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className={`inline-flex`}>
      {options.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={`-ml-px px-3 py-1 text-[13px] first:ml-0 ${value === v ? "gl-side-on font-head" : "gl-key !rounded-none"}`}>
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
    <table className="w-full text-left tabular-nums [&_td]:px-4 [&_td]:py-2.5 [&_tbody_tr]:border-t [&_tbody_tr]:border-line [&_th]:whitespace-nowrap [&_th]:px-4 [&_th]:py-2.5 [&_th]:text-[12px] [&_th]:font-medium [&_th]:text-gray-700 [&_thead]:bg-[#34393F]">
      {children}
    </table>
  </div>
);
