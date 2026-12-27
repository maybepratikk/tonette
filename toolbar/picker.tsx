import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { boxOf, cap, pointed, wordFor } from "./find";
import { originOf } from "./origin";
import { Outlines } from "./outlines";

/** What scrolls at a point, inside the page. */
function scroller(from: Element | null) {
  for (let el = from; el && el !== document.body; el = el.parentElement) {
    const { overflowY } = getComputedStyle(el);
    if (/auto|scroll/.test(overflowY) && el.scrollHeight > el.clientHeight)
      return el;
  }
  return document.scrollingElement;
}

/** In someone's app it's in the panel's shadow root, and on the site it isn't. */
function hostOf(layer: Element) {
  const root = layer.getRootNode();
  return root instanceof ShadowRoot ? (root.host as HTMLElement) : null;
}

/** What's under the pointer, below the layer. */
const behind = (layer: Element, x: number, y: number) =>
  document
    .elementsFromPoint(x, y)
    .find((element) => element !== hostOf(layer) && !layer.contains(element)) ??
  null;

function under(layer: Element, at: { clientX: number; clientY: number }) {
  const found = behind(layer, at.clientX, at.clientY);
  return found && pointed(found);
}

/**
 * Lies over the app while someone picks something in it. So the app hears
 * nothing of it: no press, no hover, and nothing it closes on.
 */
export function Picker({
  onPick,
  onCancel,
}: {
  onPick: (element: Element, keyboard: boolean) => void;
  onCancel: () => void;
}) {
  const layer = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState<Element | null>(null);
  // What was under the pointer when it went down. A popover in the app closes
  // on that, before there's a click.
  const pressed = useRef<Element | null>(null);

  const point = (event: MouseEvent) => setOver(under(layer.current!, event));

  // Above the app's own popovers too, which lie over any other element.
  useLayoutEffect(() => {
    const host = hostOf(layer.current!);
    if (!host?.showPopover) return;
    host.popover = "manual";
    host.showPopover();
    return () => {
      if (host.isConnected) host.hidePopover();
      host.popover = null;
    };
  }, []);

  // With the keyboard it's the one that has the focus.
  const focused = useRef<Element | null>(null);
  const latest = useRef(onPick);
  useEffect(() => {
    latest.current = onPick;
  });
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const { key } = event;
      const press = (key === "Enter" || key === " ") && focused.current;
      if (key !== "Escape" && !press) return;
      // It's for this, and not for the app.
      event.preventDefault();
      event.stopImmediatePropagation();
      if (press) latest.current(focused.current!, true);
      else onCancel();
    };
    const onFocus = ({ target }: FocusEvent) => {
      focused.current =
        target instanceof Element && target !== hostOf(layer.current!)
          ? pointed(target)
          : null;
      setOver(focused.current);
    };
    // The page would scroll by itself, but nothing that scrolls inside it.
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const at = behind(layer.current!, event.clientX, event.clientY);
      const lines = event.deltaMode ? 16 : 1;
      scroller(at)?.scrollBy({
        left: event.deltaX * lines,
        top: event.deltaY * lines,
        behavior: "instant",
      });
      setOver(under(layer.current!, event));
    };
    const { current } = layer;
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("focusin", onFocus, true);
    current!.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("focusin", onFocus, true);
      current!.removeEventListener("wheel", onWheel);
    };
  }, [onCancel]);

  // Its name goes above it, or below where there's no room.
  useLayoutEffect(() => {
    if (!over) return;
    const box = boxOf(over);
    const { style, offsetWidth, offsetHeight } = tag.current!;
    const top = box.top - offsetHeight - 8;
    const x = Math.min(box.left, innerWidth - offsetWidth - 8);
    const y = top > 8 ? top : Math.min(box.bottom + 8, innerHeight - 34);
    style.translate = `${Math.max(x, 8)}px ${y}px`;
  }, [over]);

  return (
    <div
      ref={layer}
      data-picker
      className="fixed inset-0 cursor-crosshair font-sans antialiased"
      onPointerMove={point}
      onPointerDown={(event) => {
        pressed.current = under(layer.current!, event);
        setOver(pressed.current);
      }}
      onPointerLeave={() => setOver(null)}
      // What has the focus in the app keeps it.
      onMouseDown={(event) => event.preventDefault()}
      onClick={(event) => {
        const element = pressed.current ?? under(layer.current!, event);
        if (element) onPick(element, false);
      }}
      onContextMenu={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <OutlineOf element={over} />
      {over && (
        <div
          ref={tag}
          className="pointer-events-none absolute top-0 left-0 flex h-6.5 max-w-60 items-center rounded-full bg-toast px-2.5 text-xs whitespace-nowrap text-foreground inner-ring"
        >
          <span className="truncate">
            {originOf(over).component ?? cap(wordFor(over))}
          </span>
        </div>
      )}
    </div>
  );
}

function OutlineOf({ element }: { element: Element | null }) {
  const [elements, setElements] = useState<Element[]>([]);
  if (elements[0] !== (element ?? undefined))
    setElements(element ? [element] : []);
  return <Outlines elements={elements} />;
}
