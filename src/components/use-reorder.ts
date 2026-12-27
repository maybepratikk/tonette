import { useState } from "react";

/**
 * A list to put in another order, by dragging something or with the arrow keys.
 * What it looks like and which sounds it makes are up to the list.
 */
export function useReorder<T>(
  first: readonly T[],
  {
    size,
    across = false,
    closed = 0,
    onLift,
    onSwap,
    onDrop,
    onRefuse,
  }: {
    /** A place and the gap after it, in pixels. */
    size: number;
    /** From left to right, not from the top down. */
    across?: boolean;
    /** Places after the last that it can be held over, but not left in. */
    closed?: number;
    onLift: () => void;
    /** It's dragged past another one. */
    onSwap?: () => void;
    onDrop: () => void;
    /** It can't go there. */
    onRefuse?: () => void;
  },
) {
  const [order, setOrder] = useState(first);
  const [held, setHeld] = useState<{
    one: T;
    pointer: number;
    from: number;
    start: number;
    by: number;
  } | null>(null);
  const move = (one: T, to: number) =>
    setOrder(order.filter((other) => other !== one).toSpliced(to, 0, one));
  const along = (e: React.PointerEvent) => (across ? e.clientX : e.clientY);

  const release = (e: React.PointerEvent) => {
    if (held?.pointer !== e.pointerId) return;
    setHeld(null);
    if (held.from + Math.round(held.by / size) >= order.length) onRefuse?.();
    else onDrop();
  };

  return (one: T) => {
    const at = order.indexOf(one);
    const lifted = held?.one === one;
    return {
      /** Its place, from 0. */
      at,
      /** Whether it's being dragged. */
      lifted,
      /** How far it is from the first place, in pixels. */
      offset: lifted ? held.from * size + held.by : at * size,
      /** For what it's taken by. */
      handle: {
        onPointerDown(e: React.PointerEvent) {
          if (e.button !== 0 || held) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setHeld({
            one,
            pointer: e.pointerId,
            from: at,
            start: along(e),
            by: 0,
          });
          onLift();
        },
        onPointerMove(e: React.PointerEvent) {
          if (held?.pointer !== e.pointerId) return;
          const least = -held.from * size;
          const most = least + (order.length - 1 + closed) * size;
          const by = Math.min(Math.max(along(e) - held.start, least), most);
          setHeld({ ...held, by });
          const to = held.from + Math.round(by / size);
          if (to === at || to >= order.length) return;
          move(one, to);
          onSwap?.();
        },
        onPointerUp: release,
        onPointerCancel: release,
        onKeyDown(e: React.KeyboardEvent) {
          const [back, on] = across
            ? ["ArrowLeft", "ArrowRight"]
            : ["ArrowUp", "ArrowDown"];
          const step = { [back]: -1, [on]: 1 }[e.key];
          if (!step) return;
          e.preventDefault();
          const to = at + step;
          if (to < 0 || to >= order.length) return onRefuse?.();
          move(one, to);
          onDrop();
        },
      },
    };
  };
}
