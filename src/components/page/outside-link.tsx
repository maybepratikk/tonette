import type { ReactNode } from "react";
import type { Preview } from "@/components/previews";
import { cn } from "@/lib/utils";

/** How a link looks inside text. */
export const textLinkClass =
  "text-foreground underline decoration-muted-foreground underline-offset-3 transition-colors duration-150 ease-out hover:decoration-foreground";

/** A name that goes to its page, and only looks like a link when pointed at. */
export const nameLinkClass =
  "underline decoration-transparent underline-offset-3 transition-colors duration-150 ease-out hover:decoration-muted-foreground";

/** A link inside text, to somewhere else. */
export function OutsideLink({
  href,
  preview,
  children,
}: {
  href: string;
  /** What `LinkPreviews` shows for it. It gets more room to point at, too. */
  preview?: Preview;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      data-preview={preview}
      className={cn(
        textLinkClass,
        // Padding on a line of text moves nothing: the rows have to be far
        // enough apart that two of these never meet.
        preview && "-mx-1.5 rounded-lg px-1.5 py-[7px]",
      )}
    >
      {children}
    </a>
  );
}
