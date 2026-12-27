import Link from "next/link";
import { buttonClass } from "@/components/button";
import { soundKinds } from "@/lib/library/sound-kinds";

/** The kinds of sound that have a page, to hear one from every preset. */
export const KindLinks = ({ but }: { but?: string }) => (
  <ul className="mx-auto flex max-w-[720px] flex-wrap justify-center gap-2">
    {soundKinds
      .filter(({ slug }) => slug !== but)
      .map(({ slug, label }) => (
        <li key={slug}>
          <Link href={`/library/${slug}`} className={buttonClass("quiet")}>
            {label}
          </Link>
        </li>
      ))}
  </ul>
);
