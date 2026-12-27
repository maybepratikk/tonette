"use client";

import { useEffect, useRef, useState } from "react";
import { IconChevronDownMedium } from "@/components/icons";
import { SoundMenu } from "@/components/panel/sound-menu";
import type { Given } from "@/lib/studio/changes";
import { fetched } from "@/lib/sound/files";
import type { Sounds } from "@/lib/sound/match";
import {
  follow,
  fromLibrary,
  kinds,
  pickedIn,
} from "@/lib/studio/panel-presets";
import { same } from "@/lib/studio/saved";
import { originals } from "@/lib/sound/sounds";
import {
  applyPreset,
  hearFirst,
  ownFiles,
  read,
  useStudio,
} from "@/lib/studio/store";
import { setNamed, setNames } from "@/lib/sound/struck/sets";
import { cn } from "@/lib/utils";

/** Pointed at for this long, in milliseconds, and not on the way to another. */
const POINTED = 90;

const OWN = "own";
const ORIGINAL = "original";
/** The ones that aren't in the library. */
export const NOT_THERE = [OWN, ORIGINAL];

interface Own {
  name: string;
  base: Sounds;
}
const original: Own = { name: "Original", base: originals };

/** The ones that the engine plays, so there's nothing to fetch. */
const basics = setNames.map((name) => ({
  // As it is in the library, where it's a preset like any other.
  id: name.toLowerCase(),
  name: name as string,
  base: setNamed(name)!,
}));

const names = new Map(
  [...basics, ...kinds.flatMap(({ sets }) => sets)].map(({ id, name }) => [
    id,
    name,
  ]),
);

/** Which of them a set was started from. */
export function chosenIn(base: Sounds, own = original) {
  const id = same(own.base, base)
    ? OWN
    : (basics.find((one) => same(one.base, base))?.id ??
      (same(originals, base) ? ORIGINAL : pickedIn(base)?.id));
  return id ? { id, name: nameIn(own, id) } : undefined;
}

const nameIn = (own: Own, id: string) =>
  id === OWN ? own.name : id === ORIGINAL ? original.name : names.get(id)!;

/**
 * Every preset in one list: what the app came with, the panel's own, and those
 * of the library. Pointing at one plays it, so nobody has to choose by name.
 */
export function PresetRow({
  own = original,
  library = "",
  sounds,
}: {
  /** What the app came with, when that isn't what the package has. */
  own?: Own;
  /** Where the library is. Left out, it's on this site. */
  library?: string;
  /** What the app has as `sounds`, which goes over a preset of the library. */
  sounds?: Given["sounds"];
}) {
  const { base, match, active } = useStudio();
  // One that's on its way, and whether the last one never came.
  const [coming, setComing] = useState<string>();
  const [isLost, setLost] = useState(false);
  const wanted = useRef<string>(undefined);
  const soon = useRef<ReturnType<typeof setTimeout>>(undefined);
  const isHeard = useRef(false);
  useEffect(() => () => clearTimeout(soon.current), []);

  const chosen = coming
    ? { id: coming, name: nameIn(own, coming) }
    : chosenIn(base, own);
  const others = (all: { id: string; name: string }[]) =>
    all.filter(({ name }) => name !== own.name).map(({ id }) => id);

  const setOf = (id: string) =>
    id === OWN
      ? own.base
      : id === ORIGINAL
        ? originals
        : (basics.find((one) => one.id === id)?.base ??
          fromLibrary(id, library, sounds).base);

  const point = (id: string | null) => {
    clearTimeout(soon.current);
    if (id)
      soon.current = setTimeout(() => {
        isHeard.current = true;
        hearFirst(setOf(id)[active]);
      }, POINTED);
    else if (isHeard.current) {
      isHeard.current = false;
      hearFirst(null);
    }
  };

  const choose = (id: string) => {
    const name = nameIn(own, id);
    // Which stops what was pointed at, and has the press be about this.
    point(null);
    hearFirst(null);
    wanted.current = id;
    setLost(false);
    setComing(undefined);
    if (NOT_THERE.includes(id) || basics.some((one) => one.id === id))
      return applyPreset(setOf(id), name, ownFiles());
    // Only once there's something to hear, or it would all fall silent.
    setComing(id);
    const { preset, base } = fromLibrary(id, library, sounds);
    fetched(base[active]).then(
      () => {
        if (wanted.current !== id) return;
        setComing(undefined);
        applyPreset(base, name, follow(read().parts, preset));
      },
      () => {
        if (wanted.current !== id) return;
        setComing(undefined);
        setLost(true);
      },
    );
  };

  return (
    <>
      <SoundMenu
        label="Preset"
        listLabel="Presets"
        value={chosen?.id ?? ""}
        over
        below
        groups={[
          { items: own === original ? [OWN] : [OWN, ORIGINAL] },
          { title: "Basics", items: others(basics) },
          ...kinds.map(({ name, sets }) => ({
            title: name,
            items: others(sets),
          })),
        ]}
        nameOf={(id) => nameIn(own, id)}
        onPoint={point}
        onChange={choose}
        buttonClassName="flex h-9 w-full items-center justify-between rounded-full bg-control pr-2 pl-3.5 text-xs text-foreground inner-ring transition-[background-color] duration-150 ease-out hover:bg-control-hover aria-expanded:bg-control-hover pointer-coarse:h-11"
      >
        {({ open, instant }) => (
          <>
            <span
              aria-busy={!!coming}
              className={cn(
                "truncate transition-colors duration-150 ease-out",
                (coming || !chosen) && "text-muted-foreground",
              )}
            >
              {chosen?.name ??
                (match ? (match.site ?? "Your site") : "Your own")}
            </span>
            <IconChevronDownMedium
              size={18}
              className={cn(
                "shrink-0 text-muted-foreground transition-[rotate] ease-out",
                instant ? "duration-0" : open ? "duration-180" : "duration-120",
                open && "rotate-180",
              )}
            />
          </>
        )}
      </SoundMenu>
      <p
        role="status"
        className="px-3.5 text-xs/5 text-muted-foreground empty:-mt-1.5"
      >
        {isLost && "The library can’t be reached right now."}
      </p>
    </>
  );
}
