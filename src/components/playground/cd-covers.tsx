import type { ReactNode } from "react";
import { paint } from "@/components/playground/colours";

export interface Cover {
  title: string;
  /** The spine and the disc's print, and what's written on them. */
  ground: string;
  ink: string;
  art: ReactNode;
}

const count = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Made for this page: eight records nobody released, 160 square. */
export const covers: Cover[] = [
  {
    title: "Low Tide",
    ground: paint.night,
    ink: paint.cream,
    art: (
      <>
        <circle cx="80" cy="84" r="34" fill={paint.cream} />
        {count(9).map((i) => (
          <rect
            key={i}
            y={84 + i * 9}
            width="160"
            height={1.5 + i * 0.9}
            fill={paint.night}
          />
        ))}
      </>
    ),
  },
  {
    title: "Ninth Floor",
    ground: paint.clay,
    ink: paint.paper,
    art: count(42).map((i) => (
      <rect
        key={i}
        x={24 + (i % 6) * 19.5}
        y={30 + Math.floor(i / 6) * 17}
        width="14"
        height="11"
        fill={i === 22 ? paint.paper : paint.rust}
      />
    )),
  },
  {
    title: "Paper Moons",
    ground: paint.cream,
    ink: paint.ink,
    art: count(5).map((i) => (
      <g key={i} transform={`translate(${24 + i * 28} 80)`}>
        <circle r="12.5" fill={paint.ink} />
        <circle
          r="12.5"
          cx={(i - 2) * 9}
          fill={i === 2 ? paint.ink : paint.cream}
        />
      </g>
    )),
  },
  {
    title: "Warm Static",
    ground: paint.pine,
    ink: paint.ochre,
    art: count(144).map((i) => {
      const x = i % 12;
      const y = Math.floor(i / 12);
      const far = Math.hypot(x - 7.4, y - 4.2);
      return (
        <circle
          key={i}
          cx={14 + x * 12}
          cy={14 + y * 12}
          r={Math.max(5.2 - far * 0.6, 0.9)}
          fill={paint.ochre}
        />
      );
    }),
  },
  {
    title: "Long Division",
    ground: paint.paper,
    ink: paint.clay,
    art: count(10).map((i) => (
      <rect
        key={i}
        x={14 + i * 13.4}
        y="24"
        width={11.5 - i * 1.1}
        height="112"
        fill={i % 3 === 1 ? paint.sea : paint.clay}
      />
    )),
  },
  {
    title: "Slow Sunday",
    ground: paint.rose,
    ink: paint.rust,
    art: (
      <>
        {count(6).map((i) => (
          <path
            key={i}
            d={`M ${80 - 66 + i * 11} 124 a ${66 - i * 11} ${66 - i * 11} 0 0 1 ${2 * (66 - i * 11)} 0 z`}
            fill={i % 2 ? paint.rose : paint.rust}
          />
        ))}
      </>
    ),
  },
  {
    title: "Second Wind",
    ground: paint.sea,
    ink: paint.sky,
    art: count(11).map((i) => (
      <path
        key={i}
        d={`M -10 ${22 + i * 12} C 40 ${-6 + i * 12} 70 ${58 + i * 9} 170 ${14 + i * 13}`}
        fill="none"
        stroke={i === 5 ? paint.paper : paint.sky}
        strokeWidth={i === 5 ? 3.5 : 1.4}
      />
    )),
  },
  {
    title: "Small Hours",
    ground: paint.ink,
    ink: paint.paper,
    art: (
      <g transform="translate(80 80)">
        {count(60).map((i) => (
          <rect
            key={i}
            x="-0.6"
            y="-56"
            width={i % 5 ? 0.8 : 1.8}
            height={i % 5 ? 6 : 12}
            transform={`rotate(${i * 6})`}
            fill={i === 20 ? paint.clay : paint.paper}
          />
        ))}
        <rect
          x="-1"
          y="-34"
          width="2"
          height="38"
          rx="1"
          transform="rotate(120)"
          fill={paint.clay}
        />
      </g>
    ),
  },
];
