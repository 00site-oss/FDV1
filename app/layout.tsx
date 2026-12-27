import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import ChatDock from "@/components/chat/ChatDock";
import { AuthProvider } from "@/components/providers/AuthProvider";

// Old workshop lettering: Alfa Slab One for headings, buttons and the menu, Zilla Slab for text.
const alfa = localFont({ src: "./fonts/alfa-slab-one.woff2", weight: "100 900", display: "swap", variable: "--font-head", declarations: [{ prop: "size-adjust", value: "92%" }] });
const zilla = localFont({
  src: [
    { path: "./fonts/zilla-slab-500.woff2", weight: "100 500" },
    { path: "./fonts/zilla-slab-600.woff2", weight: "600" },
    { path: "./fonts/zilla-slab-700.woff2", weight: "700 900" },
  ],
  display: "swap", variable: "--font-text", declarations: [{ prop: "size-adjust", value: "107%" }],
});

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

export const viewport: Viewport = { themeColor: "#0E2545" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${alfa.variable} ${zilla.variable}`}>
      <body>
        <AuthProvider>{children}<ChatDock /></AuthProvider>
      </body>
    </html>
  );
}
