import Link from "next/link";
import SiteShell from "@/components/SiteShell";

/** Site-wide "page not found" (also what /game shows to anyone it isn't open to). */
export default function NotFound() {
  return (
    <SiteShell>
      <section className="mx-auto mt-6 max-w-md rounded-2xl border border-white/10 bg-white/[0.04] px-6 py-12 text-center shadow-[0_10px_40px_rgba(0,0,0,.35)] backdrop-blur-md">
        <p className="text-6xl font-extrabold tracking-tight text-ink/90">404</p>
        <p className="mt-3 text-lg font-bold text-ink">Page not found</p>
        <p className="mt-1 text-sm text-gray-400">This page doesn&apos;t exist or isn&apos;t available.</p>
        <Link href="/" className="fd-btn mt-6 inline-block rounded-lg px-6 py-2.5 text-sm font-bold">Go to FlyDollar</Link>
      </section>
    </SiteShell>
  );
}
