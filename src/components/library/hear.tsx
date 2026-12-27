"use client";

import { useEffect, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { Wave } from "@/components/library/wave";
import { SoundPills } from "@/components/library/sound-pills";
import { fileOf, sets } from "@/lib/library/library";
import { prepareSome } from "@/lib/library/library-player";
import { PATIENT, playAlone } from "@/lib/sound/play-files";
import { track } from "@/lib/site/track";
import { useWake } from "@/lib/library/use-wake";

/** A few presets with the same sounds, to compare and to tell an agent. */
export function Hear({
  presets,
  sounds,
}: {
  presets: string[];
  sounds: string[];
}) {
  const [heard, setHeard] = useState({
    preset: "",
    sound: sounds[0],
    plays: 0,
  });
  const all = presets.join();
  useWake();
  useEffect(() => {
    for (const id of all.split(",").filter(Boolean)) prepareSome(id, sounds);
  }, [all, sounds]);
  if (!presets.length) return null;
  return (
    <div data-sound="none" className="mx-auto max-w-[720px] pt-14 pb-28">
      <ul className="flex flex-col gap-3">
        {presets.map((id) => {
          const set = sets.find((set) => set.id === id)!;
          const isLast = heard.preset === id;
          const sound = isLast ? heard.sound : sounds[0];
          return (
            <li key={id} className="rounded-card bg-card">
              <div className="flex items-start justify-between gap-4 px-5.5 pt-5">
                <div className="min-w-0">
                  <h2 className="text-title">{set.name}</h2>
                  <p className="pt-1 text-body text-balance">
                    {set.about} For {set.suits}.
                  </p>
                </div>
                <Wave
                  {...set.sounds[sound]}
                  plays={isLast ? heard.plays : 0}
                  className="w-20"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-5 pb-3 pointer-coarse:px-2 pointer-coarse:pb-2">
                <SoundPills
                  of={set.name}
                  sounds={sounds}
                  heard={isLast ? sound : ""}
                  onPlay={(sound) => {
                    setHeard(({ plays }) => ({
                      preset: id,
                      sound,
                      plays: plays + 1,
                    }));
                    playAlone(fileOf(id, sound), PATIENT);
                    track("library_play", { set: id, sound });
                  }}
                />
                <CopyButton
                  label="Copy"
                  variant={isLast ? "primary" : "quiet"}
                  text={() =>
                    `Use the ${set.name} preset from Tonette (${id}).`
                  }
                  onCopied={() => track("library_pick", { set: id })}
                  className="ml-auto"
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
