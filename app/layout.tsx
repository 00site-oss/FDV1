import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/providers/AuthProvider";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.fdollar.site";
const DESCRIPTION = "Earn points with surveys and offers, then cash out.";

export const metadata: Metadata = {
  // Link previews (iMessage, WhatsApp, Facebook, X, Discord…) use app/opengraph-image.jpg and app/twitter-image.jpg.
  metadataBase: new URL(SITE_URL),
  title: "FlyDollar",
  description: DESCRIPTION,
  openGraph: { type: "website", siteName: "FlyDollar", title: "FlyDollar", description: DESCRIPTION, url: "/" },
  twitter: { card: "summary_large_image", title: "FlyDollar", description: DESCRIPTION },
  // Keep the site out of search results: renders <meta name="robots" content="noindex"> in <head> on every page.
  robots: { index: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
