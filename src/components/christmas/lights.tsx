import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { isStill, useLoop } from "@/components/playground/loop";
import { bulbs, chime, type Bulb } from "@/lib/site/christmas";
import { glass, ridge, socket, wire } from "./colours";
import { followHand, type Pointing } from "./hand";

/** One stretch of wire between two pins, and how far it hangs down. */
interface Swag {
  from: readonly [x: number, y: number];
  to: readonly [x: number, y: number];
  sag: number;
}

interface Hanging {
  bulb: Bulb;
  swag: number;
  /** Where on its stretch, 0 to 1. */
  along: number;
  /** How it hangs when it's still, in degrees. */
  rest: number;
}

const HEIGHT = 96;
/** How near a tap has to be, in pixels. */
const FINGER = 26;

/** Hangs them from one side of the window to the other. */
function hang(width: number) {
  const small = width < 640;
  const size = small ? 0.72 : 0.8;
  const count = Math.max(2, Math.round((width + 40) / (small ? 142 : 240)));
  const each = small ? 3 : 4;
  // Hung by hand, so no two stretches are the same.
  const pin = (i: number) =>
    [
      -20 +
        ((width + 40) * i) / count +
        (i % count ? ((i * 7) % 5) * 3 - 6 : 0),
      2 + ((i * 3) % 4) * 0.7,
    ] as const;
  const swags: Swag[] = Array.from({ length: count }, (_, i) => ({
    from: pin(i),
    to: pin(i + 1),
    sag: small ? 12 + ((i * 5) % 4) : 21 + ((i * 3) % 5),
  }));
  const hanging: Hanging[] = swags.flatMap((_, swag) =>
    Array.from({ length: each }, (_, j) => {
      const k = swag * each + j;
      return {
        bulb: bulbs[k % bulbs.length],
        swag,
        along: (j + 0.5) / each,
        rest: (((k * 37) % 7) - 3) * 1.6,
      };
    }),
  );
  return { size, swags, hanging };
}

/** A pendulum in its own time: how far it's out, and how fast it goes. */
interface Swing {
  out: number;
  speed: number;
}

interface Lit extends Swing {
  /** How much brighter it is than the rest, 0 to 1. */
  heat: number;
  /** The middle of its glass. */
  at: readonly [x: number, y: number];
  /** What the page shows of it now. */
  where?: string;
  shown?: number;
}

/** How each one moves: seconds to go there and back, and to come to rest. */
const BULB = { time: 0.62, rest: 1.1 };
const WIRE = { time: 1.05, rest: 0.9 };

/** Moves it on, and says whether it still swings. */
function swing(one: Swing, { time, rest }: typeof BULB, seconds: number) {
  const pull = (2 * Math.PI) / time;
  for (let left = seconds; left > 0; left -= 0.004) {
    const dt = Math.min(left, 0.004);
    one.speed -= (pull * pull * one.out + (2 / rest) * one.speed) * dt;
    one.out += one.speed * dt;
  }
  if (Math.abs(one.out) > 0.03 || Math.abs(one.speed) > 0.3) return true;
  one.out = one.speed = 0;
  return false;
}

/** How far a point is from the line someone's hand just made. */
function distance(
  [x, y]: readonly [number, number],
  from: Pointing,
  to: Pointing,
) {
  const wide = to.x - from.x;
  const high = to.y - from.y;
  const long = wide * wide + high * high;
  const t = long
    ? Math.min(
        1,
        Math.max(0, ((x - from.x) * wide + (y - from.y) * high) / long),
      )
    : 0;
  return Math.hypot(x - from.x - wide * t, y - from.y - high * t);
}

/**
 * A string of lights along the top of the page, from side to side. One that's
 * touched brightens, swings and rings, with a note for every colour, so running
 * along them plays them like a glockenspiel. They scroll away with the page.
 */
export function Lights() {
  const [width, setWidth] = useState(
    () => document.documentElement.clientWidth,
  );
  useEffect(() => {
    const fit = () => setWidth(document.documentElement.clientWidth);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  const { size, swags, hanging } = useMemo(() => hang(width), [width]);

  const svg = useRef<SVGSVGElement>(null);
  const moving = useRef<{
    wires: Swing[];
    bulbs: Lit[];
  }>({ wires: [], bulbs: [] });
  const parts = useRef<{
    wires: Element[];
    bulbs: { group: Element; hot: SVGElement[] }[];
  }>({ wires: [], bulbs: [] });
  const [still] = useState(isStill);

  /** Puts everything where it is now. */
  const place = () => {
    const now = moving.current;
    const lines = swags.map(({ from, to, sag }, i) => {
      const { out } = now.wires[i];
      return {
        from,
        to,
        x: (from[0] + to[0]) / 2 + out,
        // It's as long as it was, so it rises a little to the sides.
        y: (from[1] + to[1]) / 2 + 2 * sag - Math.abs(out) * 0.12,
      };
    });
    const d = lines
      .map(
        ({ from, to, x, y }, i) =>
          `${i ? "" : `M${from[0]} ${from[1]}`}Q${x.toFixed(2)} ${y.toFixed(2)} ${to[0]} ${to[1]}`,
      )
      .join("");
    for (const path of parts.current.wires) path.setAttribute("d", d);
    parts.current.bulbs.forEach(({ group, hot }, i) => {
      const { swag, along: t, rest } = hanging[i];
      const { from, to, x, y } = lines[swag];
      const one = now.bulbs[i];
      const s = 1 - t;
      const left = s * s * from[0] + 2 * s * t * x + t * t * to[0];
      const top = s * s * from[1] + 2 * s * t * y + t * t * to[1] + 1.6;
      const angle = rest + one.out;
      const way = (angle * Math.PI) / 180;
      one.at = [
        left - Math.sin(way) * 19 * size,
        top + Math.cos(way) * 19 * size,
      ];
      const where = `translate(${left.toFixed(2)} ${top.toFixed(2)}) rotate(${angle.toFixed(2)}) scale(${size})`;
      // Most of them hang still.
      if (where !== one.where) group.setAttribute("transform", where);
      if (one.heat !== one.shown)
        for (const part of hot) part.style.opacity = `${one.heat}`;
      one.where = where;
      one.shown = one.heat;
    });
  };

  useLayoutEffect(() => {
    const root = svg.current!;
    parts.current = {
      wires: [...root.querySelectorAll("[data-wire]")],
      bulbs: [...root.querySelectorAll("[data-bulb]")].map((group) => ({
        group,
        hot: [...group.querySelectorAll<SVGElement>("[data-hot]")],
      })),
    };
    moving.current = {
      wires: swags.map(() => ({ out: 0, speed: 0 })),
      bulbs: hanging.map(() => ({ out: 0, speed: 0, heat: 0, at: [0, 0] })),
    };
    place();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when they're hung again
  }, [swags, hanging]);

  /** Which ones someone's hand is on now. */
  const touched = useRef(new Set<number>());

  const wake = useLoop(svg, (seconds) => {
    const now = moving.current;
    let going = false;
    for (const one of now.wires) going = swing(one, WIRE, seconds) || going;
    now.bulbs.forEach((one, i) => {
      going = swing(one, BULB, seconds) || going;
      const aim = touched.current.has(i) ? 1 : 0;
      // It lights at once and cools slowly, as a filament does.
      one.heat +=
        (aim - one.heat) * (1 - Math.exp(-seconds * (aim ? 28 : 3.2)));
      if (Math.abs(aim - one.heat) < 0.01) one.heat = aim;
      else going = true;
    });
    place();
    return going;
  });

  useEffect(() => {
    let before: (Pointing & { when: number }) | undefined;
    /** Taps that came before the browser lets a page make any sound. */
    let waiting: (() => void) | undefined;
    const reach = 11 * size + 3;

    const nudge = (i: number, across: number, force: number) => {
      const now = moving.current;
      const { bulb, swag, along } = hanging[i];
      const at = (now.bulbs[i].at[0] / width) * 2 - 1;
      const ring = () => chime(bulb, force, at);
      if (navigator.userActivation?.hasBeenActive === false) waiting = ring;
      else ring();
      if (still) return;
      const way = Math.sign(across) || (i % 2 ? 1 : -1);
      // Turning clockwise takes the bottom of a bulb to the left.
      const push = -way * (130 + 190 * force);
      now.bulbs[i].speed += push;
      // The ones beside it feel it through the wire.
      for (const beside of [i - 1, i + 1])
        if (hanging[beside]) now.bulbs[beside].speed += push * 0.22;
      now.wires[swag].speed +=
        way * (14 + 30 * force) * (0.5 + 2 * along * (1 - along));
    };

    const stop = followHand((pointing) => {
      const top = window.scrollY;
      if (!pointing || pointing.y + top > HEIGHT) {
        before = undefined;
        if (!touched.current.size) return;
        touched.current.clear();
        wake.current();
        return;
      }
      const when = performance.now();
      const at = { ...pointing, y: pointing.y + top, when };
      const from = before && when - before.when < 120 ? before : at;
      const across = at.x - from.x;
      const speed =
        Math.hypot(across, at.y - from.y) / Math.max(when - from.when, 4);
      const force = pointing.tapped ? 0.7 : Math.min(1, 0.3 + speed * 0.35);
      const now = new Set<number>();
      const all = moving.current.bulbs;
      if (pointing.tapped) {
        // A finger is larger than a bulb, so it's the one nearest to it.
        const far = all.map((one) => distance(one.at, at, at));
        const nearest = far.indexOf(Math.min(...far));
        if (far[nearest] < FINGER) {
          now.add(nearest);
          nudge(nearest, 0, force);
        }
      } else
        all.forEach((one, i) => {
          if (distance(one.at, at, at) < reach) now.add(i);
          if (distance(one.at, from, at) < reach && !touched.current.has(i))
            nudge(i, across, force);
        });
      touched.current = now;
      before = at;
      wake.current();
    });
    const allowed = () => {
      waiting?.();
      waiting = undefined;
    };
    window.addEventListener("click", allowed);
    return () => {
      stop();
      window.removeEventListener("click", allowed);
    };
  }, [hanging, size, still, wake, width]);

  return (
    <svg
      ref={svg}
      aria-hidden
      width={width}
      height={HEIGHT}
      viewBox={`0 0 ${width} ${HEIGHT}`}
      fill="none"
      className="pointer-events-none absolute top-0 left-0 opacity-100 transition-opacity duration-300 ease-out starting:opacity-0"
    >
      <defs>
        <linearGradient
          id="xmas-socket"
          x1="-5"
          x2="5"
          y1="0"
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          {socket.map((colour, i) => (
            <stop
              key={colour}
              offset={[0, 0.32, 0.55, 1][i]}
              stopColor={colour}
            />
          ))}
        </linearGradient>
        <radialGradient id="xmas-core">
          <stop stopColor="#fff" />
          <stop offset=".45" stopColor="#fff" stopOpacity=".8" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        {bulbs.map((bulb) => {
          const [light, base, deep] = glass[bulb];
          return (
            <g key={bulb}>
              <radialGradient
                id={`xmas-${bulb}`}
                cx="0"
                cy="18"
                r="15"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor={light} />
                <stop offset=".34" stopColor={base} />
                <stop offset="1" stopColor={deep} />
              </radialGradient>
              <radialGradient id={`xmas-${bulb}-glow`}>
                <stop stopColor={base} stopOpacity=".5" />
                <stop offset=".35" stopColor={base} stopOpacity=".18" />
                <stop offset="1" stopColor={base} stopOpacity="0" />
              </radialGradient>
            </g>
          );
        })}
      </defs>
      <path data-wire="" stroke={wire.edge} strokeWidth="3" />
      <path data-wire="" stroke={wire.line} strokeWidth="1.5" />
      {hanging.map(({ bulb }, i) => (
        <g key={i} data-bulb="">
          <circle cy="19" r="22" fill={`url(#xmas-${bulb}-glow)`} />
          <circle
            data-hot=""
            cy="19"
            r="50"
            fill={`url(#xmas-${bulb}-glow)`}
            opacity="0"
          />
          <path
            d="M-3.6 8C-3.9 10.4-7 13-7 18.2C-7 24.2-2.6 30 0 32.4C2.6 30 7 24.2 7 18.2C7 13 3.9 10.4 3.6 8Z"
            fill={`url(#xmas-${bulb})`}
          />
          <path
            data-hot=""
            d="M-3.6 8C-3.9 10.4-7 13-7 18.2C-7 24.2-2.6 30 0 32.4C2.6 30 7 24.2 7 18.2C7 13 3.9 10.4 3.6 8Z"
            fill={glass[bulb][1]}
            opacity="0"
          />
          <ellipse
            cy="18"
            rx="3.6"
            ry="7"
            fill="url(#xmas-core)"
            fillOpacity=".75"
          />
          <ellipse
            data-hot=""
            cy="18"
            rx="6.4"
            ry="11"
            fill="url(#xmas-core)"
            opacity="0"
          />
          <path
            d="M-4.6 14.2C-5.6 16.6-5.4 20.6-3.8 23.4"
            stroke="#fff"
            strokeOpacity=".8"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <path
            d="M4.9 19.8C4.4 22.8 3 25.4 1.6 27.2"
            stroke="#fff"
            strokeOpacity=".28"
            strokeWidth=".9"
            strokeLinecap="round"
          />
          <path
            d="M-1.6 0C-1.6-3 1.6-3 1.6 0"
            stroke={wire.loop}
            strokeWidth="1.2"
          />
          <path
            d="M-3.4-.4H3.4C4.2-.4 4.7.1 4.7.9V8.2C4.7 8.9 4.2 9.3 3.6 9.3H-3.6C-4.2 9.3-4.7 8.9-4.7 8.2V.9C-4.7.1-4.2-.4-3.4-.4Z"
            fill="url(#xmas-socket)"
          />
          <path
            d="M-4.7 3.1H4.7M-4.7 5.6H4.7"
            stroke={ridge}
            strokeOpacity=".7"
            strokeWidth=".7"
          />
        </g>
      ))}
    </svg>
  );
}
