/** Where someone points, in the window, and what with. */
export interface Pointing {
  x: number;
  y: number;
  /** It's a finger, which has only just come down. */
  tapped?: boolean;
}

/** What lies over the snow and the lights: the editor and its menus. */
const OVER = "aside, dialog, [role=dialog], [role=listbox], [role=menu]";

/**
 * Follows the mouse, or a finger while it's down, across the whole window. It
 * only looks on, so what's under it can still be pressed. Calls back with
 * nothing once it's gone, or on something that lies over the page.
 */
export function followHand(moved: (at: Pointing | undefined) => void) {
  const at = (event: PointerEvent, tapped?: boolean) => {
    const over = event.target instanceof Element && event.target.closest(OVER);
    moved(over ? undefined : { x: event.clientX, y: event.clientY, tapped });
  };
  const move = (event: PointerEvent) => at(event);
  const down = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") at(event, true);
  };
  const up = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") moved(undefined);
  };
  const gone = () => moved(undefined);

  const page = document.documentElement;
  const passive = { passive: true };
  window.addEventListener("pointermove", move, passive);
  window.addEventListener("pointerdown", down, passive);
  window.addEventListener("pointerup", up, passive);
  window.addEventListener("pointercancel", gone, passive);
  window.addEventListener("blur", gone);
  page.addEventListener("pointerleave", gone);
  return () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerdown", down);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", gone);
    window.removeEventListener("blur", gone);
    page.removeEventListener("pointerleave", gone);
  };
}
