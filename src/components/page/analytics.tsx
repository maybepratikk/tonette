"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect } from "react";
import { author, links, packageName, supportUrl } from "@/lib/site/site";
import { track } from "@/lib/site/track";

const TAG = "GTM-M9R2VJ67";

// Nothing here is for ads, and that also keeps Google from collecting the
// emails and phone numbers people type.
const START = `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('consent', 'default', {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'granted'
});
gtag('js', new Date());`;

const linkTo = (label: string) =>
  links.find((link) => link.label === label)!.href;

/** The links with an event of their own. Google counts the rest by itself. */
const LINKS: [start: string, event: string][] = [
  [linkTo("GitHub"), "github_click"],
  [linkTo("Twitter"), "x_click"],
  [supportUrl, "coffee_click"],
  [`https://www.npmjs.com/package/${packageName}`, "npm_click"],
  [author.href, "portfolio_click"],
];

const placeOf = (link: Element) =>
  link.closest("footer")
    ? "footer"
    : link.closest("[data-menu]")
      ? "menu"
      : link.closest("aside")
        ? "panel"
        : (link.closest("section[id]")?.id ?? "page");

function onClick({ target, type, button }: MouseEvent) {
  // The middle button opens a link too, and the right one doesn't.
  if (type === "auxclick" && button !== 1) return;
  const link = target instanceof Element && target.closest("a");
  if (!link) return;
  const place = placeOf(link);
  const named = LINKS.find(([start]) => link.href.startsWith(start));
  if (named) track(named[1], { place });
  else if (link.origin === location.origin && link.protocol !== "blob:")
    track("nav_click", { to: link.pathname + link.hash, place });
}

/** How long a section has to stay in the middle of the screen, in ms. */
const LOOK = 1000;

/** Google Analytics, and what's the same on every page: links and sections. */
export function Analytics() {
  const path = usePathname();

  useEffect(() => {
    document.addEventListener("click", onClick, true);
    document.addEventListener("auxclick", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("auxclick", onClick, true);
    };
  }, []);

  useEffect(() => {
    const looking = new Map<Element, ReturnType<typeof setTimeout>>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          clearTimeout(looking.get(target));
          if (!isIntersecting) continue;
          const seen = () => {
            track("section_view", { section: target.id });
            observer.unobserve(target);
          };
          looking.set(target, setTimeout(seen, LOOK));
        }
      },
      { rootMargin: "-50% 0px" },
    );
    for (const section of document.querySelectorAll("section[id]"))
      if (!section.querySelector("section[id]")) observer.observe(section);
    return () => {
      observer.disconnect();
      looking.forEach(clearTimeout);
    };
  }, [path]);

  return (
    <>
      {/* Runs before React does, so that nothing is counted too early. */}
      <script dangerouslySetInnerHTML={{ __html: START }} />
      <Script src={`https://www.googletagmanager.com/gtm.js?id=${TAG}`} />
    </>
  );
}
