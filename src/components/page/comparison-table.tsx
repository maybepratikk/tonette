import Link from "next/link";
import { IconCheckmark2Medium, IconMinusMedium } from "@/components/icons";
import type { Comparison, Value as Said } from "@/lib/site/compare";
import { cn } from "@/lib/utils";

const nameClass =
  "font-[525] text-foreground hover:underline hover:decoration-muted-foreground hover:underline-offset-3";

function Value({ of: value }: { of: Said }) {
  if (typeof value === "string") return value;
  const Icon = value ? IconCheckmark2Medium : IconMinusMedium;
  return (
    <>
      {/* The icon has 3px of air at its start, so it's pulled in line with words. */}
      <Icon size={18} className={cn("-ml-0.75", !value && "text-label")} />
      <span className="sr-only">{value ? "Yes" : "No"}</span>
    </>
  );
}

/**
 * One to a row, on one line, with Tonette's in white on a card and the others
 * quieter. Where there's no room for the columns, a row is its name over three
 * columns of its own, so nothing scrolls sideways. That takes the roles away
 * from the elements, so they're said again.
 */
export function ComparisonTable({
  of: { kind, columns, rows },
  labelledBy,
}: {
  of: Comparison;
  labelledBy: string;
}) {
  return (
    <table
      role="table"
      aria-labelledby={labelledBy}
      className="w-full table-fixed border-separate border-spacing-0 text-left text-sm/[1.5] tabular-nums max-md:block"
    >
      <thead role="rowgroup" className="max-md:sr-only">
        <tr role="row">
          {[kind, ...columns].map((name) => (
            <th
              key={name}
              role="columnheader"
              scope="col"
              className="pr-3 pb-3 align-bottom text-[13px]/[1.5] font-normal text-muted-foreground first:w-[22%] first:pl-5 last:pr-0"
            >
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup" className="max-md:block">
        {rows.map(({ name, href, values }, i) => (
          <tr
            key={name}
            role="row"
            className={cn(
              "max-md:grid max-md:grid-cols-3 max-md:gap-x-3 max-md:gap-y-2.5 max-md:px-4 max-md:py-5",
              i
                ? "text-muted-foreground max-md:not-last:border-b not-last:md:*:border-b"
                : "max-md:rounded-2xl max-md:bg-card md:*:bg-card md:*:first:rounded-l-2xl md:*:last:rounded-r-2xl",
            )}
          >
            <th
              role="rowheader"
              scope="row"
              className="font-normal max-md:col-span-full md:h-13 md:pr-3 md:pl-5"
            >
              {i ? (
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className={nameClass}
                >
                  {name}
                </a>
              ) : (
                <Link href={href} className={nameClass}>
                  {name}
                </Link>
              )}
            </th>
            {values.map((value, i) => (
              <td key={columns[i]} role="cell" className="md:pr-3">
                <span
                  aria-hidden
                  className="block text-xs/[1.5] text-label md:hidden"
                >
                  {columns[i]}
                </span>
                <span className="flex min-h-[21px] items-center">
                  <Value of={value} />
                </span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
