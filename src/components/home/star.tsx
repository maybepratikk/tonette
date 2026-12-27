import { buttonClass } from "@/components/button";
import { IconGithub } from "@/components/icons";
import { repo } from "@/lib/site/site";

/**
 * To the code on GitHub, with its stars. It's as high as a row of the menu, so
 * the line it's on is too, and reaches further than it looks under a finger.
 */
export function Star({ stars }: { stars?: string }) {
  return (
    <a
      href={`https://github.com/${repo}`}
      target="_blank"
      rel="noreferrer"
      className={buttonClass(
        "quiet",
        "relative h-6.5 gap-0 px-0 before:absolute before:-inset-2 pointer-coarse:h-6.5",
      )}
    >
      <span className="flex items-baseline gap-1.5 pr-2.5 pl-2">
        <IconGithub mode="raw" size={16} className="self-center" />
        Star<span className="sr-only"> on GitHub</span>
      </span>
      {stars && (
        <span className="flex h-full items-center border-l pr-[11px] pl-[9px] text-muted-foreground tabular-nums">
          {stars}
          <span className="sr-only"> stars</span>
        </span>
      )}
    </a>
  );
}
