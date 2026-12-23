import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { AuthProvider } from "@/components/providers/AuthProvider";

const bricolage = localFont({ src: "./fonts/bricolage-grotesque.woff2", weight: "200 800", display: "swap", variable: "--font-sans" });

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.fdollar.site";
const TITLE = "FlyDollar – Get Paid for Surveys & Offers";
const DESCRIPTION = "Take surveys and complete offers to earn points. 1,000 points = $1. Free to join, no credit card needed.";

export const metadata: Metadata = {
  // Link previews (iMessage, WhatsApp, Facebook, X, Discord…) use app/opengraph-image.jpg and app/twitter-image.jpg.
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { type: "website", siteName: "FlyDollar", title: TITLE, description: DESCRIPTION, url: "/" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  // Keep the site out of search results: renders <meta name="robots" content="noindex"> in <head> on every page.
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#1C0509" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={bricolage.variable}>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
