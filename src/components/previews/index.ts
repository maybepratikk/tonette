import type { StaticImageData } from "next/image";
import allo from "./allo.webp";
import central from "./central.webp";
import csound from "./csound.webp";
import geist from "./geist.webp";
import handbell from "./handbell.webp";
import josh from "./josh.webp";
import klatzky from "./klatzky.webp";
import liquids from "./liquids.webp";
import next from "./next.webp";
import paper from "./paper.webp";
import pratik from "./pratik.webp";
import tailwind from "./tailwind.webp";
import vercel from "./vercel.webp";

/** What the sites the colophon links to look like, 560 by 350. */
export const previews = {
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

export type Person = {
  name: string;
  /** On X, without the @. */
  handle: string;
  /** What they are and what they make, in the words of their bio. */
  role: string;
  work: string;
  photo: StaticImageData;
};

/** The people it links to, as X has them. No counts: they'd soon be wrong. */
export const people = {
  josh: {
    name: "Josh Puckett",
    handle: "joshpuckett",
    role: "designer, investor, advisor",
    work: "interfacecraft.dev · dialkit.dev",
    photo: josh,
  },
  pratik: {
    name: "Pratik",
    handle: "maybepratik",
    role: "product designer",
    work: "paper mirror → p-mirror.com",
    photo: pratik,
  },
} satisfies Record<string, Person>;

export type Preview = keyof typeof previews | keyof typeof people;
