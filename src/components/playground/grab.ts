import { Plane, Vector3, type Mesh } from "three";
import type { Studio } from "@/components/playground/studio";

/** What a scene does with a thing that's picked up. */
interface Hand {
  canvas: HTMLCanvasElement;
  stage: Pick<Studio, "aim">;
  /** What can be picked up. */
  meshes: Mesh[];
  /** What the plane it moves in faces: you, unless this says otherwise. */
  facing?: Vector3;
  /** The box, on a page that a finger beside the things scrolls. */
  scrolls?: HTMLElement;
  /** Which one was taken hold of, and where on it. */
  take: (i: number, at: Vector3) => void;
  /** Where the hand is now, in that plane. */
  pull: (to: Vector3) => void;
  /** Let go of, and whether it was only pressed. */
  drop: (pressed: boolean) => void;
}

/** Picks things up in a 3D scene with the pointer, one at a time. */
export function grab({
  canvas,
  stage,
  meshes,
  facing = new Vector3(0, 0, 1),
  scrolls,
  take,
  pull,
  drop,
}: Hand) {
  const hit = (e: { clientX: number; clientY: number }) =>
    stage.aim(e).intersectObjects(meshes, false).at(0);

  let press:
    | { pointer: number; plane: Plane; x: number; y: number; moved: boolean }
    | undefined;
  const onDown = (e: PointerEvent) => {
    if (press || e.button) return;
    const found = hit(e);
    if (!found) return;
    canvas.setPointerCapture(e.pointerId);
    press = {
      pointer: e.pointerId,
      // It moves in the plane it's in, the way you're looking at it.
      plane: new Plane().setFromNormalAndCoplanarPoint(facing, found.point),
      x: e.clientX,
      y: e.clientY,
      moved: false,
    };
    canvas.style.cursor = "grabbing";
    take(meshes.indexOf(found.object as Mesh), found.point);
  };
  const onMove = (e: PointerEvent) => {
    if (!press) {
      if (e.pointerType === "mouse") canvas.style.cursor = hit(e) ? "grab" : "";
      return;
    }
    if (e.pointerId !== press.pointer) return;
    // Let go of where the page couldn't see it.
    if (!e.buttons) return onUp(e);
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 4)
      press.moved = true;
    if (!press.moved) return;
    const to = stage.aim(e).ray.intersectPlane(press.plane, new Vector3());
    if (to) pull(to);
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== press?.pointer) return;
    const { moved } = press;
    press = undefined;
    canvas.style.cursor = "";
    drop(!moved && e.type === "pointerup");
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  // A finger on a thing moves it; anywhere else it scrolls the page.
  // On the box, as Chrome only asks a canvas the first time.
  scrolls?.addEventListener(
    "touchstart",
    (e) => {
      if (hit(e.touches[0])) e.preventDefault();
    },
    { passive: false },
  );

  return {
    /** Whether the pointer has one. */
    holds: () => !!press,
  };
}
