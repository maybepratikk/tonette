"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { CommandButton } from "@/components/library/command";
import { SoundPills } from "@/components/library/sound-pills";
import { Wave } from "@/components/library/wave";
import { nameLinkClass } from "@/components/page/outside-link";
import {
  fileOf,
  pageOf,
  type LibrarySet,
  type SetId,
} from "@/lib/library/library";
import { prepareSome } from "@/lib/library/library-player";
import { PATIENT, playAlone } from "@/lib/sound/play-files";
import { track } from "@/lib/site/track";
import { useTakes } from "@/lib/library/use-takes";
import { whenNear } from "@/lib/when-near";

/** What a preset is judged by: what's heard most, and what says the most. */
const HEARD = ["click", "success", "notify"];

/** Hears a preset where it's listed, in all of the cards above it, or on its page. */
export function PresetCard({
  set: { id, name, about, suits, sounds },
  isChosen = false,
  cue,
  onHearAll,
}: {
  set: LibrarySet;
  isChosen?: boolean;
  /** A sound that's playing from it, without a press on the card. */
  cue?: string;
  /** Where there are cards to hear it in. */
  onHearAll?: (id: SetId) => void;
}) {
  const title = useId();
  const [heard, setHeard] = useState({
    sound: "success",
    plays: 0,
  });
  const [lastCue, setLastCue] = useState<string>();
  if (cue !== lastCue) {
    setLastCue(cue);
    if (cue) setHeard({ sound: cue, plays: heard.plays + 1 });
  }
  const nextTake = useTakes();
  const card = useRef<HTMLElement>(null);
  useEffect(() => whenNear(card.current!, () => prepareSome(id, HEARD)), [id]);
  const play = (sound: string) => {
    setHeard({ sound, plays: heard.plays + 1 });
    playAlone(fileOf(id, sound, nextTake(sound, sounds[sound])), PATIENT);
    track("library_play", { set: id, sound });
  };
  return (
    <article
      ref={card}
      aria-labelledby={title}
      data-sound="none"
      className="flex min-w-0 flex-col rounded-card bg-card"
    >
      <header className="flex items-start justify-between gap-4 px-5.5 pt-5">
        <h3 id={title} className="text-title">
          <Link href={pageOf(id)} className={nameLinkClass}>
            {name}
          </Link>
        </h3>
        <Wave {...sounds[heard.sound]} plays={heard.plays} className="w-20" />
      </header>
      <p className="flex-1 px-5.5 pt-1 pb-7 text-body text-balance">
        {about} For {suits}.
      </p>
      <footer className="flex flex-col gap-2 px-3 pb-3 pointer-coarse:px-2 pointer-coarse:pb-2">
        <div className="flex items-center justify-between gap-2">
          <SoundPills
            of={name}
            sounds={HEARD}
            heard={heard.sound}
            onPlay={play}
          />
          {onHearAll ? (
            <button
              type="button"
              aria-label={`Hear all of ${name}`}
              aria-pressed={isChosen}
              onClick={() => onHearAll(id)}
              className={buttonClass("quiet", "px-3 text-xs")}
            >
              {isChosen ? "Chosen" : "Hear all"}
            </button>
          ) : (
            <Link
              href={pageOf(id)}
              aria-label={`Hear all of ${name}`}
              className={buttonClass("quiet", "px-3 text-xs")}
            >
              Hear all
            </Link>
          )}
        </div>
        <CommandButton of={id} as="row" />
      </footer>
    </article>
  );
}
