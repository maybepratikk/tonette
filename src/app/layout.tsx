import type { Metadata, Viewport } from "next";
import { Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import { Analytics } from "@/components/page/analytics";
import { DevTools } from "@/components/page/dev-tools";
import { description } from "@/lib/site/facts";
import { site } from "@/lib/site/site";
import { siteUrl } from "@/lib/site/site-url";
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
  metadataBase: new URL(siteUrl),
  title: site.title,
  description,
  applicationName: site.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: site.name,
    title: site.title,
    description,
    locale: "en_US",
  },
  // The picture is opengraph-image.png, here too.
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  // The page background (neutral-900), for the browser's own chrome.
  themeColor: "#171717",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      data-scroll-behavior="smooth"
      lang="en"
      className={`${allo.variable} ${geistMono.variable}`}
    >
      {/* Something drawn behind the page stays in front of its background. */}
      <body className="isolate">
        {children}
        <DevTools />
        {/* Only the live site: not previews, nor anyone's own copy. */}
        {process.env.VERCEL_ENV === "production" && <Analytics />}
      </body>
    </html>
  );
}
