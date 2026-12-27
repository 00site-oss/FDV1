import Link from "next/link";
import Shell from "@/components/Shell";

/** Site-wide "page not found" (also what /game shows to anyone it isn't open to). */
export default function NotFound() {
  return (
    <Shell title="Page not found">
      <div className="fd-card flex flex-col items-center px-5 py-12 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/mark.svg" alt="" className="w-[88px]" />
        <p className="mt-5 text-gray-700">This page doesn&apos;t exist or isn&apos;t available.</p>
        <Link href="/index.cgi" className="fd-btn mt-5 inline-block px-6 py-2.5">Go to FlyDollar</Link>
      </div>
    </Shell>
  );
}
