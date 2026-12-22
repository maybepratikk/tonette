import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";

/** Where the panel is: how far from the sides it's nearest to, in pixels. */
interface Place {
  side: "left" | "right";
  x: number;
  end: "top" | "bottom";
  y: number;
}

const KEY = "tonette-place";
/** As close as it gets to the window's edge. The same as in the CSS. */
const EDGE = 8;
// How far the pointer moves before it's a drag and not a press.
const START = { touch: 8, mouse: 4 };

function saved(): Place | null {
  try {
    const place = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return Number.isFinite(place?.x) && Number.isFinite(place?.y)
      ? place
      : null;
  } catch {
    return null;
  }
}

function save(place: Place | null) {
  try {
    if (place) localStorage.setItem(KEY, JSON.stringify(place));
    else localStorage.removeItem(KEY);
  } catch {}
}

/** The place of a box, kept on the screen. */
function placeOf(left: number, top: number, width: number, height: number) {
  const { clientWidth } = document.documentElement;
  const right = clientWidth - left - width;
  const bottom = window.innerHeight - top - height;
  const within = (value: number, other: number) =>
    Math.max(EDGE, Math.min(value, value + other - EDGE));
  return {
    ...(left < right
      ? { side: "left", x: within(left, right) }
      : { side: "right", x: within(right, left) }),
    ...(top < bottom
      ? { end: "top", y: within(top, bottom) }
      : { end: "bottom", y: within(bottom, top) }),
  } satisfies Place;
}

/** Tells the CSS where it is. Null is the corner it starts in. */
function show({ style, dataset }: HTMLElement, place: Place | null) {
  if (place) {
    style.setProperty("--x", `${place.x}px`);
    style.setProperty("--y", `${place.y}px`);
    dataset.side = place.side;
    dataset.end = place.end;
  } else {
    style.removeProperty("--x");
    style.removeProperty("--y");
    delete dataset.side;
    delete dataset.end;
  }
}

/**
 * Moves the panel to where it's dragged, by the closed button or by the head
 * of the open panel, and remembers it. The CSS does the rest: the panel opens
 * from the button towards the middle, and stays on the screen.
 */
export function useDrag(shell: RefObject<HTMLElement | null>, open: boolean) {
  const [dragging, setDragging] = useState(false);
  // Whether it has been moved from the corner it starts in.
  const [placed, setPlaced] = useState(() => !!saved());
  const ended = useRef(-Infinity);
  const stop = useRef<() => void>(undefined);
  useEffect(() => () => stop.current?.(), []);

  useLayoutEffect(() => show(shell.current!, saved()), [shell]);

  const onPointerDown = (down: ReactPointerEvent) => {
    ended.current = -Infinity;
    const target = down.target as Element;
    if (down.button || !down.isPrimary || target.closest("[role=listbox]"))
      return;
    const box = open ? shell.current! : target.closest("button");
    if (!box) return;
    // Pressed, the button is a little smaller, but around the same middle.
    const rect = box.getBoundingClientRect();
    const width = parseFloat(getComputedStyle(box).width);
    const height = parseFloat(getComputedStyle(box).height);
    const left = rect.left + (rect.width - width) / 2;
    const top = rect.top + (rect.height - height) / 2;
    const far = down.pointerType === "mouse" ? START.mouse : START.touch;
    let place: Place | undefined;

    const onMove = (event: PointerEvent) => {
      if (event.pointerId !== down.pointerId) return;
      // Let go where nothing could tell.
      if (!event.buttons) return end(event);
      const x = event.clientX - down.clientX;
      const y = event.clientY - down.clientY;
      if (!place) {
        if (Math.hypot(x, y) < far) return;
        // From here the app under it hears nothing of the pointer.
        shell.current!.setPointerCapture(event.pointerId);
        setDragging(true);
      }
      place = placeOf(left + x, top + y, width, height);
      show(shell.current!, place);
    };
    const end = (event: PointerEvent) => {
      if (event.pointerId !== down.pointerId) return;
      stop.current?.();
      if (!place) return;
      ended.current = event.timeStamp;
      save(place);
      setPlaced(true);
    };
    stop.current?.();
    stop.current = () => {
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", end, true);
      window.removeEventListener("pointercancel", end, true);
      stop.current = undefined;
      setDragging(false);
    };
    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("pointerup", end, true);
    window.addEventListener("pointercancel", end, true);
  };

  /** Letting go of a drag isn't a press on what it started on. */
  const onClickCapture = (event: MouseEvent) => {
    if (event.detail && event.timeStamp - ended.current < 300)
      event.stopPropagation();
  };

  /** Back to the corner it starts in. */
  const onDoubleClick = (event: MouseEvent) => {
    if (!open || !placed) return;
    if ((event.target as Element).closest("button, [role=listbox]")) return;
    const from = shell.current!.getBoundingClientRect();
    show(shell.current!, null);
    save(null);
    setPlaced(false);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = shell.current!.getBoundingClientRect();
    shell.current!.animate(
      {
        translate: [`${from.x - to.x}px ${from.y - to.y}px`, "0px 0px"],
      },
      { duration: 280, easing: "cubic-bezier(0.32, 0.72, 0, 1)" },
    );
  };

  return { dragging, placed, onPointerDown, onClickCapture, onDoubleClick };
}
