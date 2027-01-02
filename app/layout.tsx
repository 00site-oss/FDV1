import type { Metadata, Viewport } from "next";
import CopyGuard, { CopyLock } from "@/components/CopyGuard";
import { guardScript } from "@/lib/copyError";
import { SITE_URL } from "@/lib/site";
import localFont from "next/font/local";
import "./globals.css";
import ChatDock from "@/components/chat/ChatDock";
import { AuthProvider } from "@/components/providers/AuthProvider";

// Comfortaa for headings and buttons, Open Sans for text.
const comfortaa = localFont({ src: "./fonts/comfortaa.woff2", weight: "300 700", display: "swap", variable: "--font-head" });
const openSans = localFont({ src: "./fonts/open-sans.woff2", weight: "300 800", display: "swap", variable: "--font-text" });

const TITLE = "BNDBUX – Get Paid for Surveys & Offers";
const DESCRIPTION = "Take surveys and complete offers to earn points. 1,000 points = $1. Free to join, no credit card needed.";

export const metadata: Metadata = {
  // Link previews (iMessage, WhatsApp, Facebook, X, Discord…) use app/opengraph-image.jpg and app/twitter-image.jpg.
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { type: "website", siteName: "BNDBUX", title: TITLE, description: DESCRIPTION, url: "/" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  // Keep the site out of search results: renders <meta name="robots" content="noindex"> in <head> on every page.
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#1246E0" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${comfortaa.variable} ${openSans.variable}`}>
      <head>
        <CopyLock />
        <script dangerouslySetInnerHTML={{ __html: guardScript }} />
      </head>
      <body>
        <AuthProvider>{children}<ChatDock /><CopyGuard /></AuthProvider>
      </body>
    </html>
  );
}
