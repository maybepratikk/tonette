import { useEffect, useRef } from "react";
import { isStill } from "@/components/playground/loop";
import { burst, crunch, knock, patter } from "@/lib/site/christmas";
import { claim } from "../../../runtime/listen";
import { flake } from "./colours";
import { Drift, type Hand, type Heard } from "./drift";
import { controlAt, followHand, isCovered } from "./hand";
import { SnowPainter } from "./paint-snow";

/** How much of the window's bottom the drift can reach, in pixels. */
const TALL = 260;
/** How wide a piece of it is that's drawn at once while it slowly grows. */
const STRIP = 120;

interface Flake {
  x: number;
  y: number;
  /** 0 is far, and 2 is near. */
  depth: number;
  fall: number;
  sway: number;
  at: number;
  /** Which of the pictures of its kind. */
  look: number;
  turn: number;
  /** Only some of them are seen over what people read. */
  keen: number;
}

/** For each depth: its size, how clear it is, and how fast it falls. */
const DEPTHS = [
  { size: 1, blur: 0.35, bits: 1, alpha: 0.42, fall: 24, sway: 5, area: 11800 },
  { size: 1.7, blur: 0.6, bits: 3, alpha: 0.7, fall: 40, sway: 9, area: 25000 },
  {
    size: 2.6,
    blur: 1.2,
    bits: 5,
    alpha: 0.72,
    fall: 62,
    sway: 15,
    area: 81000,
  },
] as const;
const LOOKS = 4;

/** A few flakes stuck together, as they fall in real snow. */
function clump(depth: (typeof DEPTHS)[number], scale: number) {
  const picture = document.createElement("canvas");
  const half = (depth.size * 1.7 + depth.blur * 2 + 1) * scale;
  picture.width = picture.height = Math.ceil(half * 2);
  const ctx = picture.getContext("2d")!;
  for (let i = 0; i < depth.bits; i++) {
    const out = i ? depth.size * (0.45 + Math.random() * 0.5) : 0;
    const way = ((i + Math.random() * 0.8) / depth.bits) * 2 * Math.PI;
    const x = half + Math.cos(way) * out * scale;
    const y = half + Math.sin(way) * out * scale;
    const size = depth.size * (i ? 0.4 + Math.random() * 0.35 : 0.7);
    const soft = (size + depth.blur * 1.6) * scale;
    const fill = ctx.createRadialGradient(x, y, 0, x, y, soft);
    // It fades around its edge as something out of focus does.
    for (let t = 0; t <= 1; t += 0.125) {
      const off = (t * soft) / scale - size;
      const seen = Math.min(1, Math.max(0, 0.5 - off / (depth.blur * 3.2)));
      const alpha = seen * seen * (3 - 2 * seen);
      fill.addColorStop(t, `rgba(${flake}, ${alpha.toFixed(3)})`);
    }
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, soft, 0, 7);
    ctx.fill();
  }
  return picture;
}

/**
 * Snow that falls behind the page and piles up at the bottom of the window.
 * Moving over the pile rolls some of it up into a ball, which grows as it goes
 * and leaves a groove that the snow slowly fills again.
 */
export function Snow() {
  const sky = useRef<HTMLCanvasElement>(null);
  const pile = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const air = sky.current!;
    const ground = pile.current!;
    const falling = air.getContext("2d")!;
    const lying = ground.getContext("2d")!;
    const still = isStill();

    let width = 0;
    let height = 0;
    let scale = 1;
    let drift: Drift | undefined;
    let painter: SnowPainter;
    let looks: HTMLCanvasElement[][] = [];
    let flakes: Flake[] = [];
    /** What people read, where less of it is seen. */
    let read: [left: number, right: number][] = [];
    let strip = 0;
    let hand: Hand | undefined;

    const fresh = (depth: number, y: number): Flake => ({
      x: Math.random() * (width + 60) - 30,
      y,
      depth,
      fall: DEPTHS[depth].fall * (0.75 + Math.random() * 0.5),
      sway: DEPTHS[depth].sway * (0.6 + Math.random() * 0.8),
      at: Math.random() * 100,
      look: Math.floor(Math.random() * LOOKS),
      turn: Math.random() * 6 - 3,
      keen: Math.random(),
    });

    const fit = () => {
      const wide = document.documentElement.clientWidth;
      const tall = window.innerHeight;
      const sharp = Math.min(window.devicePixelRatio || 1, 2);
      const wider = wide !== width || sharp !== scale;
      // A phone's address bar comes and goes, which changes nothing here.
      const bar = matchMedia("(pointer: coarse)").matches ? 130 : 1;
      if (!wider && Math.abs(tall - height) < bar) return;
      width = wide;
      height = tall;
      scale = sharp;
      read = [...document.querySelectorAll("main > div, nav")]
        .map((element) => element.getBoundingClientRect())
        .filter((box) => box.width && box.width < width * 0.8)
        .map((box) => [box.left - 12, box.right + 12]);

      if (!still) {
        air.width = width * scale;
        air.height = height * scale;
        looks = DEPTHS.map((depth) =>
          Array.from({ length: LOOKS }, () => clump(depth, scale)),
        );
        flakes = DEPTHS.flatMap(({ area }, depth) =>
          Array.from({ length: Math.round((width * height) / area) }, () =>
            fresh(depth, Math.random() * height),
          ),
        );
      }
      if (!wider) return;
      ground.width = width * scale;
      ground.height = TALL * scale;
      // Less motion has all of it there from the start.
      drift = new Drift(width, still ? Infinity : (drift?.age ?? 0));
      painter = new SnowPainter(lying, drift, TALL, scale);
      painter.paint(0, width);
    };

    const snowfall = (seconds: number) => {
      falling.clearRect(0, 0, air.width, air.height);
      for (const one of flakes) {
        const { depth } = one;
        one.at += seconds;
        one.y += one.fall * seconds;
        if (one.y > height + 8) Object.assign(one, fresh(depth, -8));
        const x =
          one.x +
          Math.sin(one.at * 0.9) * one.sway +
          Math.sin(one.at * 0.37 + one.keen * 6) * one.sway * 1.6;
        let seen = 1;
        if (one.keen > 0.28)
          for (const [left, right] of read) {
            const outside = Math.max(left - x, x - right);
            seen = Math.min(seen, Math.max(0, outside / 50));
          }
        if (!seen) continue;
        const picture = looks[depth][one.look];
        const half = picture.width / 2;
        falling.globalAlpha = DEPTHS[depth].alpha * seen;
        const angle = one.turn + one.at * 0.4;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        falling.setTransform(cos, sin, -sin, cos, x * scale, one.y * scale);
        falling.drawImage(picture, -half, -half);
      }
      falling.setTransform(1, 0, 0, 1, 0, 0);
    };

    const hear = (one: Heard) => {
      const at = (one.x / width) * 2 - 1;
      if (one.kind === "roll") crunch(one, at);
      else if (one.kind === "knock") knock(one.radius, one.speed, at);
      else if (one.kind === "burst") burst(one.radius, at);
      else patter(one.size, one.speed, at);
    };

    /** Draws again what the last step changed, each part of it once. */
    const redraw = (drift: Drift) => {
      const parts = drift.touched.slice();
      if (drift.restless) {
        parts.push([strip, strip + STRIP]);
        strip = strip + STRIP >= width ? 0 : strip + STRIP;
      }
      parts.sort((a, b) => a[0] - b[0]);
      let [from, to] = parts[0] ?? [0, 0];
      for (const [left, right] of parts) {
        if (left > to) {
          painter.paint(from, to);
          from = left;
        }
        to = left > to ? right : Math.max(to, right);
      }
      painter.paint(from, to);
    };

    fit();
    window.addEventListener("resize", fit);
    if (still) return () => window.removeEventListener("resize", fit);

    let frame = 0;
    let before = 0;
    const run = (now: number) => {
      frame = requestAnimationFrame(run);
      const seconds = before ? Math.min((now - before) / 1000, 0.05) : 1 / 60;
      before = now;
      snowfall(seconds);
      if (!drift) return;
      drift.step(seconds, hand);
      redraw(drift);
      for (const one of drift.heard) hear(one);
    };
    frame = requestAnimationFrame(run);

    const { body } = document;
    const stop = followHand((at) => {
      const over = at && { x: at.x, y: window.innerHeight - at.y };
      // On something to press it lets go, so that it isn't rolled over.
      hand = at?.control ? undefined : over;
      const on = !!hand && !!drift?.reaches(hand);
      // Words lie under it, but it isn't something to select.
      body.style.cursor = !on
        ? ""
        : drift!.ballAt(hand!)
          ? "pointer"
          : "default";
    });
    // So that moving sideways rolls the snow, and only up and down scrolls.
    body.style.touchAction = "pan-y pinch-zoom";

    const place = (event: MouseEvent) => ({
      x: event.clientX,
      y: window.innerHeight - event.clientY,
    });
    let pressed: Hand | undefined;
    // A press that starts in the snow doesn't select what's under it.
    const press = (event: MouseEvent) => {
      pressed = place(event);
      if (drift?.reaches(pressed) && !controlAt(event)) event.preventDefault();
    };
    /** Pressing a ball breaks it, and not what's out of sight behind it. */
    const release = (event: MouseEvent) => {
      if (!event.detail || isCovered(event)) return;
      const at = place(event);
      const ball = controlAt(event) ? drift?.ballAt(at) : drift?.pressed(at);
      // One that was dragged along was only rolled.
      const far = pressed ? Math.abs(at.x - pressed.x) : 0;
      if (!ball || far > 8) return;
      drift!.burst(ball);
      // So that a button behind it isn't heard either.
      claim();
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("mousedown", press);
    window.addEventListener("click", release, true);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", fit);
      window.removeEventListener("mousedown", press);
      window.removeEventListener("click", release, true);
      body.style.cursor = body.style.touchAction = "";
      stop();
    };
  }, []);

  return (
    <>
      <canvas
        ref={sky}
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 size-full opacity-100 transition-opacity duration-300 ease-out starting:opacity-0"
      />
      <canvas
        ref={pile}
        aria-hidden
        style={{ height: TALL }}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-5 w-full opacity-100 transition-opacity duration-300 ease-out starting:opacity-0"
      />
    </>
  );
}
