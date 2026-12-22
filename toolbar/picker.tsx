import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { boxOf, meant, originOf, wordFor } from "./find";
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

/**
 * Lies over the app while someone picks something in it. So the app hears
 * nothing of it: no press, no hover, and nothing it closes on.
 */
export function Picker({
  onPick,
  onCancel,
}: {
  onPick: (element: Element) => void;
  onCancel: () => void;
}) {
  const layer = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState<Element | null>(null);
  // What was under the pointer when it went down. A popover in the app closes
  // on that, before there's a click.
  const pressed = useRef<Element | null>(null);

  const under = ({
    clientX,
    clientY,
  }: {
    clientX: number;
    clientY: number;
  }) => {
    const { host } = layer.current!.getRootNode() as ShadowRoot;
    const found = document
      .elementsFromPoint(clientX, clientY)
      .find((element) => element !== host);
    return found ? meant(found) : null;
  };
  const point = (event: MouseEvent) => setOver(under(event));

  // Above the app's own popovers too, which lie over any other element.
  useLayoutEffect(() => {
    const { host } = layer.current!.getRootNode() as ShadowRoot;
    if (!(host instanceof HTMLElement) || !host.showPopover) return;
    host.popover = "manual";
    host.showPopover();
    return () => {
      if (host.isConnected) host.hidePopover();
      host.popover = null;
    };
  }, []);

  useEffect(() => {
    const cancel = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // It's for this, and not for a dialog in the app.
      event.preventDefault();
      event.stopImmediatePropagation();
      onCancel();
    };
    // The page would scroll by itself, but nothing that scrolls inside it.
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const { host } = layer.current!.getRootNode() as ShadowRoot;
      const at = document
        .elementsFromPoint(event.clientX, event.clientY)
        .find((element) => element !== host);
      const lines = event.deltaMode ? 16 : 1;
      scroller(at ?? null)?.scrollBy({
        left: event.deltaX * lines,
        top: event.deltaY * lines,
        behavior: "instant",
      });
      setOver(under(event));
    };
    const { current } = layer;
    window.addEventListener("keydown", cancel, true);
    current!.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.removeEventListener("keydown", cancel, true);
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
        pressed.current = under(event);
        setOver(pressed.current);
      }}
      onPointerLeave={() => setOver(null)}
      // What has the focus in the app keeps it.
      onMouseDown={(event) => event.preventDefault()}
      onClick={(event) => {
        const element = pressed.current ?? under(event);
        if (element) onPick(element);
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
            {originOf(over).component ?? wordFor(over)}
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
