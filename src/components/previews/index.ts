import type { StaticImageData } from "next/image";
import allo from "./allo.webp";
import central from "./central.webp";
import csound from "./csound.webp";
import geist from "./geist.webp";
import handbell from "./handbell.webp";
import klatzky from "./klatzky.webp";
import liquids from "./liquids.webp";
import next from "./next.webp";
import paper from "./paper.webp";
import pratik from "./pratik.webp";
import tailwind from "./tailwind.webp";
import vercel from "./vercel.webp";

/** What the sites the colophon links to look like, 560 by 350. */
export const previews = {
  pratik,
  paper,
  next,
  tailwind,
  vercel,
  allo,
  geist,
  central,
  csound,
  handbell,
  klatzky,
  liquids,
} satisfies Record<string, StaticImageData>;

export type Preview = keyof typeof previews;
