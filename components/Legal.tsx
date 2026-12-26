import React from "react";
import Link from "next/link";
import Shell from "./Shell";

export type LegalSection = { title: string; body: (string | string[])[] }; // a string is a paragraph, an array a list

const PAGES = [
  { href: "/terms", label: "Terms of Service" },
  { href: "/privacy", label: "Privacy Policy" },
];

export const LegalLinks = ({ className = "" }: { className?: string }) => (
  <>
    {PAGES.map((p) => <Link key={p.href} href={p.href} className={className}>{p.label}</Link>)}
  </>
);

/** Terms of Service and Privacy Policy: same frame as every page, plain numbered sections. */
export default function Legal({ href, updated, intro, sections }: { href: string; updated: string; intro: string; sections: LegalSection[] }) {
  return (
    <Shell>
      <nav aria-label="Legal" className="mb-5 flex gap-5 border-b border-line">
        {PAGES.map((p) => (
          <Link key={p.href} href={p.href} aria-current={p.href === href ? "page" : undefined} className={`-mb-px border-b-2 pb-2.5 font-semibold ${p.href === href ? "border-brand-500 text-ink" : "border-transparent text-gray-600 hover:text-ink"}`}>
            {p.label}
          </Link>
        ))}
      </nav>
      <article className="max-w-[68ch] pb-4 leading-relaxed text-gray-700">
        <h1 className="text-[32px] leading-tight !tracking-[-.035em] text-ink md:text-[44px]">{PAGES.find((p) => p.href === href)!.label}</h1>
        <p className="mt-1 text-[13px] text-gray-500">Last updated {updated}</p>
        <p className="mt-4">{intro}</p>
        {sections.map((s, i) => (
          <section key={s.title} className="mt-9">
            <h2 className="text-[19px] text-ink">{i + 1}. {s.title}</h2>
            {s.body.map((b, j) => typeof b === "string"
              ? <p key={j} className="mt-2">{b}</p>
              : <ul key={j} className="mt-2 list-disc space-y-1 pl-5 marker:text-gray-500">{b.map((x) => <li key={x}>{x}</li>)}</ul>)}
          </section>
        ))}
      </article>
    </Shell>
  );
}
