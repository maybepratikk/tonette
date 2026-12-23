import type { ReactNode } from "react";

/** How a link looks inside text. */
export const textLinkClass =
  "text-foreground underline decoration-muted-foreground underline-offset-3 transition-colors duration-150 ease-out hover:decoration-foreground";

/** A link inside text, to somewhere else. */
export function OutsideLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={textLinkClass}>
      {children}
    </a>
  );
}
