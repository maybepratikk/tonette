import type { Bulb } from "@/lib/site/christmas";

/** Lit glass: where it's brightest, its own colour, and at the edge. */
export const glass: Record<Bulb, readonly [string, string, string]> = {
  red: ["#ffd2c4", "#ff4d2e", "#8f1606"],
  amber: ["#fff3cf", "#ffc928", "#9c6500"],
  green: ["#c9ffe0", "#22c873", "#04603a"],
  blue: ["#cfdcff", "#3d6bff", "#10268c"],
  pink: ["#ffe6f3", "#ff8cc6", "#a02d69"],
};

export const wire = { line: "#3a443e", edge: "#0b0d0c", loop: "#39423d" };
/** The socket, from left to right, and its ridges. */
export const socket = ["#1d2320", "#56625b", "#2f3833", "#141816"] as const;
export const ridge = "#0c0f0d";

type Rgb = readonly [red: number, green: number, blue: number];

/** Each mound at its crest and far down, from the back. */
export const mounds: readonly (readonly [Rgb, Rgb])[] = [
  [
    [216, 219, 225],
    [128, 133, 141],
  ],
  [
    [246, 247, 249],
    [160, 165, 174],
  ],
  [
    [240, 242, 245],
    [168, 173, 181],
  ],
];
/** What's in the shade of what's in front, and under a ball. */
export const shade: Rgb = [58, 64, 78];
/** A ball where the light falls on it, and where it doesn't. */
export const ball: readonly [Rgb, Rgb] = [
  [252, 253, 254],
  [122, 129, 142],
];
export const flake = "236, 239, 244";
