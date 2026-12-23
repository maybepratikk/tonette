"use client";

import { useEffect, useRef, useState } from "react";
import { Collapse } from "@/components/collapse";
import { Links, Pages } from "@/components/links";
import { exampleGroups } from "@/lib/examples";
import { cn } from "@/lib/utils";

interface Item {
  id: string;
  title: string;
}

const sections: (Item & { items: readonly Item[] })[] = [
  { id: "introduction", title: "Introduction", items: [] },
  ...exampleGroups.map(({ id, title, examples }) => ({
    id,
    title,
    items: examples,
  })),
  { id: "motion", title: "Sound and motion", items: [] },
  { id: "check", title: "Sound checker", items: [] },
  { id: "how", title: "How it works", items: [] },
  { id: "install", title: "Install", items: [] },
  { id: "reference", title: "Reference", items: [] },
];

// Where you can be: an example, or a section without any.
const places = sections.flatMap(({ id, items }) =>
  items.length ? items.map((item) => item.id) : id,
);

// A link's height inside a section, in pixels: the marker moves by it.
const ROW = 24;

/**
 * The contents, left of the column on wide screens. Every section is always
 * there, and the one you're in opens to its examples, so it never outgrows
 * the window. The other pages come under them where there's room, and where
 * there's more, the links too.
 */
export function SectionNav({
  version,
  stars,
}: {
  version: string;
  stars?: string;
}) {
  const [current, setCurrent] = useState(places[0]);
  // On the way to a pressed link, the sections passed don't open and close.
  const travelling = useRef(false);

  useEffect(() => {
    // You're at the last one whose top has passed a line a quarter of the way
    // down the screen.
    const update = () => {
      if (travelling.current) return;
      const line = window.innerHeight / 4;
      const passed = places.filter((id) => {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        return top !== undefined && top <= line;
      });
      const end =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2;
      setCurrent((end ? places : passed).at(-1) ?? places[0]);
    };
    // Scrolling by hand takes over from a pressed link.
    const release = () => {
      travelling.current = false;
    };
    // The page also grows and shrinks, as when the checker finds something.
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("scrollend", release);
    window.addEventListener("wheel", release, { passive: true });
    window.addEventListener("touchmove", release, { passive: true });
    window.addEventListener("keydown", release);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("scrollend", release);
      window.removeEventListener("wheel", release);
      window.removeEventListener("touchmove", release);
      window.removeEventListener("keydown", release);
    };
  }, []);

  const go = (e: React.MouseEvent, place: string, target: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    setCurrent(place);
    // Nothing to wait for if it's already there: no scroll, no scrollend.
    const { top } = document.getElementById(target)!.getBoundingClientRect();
    const margin = parseFloat(
      getComputedStyle(document.documentElement).scrollPaddingTop,
    );
    travelling.current = Math.abs(top - margin) > 1;
  };

  return (
    <div
      data-menu
      className="fixed top-(--top) left-[calc(50%-448px)] hidden max-h-[calc(100dvh-var(--top))] w-44 flex-col text-[13px]/[1.5] [--top:clamp(16px,calc(100dvh-606px),96px)] nav:flex tall:[--top:clamp(16px,calc(100dvh-686px),96px)] taller:[--top:clamp(16px,calc(100dvh-766px),96px)]"
    >
      <nav
        aria-label="Contents"
        className="min-h-0 [scrollbar-width:none] overflow-y-auto overscroll-contain px-2"
      >
        <ul>
          {sections.map(({ id, title, items }) => {
            const at = items.findIndex((item) => item.id === current);
            const here = at >= 0 || id === current;
            return (
              <li key={id}>
                <a
                  href={`#${id}`}
                  aria-current={id === current ? "location" : undefined}
                  onClick={(e) => go(e, items[0]?.id ?? id, id)}
                  className={cn(
                    "flex h-6.5 items-center transition-colors duration-150 ease-out hover:text-foreground",
                    here ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {title}
                </a>
                {items.length > 0 && (
                  <Collapse open={at >= 0}>
                    <ul className="relative mt-0.5 mb-2 border-l">
                      <span
                        aria-hidden
                        className="absolute top-0 -left-px w-px bg-foreground transition-[translate] duration-200 ease-out"
                        style={{
                          height: ROW,
                          translate: `0 ${Math.max(at, 0) * ROW}px`,
                        }}
                      />
                      {items.map((item) => (
                        <li key={item.id}>
                          <a
                            href={`#${item.id}`}
                            aria-current={
                              item.id === current ? "location" : undefined
                            }
                            onClick={(e) => go(e, item.id, item.id)}
                            style={{ height: ROW }}
                            className={cn(
                              "flex items-center pl-3 transition-colors duration-150 ease-out hover:text-foreground focus-visible:halo-inside",
                              item.id === current
                                ? "text-foreground"
                                : "text-muted-foreground",
                            )}
                          >
                            {item.title}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </Collapse>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
      <Pages
        version={version}
        className="hidden shrink-0 flex-col px-2 pt-7 tall:flex"
      />
      <Links
        stars={stars}
        className="hidden shrink-0 flex-col px-2 pt-7 taller:flex"
      />
    </div>
  );
}
