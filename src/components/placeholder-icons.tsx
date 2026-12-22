import type { SVGProps } from "react";

// Plain shapes that stand in for Central Icons until `pnpm icons:install`
// has run, which then deletes this file.

type IconProps = { size?: string | number } & SVGProps<SVGSVGElement>;

const icon = (d: string) =>
  function PlaceholderIcon({ size = 24, ...props }: IconProps) {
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

export const IconPlay = icon("M7 5l12 7-12 7z");
export const IconCrossSmall = icon("M8 8l8 8M16 8l-8 8");
export const IconCheckmark1Small = icon("M7 12.5l3.5 3.5L17 8.5");
export const IconChevronDownSmall = icon("M8 10l4 4 4-4");
export const IconSquareBehindSquare1 = icon("M9 9h11v11H9zM15 9V4H4v11h5");
export const IconSettingsSliderHor = icon(
  "M4 8h9M18 8h2M15.5 5.5v5M4 16h2M11 16h9M8.5 13.5v5",
);
export const IconArrowRotateCounterClockwise = icon(
  "M5 5v4h4M5.5 9a7.5 7.5 0 1 1-1 5",
);
export const IconArrowDownWall = icon(
  "M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14",
);
export const IconBell = icon("M6 17V11a6 6 0 0 1 12 0v6zM4 17h16M10 20.5h4");
export const IconArrowUp = icon("M12 19V5M6 11l6-6 6 6");
export const IconArrowUndoUp = icon("M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3");
export const IconArrowRotateClockwise = icon(
  "M19 5v4h-4M18.5 9a7.5 7.5 0 1 0 1 5",
);
export const IconCall = icon(
  "M6 4h3l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v3a2 2 0 0 1-2 2A14 14 0 0 1 4 6a2 2 0 0 1 2-2z",
);
export const IconChevronLeftSmall = icon("M14 8l-4 4 4 4");
export const IconChevronRightSmall = icon("M10 8l4 4-4 4");
export const IconCircleInfo = icon(
  "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8v.01",
);
export const IconCircleX = icon(
  "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.5l5 5M14.5 9.5l-5 5",
);
export const IconDotGrid2x3 = icon(
  "M8.25 6a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0M14.25 6a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0M8.25 12a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0M14.25 12a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0M8.25 18a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0M14.25 18a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0",
);
export const IconExclamationTriangle = icon("M12 4l9 16H3zM12 10v4M12 17v.01");
export const IconHeart = icon(
  "M12 20S4 15 4 9.5A4.2 4.2 0 0 1 12 7.500a4.200 4.200 0 0 1 8 2C20 15 12 20 12 20z",
);
export const IconLock = icon("M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3");
export const IconMinusSmall = icon("M8 12h8");
export const IconPlusSmall = icon("M12 8v8M8 12h8");
export const IconStar = icon(
  "M12 4l2.500 5.200 5.700.8-4.100 4 1 5.600L12 17l-5.100 2.600 1-5.600-4.100-4 5.700-.8z",
);
export const IconTrashCan = icon("M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13");
export const IconTrophy = icon(
  "M8 4h8v6a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 14v5M9 20h6",
);
export const IconUnlocked = icon("M6 11h12v9H6zM9 11V8a3 3 0 0 1 5.800-1");
export const IconVolumeFull = icon(
  "M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11",
);
export const IconVolumeOff = icon(
  "M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5",
);
export const IconWifiFull = icon(
  "M4 10a12 12 0 0 1 16 0M7 13.500a7.500 7.500 0 0 1 10 0M12 18v.01",
);
export const IconWifiNoSignal = icon(
  "M4 10a12 12 0 0 1 16 0M12 18v.01M5 20L19 4",
);
export const IconChainLink1 = icon(
  "M10 14a4 4 0 0 0 5.700 0l3.300-3.300a4 4 0 0 0-5.700-5.700L12 6.300M14 10a4 4 0 0 0-5.700 0L5 13.300a4 4 0 0 0 5.700 5.700L12 17.700",
);
export const IconBrokenChainLink1 = icon(
  "M14.500 14.700l4.500-4a4 4 0 0 0-5.700-5.700l-1.800 1.800M9.500 9.300L5 13.300a4 4 0 0 0 5.700 5.700l1.800-1.800M8 4v2.500M4 8h2.500M16 20v-2.500M20 16h-2.500",
);
