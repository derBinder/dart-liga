import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { BottomNav, NavBar } from "@/components/liga/bottom-nav";
import { InstallHint } from "@/components/liga/install-hint";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TSG 08 Roth Dart",
  description: "Spiele, Ergebnisse und Tabellen der Dart-Teams der TSG 08 Roth",
  robots: { index: false, follow: false },
  appleWebApp: { title: "TSG Dart", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#16191a" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="de"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col pb-[calc(3.5rem+env(safe-area-inset-bottom))]">
        {children}
        <InstallHint />
        {/* usePathname suspends on unlisted /spiel and /tabellen params; without a boundary their App Shell is empty */}
        <Suspense fallback={<NavBar />}>
          <BottomNav />
        </Suspense>
      </body>
    </html>
  );
}
