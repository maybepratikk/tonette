"use client";

import { useEffect, useId, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { IconArrowInbox } from "@/components/icons";
import { cards } from "@/components/library/cards";
import { CommandButton } from "@/components/library/command";
import { DownloadLink } from "@/components/library/get";
import { Shelf } from "@/components/library/shelf";
import { SoundCard } from "@/components/library/sound-card";
import { pillClass } from "@/components/library/sound-pills";
import { Wave } from "@/components/library/wave";
import { h2Class } from "@/components/page/wide-page";
import { choosePreset } from "@/lib/library/chosen-preset";
import {
  fileOf,
  groups,
  moments,
  packSize,
  sets,
  type LibrarySet,
  type Moment,
  type SetId,
} from "@/lib/library/library";
import { prepareSome } from "@/lib/library/library-player";
import { PATIENT, playAlone } from "@/lib/sound/play-files";
import { track } from "@/lib/site/track";
import { useTakes } from "@/lib/library/use-takes";
import { useWake } from "@/lib/library/use-wake";
import { whenNear } from "@/lib/when-near";

const listed = groups.map(({ id, name }) => ({
  name,
  sounds: moments.filter(({ group }) => group === id),
}));

/** A few of the preset's sounds, each with its name and when it plays. */
function Group({
  of,
  name,
  sounds,
}: {
  of: LibrarySet;
  name: string;
  sounds: Moment[];
}) {
  const title = useId();
  const [heard, setHeard] = useState({ sound: sounds[0], plays: 0 });
  const nextTake = useTakes();
  const card = useRef<HTMLElement>(null);
  const ids = sounds.map(({ id }) => id).join();
  useEffect(
    () => whenNear(card.current!, () => prepareSome(of.id, ids.split(","))),
    [of.id, ids],
  );
  const { id, use } = heard.sound;
  const take = `${of.id}-${id}.mp3`;
  return (
    <article
      ref={card}
      aria-labelledby={title}
      className="flex min-w-0 flex-col rounded-card bg-card"
    >
      <header className="flex items-start justify-between gap-4 px-5.5 pt-5">
        <div className="min-w-0">
          <h3 id={title} className="text-title">
            {name}
          </h3>
          <p className="truncate text-[13px]/[1.5] text-muted-foreground">
            {use}
          </p>
        </div>
        <Wave {...of.sounds[id]} plays={heard.plays} className="mt-2 w-20" />
      </header>
      <div className="flex flex-1 items-end justify-between gap-2 px-3 pt-6 pb-3 pointer-coarse:px-2 pointer-coarse:pb-2">
        <div className="flex min-w-0 flex-wrap">
          {sounds.map((sound) => (
            <button
              key={sound.id}
              type="button"
              aria-pressed={sound === heard.sound}
              onClick={() => {
                setHeard({ sound, plays: heard.plays + 1 });
                playAlone(
                  fileOf(
                    of.id,
                    sound.id,
                    nextTake(sound.id, of.sounds[sound.id]),
                  ),
                  PATIENT,
                );
                track("library_play", { set: of.id, sound: sound.id });
              }}
              className={pillClass(sound === heard.sound)}
            >
              {sound.name}
            </button>
          ))}
        </div>
        <a
          href={fileOf(of.id, id)}
          download={take}
          aria-label={`Download ${heard.sound.name}`}
          title={`Download ${heard.sound.name}`}
          onClick={() => track("library_download", { set: of.id, sound: id })}
          className={buttonClass("icon")}
        >
          <IconArrowInbox size={18} />
        </a>
      </div>
    </article>
  );
}

/** One preset: in things to use, and then every sound of it by its name. */
export function WholePreset({ id }: { id: SetId }) {
  const set = sets.find((set) => set.id === id)!;
  useWake();
  // The library then opens with it too.
  useEffect(() => choosePreset(id), [id]);
  return (
    <>
      <section aria-labelledby="use-title" className="pt-20">
        <h2 id="use-title" className="sr-only">
          {set.name} in real controls
        </h2>
        <Shelf
          items={cards}
          keyOf={({ title }) => title}
          first={6}
          isOpen={false}
          what="examples"
          isLate
        >
          {(card) => <SoundCard card={card} from={id} made={set.sounds} />}
        </Shelf>
      </section>
      <section aria-labelledby="all-title" data-sound="none" className="pt-28">
        <h2 id="all-title" className={`${h2Class} pb-8 text-center`}>
          All {moments.length} sounds
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {listed.map(({ name, sounds }) => (
            <Group key={name} of={set} name={name} sounds={sounds} />
          ))}
          {/* Fills the last row, which the groups don't. */}
          <div className="flex flex-col justify-between gap-6 rounded-card bg-card lg:col-span-2">
            <div className="px-5.5 pt-5">
              <h3 className="text-title">Have all of them</h3>
              <p className="text-[13px]/[1.5] text-balance text-muted-foreground">
                In a web app with one command, or as MP3s for anything else.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 px-3 pb-3 pointer-coarse:px-2 pointer-coarse:pb-2">
              <CommandButton of={id} className="pl-3" />
              <DownloadLink of={id} className={buttonClass("quiet", "pl-3")}>
                <IconArrowInbox size={18} />
                {packSize(id)}
              </DownloadLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
