import type { ReactNode } from "react";

/** A link inside text, to somewhere else. */
export function OutsideLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-foreground underline decoration-muted-foreground underline-offset-3 transition-colors duration-150 ease-out hover:decoration-foreground"
    >
      {children}
    </a>
  );
}
