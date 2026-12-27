import type { ReactNode } from "react";
import { FaqData, type Question } from "@/components/page/faq-data";
import { IconChevronDownMedium } from "@/components/icons";
import { cn } from "@/lib/utils";
import styles from "./faq.module.css";

/**
 * Things that open, each in a container of its own. All of it is in the page's
 * HTML, open or not, so search engines and the browser's own search find it.
 * The first one starts open.
 */
export function Folds({
  items,
}: {
  items: readonly { title: string; content: ReactNode }[];
}) {
  return (
    <div className="flex flex-col gap-2">
      {items.map(({ title, content }, i) => (
        <details
          key={title}
          open={i === 0}
          className={cn(
            "group rounded-3xl bg-card has-[summary:focus-visible]:halo",
            styles.item,
          )}
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-3xl px-5 py-4.5 outline-none select-none [&::-webkit-details-marker]:hidden">
            <h3 className="text-title text-balance">{title}</h3>
            <IconChevronDownMedium
              size={18}
              className="shrink-0 text-muted-foreground transition-[rotate,color] duration-200 ease-out group-open:rotate-180 group-has-[summary:hover]:text-foreground"
            />
          </summary>
          <p className="max-w-[600px] px-5 pb-5 text-body text-balance">
            {content}
          </p>
        </details>
      ))}
    </div>
  );
}

/** Questions that open, which search and answer engines are told about too. */
export function Faq({ questions }: { questions: readonly Question[] }) {
  return (
    <>
      <FaqData questions={questions} />
      <Folds
        items={questions.map(({ ask, answer }) => ({
          title: ask,
          content: answer,
        }))}
      />
    </>
  );
}
