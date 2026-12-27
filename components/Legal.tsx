import React from "react";
import Link from "next/link";
import Shell from "./Shell";

export type LegalSection = { title: string; body: (string | string[])[] }; // a string is a paragraph, an array a list

const PAGES = [
  { href: "/terms.cgi", label: "Terms of Service" },
  { href: "/privacy.cgi", label: "Privacy Policy" },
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
      <nav aria-label="Legal" className="mb-5 flex gap-2">
        {PAGES.map((p) => (
          <Link key={p.href} href={p.href} aria-current={p.href === href ? "page" : undefined} className={`px-3.5 py-1.5 font-semibold fd-glass fd-press ${p.href === href ? "fd-on" : ""}`}>
            {p.label}
          </Link>
        ))}
      </nav>
      <article className="px-4 py-5 leading-relaxed fd-glass fd-teal md:px-7 md:py-6 [&>*]:max-w-[68ch] text-gray-700">
        <h1 className="text-[22px] leading-tight text-ink">{PAGES.find((p) => p.href === href)!.label}</h1>
        <p className="mt-1 text-[13px] text-gray-500">Last updated {updated}</p>
        <p className="mt-4">{intro}</p>
        {sections.map((s, i) => (
          <section key={s.title} className="mt-6">
            <h2 className="text-[15px] text-ink">{i + 1}. {s.title}</h2>
            {s.body.map((b, j) => typeof b === "string"
              ? <p key={j} className="mt-2">{b}</p>
              : <ul key={j} className="mt-2 list-disc space-y-1 pl-5 marker:text-gray-500">{b.map((x) => <li key={x}>{x}</li>)}</ul>)}
          </section>
        ))}
      </article>
    </Shell>
  );
}
