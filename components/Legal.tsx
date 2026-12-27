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
    <Shell title={PAGES.find((p) => p.href === href)!.label} sub={`Last updated ${updated}`}>
      <article className="fd-card px-5 py-6 text-[16px] leading-relaxed text-gray-700 md:px-10 md:py-8 [&>*]:max-w-[68ch]">
        <p>{intro}</p>
        {sections.map((s, i) => (
          <section key={s.title} className="mt-7">
            <h2 className="text-[18px] text-ink">{i + 1}. {s.title}</h2>
            {s.body.map((b, j) => typeof b === "string"
              ? <p key={j} className="mt-2">{b}</p>
              : <ul key={j} className="mt-2 list-disc space-y-1 pl-5 marker:text-gray-500">{b.map((x) => <li key={x}>{x}</li>)}</ul>)}
          </section>
        ))}
      </article>
    </Shell>
  );
}
