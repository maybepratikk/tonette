import { OutsideLink } from "@/components/outside-link";
import { repo } from "@/lib/site";
import { tableRows } from "@/lib/tables";

/** What the README's Project status says has been tested, and nothing else. */
export function Tested() {
  const setups = tableRows("readme", "## Project status").flatMap(
    ([setup, status]) => (status.endsWith("Tested") ? setup : []),
  );
  return (
    <section aria-labelledby="tested-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="tested-title" className="text-title">
          Tested with
        </h2>
        <p className="text-body text-pretty">
          What it has been tried on so far. Another setup?{" "}
          <OutsideLink
            href={`https://github.com/${repo}/issues/new?template=setup_report.yml`}
          >
            Say how it went
          </OutsideLink>
          , even if it just worked.
        </p>
      </div>
      <ul className="flex flex-col gap-1.5 text-body">
        {setups.map((setup) => (
          <li
            key={setup}
            className="relative pl-4 text-pretty before:absolute before:top-[10px] before:left-0.5 before:size-1 before:rounded-full before:bg-label"
          >
            {setup}
          </li>
        ))}
      </ul>
    </section>
  );
}
