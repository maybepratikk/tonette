"use client";

import {
  IconCheckmark2Medium,
  IconSquareBehindSquare1,
} from "@/components/icons";
import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { Swap } from "@/components/swap";

/** Copies text, and tells how that went for two seconds. */
export function useCopy(text: () => string, onCopied?: () => void) {
  const [told, setTold] = useState(false);
  const [failed, setFailed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text());
      setFailed(false);
      onCopied?.();
    } catch {
      setFailed(true);
    }
    setTold(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setTold(false), 2000);
  };
  return { told, failed, copy };
}

/** Copies text, and says so for two seconds. */
export function CopyButton({
  text,
  label,
  onCopied,
  variant = "quiet",
  className,
}: {
  text: () => string;
  label: string;
  onCopied?: () => void;
  variant?: "primary" | "quiet";
  className?: string;
}) {
  const { told, failed, copy } = useCopy(text, onCopied);

  return (
    <button
      type="button"
      data-sound="copy"
      onClick={copy}
      className={buttonClass(variant, className)}
    >
      <Swap
        swapped={told}
        to={
          failed ? (
            "Couldn’t copy"
          ) : (
            <>
              <IconCheckmark2Medium size={18} />
              Copied
            </>
          )
        }
      >
        <IconSquareBehindSquare1 size={18} />
        {label}
      </Swap>
      <span aria-live="polite" className="sr-only">
        {told && (failed ? "Couldn’t copy" : "Copied")}
      </span>
    </button>
  );
}
