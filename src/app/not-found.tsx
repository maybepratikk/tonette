import type { Metadata } from "next";
import { BlocksHere } from "@/components/not-found/blocks-here";
import { site } from "@/lib/site/site";

const title = `Page not found: ${site.name}`;
const description = "There’s no page at this address.";

export const metadata: Metadata = {
  title,
  description,
  // It isn't any of the pages, so it doesn't say it's the home page.
  alternates: { canonical: null },
  openGraph: { siteName: site.name, title, description },
};

export default function NotFound() {
  return <BlocksHere />;
}
