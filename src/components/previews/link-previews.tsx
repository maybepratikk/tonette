"use client";

import Image from "next/image";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { people, type Preview, previews } from "./index";
import { ProfileCard } from "./profile-card";
import { isStill, lean, moveHand, stillAt } from "./sway";

/** The card, its frame included, and how much of it a profile takes. */
const WIDTH = 288;
const HEIGHT = 183;
const PROFILE_HEIGHT = 122;
/** Between the card and the link, and the least to the window's edges. */
const GAP = 14;
const EDGE = 12;
/** Before the first one opens, so passing over a link doesn't. */
const REST = 70;
/** Before it closes, to cross from one link to the next. */
const GRACE = 120;

type Shown = {
  preview: Preview;
  below: boolean;
  instant: boolean;
  /** Whether it was open already, on another link. */
  moved: boolean;
};

/**
 * Shows what a link leads to, in a card held at the pointer that sways as the
 * pointer moves. For every link inside with a `data-preview`: under the mouse,
 * or on the keyboard, where the card holds still.
 */
export function LinkPreviews({ children }: { children: ReactNode }) {
  const area = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<Shown | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  // The pictures are only fetched for someone who may see them.
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const root = area.current;
    const element = card.current;
    if (!root || !element) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");

    let link: HTMLElement | null = null;
    let open = false;
    let below = false;
    let pointer = { x: 0, y: 0 };
    let sway = stillAt(0);
    let y = 0;
    let toY = 0;
    let frame = 0;
    let last = 0;
    let timer = 0;

    const inWindow = (x: number) => {
      const most = document.documentElement.clientWidth - WIDTH / 2 - EDGE;
      return Math.max(WIDTH / 2 + EDGE, Math.min(most, x));
    };

    const draw = () => {
      const angle = lean(sway) * (below ? -1 : 1);
      element.style.transform = `translate3d(${sway.hand - WIDTH / 2}px, ${y}px, 0) rotate(${angle}rad)`;
    };

    /** The line of the link that's under the pointer, or its first. */
    const line = (of: HTMLElement) => {
      const lines = [...of.getClientRects()];
      return (
        lines.find(
          ({ top, bottom }) => pointer.y >= top && pointer.y <= bottom,
        ) ?? lines[0]
      );
    };

    /** Finds the card's height for the link. Says whether it changed sides. */
    const place = (of: HTMLElement) => {
      const { top, bottom } = line(of);
      const above = top - GAP - HEIGHT;
      const was = below;
      below = above < EDGE;
      toY = below ? bottom + GAP : above;
      return was !== below;
    };

    const tick = (now: number) => {
      const seconds = Math.min(0.05, (now - last) / 1000);
      last = now;
      const x = inWindow(pointer.x);
      moveHand(sway, x, seconds);
      y += (toY - y) * (1 - Math.exp(-22 * seconds));
      if (Math.abs(toY - y) < 0.1) y = toY;
      draw();
      frame = isStill(sway, x) && y === toY ? 0 : requestAnimationFrame(tick);
    };

    const run = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    /** Puts it where it belongs, hanging still. */
    const settle = (x: number) => {
      sway = stillAt(inWindow(x));
      y = toY;
      draw();
    };

    const middle = (of: HTMLElement) => {
      const { left, width } = line(of);
      return left + width / 2;
    };

    const show = (to: HTMLElement, byKeyboard: boolean) => {
      const wasOpen = open;
      link = to;
      open = true;
      const turned = place(to);
      const holdsStill = byKeyboard || calm.matches;
      if (holdsStill) settle(middle(to));
      else if (!wasOpen || turned) settle(pointer.x);
      else run();
      setIsReady(true);
      setIsOpen(true);
      setShown({
        preview: to.dataset.preview as Preview,
        below,
        instant: byKeyboard,
        moved: wasOpen && !turned,
      });
    };

    const hide = () => {
      clearTimeout(timer);
      open = false;
      link = null;
      setIsOpen(false);
    };

    const linkAt = (target: EventTarget | null) =>
      target instanceof Element
        ? target.closest<HTMLElement>("[data-preview]")
        : null;

    const onOver = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const to = linkAt(event.target);
      if (!to) return;
      clearTimeout(timer);
      if (to === link) return;
      pointer = { x: event.clientX, y: event.clientY };
      if (open) show(to, false);
      else timer = window.setTimeout(() => show(to, false), REST);
    };

    const onOut = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !linkAt(event.target)) return;
      if (linkAt(event.relatedTarget) === linkAt(event.target)) return;
      clearTimeout(timer);
      timer = window.setTimeout(hide, GRACE);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      pointer = { x: event.clientX, y: event.clientY };
      if (open && !calm.matches) run();
    };

    const onFocus = (event: FocusEvent) => {
      const to = linkAt(event.target);
      if (!to?.matches(":focus-visible")) return;
      clearTimeout(timer);
      pointer = { x: middle(to), y: line(to).top };
      show(to, true);
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") hide();
    };

    /** The link moves with the page, and the card with the link. */
    const onScroll = () => {
      if (!link) return;
      place(link);
      y = toY;
      draw();
    };

    const mouse = matchMedia("(hover: hover) and (pointer: fine)");
    const fetching = window.setTimeout(() => {
      if (mouse.matches) setIsReady(true);
    }, 300);

    root.addEventListener("pointerover", onOver);
    root.addEventListener("pointerout", onOut);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("focusin", onFocus);
    root.addEventListener("focusout", hide);
    window.addEventListener("keydown", onKey);
    window.addEventListener("blur", hide);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      clearTimeout(fetching);
      cancelAnimationFrame(frame);
      root.removeEventListener("pointerover", onOver);
      root.removeEventListener("pointerout", onOut);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("focusin", onFocus);
      root.removeEventListener("focusout", hide);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("blur", hide);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const isProfile = !!shown && shown.preview in people;
  const layer = (key: string) =>
    cn(
      "absolute inset-x-0 w-full transition-opacity duration-150 ease-out",
      shown?.below ? "top-0" : "bottom-0",
      key !== shown?.preview && "opacity-0",
      shown?.instant && "transition-none",
    );

  return (
    <div ref={area} className="flex flex-col gap-14">
      {children}
      {/* The link says where it goes, so this is only for the eyes. */}
      <div
        ref={card}
        aria-hidden
        style={{ width: WIDTH, height: HEIGHT }}
        className={cn(
          "pointer-events-none fixed top-0 left-0 z-30",
          shown?.below ? "origin-top" : "origin-bottom",
        )}
      >
        <div
          style={{ height: isProfile ? PROFILE_HEIGHT : HEIGHT }}
          className={cn(
            "absolute inset-x-0 overflow-hidden rounded-[16px] border border-panel-edge bg-panel ease-out",
            // Against the link, so the other edge is what moves.
            shown?.below ? "top-0 origin-top" : "bottom-0 origin-bottom",
            shown?.moved
              ? "transition-[opacity,scale,height]"
              : "transition-[opacity,scale]",
            isOpen ? "duration-200" : "scale-95 opacity-0 duration-120",
            shown?.instant && "transition-none",
          )}
        >
          {isReady && (
            <>
              {Object.entries(previews).map(([key, picture]) => (
                <Image
                  key={key}
                  src={picture}
                  alt=""
                  unoptimized
                  loading="eager"
                  style={{ height: HEIGHT - 2 }}
                  className={cn(
                    "rounded-[15px] object-cover p-0.5",
                    layer(key),
                  )}
                />
              ))}
              {Object.entries(people).map(([key, person]) => (
                <div
                  key={key}
                  style={{ height: PROFILE_HEIGHT - 2 }}
                  className={layer(key)}
                >
                  <ProfileCard {...person} />
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
