import { useState } from "react";
import { buttonClass } from "@/components/button";
import { Collapse } from "@/components/collapse";
import { Group } from "@/components/panel-settings";
import { Segmented } from "@/components/segmented";
import { hasOwn, type Part } from "@/lib/parts";
import { soundIds, soundNames, type SoundId } from "@/lib/sounds";
import { playInstead } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Scope } from "./find";
import { IconChevronDownSmall } from "./icons";

/** What was picked: which ones it's about, and the sound they play. */
export function PickedPart({
  name,
  count,
  scopes,
  scope,
  onScope,
  part,
  onPoint,
}: {
  name: string;
  /** How many are on this page. */
  count: number;
  scopes: Scope[];
  scope?: Scope;
  onScope: (scope: Scope) => void;
  /** Its own sound, unless it's about every one of a kind. */
  part?: Part;
  /** Pointed at, it shows them in the app. */
  onPoint: () => void;
}) {
  return (
    <div onPointerOver={onPoint}>
      <Group name={`${name}, ${count || "none"} on this page`}>
        {scope && scopes.length > 1 && (
          <Segmented
            label="Which ones"
            options={scopes.map(({ id, label }) => ({ value: id, label }))}
            value={scope.id}
            onChange={(id) => onScope(scopes.find((one) => one.id === id)!)}
          />
        )}
        {part && <Plays part={part} />}
      </Group>
    </div>
  );
}

function Plays({ part }: { part: Part }) {
  const { from } = part;
  const [open, setOpen] = useState(from === null);
  const name = from ? soundNames[from] : "Nothing";
  const chip = (id: SoundId | null, label: string) => {
    const chosen = from === id;
    return (
      <button
        key={label}
        type="button"
        aria-pressed={chosen}
        onClick={() => playInstead(id)}
        className={buttonClass(
          "quiet",
          cn("px-3 text-xs", chosen && "bg-fill hover:bg-fill"),
        )}
      >
        {label}
      </button>
    );
  };
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex h-9 w-full items-center justify-between rounded-full bg-control pr-2.5 pl-3.5 text-xs text-foreground inner-ring transition-[background-color] duration-150 ease-out hover:bg-control-hover pointer-coarse:h-11"
      >
        Plays
        <span className="flex items-center gap-1.5 text-muted-foreground">
          {hasOwn(part) ? `Its own, from ${name}` : name}
          <IconChevronDownSmall
            size={16}
            className={cn(
              "transition-[rotate] duration-200 ease-out",
              open && "rotate-180",
            )}
          />
        </span>
      </button>
      <Collapse open={open}>
        <div className="flex flex-wrap gap-1.5 pt-1.5">
          {chip(null, "Nothing")}
          {soundIds.map((id) => chip(id, soundNames[id]))}
        </div>
      </Collapse>
    </div>
  );
}
