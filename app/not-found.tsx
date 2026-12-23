import Link from "next/link";
import FlatPlane from "@/components/FlatPlane";
import Shell from "@/components/Shell";

/** Site-wide "page not found" (also what /game shows to anyone it isn't open to). */
export default function NotFound() {
  return (
    <Shell>
      <div className="flex h-full flex-col items-center justify-center py-8 text-center">
        <FlatPlane className="w-[130px]" />
        <h1 className="mt-5 text-[26px] leading-tight">This page flew away</h1>
        <p className="mt-1 text-gray-700">It doesn&apos;t exist or isn&apos;t available.</p>
        <Link href="/" className="fd-btn mt-5 inline-block px-6 py-2.5 text-[15px]">Go to FlyDollar</Link>
      </div>
    </Shell>
  );
}
