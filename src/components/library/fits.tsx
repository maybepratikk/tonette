"use client";

import { buttonClass } from "@/components/button";
import { IconPlay, IconStop } from "@/components/icons";
import { FIRST_HEARD } from "@/components/library/random";
import { PresetCard } from "@/components/library/preset-card";
import { Swap } from "@/components/swap";
import { apps, type SetId } from "@/lib/library/library";
import type { suggest } from "@/lib/library/library-suggest";
import { track } from "@/lib/site/track";
import type { useInTurn } from "@/lib/library/use-in-turn";

const and = (words: string[]) => new Intl.ListFormat("en-GB").format(words);

/** What it made of the words, so that people see what to say differently. */
function heardAs({ wanted, avoid, kind }: ReturnType<typeof suggest>) {
  const said = [
    [and(wanted), avoid.length && `not ${and(avoid)}`]
      .filter(Boolean)
      .join(" and "),
    kind && `for ${apps[kind]}`,
  ]
    .filter(Boolean)
    .join(", ");
  return said ? `${said[0].toUpperCase()}${said.slice(1)}. ` : "";
}

/** The presets for an app someone described, to hear side by side. */
export function Fits({
  found,
  turn,
  chosen,
  onHearAll,
}: {
  found: ReturnType<typeof suggest>;
  turn: ReturnType<typeof useInTurn>;
  chosen: SetId;
  onHearAll: (id: SetId) => void;
}) {
  const presets = found.options.map(({ set }) => set);
  return (
    <section aria-labelledby="fits-title" data-sound="none">
      <div className="flex items-end justify-between gap-6 px-5.5 pt-4 pb-5 max-sm:px-0">
        <div className="min-w-0">
          <h2
            id="fits-title"
            className="text-xl/[1.3] font-[525] tracking-[-0.01em]"
          >
            Four that fit
          </h2>
          <p className="pt-1 text-[13px]/[1.5] text-balance text-muted-foreground">
            {heardAs(found)}The last is something else, to compare.
          </p>
        </div>
        <button
          type="button"
          data-in-turn
          onClick={() => {
            if (turn.now) return turn.stop();
            track("library_play_all", { what: "presets" });
            turn.play(presets.map(({ id }) => id));
          }}
          className={buttonClass("quiet", "pl-3")}
        >
          <Swap
            swapped={!!turn.now}
            to={
              <>
                <IconStop size={16} />
                Stop
              </>
            }
          >
            <IconPlay size={16} />
            Hear them
          </Swap>
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {presets.map((set) => (
          <PresetCard
            key={set.id}
            set={set}
            isChosen={set.id === chosen}
            cue={turn.now === set.id ? FIRST_HEARD : undefined}
            onHearAll={onHearAll}
          />
        ))}
      </div>
    </section>
  );
}
