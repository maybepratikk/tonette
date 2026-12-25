import { IconCheckmark2Medium, IconMinusMedium } from "@/components/icons";
import { cn } from "@/lib/utils";

const names = [
  "Tonette",
  "use-sound",
  "Howler.js",
  "react-sounds",
  "soundcn",
  "Cuelume",
];

/** What each one has, in the order of the names. */
const rows: [what: string, values: (string | boolean)[]][] = [
  ["Sounds", ["44", "Yours", "Yours", "72", "700+", "14"]],
  ["Size, in KB", ["11", "11", "~7", "14", "Varies", "10"]],
  ["Plays by itself", [true, false, false, false, false, "Partly"]],
  ["Tuning panel", [true, false, false, false, false, false]],
  ["Made by code", [true, false, false, false, false, true]],
  ["Recordings", [false, true, true, true, true, false]],
  ["Mute is saved", [true, false, false, true, false, false]],
  ["Without React", [true, false, true, false, false, true]],
  ["Licence", ["MIT", "MIT", "MIT", "MIT", "Varies", "MIT"]],
];

/** Not a plain answer, so they're quieter. The page says what they mean. */
const DEPENDS = ["Yours", "Varies", "Partly", "~7"];

function Value({ of: value }: { of: string | boolean }) {
  if (typeof value === "string")
    return (
      <span className={cn(DEPENDS.includes(value) && "text-muted-foreground")}>
        {value}
      </span>
    );
  const Icon = value ? IconCheckmark2Medium : IconMinusMedium;
  return (
    <>
      <Icon
        size={18}
        className={cn("mx-auto", !value && "text-muted-foreground")}
      />
      <span className="sr-only">{value ? "Yes" : "No"}</span>
    </>
  );
}

/**
 * All of them at once, with Tonette's column on a card. On a phone the names
 * stand on their side, so that it fits without scrolling.
 */
export function ComparisonTable({ labelledBy }: { labelledBy: string }) {
  return (
    <table
      aria-labelledby={labelledBy}
      className="w-full table-fixed border-separate border-spacing-0 text-center text-sm/[1.5]"
    >
      <thead>
        <tr className="*:border-b">
          <td className="w-[26%] sm:w-28" />
          {names.map((name, i) => (
            <th
              key={name}
              scope="col"
              className={cn(
                "h-29 pb-2.5 align-bottom text-[12px]/[16px] font-[525] sm:h-16 sm:text-[13px]/[18px]",
                !i && "w-[13%] rounded-t-3xl bg-card sm:w-16",
              )}
            >
              <span className="inline-block max-sm:rotate-180 max-sm:[writing-mode:vertical-rl] sm:w-min">
                {name}
              </span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([what, values]) => (
          <tr key={what} className="not-last:*:border-b">
            <th
              scope="row"
              className="h-10 text-left font-normal text-muted-foreground"
            >
              {what}
            </th>
            {values.map((value, i) => (
              <td
                key={names[i]}
                className={cn(
                  "relative",
                  !i && "bg-card [tr:last-child>&]:rounded-b-3xl",
                )}
              >
                <Value of={value} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
