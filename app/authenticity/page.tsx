import type { Metadata } from "next";
import Authenticity from "@/components/Authenticity";

export const metadata: Metadata = { title: "Authenticity – FlyDollar" };

export default function Page() {
  return <Authenticity />;
}
