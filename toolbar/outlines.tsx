import { useEffect, useRef } from "react";
import { boxOf } from "./find";
import styles from "./panel.module.css";

/** How far from the element its outline is, in pixels. */
const GAP = 2;
/** More than this at once says nothing more. */
const MOST = 200;

/** Draws around these, and stays on them while the page moves. */
export function Outlines({ elements }: { elements: Element[] }) {
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const drawn = elements.slice(0, MOST).map((element) => {
      const around = document.createElement("div");
      around.className = styles.around;
      const radius = parseFloat(getComputedStyle(element).borderRadius) || 0;
      around.style.borderRadius = `${radius + GAP}px`;
      return { element, around };
    });
    layer.current!.replaceChildren(...drawn.map(({ around }) => around));
    let frame = 0;
    const place = () => {
      const boxes = drawn.map(({ element }) => boxOf(element));
      drawn.forEach(({ element, around: { style } }, i) => {
        const { x, y, width, height } = boxes[i];
        style.display = element.isConnected && width ? "" : "none";
        style.translate = `${x - GAP}px ${y - GAP}px`;
        style.width = `${width + GAP * 2}px`;
        style.height = `${height + GAP * 2}px`;
      });
      frame = requestAnimationFrame(place);
    };
    place();
    return () => cancelAnimationFrame(frame);
  }, [elements]);
  return (
    <div
      ref={layer}
      aria-hidden
      className="pointer-events-none fixed inset-0"
    />
  );
}
