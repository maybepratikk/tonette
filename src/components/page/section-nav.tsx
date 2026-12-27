"use client";

import { useEffect, useRef, useState } from "react";
import { Collapse } from "@/components/collapse";
import { Links } from "@/components/page/links";
import { Underlined } from "@/components/page/pen";
import { newPage, pages } from "@/lib/site/site";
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
          fresh={newPage}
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
