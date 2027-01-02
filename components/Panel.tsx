import React from "react";

/** White rounded box with an icon and a heading, as on the homepage. */
export function Panel({ id, title, icon, children, className = "" }: { id?: string; title: string; icon: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={`fd-panel scroll-mt-4 p-4 ${className}`}>
      <h2 className="flex items-center gap-2.5 text-[20px] leading-tight text-[#0B2C7E]">{icon}{title}</h2>
      {children}
    </section>
  );
}

/** List of "Name: what it is" lines. */
export const Bullets = ({ items }: { items: { name: React.ReactNode; text: React.ReactNode }[] }) => (
  <ul className="mt-2.5 list-disc space-y-1 pl-6 text-[13px] leading-snug text-gray-700 marker:text-[#0B2C7E]">
    {items.map((x, i) => <li key={i}><b className="font-semibold text-ink">{x.name}:</b> {x.text}</li>)}
  </ul>
);

/** The top box: headline, a line under it, short facts with a check, the button and the coins. */
export function Hero({ title, text, facts, children }: { title: string; text: string; facts: React.ReactNode[]; children: React.ReactNode }) {
  return (
    <section className="fd-panel relative px-4 py-6 text-center md:px-6">
      <h1 className="text-[27px] font-medium leading-tight text-[#0B2C7E] [text-wrap:balance] md:text-[34px]">{title}</h1>
      <p className="mt-1.5 text-[16px] text-gray-900 [text-wrap:balance] md:text-[18px]">{text}</p>
      <ul className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1.5">
        {facts.map((f, i) => (
          <li key={i} className="flex items-center gap-1.5">
            <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4 shrink-0 text-[#2E9E3E]" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>{f}
          </li>
        ))}
      </ul>
      <div className="mt-4">{children}</div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/coins.svg" alt="" width={190} height={140} className="pointer-events-none absolute bottom-3 right-4 hidden w-[92px] md:block" />
    </section>
  );
}

const icon = (d: string, color: string) => <svg viewBox="0 0 24 24" aria-hidden className="h-[22px] w-[22px] shrink-0" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
export const TasksIcon = icon("M4 5h16v16H4zM4 9.5h16M8 3v4M16 3v4M8.500 15l2.500 2.500 4.500-5", "#1E6FD0");
export const MoneyIcon = icon("M3 8h18v11H3zM5.500 5h13M12 10.800a2.700 2.700 0 1 0 0 5.400 2.700 2.700 0 0 0 0-5.400zM6 13.500h.01M18 13.500h.01", "#2E8B3A");
export const PersonIcon = icon("M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20.500c0-4 3.500-6 8-6s8 2 8 6", "#1E6FD0");
export const TagIcon = icon("M3.500 3.500h8l9 9-8 8-9-9zM8 8h.01", "#1E6FD0");
