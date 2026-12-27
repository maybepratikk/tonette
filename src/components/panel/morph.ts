"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

// A little longer than the slowest move in panel.module.css.
const MOVE = 450;

/** What the panel's shape needs to change between a button and a panel. */
export function useMorph() {
  const shell = useRef<HTMLElement>(null);
  const name = useRef<HTMLSpanElement>(null);
  const lead = useRef<HTMLSpanElement>(null);
  const still = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [moving, setMoving] = useState(false);
  const move = useCallback(() => {
    setMoving(true);
    clearTimeout(still.current);
    still.current = setTimeout(() => setMoving(false), MOVE);
  }, []);
  useEffect(() => () => clearTimeout(still.current), []);

  // The button is as wide as its words, and eases to the next name's width.
  useLayoutEffect(() => {
    let first = true;
    const observer = new ResizeObserver(() => {
      if (!first) move();
      first = false;
      const { style } = shell.current!;
      style.setProperty("--name", `${name.current!.offsetWidth}px`);
      style.setProperty("--lead", `${lead.current!.offsetWidth}px`);
    });
    observer.observe(name.current!);
    observer.observe(lead.current!);
    return () => observer.disconnect();
  }, [move]);

  return { shell, name, lead, moving, move };
}
