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

export const IconPlay = icon("M8 5.5v13l10.5-6.5z");
export const IconCrossSmall = icon("M8 8l8 8M16 8l-8 8");
export const IconCheckmark1Small = icon("M7 12.5l3.5 3.5L17 8.5");
export const IconChevronDownSmall = icon("M8 10l4 4 4-4");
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
