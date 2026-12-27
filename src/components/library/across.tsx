"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { IconArrowInbox, IconPlay, IconStop } from "@/components/icons";
import { cardsWith } from "@/components/library/cards";
import { CommandButton } from "@/components/library/command";
import { SoundCard } from "@/components/library/sound-card";
import { SoundPills } from "@/components/library/sound-pills";
import { Wave } from "@/components/library/wave";
import { textLinkClass } from "@/components/page/outside-link";
import { Swap } from "@/components/swap";
import { h2Class, topBarClass } from "@/components/page/wide-page";
import { choosePreset, useChosenPreset } from "@/lib/library/chosen-preset";
import {
  fileOf,
  moments,
  pageOf,
  sets,
  things,
  THINGS,
  thingSounds,
  type LibrarySet,
} from "@/lib/library/library";
import { prepareSome } from "@/lib/library/library-player";
import { PATIENT, playAlone } from "@/lib/sound/play-files";
import { track } from "@/lib/site/track";
import { useInTurn } from "@/lib/library/use-in-turn";
import { useTakes } from "@/lib/library/use-takes";
import { useWake } from "@/lib/library/use-wake";
import { cn } from "@/lib/utils";
import { whenNear } from "@/lib/when-near";

const isReal = (sound: string) => things.some(({ id }) => id === sound);

/** One preset's version of a sound: all of it plays, and the end downloads. */
function Version({
  set: { id, name, sounds },
  sound,
  isNow,
  onPlay,
}: {
  set: LibrarySet;
  sound: string;
  /** It's playing without a press, as one of them all. */
  isNow: boolean;
  onPlay: () => void;
}) {
  const [plays, setPlays] = useState(0);
  const [was, setWas] = useState(isNow);
  if (isNow !== was) {
    setWas(isNow);
    if (isNow) setPlays(plays + 1);
  }
  const row = useRef<HTMLLIElement>(null);
  useEffect(
    () => whenNear(row.current!, () => prepareSome(id, [sound])),
    [id, sound],
  );
  const file = fileOf(id, sound);
  return (
    <li
      ref={row}
      className="relative flex h-14 items-center rounded-card bg-card pr-3 pointer-coarse:pr-2"
    >
      <button
        type="button"
        aria-label={`Play ${name}’s ${sound.replaceAll("-", " ")}`}
        onClick={() => {
          setPlays(plays + 1);
          onPlay();
        }}
        className="flex h-full min-w-0 flex-1 items-center justify-between gap-4 rounded-card pr-3 pl-5.5 text-left text-title"
      >
        {name}
        <Wave {...sounds[sound]} plays={plays} className="w-20" />
      </button>
      <a
        href={file}
        download={`${id}-${sound}.mp3`}
        aria-label={`Download ${name}’s ${sound.replaceAll("-", " ")}`}
        title="Download MP3"
        onClick={() => track("library_download", { set: id, sound })}
        className={buttonClass("icon")}
      >
        <IconArrowInbox size={18} />
      </a>
    </li>
  );
}

/** A few sounds that belong together, each to hear from every preset. */
export function Across({
  sounds,
  real,
}: {
  sounds: string[];
  /** Real things that go with them. */
  real?: string[];
}) {
  const chosen = useChosenPreset();
  const [sound, setSound] = useState(sounds[0]);
  const turn = useInTurn(sound);
  const nextTake = useTakes();
  useWake();

  const { name, use } = moments.find(({ id }) => id === sound)!;
  const set = sets.find(({ id }) => id === (turn.now ?? chosen))!;
  const hear = (one: LibrarySet, what: string) => {
    const take = nextTake(`${one.id} ${what}`, one.sounds[what]);
    playAlone(fileOf(one.id, what, take), PATIENT);
    track("library_play", { set: one.id, sound: what });
  };
  const about = (
    <p className="text-[13px]/[1.5] text-balance text-muted-foreground">
      <Link href={pageOf(set.id)} className={textLinkClass}>
        {set.name}
      </Link>
      . {set.about}
    </p>
  );
  const get = (
    <CommandButton
      of={set.id}
      as="fits"
      className="h-10 pl-3 text-sm pointer-coarse:h-11"
    />
  );

  return (
    <>
      <div data-sound="none">
        {/* In view all the way down, to hear another sound from them all. */}
        <div className={cn(topBarClass, "mt-10")}>
          <div className="max-lg:hidden">{about}</div>
          {/* One row, which slides where there's no room for all of it. */}
          <div className="-my-1 [scrollbar-width:none] overflow-x-auto overscroll-x-contain py-1 max-lg:-mx-4 max-lg:px-4">
            <div className="mx-auto w-max">
              <SoundPills
                sounds={sounds}
                heard={sound}
                onPlay={(next) => {
                  setSound(next);
                  hear(set, next);
                }}
              />
            </div>
          </div>
          <div className="flex justify-end max-lg:hidden">{get}</div>
        </div>
        <div className="flex items-center justify-between gap-6 pt-1 lg:hidden">
          {about}
          {get}
        </div>

        <section aria-labelledby="versions-title">
          <div className="flex items-end justify-between gap-6 pt-6 pb-5 sm:px-5.5">
            <div className="min-w-0">
              <h2
                id="versions-title"
                className="text-xl/[1.3] font-[525] tracking-[-0.01em]"
              >
                {name}, from {sets.length} presets
              </h2>
              <p className="pt-1 text-[13px]/[1.5] text-balance text-muted-foreground">
                {use}
              </p>
            </div>
            <button
              type="button"
              data-in-turn
              onClick={() => {
                if (!turn.now) {
                  track("library_play_all", { sound });
                  return turn.play(sets.map(({ id }) => id));
                }
                // Whoever stops it has heard one they like.
                choosePreset(turn.now);
                turn.stop();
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
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {sets.map((one) => (
              <Version
                key={one.id}
                set={one}
                sound={sound}
                isNow={turn.now === one.id}
                onPlay={() => {
                  choosePreset(one.id);
                  hear(one, sound);
                }}
              />
            ))}
          </ul>
        </section>
      </div>

      <section aria-labelledby="use-title" className="pt-28">
        <h2 id="use-title" className={`${h2Class} pb-8 text-center`}>
          Try them in real controls
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cardsWith(sounds, real).map((card) => {
            const isThing = isReal(card.sounds[0]);
            return (
              <SoundCard
                key={card.title}
                card={card}
                from={isThing ? THINGS : chosen}
                made={
                  isThing
                    ? thingSounds
                    : sets.find(({ id }) => id === chosen)!.sounds
                }
              />
            );
          })}
        </div>
      </section>
    </>
  );
}
