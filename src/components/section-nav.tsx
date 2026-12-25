"use client";

import { useEffect, useRef, useState } from "react";
import { Collapse } from "@/components/collapse";
import { Links } from "@/components/links";
import { pages } from "@/lib/site";
import { cn } from "@/lib/utils";

interface Item {
  id: string;
  title: string;
}

/** A section of the page, and the parts of it that show while you're there. */
export interface Section extends Item {
  items?: readonly Item[];
  /** Always lit, with a line drawn under it by hand. Only for Install. */
  lit?: boolean;
}

/** Where you can be: a part of a section, or a section without any. */
const placesIn = (sections: readonly Section[]) =>
  sections.flatMap(({ id, items }) =>
    items?.length ? items.map((item) => item.id) : id,
  );

// A link's height inside a section, in pixels: the marker moves by it.
const ROW = 24;

/** A pen's stroke under a short word, and back. As wide as "Install". */
function Underlined({ children }: { children: string }) {
  return (
    <span className="relative">
      {children}
      <svg
        aria-hidden
        width={41}
        height={6}
        viewBox="0 0 41 6"
        className="pointer-events-none absolute top-full -left-px -mt-1 fill-doodle"
      >
        <path d="M1 2.9Q1.04 3.25 1.57 3.2Q2.11 3.16 2.85 3.09Q3.58 3.02 4.46 2.95Q5.33 2.87 6.27 2.8Q7.2 2.73 8.12 2.67Q9.04 2.62 9.97 2.58Q10.9 2.54 11.89 2.52Q12.87 2.49 13.9 2.47Q14.92 2.45 15.95 2.43Q16.98 2.41 18 2.38Q19.01 2.36 20.03 2.33Q21.05 2.31 22.08 2.28Q23.11 2.26 24.13 2.23Q25.16 2.21 26.15 2.18Q27.14 2.15 28.08 2.13Q29.01 2.1 29.93 2.07Q30.84 2.03 31.74 1.99Q32.64 1.95 33.48 1.91Q34.33 1.87 35.07 1.85Q35.81 1.82 36.4 1.81Q36.99 1.8 37.43 1.81Q37.87 1.82 38.18 1.84Q38.5 1.86 38.68 1.89Q38.86 1.92 38.86 1.9Q38.87 1.89 38.85 1.66Q38.84 1.43 38.81 1.44Q38.79 1.45 38.61 1.52Q38.43 1.59 38.14 1.67Q37.84 1.76 37.42 1.85Q37 1.94 36.47 2.02Q35.93 2.11 35.22 2.19Q34.51 2.27 33.64 2.35Q32.76 2.43 31.8 2.51Q30.83 2.59 29.83 2.67Q28.84 2.74 27.89 2.82Q26.95 2.9 26.02 2.98Q25.1 3.05 24.15 3.13Q23.2 3.2 22.27 3.28Q21.33 3.35 20.44 3.43Q19.55 3.51 18.74 3.6Q17.93 3.68 17.19 3.79Q16.44 3.9 15.73 4.02Q15.03 4.14 14.39 4.27Q13.76 4.39 13.24 4.5Q12.71 4.6 12.33 4.68Q11.95 4.75 12 5.1Q12.05 5.45 12.44 5.41Q12.82 5.38 13.36 5.33Q13.89 5.29 14.53 5.23Q15.17 5.17 15.87 5.11Q16.58 5.05 17.32 4.98Q18.07 4.92 18.87 4.85Q19.67 4.77 20.55 4.7Q21.44 4.62 22.37 4.54Q23.31 4.45 24.26 4.37Q25.21 4.28 26.13 4.19Q27.05 4.1 28 4Q28.95 3.91 29.94 3.81Q30.93 3.71 31.9 3.61Q32.87 3.5 33.75 3.4Q34.63 3.3 35.35 3.2Q36.07 3.09 36.63 2.99Q37.19 2.89 37.63 2.78Q38.08 2.67 38.41 2.57Q38.74 2.46 38.98 2.35Q39.21 2.25 39.39 2.11Q39.56 1.97 39.54 1.62Q39.53 1.27 39.32 1.15Q39.12 1.03 38.87 0.98Q38.62 0.93 38.27 0.89Q37.93 0.85 37.47 0.82Q37.01 0.8 36.4 0.79Q35.8 0.78 35.05 0.79Q34.3 0.8 33.45 0.81Q32.6 0.83 31.7 0.85Q30.8 0.87 29.89 0.88Q28.99 0.9 28.05 0.91Q27.12 0.92 26.12 0.93Q25.13 0.94 24.11 0.96Q23.08 0.97 22.05 0.98Q21.02 1 20 1.02Q18.99 1.04 17.97 1.06Q16.95 1.08 15.92 1.1Q14.89 1.12 13.86 1.15Q12.84 1.17 11.84 1.22Q10.84 1.26 9.9 1.32Q8.96 1.38 8.02 1.48Q7.09 1.58 6.15 1.72Q5.21 1.85 4.34 1.99Q3.47 2.13 2.74 2.26Q2.01 2.38 1.48 2.47Q0.96 2.55 1 2.9Z" />
      </svg>
    </span>
  );
}

/**
 * The contents, left of the column on wide screens, then the other pages. Every
 * section is always there, and the one you're in opens to its parts. The first
 * row is on one line with the start of the page, 100px down, and the menu only
 * moves up from there when an open section needs the room.
 */
export function SectionNav({
  sections,
  menu,
  path,
}: {
  sections: readonly Section[];
  /**
   * Whether there's always room for all of it. The home page's contents are so
   * long that the other pages need a higher window.
   */
  menu: "roomy" | "crowded";
  /** The page it's on. */
  path?: string;
}) {
  const crowded = menu === "crowded";
  const [current, setCurrent] = useState(() => placesIn(sections)[0]);
  // On the way to a pressed link, the sections passed don't open and close.
  const travelling = useRef(false);

  useEffect(() => {
    const places = placesIn(sections);
    if (!places.length) return;
    // You're at the last one whose top has passed a line a quarter of the way
    // down the screen. It's no lower than that on a tall one, as a pressed
    // section stops 96px down, and a short one has the next right under it.
    // The last few may never get that far, as the page ends first: they take
    // turns on the way there, 64px apart.
    const update = () => {
      if (travelling.current) return;
      const { innerHeight, scrollY } = window;
      const line = Math.min(innerHeight / 4, 160);
      let latest = document.documentElement.scrollHeight - innerHeight - 2;
      const here = places.findLast((id) => {
        const place = document.getElementById(id);
        if (!place) return false;
        const { top } = place.getBoundingClientRect();
        const from = Math.min(scrollY + top - line, latest);
        latest = from - 64;
        return scrollY >= from;
      });
      setCurrent((scrollY > 0 && here) || places[0]);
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
  }, [sections]);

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
      className="pointer-events-none fixed inset-y-0 left-[calc(50%-448px)] hidden w-44 flex-col pb-4 text-[13px]/[1.5] nav:flex"
    >
      {/* The room above it, which goes first. */}
      <div className="min-h-4 shrink-[9999] basis-25" />
      <div className="pointer-events-auto flex min-h-0 flex-col gap-7">
        {sections.length > 0 && (
          <nav
            aria-label="Contents"
            className="min-h-0 [scrollbar-width:none] overflow-y-auto overscroll-contain px-2"
          >
            <ul>
              {sections.map(({ id, title, items = [], lit }, i) => {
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
                        // The first stays on one line with the page's title.
                        crowded && i > 0 && "low:h-6",
                        here || lit
                          ? "text-foreground"
                          : "text-muted-foreground",
                      )}
                    >
                      {lit ? <Underlined>{title}</Underlined> : title}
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
        )}
        <Links
          links={pages}
          path={path}
          className={cn(
            "shrink-0 flex-col px-2",
            // As high as the contents' own rows: there's no room for more on
            // an iPad.
            crowded && "hidden tall:flex [&_a]:h-6.5",
          )}
        />
      </div>
    </div>
  );
}
