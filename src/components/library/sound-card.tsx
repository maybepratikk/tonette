"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { IconArrowInbox } from "@/components/icons";
import type { Card } from "@/components/library/cards";
import { SoundPills } from "@/components/library/sound-pills";
import { Wave } from "@/components/library/wave";
import { fileOf, moments, things, type Made } from "@/lib/library/library";
import { playFile, prepareSome } from "@/lib/library/library-player";
import { track } from "@/lib/site/track";
import { whenNear } from "@/lib/when-near";

const named = new Map(
  [...moments, ...things].map((sound) => [sound.id, sound]),
);

/** Something real to use, and under it the sounds it made. */
export function SoundCard({
  card: { title, sounds, Demo, best },
  from,
  made,
  other,
  cue = 0,
}: {
  card: Card;
  /** The preset they're from, or the real things. */
  from: string;
  /** What's in it. */
  made: Record<string, Made>;
  /** The preset's name, when it isn't the one that's chosen. */
  other?: string;
  /** Goes up each time its best one is played from somewhere else. */
  cue?: number;
}) {
  const id = useId();
  const [heard, setHeard] = useState({
    sound: best ?? sounds[0],
    take: 1,
    plays: 0,
  });
  const [last, setLast] = useState({ best, cue });
  if (best !== last.best || cue !== last.cue) {
    setLast({ best, cue });
    const isCue = cue > last.cue;
    if (best && (isCue || best !== last.best))
      setHeard({ sound: best, take: 1, plays: heard.plays + (isCue ? 1 : 0) });
  }
  /** How often each was played, as the next take of it is played next. */
  const times = useRef<Record<string, number>>({});
  const play = useCallback(
    (sound: string, wanted?: number, way: "demo" | "pill" = "demo") => {
      const { takes = 1 } = made[sound];
      const time = times.current[sound] ?? 0;
      times.current[sound] = time + 1;
      const take = wanted ?? (time % takes) + 1;
      // A demo can play one that belongs to another card, like a plain click.
      if (sounds.includes(sound))
        setHeard(({ plays }) => ({ sound, take, plays: plays + 1 }));
      track("library_play", { set: from, sound, way });
      return playFile(from, sound, take);
    },
    [from, made, sounds],
  );
  const card = useRef<HTMLElement>(null);
  useEffect(
    () =>
      whenNear(card.current!, async () => {
        await prepareSome(from, sounds);
        // The other takes wait, as only a second press needs them.
        for (const sound of sounds)
          for (let take = 2; take <= (made[sound].takes ?? 1); take++)
            prepareSome(from, [sound], take);
      }),
    [from, made, sounds],
  );

  const { name, use } = named.get(heard.sound)!;
  const file = fileOf(from, heard.sound, heard.take);

  return (
    <article
      ref={card}
      aria-labelledby={id}
      data-sound="none"
      // What slides out of a demo ends here, or the page would scroll sideways.
      className="flex min-w-0 flex-col overflow-x-clip rounded-card bg-card"
    >
      <header className="flex items-start justify-between gap-4 px-5.5 pt-5">
        <div className="min-w-0">
          <h3 id={id} className="text-title">
            {title}
            {other && (
              <span className="text-muted-foreground"> in {other}</span>
            )}
          </h3>
          <p className="truncate text-[13px]/[1.5] text-muted-foreground">
            {use}
          </p>
        </div>
        <Wave
          {...made[heard.sound]}
          plays={heard.plays}
          className="mt-2 w-20"
        />
      </header>
      <div className="flex h-56 items-center justify-center px-5.5 sm:h-64">
        <Demo play={play} />
      </div>
      <footer className="flex items-center justify-between gap-2 px-3 pb-3 pointer-coarse:px-2 pointer-coarse:pb-2">
        <SoundPills
          sounds={sounds}
          heard={heard.sound}
          onPlay={(sound) => play(sound, undefined, "pill")}
        />
        <a
          href={file}
          download={`${from}-${file.split("/").at(-1)}`}
          aria-label={`Download ${name}`}
          title={`Download ${name}`}
          onClick={() =>
            track("library_download", { set: from, sound: heard.sound })
          }
          className={buttonClass("icon")}
        >
          <IconArrowInbox size={18} />
        </a>
      </footer>
    </article>
  );
}
