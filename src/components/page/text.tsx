import type { ReactNode } from "react";

/** Something's name, and what there is to say about it. */
export function Entry({
  label,
  children,
}: {
  label: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[116px_1fr] gap-x-4">
      <dt className="text-foreground">{label}</dt>
      <dd className="text-pretty">{children}</dd>
    </div>
  );
}

/** A name in the code, inside a sentence. */
export function Code({ children }: { children: ReactNode }) {
  return <code className="font-mono text-xs text-foreground">{children}</code>;
}

/** Some lines of code. What's new in them is in a `New`. */
export function CodeBlock({ children }: { children: ReactNode }) {
  return (
    <pre className="rounded-3xl bg-card px-5 py-4 font-mono text-xs/[1.7] wrap-anywhere whitespace-pre-wrap text-muted-foreground">
      <code>{children}</code>
    </pre>
  );
}

export function New({ children }: { children: ReactNode }) {
  return <span className="text-foreground">{children}</span>;
}

/** A section of a long page, with a line under its title. */
export function TextSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="flex flex-col gap-4"
    >
      <h2 id={`${id}-title`} className="border-b pb-3 text-title">
        {title}
      </h2>
      {children}
    </section>
  );
}
