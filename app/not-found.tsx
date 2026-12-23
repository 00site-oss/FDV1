import Link from "next/link";
import SiteShell from "@/components/SiteShell";

/** Site-wide "page not found" (also what /game shows to anyone it isn't open to). */
export default function NotFound() {
  return (
    <SiteShell>
      <h1 className="text-[clamp(56px,11vw,150px)] font-extrabold leading-[0.88] tracking-[-0.05em]">
        This page
        <br />
        flew away
      </h1>
      <p className="mt-8 text-[20px] text-gray-700">It doesn&apos;t exist or isn&apos;t available.</p>
      <Link href="/" className="fd-btn mt-8 inline-block px-8 py-4 text-[19px]">Go to FlyDollar</Link>
    </SiteShell>
  );
}
