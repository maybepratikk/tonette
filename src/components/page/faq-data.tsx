import type { ReactNode } from "react";

export interface Question {
  ask: string;
  answer: ReactNode;
}

/** The words of an answer. */
function plain(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(plain).join("");
  if (typeof node === "object" && "props" in node) {
    return plain((node as { props: { children?: ReactNode } }).props.children);
  }
  return "";
}

/** Tells search and answer engines the questions a page answers. */
export function FaqData({ questions }: { questions: readonly Question[] }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: questions.map(({ ask, answer }) => ({
      "@type": "Question",
      name: ask,
      acceptedAnswer: {
        "@type": "Answer",
        text: plain(answer).replace(/\s+/g, " ").trim(),
      },
    })),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
