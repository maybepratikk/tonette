import type { SVGProps } from "react";

// The panel's icons, drawn for this. The site's own come from a package that
// people who install the panel don't have, so its build swaps these in.

type IconProps = { size?: string | number } & SVGProps<SVGSVGElement>;

const icon = (d: string) =>
  function Icon({ size = 24, ...props }: IconProps) {
    return (
      <svg
        aria-hidden
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        {...props}
      >
        <path d={d} />
      </svg>
    );
  };

export const IconPlay = icon("M7 4.75v14.5l12.5-7.25z");
export const IconCrossMedium = icon("M6.5 6.5l11 11M17.5 6.5l-11 11");
export const IconCheckmark2Medium = icon("M5 13.5L9.5 18 19 7");
export const IconChevronDownMedium = icon("M6 9.5l6 6 6-6");
export const IconSquareBehindSquare1 = icon("M9 9h11v11H9zM15 9V4H4v11h5");
export const IconArrowRotateCounterClockwise = icon(
  "M5 5v4h4M5.5 9a7.500 7.500 0 1 1-1 5",
);
export const IconArrowUndoUp = icon("M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3");
export const IconVolumeFull = icon(
  "M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11",
);
export const IconVolumeOff = icon(
  "M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5",
);
export const IconChevronLeftMedium = icon("M14.5 6l-6 6 6 6");
export const IconSquareCursor = icon(
  "M19 9.500v-3A2.500 2.500 0 0 0 16.500 4h-10A2.500 2.500 0 0 0 4 6.500v10A2.500 2.500 0 0 0 6.500 19h3M11.500 11.500l9 3.200-4 1.800-1.800 4z",
);
export const IconChainLink1 = icon(
  "M10 14a4 4 0 0 0 5.700 0l3.300-3.300a4 4 0 0 0-5.700-5.700L12 6.300M14 10a4 4 0 0 0-5.700 0L5 13.300a4 4 0 0 0 5.700 5.700L12 17.700",
);
export const IconBrokenChainLink1 = icon(
  "M14.500 14.700l4.500-4a4 4 0 0 0-5.700-5.700l-1.800 1.800M9.500 9.300L5 13.300a4 4 0 0 0 5.700 5.700l1.800-1.800M8 4v2.500M4 8h2.500M16 20v-2.500M20 16h-2.500",
);
