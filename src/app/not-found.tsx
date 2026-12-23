import type { Metadata } from "next";
import Link from "next/link";
import { textLinkClass } from "@/components/outside-link";
import { Quiet } from "@/components/quiet";
import { StringsHere } from "@/components/strings-here";
import { site } from "@/lib/site";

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
  return (
    <StringsHere>
      <div className="flex flex-col items-center gap-1 text-center">
        <h1 className="text-title">Page not found</h1>
        <p className="text-body">
          Run across the strings, or{" "}
          <Link href="/" className={`${textLinkClass} py-2`}>
            go home
          </Link>
          .
        </p>
        <p className="text-body">
          <Quiet />
        </p>
      </div>
    </StringsHere>
  );
}
