import type { Metadata, Viewport } from "next";
import { Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import { DevTools } from "@/components/dev-tools";
import { site } from "@/lib/site";
import "./globals.css";

// The variable font at its default roundness, less than half the size of the
// one where that can change too.
const allo = localFont({
  src: "../../node_modules/allo-font/fonts/webfonts/AlloVariableFriendly.woff2",
  variable: "--font-allo",
  weight: "100 900",
});
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: site.name,
  description: site.description,
};

export const viewport: Viewport = {
  viewportFit: "cover",
  // The page background (neutral-900), for the browser's own chrome.
  themeColor: "#171717",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${allo.variable} ${geistMono.variable}`}>
      <body>
        {children}
        <DevTools />
      </body>
    </html>
  );
}
